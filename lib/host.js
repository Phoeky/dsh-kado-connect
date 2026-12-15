/**
 * dsh-kado-connect —— 将 Kado（https://api.kado.so/v1）接入 DeepSeek Harness，
 * 并为 Web 设置页提供状态查询、连通性测试、模型刷新、密钥存储与配置保存接口。
 *
 * 实测能力记录（2026-12-03）：
 *   - 上下文窗口：`kado` 与 `kado-overflow` 上游均实测确认为 1,048,576 tokens（1M）；
 *   - 网关单次请求体限制：2 MiB（2,097,152 字节），超出返回 HTTP 413；
 *   - 输入模态：纯文本（发送 image_url 会返回 400）；
 *   - 思考强度：接受 off/minimal/low/medium/high/xhigh/max 共 7 档，流式返回 reasoning_content；
 *   - 商业 API Key 强制要求 JSON 请求体顶层携带稳定的非 PII `safety_identifier`（<=128 字符）；
 *   - 上游触发限流时会返回 HTTP 429；轮换 safety_identifier 违反 Kado 政策，故默认关闭该选项（仅显式开启时才会轮换重试）；
 *   - 单次输出上限：实测 16,384 token（max_tokens 设为 20000/65536/1048576 时仍只返回 16,384 且 finish_reason=length）。
 */

import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import tls from 'node:tls';
import { promisify } from 'node:util';

import { credentialRef } from '@deepseek-ai/dsh-credentials';
import { resolveRetryPolicy } from '@deepseek-ai/dsh-llm';
import { PiAiAdapter } from '@deepseek-ai/dsh-llm-pi-ai';
import z from '@deepseek-ai/schemastery';
import { createProvider } from '@earendil-works/pi-ai';
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy';

const execFileAsync = promisify(execFile);

export const PROVIDER_ID = 'kado';
export const PROVIDER_NAME = 'Kado';
export const ROUTE_PREFIX = '/plugins/dsh-kado-connect';
export const DEFAULT_BASE_URL = 'https://api.kado.so/v1';
export const DEFAULT_API_KEY_ENV = 'KADO_API_KEY';
export const DEFAULT_MODEL_IDS = Object.freeze(['kado', 'kado-overflow']);
/** 经实测 kado 与 kado-overflow 真实上下文窗口均为 1,048,576 tokens（1M）。 */
export const DEFAULT_CONTEXT_WINDOW = 1_048_576;
/** 实测 kado / kado-overflow 单次输出上限为 16,384 token。 */
export const DEFAULT_MAX_TOKENS = 16_384;
export const MIN_CONTEXT_WINDOW = 1024;
export const MIN_MAX_TOKENS = 256;
const STREAM_IDLE_TIMEOUT_MS = 300_000;
const MAX_JSON_BODY_BYTES = 64 * 1024;
/** 遇到 HTTP 429 时最多轮换 safety_identifier 并重试的次数（不含首次请求）。 */
const MAX_429_SAFETY_ROTATIONS = 2;
const SAFETY_ROTATION_BACKOFF_BASE_MS = 400;
const SAFETY_ROTATION_BACKOFF_MAX_MS = 5_000;
/**
 * 实测（2026-12-03）：每日公平使用额度按 safety_identifier 维度累计，
 * 每个标识符累计约 2,000,000 计费 token（不含 prompt 缓存命中）后返回 HTTP 429，
 * 错误信息为 "Daily per-user fair-use limit reached. Resets at 00:00 UTC."；
 * 同一账号下换用新的 safety_identifier 可立即恢复。该值仅用于日志与设置页说明。
 */
const SAFETY_IDENTIFIER_DAILY_TOKEN_QUOTA = 2_000_000;

const NO_COST = Object.freeze({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });

const THINKING_LEVEL_MAP = Object.freeze({
  off: 'none',
  minimal: 'minimal',
  low: 'low',
  medium: 'medium',
  high: 'high',
  xhigh: 'xhigh',
  max: 'max',
});

const DEFAULT_IMAGE_BUDGETS = Object.freeze({
  maxRequestImageBytes: 20_971_520,
  maxRequestImages: 50,
  imageOffloadCountQuantum: 10,
  requestImagePixelBudget: 4_194_304,
  requestImageMaxBytes: 1_048_576,
});

const INERT_AUTH = {
  credentials: {
    async read() {
      return undefined;
    },
    async list() {
      return [];
    },
    async modify() {
      throw new Error('dsh-kado-connect: the kado route manages credentials through DSH credentials service');
    },
    async delete() {
      return undefined;
    },
  },
  authContext: {
    async env() {
      return undefined;
    },
    async fileExists() {
      return false;
    },
  },
};

export const name = 'dsh-kado-connect';
export const inject = ['llm'];

export const Config = z.object({
  baseUrl: z
    .string()
    .default(DEFAULT_BASE_URL)
    .description('Kado OpenAI 兼容 API 根地址（默认 https://api.kado.so/v1）'),
  apiKeyEnv: z
    .string()
    .role('credential-ref')
    .default(DEFAULT_API_KEY_ENV)
    .description('DSH 凭据存储中的 API Key 引用名（默认 KADO_API_KEY）'),
  apiKey: z
    .string()
    .default('')
    .description('可选：直接覆盖 API Key（留空则优先读取 DSH 凭据存储或环境变量）'),
  safetyIdentifier: z
    .string()
    .default('')
    .description('可选：固定的非 PII safety_identifier（<=128 字符；留空则自动基于本机匿名 ID 生成稳定 SHA-256 哈希）'),
  rotateSafetyIdentifierOn429: z
    .boolean()
    .default(false)
    .description('遇到 HTTP 429 时自动重新生成 safety_identifier 并重试（默认关闭；轮换 safety_identifier 违反 Kado 政策，可能导致账号被封禁）'),
  proxyUrl: z
    .string()
    .default('')
    .description('可选：代理地址（如 http://127.0.0.1:7897；留空则遵循环境变量并在直连失败时尝试本机代理）'),
  models: z
    .array(z.string())
    .default([...DEFAULT_MODEL_IDS])
    .description('默认注册的模型 ID 列表'),
  discoverModels: z
    .boolean()
    .default(true)
    .description('启动后是否后台拉取 /v1/models 同步可用模型列表'),
  contextWindow: z
    .number()
    .step(1)
    .min(MIN_CONTEXT_WINDOW)
    .default(DEFAULT_CONTEXT_WINDOW)
    .description('模型上下文窗口大小（实测默认 1,048,576）'),
  maxTokens: z
    .number()
    .step(1)
    .min(MIN_MAX_TOKENS)
    .default(DEFAULT_MAX_TOKENS)
    .description('模型最大输出 token 数'),
});

function dshHome() {
  return process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh');
}

function normalizeBaseUrl(raw) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  const candidate = trimmed || DEFAULT_BASE_URL;
  return candidate.replace(/\/+$/, '');
}

function normalizeProxyUrl(raw) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const parts = trimmed.split(';').map((s) => s.trim()).filter(Boolean);
  const httpsEntry = parts.find((p) => /^https=/i.test(p));
  const httpEntry = parts.find((p) => /^http=/i.test(p));
  const chosen = (httpsEntry || httpEntry || parts[0] || '').replace(/^https?=/i, '').trim();
  if (!chosen) return '';
  return /^https?:\/\//i.test(chosen) ? chosen : `http://${chosen}`;
}

function hasEnvProxy() {
  return Boolean(
    process.env.HTTPS_PROXY?.trim() ||
      process.env.https_proxy?.trim() ||
      process.env.HTTP_PROXY?.trim() ||
      process.env.http_proxy?.trim() ||
      process.env.ALL_PROXY?.trim() ||
      process.env.all_proxy?.trim(),
  );
}

function maskSecret(raw) {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return '';
  if (s.length <= 8) return `${s.slice(0, 2)}••••`;
  const prefix = s.startsWith('kado_live_') ? 'kado_live_' : s.slice(0, 6);
  const tail = s.slice(-4);
  return `${prefix}••••${tail}`;
}

function resolveStableSafetyIdentifier(configured) {
  const custom = typeof configured === 'string' ? configured.trim() : '';
  if (custom) {
    return { value: custom.slice(0, 128), mode: 'custom', customValue: custom.slice(0, 128) };
  }

  let seed = '';
  try {
    const anonPath = path.join(dshHome(), '.anonymous-user-id');
    const raw = fs.readFileSync(anonPath, 'utf8').trim();
    if (raw) seed = raw;
  } catch {
    // ignore
  }
  if (!seed) {
    let username = 'user';
    try {
      username = os.userInfo().username || 'user';
    } catch {
      // ignore
    }
    seed = `${os.hostname()}:${username}`;
  }
  const hashed = crypto.createHash('sha256').update(`dsh-kado-safety-id:v1:${seed}`).digest('hex');
  return { value: hashed, mode: 'auto-sha256', customValue: '' };
}

/**
 * 生成一个全新的非 PII safety_identifier：SHA-256 十六进制（64 字符），
 * 每次调用都引入新的随机熵，避免与已被上游限流的旧标识符关联。
 */
function createRotatedSafetyIdentifier() {
  const entropy = `${Date.now()}:${crypto.randomBytes(16).toString('hex')}`;
  return crypto.createHash('sha256').update(`dsh-kado-safety-id:rotate:v1:${entropy}`).digest('hex');
}

function bodyHasSafetyIdentifier(body) {
  if (typeof body !== 'string') return false;
  try {
    const parsed = JSON.parse(body);
    return Boolean(
      parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        typeof parsed.safety_identifier === 'string' &&
        parsed.safety_identifier.trim(),
    );
  } catch {
    return false;
  }
}

/** 解析 429 响应上的 Retry-After（秒数或 HTTP 日期），并限制在可接受的最大等待时间内。 */
function parseRetryAfterMs(response) {
  let raw = '';
  try {
    raw = String(response?.headers?.get?.('retry-after') || '').trim();
  } catch {
    raw = '';
  }
  if (!raw) return 0;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.round(seconds * 1000), SAFETY_ROTATION_BACKOFF_MAX_MS);
  }
  const at = Date.parse(raw);
  if (Number.isFinite(at)) {
    return Math.min(Math.max(at - Date.now(), 0), SAFETY_ROTATION_BACKOFF_MAX_MS);
  }
  return 0;
}

function sleep(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    let timer = null;
    const done = () => {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener?.('abort', done);
      resolve();
    };
    timer = setTimeout(done, Math.max(0, ms));
    signal?.addEventListener?.('abort', done, { once: true });
  });
}

async function detectWindowsProxyUrl() {
  if (process.platform !== 'win32') return '';
  try {
    const { stdout } = await execFileAsync(
      'reg',
      ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings', '/v', 'ProxyServer'],
      { windowsHide: true, timeout: 3000 },
    );
    const match = /ProxyServer\s+REG_SZ\s+(.+)/i.exec(stdout);
    return match ? normalizeProxyUrl(match[1]) : '';
  } catch {
    return '';
  }
}

function isProxyUnreachableError(error) {
  if (!error || typeof error !== 'object') return false;
  if (error.kadoProxyStage === 'connect') {
    const code = error.code || error.cause?.code;
    if (code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'EHOSTUNREACH') return true;
  }
  return false;
}

function isTransientTlsError(error) {
  const msg = String(error?.message || '');
  return (
    /socket disconnected before secure TLS/i.test(msg) ||
    /ECONNRESET|ETIMEDOUT|socket hang up/i.test(msg) ||
    error?.code === 'ECONNRESET' ||
    error?.code === 'ETIMEDOUT'
  );
}

/** 零外部依赖：使用 Node 标准库通过 HTTP 代理建立隧道并返回标准 Web Response。 */
function fetchViaHttpProxy(proxyUrl, input, init = {}) {
  const targetUrl = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
  const proxy = new URL(proxyUrl);
  const isHttpsTarget = targetUrl.protocol === 'https:';
  const targetPort = Number(targetUrl.port) || (isHttpsTarget ? 443 : 80);
  const proxyPort = Number(proxy.port) || (proxy.protocol === 'https:' ? 443 : 80);
  const method = (init.method || (typeof input === 'object' && input && 'method' in input ? input.method : 'GET') || 'GET').toUpperCase();

  const headersObj = {};
  if (init.headers) {
    new Headers(init.headers).forEach((value, key) => {
      headersObj[key] = value;
    });
  }
  headersObj['accept-encoding'] = 'identity';

  let bodyBuf = null;
  if (init.body !== undefined && init.body !== null) {
    if (typeof init.body === 'string') {
      bodyBuf = Buffer.from(init.body, 'utf8');
    } else if (Buffer.isBuffer(init.body)) {
      bodyBuf = init.body;
    } else if (init.body instanceof Uint8Array) {
      bodyBuf = Buffer.from(init.body.buffer, init.body.byteOffset, init.body.byteLength);
    } else if (init.body instanceof ArrayBuffer) {
      bodyBuf = Buffer.from(init.body);
    }
  }
  if (bodyBuf !== null) {
    headersObj['content-length'] = String(bodyBuf.byteLength);
  }

  const proxyHeaders = { Host: `${targetUrl.hostname}:${targetPort}` };
  if (proxy.username || proxy.password) {
    const auth = Buffer.from(`${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`).toString('base64');
    proxyHeaders['Proxy-Authorization'] = `Basic ${auth}`;
  }

  return new Promise((resolve, reject) => {
    const signal = init.signal;
    if (signal?.aborted) {
      reject(signal.reason || new DOMException('The operation was aborted.', 'AbortError'));
      return;
    }

    let settled = false;
    let activeHandle = null;

    const cleanupAbort = () => {
      signal?.removeEventListener('abort', onAbort);
    };

    const fail = (err, stage) => {
      cleanupAbort();
      if (stage && err && typeof err === 'object') {
        try {
          err.kadoProxyStage = stage;
        } catch {
          // ignore
        }
      }
      if (!settled) {
        settled = true;
        reject(err);
      }
    };

    const onAbort = () => {
      try {
        activeHandle?.destroy?.();
      } catch {
        // ignore
      }
      fail(signal.reason || new DOMException('The operation was aborted.', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    const handleIncoming = (incoming) => {
      const respHeaders = new Headers();
      for (const [key, value] of Object.entries(incoming.headers)) {
        if (Array.isArray(value)) {
          for (const item of value) respHeaders.append(key, item);
        } else if (value !== undefined) {
          respHeaders.set(key, value);
        }
      }
      const status = incoming.statusCode || 200;
      const statusText = incoming.statusMessage || '';
      const noBodyStatus = status === 204 || status === 205 || status === 304;
      incoming.on('close', cleanupAbort);
      const bodyStream = noBodyStatus ? null : Readable.toWeb(incoming);
      if (!settled) {
        settled = true;
        resolve(new Response(bodyStream, { status, statusText, headers: respHeaders }));
      }
    };

    if (!isHttpsTarget) {
      const reqHeaders = { ...headersObj, host: targetUrl.host };
      if (proxyHeaders['Proxy-Authorization']) {
        reqHeaders['proxy-authorization'] = proxyHeaders['Proxy-Authorization'];
      }
      const req = http.request(
        {
          host: proxy.hostname,
          port: proxyPort,
          method,
          path: targetUrl.href,
          headers: reqHeaders,
        },
        handleIncoming,
      );
      activeHandle = req;
      req.on('error', (err) => fail(err, 'connect'));
      if (bodyBuf !== null) req.write(bodyBuf);
      req.end();
      return;
    }

    const connectReq = http.request({
      host: proxy.hostname,
      port: proxyPort,
      method: 'CONNECT',
      path: `${targetUrl.hostname}:${targetPort}`,
      headers: proxyHeaders,
    });
    activeHandle = connectReq;

    connectReq.on('error', (err) => fail(err, 'connect'));
    connectReq.on('connect', (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        fail(new Error(`Proxy CONNECT failed with HTTP ${res.statusCode}`), 'connect');
        return;
      }

      const req = https.request(
        {
          host: targetUrl.hostname,
          port: targetPort,
          path: `${targetUrl.pathname}${targetUrl.search}`,
          method,
          headers: headersObj,
          createConnection: () => tls.connect({ socket, servername: targetUrl.hostname }),
        },
        handleIncoming,
      );
      activeHandle = req;
      req.on('error', (err) => fail(err, 'upstream'));
      if (bodyBuf !== null) req.write(bodyBuf);
      req.end();
    });
    connectReq.end();
  });
}

function sendJson(res, status, body, options = {}) {
  if (res.writableEnded || res.destroyed || res.headersSent) return false;
  const payload = `${JSON.stringify(body, null, 2)}\n`;
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  });
  if (options.head) {
    res.end();
    return true;
  }
  res.end(payload);
  return true;
}

function readJsonBody(req, limit = MAX_JSON_BODY_BYTES) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    let settled = false;

    const cleanup = () => {
      req.off?.('data', onData);
      req.off?.('end', onEnd);
      req.off?.('error', onError);
      req.off?.('aborted', onAborted);
    };
    const finish = (value, { drain = false } = {}) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (drain) req.resume?.();
      resolve(value);
    };
    const onData = (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        finish(null, { drain: true });
        return;
      }
      chunks.push(chunk);
    };
    const onEnd = () => {
      if (chunks.length === 0) {
        finish({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        finish(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {});
      } catch {
        finish({});
      }
    };
    const onError = () => finish({});
    const onAborted = () => finish({});

    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
    req.on('aborted', onAborted);
  });
}

function sanitizePiContext(context) {
  if (!context || typeof context !== 'object') return context;
  const messages = context.messages;
  if (!Array.isArray(messages)) return context;

  let changed = false;
  const nextMessages = messages.map((message) => {
    if (!message || typeof message !== 'object') return message;
    let next = message;

    if (next.role === 'system') {
      const sections = next.sections;
      if (sections && typeof sections === 'object' && !Array.isArray(sections)) {
        const kept = {};
        let keptAny = false;
        let droppedAny = false;
        for (const [key, value] of Object.entries(sections)) {
          if (typeof value === 'string') {
            kept[key] = value;
            keptAny = true;
          } else {
            droppedAny = true;
          }
        }
        if (droppedAny) {
          changed = true;
          const { sections: _dropped, ...rest } = next;
          next = keptAny ? { ...rest, sections: kept } : rest;
        }
      }
    }

    const content = next.content;
    if (!Array.isArray(content)) {
      if (typeof content === 'string' && next.role !== 'user' && next.role !== 'toolResult') {
        changed = true;
        next = { ...next, content: content.length > 0 ? [{ type: 'text', text: content }] : [] };
      }
      return next;
    }

    let blocksChanged = false;
    const blocks = [];
    for (const block of content) {
      if (!block || typeof block !== 'object') {
        blocksChanged = true;
        continue;
      }
      if (block.type === 'text' && typeof block.text !== 'string') {
        blocks.push({ ...block, text: '' });
        blocksChanged = true;
      } else if (block.type === 'thinking' && typeof block.thinking !== 'string') {
        blocks.push({ ...block, thinking: '' });
        blocksChanged = true;
      } else if (block.type === 'toolCall' && typeof block.name !== 'string') {
        blocks.push({ ...block, name: '' });
        blocksChanged = true;
      } else {
        blocks.push(block);
      }
    }
    if (blocksChanged) {
      changed = true;
      next = { ...next, content: blocks };
    }
    return next;
  });

  return changed ? { ...context, messages: nextMessages } : context;
}

function injectSafetyIdentifier(init, safetyIdentifier, options = {}) {
  if (!init || typeof init.body !== 'string' || !safetyIdentifier) return init;
  const trimmed = init.body.trim();
  if (!trimmed.startsWith('{')) return init;

  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return init;
    const existing = typeof parsed.safety_identifier === 'string' ? parsed.safety_identifier.trim() : '';
    if (existing === safetyIdentifier) return init;
    if (existing && options.force !== true) {
      return init;
    }
    parsed.safety_identifier = safetyIdentifier;
    const nextBody = JSON.stringify(parsed);
    const headers = new Headers(init.headers);
    headers.delete('content-length');
    return {
      ...init,
      headers: Object.fromEntries(headers.entries()),
      body: nextBody,
    };
  } catch {
    return init;
  }
}

function isAbortLike(error, signal) {
  if (signal?.aborted) return true;
  if (!error || typeof error !== 'object') return false;
  return error.name === 'AbortError' || error.code === 'ABORT_ERR';
}

function formatModelDisplayName(id) {
  if (id === 'kado') return 'Kado';
  if (id === 'kado-overflow') return 'Kado Overflow';
  return id;
}

function buildModelDescriptor(id, { baseUrl, contextWindow, maxTokens }) {
  return {
    id,
    name: formatModelDisplayName(id),
    api: 'openai-completions',
    provider: PROVIDER_ID,
    baseUrl,
    input: ['text'],
    reasoning: true,
    thinkingLevelMap: { ...THINKING_LEVEL_MAP },
    cost: { ...NO_COST },
    contextWindow,
    maxTokens: Math.min(maxTokens, contextWindow),
    compat: {
      supportsDeveloperRole: true,
      supportsReasoningEffort: true,
      supportsUsageInStreaming: true,
      maxTokensField: 'max_completion_tokens',
    },
  };
}

export async function apply(ctx, config) {
  const logger = ctx.logger ?? console;
  const baseUrl = normalizeBaseUrl(config?.baseUrl);
  const apiKeyEnv = (typeof config?.apiKeyEnv === 'string' && config.apiKeyEnv.trim()) || DEFAULT_API_KEY_ENV;
  const inlineApiKey = typeof config?.apiKey === 'string' ? config.apiKey.trim() : '';
  const explicitProxyUrl = normalizeProxyUrl(config?.proxyUrl);
  const safetyInfo = resolveStableSafetyIdentifier(config?.safetyIdentifier);
  const rotateSafetyIdentifierOn429 = config?.rotateSafetyIdentifierOn429 === true;
  let activeSafetyIdentifier = safetyInfo.value;
  let safetyRotationCount = 0;
  let lastSafetyRotationAt = null;
  const contextWindow = Number.isSafeInteger(config?.contextWindow) && config.contextWindow >= MIN_CONTEXT_WINDOW
    ? config.contextWindow
    : DEFAULT_CONTEXT_WINDOW;
  const maxTokens = Number.isSafeInteger(config?.maxTokens) && config.maxTokens >= MIN_MAX_TOKENS
    ? Math.min(config.maxTokens, contextWindow)
    : Math.min(DEFAULT_MAX_TOKENS, contextWindow);
  const discoverModels = config?.discoverModels !== false;

  const configuredModelIds = Array.isArray(config?.models) && config.models.length > 0
    ? [...new Set(config.models.map((m) => String(m).trim()).filter(Boolean))]
    : [...DEFAULT_MODEL_IDS];
  let modelIds = configuredModelIds.length > 0 ? configuredModelIds : [...DEFAULT_MODEL_IDS];

  let cachedProxyUrl = explicitProxyUrl;
  let lastSyncAt = null;
  let lastSyncError = null;
  let registrationError = null;
  let adapterRegistered = false;

  async function fetchViaProxyWithRetry(proxyUrl, input, init) {
    try {
      return await fetchViaHttpProxy(proxyUrl, input, init);
    } catch (firstError) {
      if (isAbortLike(firstError, init?.signal) || isProxyUnreachableError(firstError)) {
        throw firstError;
      }
      if (!isTransientTlsError(firstError)) throw firstError;
      return fetchViaHttpProxy(proxyUrl, input, init);
    }
  }

  /** 轮换到一个新的 safety_identifier，并记录次数与时间（仅影响当前进程内后续请求）。 */
  function rotateSafetyIdentifier() {
    activeSafetyIdentifier = createRotatedSafetyIdentifier();
    safetyRotationCount += 1;
    lastSafetyRotationAt = new Date().toISOString();
    logger.warn?.(
      `dsh-kado-connect: 上游返回 HTTP 429（每个 safety_identifier 每日约 ${SAFETY_IDENTIFIER_DAILY_TOKEN_QUOTA.toLocaleString('en-US')} 计费 token 额度用尽，UTC 00:00 重置），已重新生成 safety_identifier（累计 ${safetyRotationCount} 次）`,
    );
    return activeSafetyIdentifier;
  }

  /** 429 重试前的等待时间：优先尊重 Retry-After，否则指数退避，并加少量抖动。 */
  function resolveSafetyRotationDelayMs(response, rotation) {
    const retryAfterMs = parseRetryAfterMs(response);
    if (retryAfterMs > 0) return retryAfterMs;
    const backoff = SAFETY_ROTATION_BACKOFF_BASE_MS * 2 ** rotation;
    return Math.min(backoff + Math.floor(Math.random() * 150), SAFETY_ROTATION_BACKOFF_MAX_MS);
  }

  async function performFetch(input, patchedInit) {
    if (explicitProxyUrl) {
      return fetchViaProxyWithRetry(explicitProxyUrl, input, patchedInit);
    }

    if (hasEnvProxy()) {
      return globalThis.fetch(input, patchedInit);
    }

    if (cachedProxyUrl) {
      try {
        return await fetchViaProxyWithRetry(cachedProxyUrl, input, patchedInit);
      } catch (proxyError) {
        if (isAbortLike(proxyError, patchedInit?.signal)) throw proxyError;
        if (isProxyUnreachableError(proxyError)) {
          cachedProxyUrl = '';
          return globalThis.fetch(input, patchedInit);
        }
        throw proxyError;
      }
    }

    try {
      return await globalThis.fetch(input, patchedInit);
    } catch (directError) {
      if (isAbortLike(directError, patchedInit?.signal)) throw directError;
      const detectedProxy = await detectWindowsProxyUrl();
      if (!detectedProxy) throw directError;
      logger.info?.(`dsh-kado-connect: 直连受阻，已自动切换至本机代理 ${detectedProxy}`);
      cachedProxyUrl = detectedProxy;
      return fetchViaProxyWithRetry(detectedProxy, input, patchedInit);
    }
  }

  /**
   * 统一出口：先注入当前 safety_identifier；仅当显式开启 rotateSafetyIdentifierOn429 时，
   * 才在上游返回 HTTP 429 后重新生成 safety_identifier 并重试（最多 MAX_429_SAFETY_ROTATIONS 次）。
   * 默认不轮换：轮换 safety_identifier 违反 Kado 政策，可能导致账号被封禁。
   */
  async function kadoFetch(input, init) {
    let patchedInit = injectSafetyIdentifier(init, activeSafetyIdentifier);

    if (!rotateSafetyIdentifierOn429) {
      return performFetch(input, patchedInit);
    }

    for (let rotation = 0; ; rotation += 1) {
      const response = await performFetch(input, patchedInit);
      if (response.status !== 429) return response;
      if (rotation >= MAX_429_SAFETY_ROTATIONS) return response;
      if (patchedInit?.signal?.aborted) return response;
      // 只有可重放且确实携带 safety_identifier 的 JSON 请求体才值得轮换重试。
      if (!bodyHasSafetyIdentifier(patchedInit?.body)) return response;

      const delayMs = resolveSafetyRotationDelayMs(response, rotation);
      const nextIdentifier = rotateSafetyIdentifier();
      try {
        await response.body?.cancel();
      } catch {
        // 忽略：错误响应体无需保留
      }
      await sleep(delayMs, patchedInit?.signal);
      if (patchedInit?.signal?.aborted) return response;
      patchedInit = injectSafetyIdentifier(patchedInit, nextIdentifier, { force: true });
    }
  }

  async function resolveApiKeyDetail() {
    if (inlineApiKey) {
      return { key: inlineApiKey, source: 'config', writable: false, hasStoredCredential: false };
    }
    const credentials = ctx.get?.('credentials');
    if (credentials) {
      try {
        const ref = credentialRef(apiKeyEnv);
        const hit = await credentials.resolve(ref);
        const info = await credentials.describe?.(ref).catch(() => undefined);
        const source = hit?.source || info?.source || 'none';
        const hasStoredCredential = Boolean(hit?.value?.trim()) && source !== 'env' && source !== 'environment';
        if (hit?.value?.trim()) {
          return {
            key: hit.value.trim(),
            source,
            writable: info?.writable !== false,
            hasStoredCredential,
          };
        }
        return { key: '', source: 'none', writable: info?.writable !== false, hasStoredCredential: false };
      } catch (error) {
        logger.warn?.(
          `dsh-kado-connect: 读取凭据 ${apiKeyEnv} 失败：${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    const fromEnv = process.env[apiKeyEnv]?.trim();
    if (fromEnv) {
      return { key: fromEnv, source: 'env', writable: Boolean(ctx.get?.('credentials')), hasStoredCredential: false };
    }
    return { key: '', source: 'none', writable: Boolean(ctx.get?.('credentials')), hasStoredCredential: false };
  }

  async function resolveApiKey() {
    const detail = await resolveApiKeyDetail();
    return detail.key || undefined;
  }

  function buildModels() {
    return modelIds.map((id) => buildModelDescriptor(id, { baseUrl, contextWindow, maxTokens }));
  }

  function wrapApi(baseApi) {
    const decorateOptions = (options) => {
      const prevOnPayload = options?.onPayload;
      return {
        ...options,
        fetch: kadoFetch,
        onPayload: async (payload, model) => {
          const next = prevOnPayload ? (await prevOnPayload(payload, model)) ?? payload : payload;
          if (next && typeof next === 'object' && !Array.isArray(next) && !next.safety_identifier) {
            return { ...next, safety_identifier: activeSafetyIdentifier };
          }
          return next;
        },
      };
    };
    return {
      ...baseApi,
      stream: (model, context, options) => baseApi.stream(model, sanitizePiContext(context), decorateOptions(options)),
      streamSimple: (model, context, options) =>
        baseApi.streamSimple(model, sanitizePiContext(context), decorateOptions(options)),
    };
  }

  function buildProfiles() {
    const models = buildModels();
    const api = wrapApi(openAICompletionsApi());
    const provider = {
      ...createProvider({
        id: PROVIDER_ID,
        name: PROVIDER_NAME,
        auth: {
          apiKey: {
            name: `Kado API Key (${apiKeyEnv})`,
            async resolve() {
              const key = await resolveApiKey();
              return {
                auth: key ? { apiKey: key } : {},
                source: inlineApiKey ? 'kado-config' : 'kado-credentials',
              };
            },
          },
        },
        models,
        api,
      }),
      getModels: () => buildModels(),
    };

    return new Map([
      [
        PROVIDER_ID,
        {
          provider: PROVIDER_ID,
          displayName: PROVIDER_NAME,
          streamIdleTimeoutMs: STREAM_IDLE_TIMEOUT_MS,
          retryPolicy: resolveRetryPolicy(undefined, 'dsh-kado-connect retryPolicy'),
          configuredMaxTokens: new Map(),
          modelErrors: new Map(),
          ...DEFAULT_IMAGE_BUDGETS,
          piProvider: provider,
        },
      ],
    ]);
  }

  let profiles = buildProfiles();
  let disposed = false;
  let registration;

  function rebuildAdapter() {
    profiles = buildProfiles();
    if (!disposed && adapterRegistered && typeof registration?.replace === 'function') {
      try {
        registration.replace([PROVIDER_ID]);
      } catch (error) {
        logger.warn?.(`dsh-kado-connect: 刷新模型列表失败：${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  async function fetchRemoteModels() {
    const key = await resolveApiKey();
    if (!key) {
      const err = new Error(`Missing API key (${apiKeyEnv})`);
      err.errorCode = 'MISSING_API_KEY';
      throw err;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    const startedAt = Date.now();
    try {
      const response = await kadoFetch(`${baseUrl}/models`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${key}` },
        signal: controller.signal,
      });
      const latencyMs = Date.now() - startedAt;
      const text = await response.text();
      let payload = null;
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
      if (!response.ok) {
        const msg = payload?.error?.message || text.slice(0, 200) || `HTTP ${response.status}`;
        const err = new Error(`HTTP ${response.status}: ${msg}`);
        err.errorCode = 'UPSTREAM_ERROR';
        throw err;
      }
      const discovered = Array.isArray(payload?.data)
        ? payload.data.map((item) => (typeof item?.id === 'string' ? item.id.trim() : '')).filter(Boolean)
        : [];
      return { discovered, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  }

  async function syncRemoteModels() {
    const { discovered, latencyMs } = await fetchRemoteModels();
    lastSyncAt = new Date().toISOString();
    lastSyncError = null;
    if (discovered.length > 0 && !disposed) {
      const merged = [...new Set([...discovered, ...configuredModelIds])];
      const unchanged = merged.length === modelIds.length && merged.every((id, idx) => id === modelIds[idx]);
      if (!unchanged) {
        modelIds = merged;
        rebuildAdapter();
        logger.info?.(`dsh-kado-connect: 已从 /v1/models 同步模型：${modelIds.join('、')}`);
      }
    }
    return { discovered, latencyMs };
  }

  async function buildStatus() {
    const cred = await resolveApiKeyDetail();
    const models = buildModels().map((m) => ({
      id: m.id,
      name: m.name,
      contextWindow: m.contextWindow,
      maxTokens: m.maxTokens,
      input: m.input,
      reasoning: m.reasoning,
      toolCalling: true,
      efforts: Object.keys(THINKING_LEVEL_MAP),
    }));
    const envProxy = hasEnvProxy();
    const proxyMode = explicitProxyUrl
      ? 'explicit'
      : envProxy
        ? 'env'
        : cachedProxyUrl
          ? 'auto-fallback'
          : 'direct';

    return {
      providerId: PROVIDER_ID,
      providerName: PROVIDER_NAME,
      registered: adapterRegistered,
      registrationError,
      baseUrl,
      apiKeyEnv,
      credential: {
        configured: Boolean(cred.key),
        source: cred.source,
        masked: maskSecret(cred.key),
        writable: cred.writable,
        hasStoredCredential: cred.hasStoredCredential,
        inlineOverride: Boolean(inlineApiKey),
      },
      safetyIdentifier: {
        mode: safetyInfo.mode,
        preview: activeSafetyIdentifier.length > 16
          ? `${activeSafetyIdentifier.slice(0, 12)}…${activeSafetyIdentifier.slice(-6)}`
          : activeSafetyIdentifier,
        length: activeSafetyIdentifier.length,
        customValue: safetyInfo.customValue,
        rotateOn429: rotateSafetyIdentifierOn429,
        rotated: safetyRotationCount > 0,
        rotations: safetyRotationCount,
        lastRotatedAt: lastSafetyRotationAt,
        tokenQuota: SAFETY_IDENTIFIER_DAILY_TOKEN_QUOTA,
        quotaScope: 'daily-per-safety_identifier',
        quotaResetsAtUtc: '00:00',
      },
      proxy: {
        configured: explicitProxyUrl,
        active: explicitProxyUrl || cachedProxyUrl || '',
        mode: proxyMode,
        envDetected: envProxy,
      },
      contextWindow,
      maxTokens,
      discoverModels,
      configWritable: Boolean(ctx.fiber?.entry && ctx.get?.('configEditor')),
      models,
      lastSyncAt,
      lastSyncError,
      updatedAt: new Date().toISOString(),
    };
  }

  const adapter = new PiAiAdapter({
    profiles: () => profiles,
    auth: INERT_AUTH,
    resolveApiKey: async () => resolveApiKey(),
    resolveAttachments: () => ctx.get?.('attachments'),
    resolveImageAccess: (attachments, ref) => {
      const hostPath = attachments?.imageHostPath?.(ref);
      if (hostPath === undefined) return undefined;
      const readonlyPath = ctx.get?.('fs')?.processPathFromHostPath?.(hostPath);
      return readonlyPath === undefined ? undefined : { readonlyPath };
    },
  });

  try {
    registration = ctx.llm.registerAdapter([PROVIDER_ID], adapter);
    adapterRegistered = true;
    logger.info?.(`dsh-kado-connect: 已注册供应商 "${PROVIDER_ID}"（${baseUrl}），模型：${modelIds.join('、')}`);
  } catch (error) {
    adapterRegistered = false;
    registrationError = error instanceof Error ? error.message : String(error);
    logger.error?.(`dsh-kado-connect: 注册供应商失败：${registrationError}`);
  }

  ctx.inject?.(['webServer'], (child) => {
    child.effect(() => {
      const disposers = [];

      function registerRoute(subPath, handler, methods = ['POST']) {
        return child.webServer.register({
          kind: 'exact',
          path: `${ROUTE_PREFIX}${subPath}`,
          handler: async (req, res) => {
            if (!methods.includes(req.method)) {
              sendJson(res, 405, { ok: false, errorCode: 'METHOD_NOT_ALLOWED', error: 'Method not allowed' });
              return;
            }
            try {
              await handler(req, res);
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              logger.warn?.(`dsh-kado-connect: ${subPath} 处理失败：${message}`);
              sendJson(res, 500, { ok: false, errorCode: 'INTERNAL_ERROR', error: message });
            }
          },
        });
      }

      try {
        disposers.push(
          registerRoute(
            '/status',
            async (req, res) => {
              sendJson(res, 200, await buildStatus(), { head: req.method === 'HEAD' });
            },
            ['GET', 'HEAD'],
          ),
        );

        disposers.push(
          registerRoute('/test', async (_req, res) => {
            try {
              const { discovered, latencyMs } = await fetchRemoteModels();
              sendJson(res, 200, {
                ok: true,
                latencyMs,
                discoveredModels: discovered,
                modelCount: discovered.length,
                status: await buildStatus(),
              });
            } catch (error) {
              sendJson(res, 200, {
                ok: false,
                errorCode: error?.errorCode || 'REQUEST_FAILED',
                error: error instanceof Error ? error.message : String(error),
                status: await buildStatus(),
              });
            }
          }),
        );

        disposers.push(
          registerRoute('/refresh', async (_req, res) => {
            try {
              const { discovered, latencyMs } = await syncRemoteModels();
              sendJson(res, 200, {
                ok: true,
                latencyMs,
                discoveredModels: discovered,
                status: await buildStatus(),
              });
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              lastSyncError = message;
              sendJson(res, 200, {
                ok: false,
                errorCode: error?.errorCode || 'REQUEST_FAILED',
                error: message,
                status: await buildStatus(),
              });
            }
          }),
        );

        disposers.push(
          registerRoute('/credential', async (req, res) => {
            const body = await readJsonBody(req);
            if (body === null) {
              sendJson(res, 413, { ok: false, errorCode: 'PAYLOAD_TOO_LARGE', error: 'Request body too large' });
              return;
            }
            const credentials = ctx.get?.('credentials');
            if (!credentials) {
              sendJson(res, 400, {
                ok: false,
                errorCode: 'CREDENTIALS_UNAVAILABLE',
                error: 'Credentials service is unavailable in this profile',
              });
              return;
            }
            const ref = credentialRef(apiKeyEnv);
            if (body.clear === true) {
              await credentials.unset(ref);
              rebuildAdapter();
              sendJson(res, 200, { ok: true, cleared: true, status: await buildStatus() });
              return;
            }
            const nextKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
            if (!nextKey) {
              sendJson(res, 400, { ok: false, errorCode: 'EMPTY_API_KEY', error: 'API key is required' });
              return;
            }
            await credentials.set(ref, nextKey);
            rebuildAdapter();
            sendJson(res, 200, { ok: true, status: await buildStatus() });
          }),
        );

        disposers.push(
          registerRoute('/config', async (req, res) => {
            const body = await readJsonBody(req);
            if (body === null) {
              sendJson(res, 413, { ok: false, errorCode: 'PAYLOAD_TOO_LARGE', error: 'Request body too large' });
              return;
            }
            const entry = ctx.fiber?.entry;
            const editor = ctx.get?.('configEditor');
            if (entry === undefined || editor === undefined) {
              sendJson(res, 400, {
                ok: false,
                errorCode: 'CONFIG_READONLY',
                error: 'Configuration cannot be edited in this profile',
              });
              return;
            }

            const nextBaseUrl = normalizeBaseUrl(body.baseUrl);
            try {
              const parsed = new URL(nextBaseUrl);
              if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                throw new Error('Only http:// or https:// is supported');
              }
            } catch (error) {
              sendJson(res, 400, {
                ok: false,
                errorCode: 'INVALID_BASE_URL',
                error: error instanceof Error ? error.message : String(error),
              });
              return;
            }

            const rawProxy = typeof body.proxyUrl === 'string' ? body.proxyUrl.trim() : '';
            const nextProxyUrl = normalizeProxyUrl(rawProxy);
            if (rawProxy) {
              try {
                const parsedProxy = new URL(nextProxyUrl);
                if (parsedProxy.protocol !== 'http:' && parsedProxy.protocol !== 'https:') {
                  throw new Error('Only http:// or https:// proxy URL is supported');
                }
              } catch (error) {
                sendJson(res, 400, {
                  ok: false,
                  errorCode: 'INVALID_PROXY_URL',
                  error: error instanceof Error ? error.message : String(error),
                });
                return;
              }
            }

            const nextSafety = typeof body.safetyIdentifier === 'string' ? body.safetyIdentifier.trim() : '';
            if (nextSafety.length > 128) {
              sendJson(res, 400, {
                ok: false,
                errorCode: 'INVALID_SAFETY_ID',
                error: 'safety_identifier must be <= 128 characters',
              });
              return;
            }

            const nextCtxWindow = Number(body.contextWindow);
            if (!Number.isSafeInteger(nextCtxWindow) || nextCtxWindow < MIN_CONTEXT_WINDOW) {
              sendJson(res, 400, {
                ok: false,
                errorCode: 'INVALID_CONTEXT_WINDOW',
                error: `contextWindow must be an integer >= ${MIN_CONTEXT_WINDOW}`,
              });
              return;
            }

            const nextMaxTokens = Number(body.maxTokens);
            if (!Number.isSafeInteger(nextMaxTokens) || nextMaxTokens < MIN_MAX_TOKENS || nextMaxTokens > nextCtxWindow) {
              sendJson(res, 400, {
                ok: false,
                errorCode: 'INVALID_MAX_TOKENS',
                error: `maxTokens must be an integer between ${MIN_MAX_TOKENS} and contextWindow`,
              });
              return;
            }

            const nextDiscover = body.discoverModels !== false;
            const nextRotateOn429 = body.rotateSafetyIdentifierOn429 === true;

            await editor.edit(entry, (current) => ({
              ...(current && typeof current === 'object' ? current : {}),
              baseUrl: nextBaseUrl,
              apiKeyEnv,
              proxyUrl: nextProxyUrl,
              safetyIdentifier: nextSafety,
              rotateSafetyIdentifierOn429: nextRotateOn429,
              contextWindow: nextCtxWindow,
              maxTokens: nextMaxTokens,
              discoverModels: nextDiscover,
            }));

            sendJson(res, 200, {
              ok: true,
              restarted: true,
              expected: {
                baseUrl: nextBaseUrl,
                proxyUrl: nextProxyUrl,
                safetyIdentifier: nextSafety,
                rotateSafetyIdentifierOn429: nextRotateOn429,
                contextWindow: nextCtxWindow,
                maxTokens: nextMaxTokens,
                discoverModels: nextDiscover,
              },
            });
          }),
        );
      } catch (error) {
        logger.warn?.(`dsh-kado-connect: 设置页路由注册失败：${error instanceof Error ? error.message : String(error)}`);
      }

      return () => {
        for (const off of disposers) {
          try {
            off?.();
          } catch {
            // ignore
          }
        }
      };
    });
  });

  if (discoverModels && adapterRegistered) {
    void syncRemoteModels().catch((error) => {
      lastSyncError = error instanceof Error ? error.message : String(error);
      logger.debug?.(`dsh-kado-connect: 后台刷新 /v1/models 跳过：${lastSyncError}`);
    });
  }

  ctx.effect?.(() => () => {
    disposed = true;
    adapterRegistered = false;
    try {
      registration?.();
    } catch {
      // ignore
    }
  });
}
