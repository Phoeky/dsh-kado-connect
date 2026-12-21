<div align="center">

# dsh-kado-connect

**将 Kado（api.kado.so）OpenAI 兼容模型接入 DeepSeek Harness**

[![npm version](https://img.shields.io/npm/v/dsh-kado-connect?color=blue)](https://www.npmjs.com/package/dsh-kado-connect)
[![npm downloads](https://img.shields.io/npm/dm/dsh-kado-connect)](https://www.npmjs.com/package/dsh-kado-connect)
[![license](https://img.shields.io/npm/l/dsh-kado-connect)](./LICENSE)

</div>

> 注册独立模型供应商路由 `kado`，内置 **设置 → Kado** 管理页：密钥管理、连通性测试、模型目录同步、代理配置，以及稳定的 `safety_identifier` 注入。

## 目录

- [安装](#安装)
- [快速开始](#快速开始)
- [功能特性](#功能特性)
- [配置项](#配置项)
- [限流与 429 处理](#限流与-429-处理)
- [已知限制](#已知限制)
- [代理与网络](#代理与网络)
- [故障排查](#故障排查)
- [开发](#开发)
- [License](#license)

## 安装

此版本面向 DeepSeek Harness **0.3.0 及以上正式版**，也支持 `0.3.0-rc.1` 及同一版本的后续候选版。仍在使用 DSH 0.2.x 的用户请保留插件 `1.1.1`。

在 DeepSeek Harness 的 **插件管理** 页面搜索并安装：

```text
dsh-kado-connect
```

启用后刷新界面即可在 **设置 → Kado** 中配置；插件升级后重新加载插件即可生效。

## 快速开始

1. 打开 **设置 → Kado**
2. 填入 Kado API Key（保存至 DSH 凭据存储 `KADO_API_KEY`）
3. 点击 **测试连接** 验证连通性
4. 在模型选择器中选择 `kado` 分组下的模型

## 功能特性

| 特性 | 说明 |
| --- | --- |
| **专属设置页** | 状态概览、测试连接与延迟、刷新模型目录、密钥管理 |
| **独立供应商路由** | `kado`，默认模型 `kado` / `kado-overflow`，后台同步 `/v1/models` |
| **safety_identifier** | 自动注入稳定、非 PII 的 SHA-256 标识符（64 位十六进制） |
| **429 处理** | 保持 `safety_identifier` 稳定，默认不轮换；遇到 429 时等待额度重置 |
| **凭据安全** | 通过 DSH 凭据存储管理，不写入源码或配置文件 |
| **协议支持** | 流式输出、`reasoning_content`、`reasoning_effort` 7 档、工具调用 |
| **代理支持** | 直连 / 环境变量 / 显式 `proxyUrl` / Windows 自动探测 |

## 配置项

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `baseUrl` | `https://api.kado.so/v1` | API 根地址 |
| `apiKeyEnv` | `KADO_API_KEY` | DSH 凭据存储中的密钥引用名 |
| `apiKey` | `""` | 可直接覆盖的 API Key（优先于凭据存储） |
| `safetyIdentifier` | `""` | 固定标识符；留空自动生成 |
| `rotateSafetyIdentifierOn429` | `false` | 429 时自动轮换并重试（默认关闭；违反 Kado 政策，可能导致账号被封禁） |
| `proxyUrl` | `""` | 代理地址；留空自动检测 |
| `models` | `["kado", "kado-overflow"]` | 默认模型列表 |
| `discoverModels` | `true` | 启动后同步 `/v1/models` |
| `contextWindow` | `1048576` | 上下文窗口（实测 1M） |
| `maxTokens` | `16384` | 单次最大输出（实测上限 16,384） |

## 限流与 429 处理

实测 Kado 的限流是**按 `safety_identifier` 维度独立累计的每日公平使用额度**：

| 项目 | 实测结果 |
| --- | --- |
| 额度 | 约 **2,000,000 计费 token / 标识符 / 天**（不含 prompt 缓存命中） |
| 重置 | 每日 **UTC 00:00** |
| 触发 | `HTTP 429`，`rate_limit_exceeded` |
| 触发后 | 等待每日 **UTC 00:00** 额度重置 |

> **注意**：轮换 `safety_identifier` 以绕过限流违反 [Kado 政策](https://kado.so/docs/authentication/api-keys#identifying-end-users-safety_identifier)，可能导致账号或工作区被封禁，因此 `rotateSafetyIdentifierOn429` 默认已关闭。请保持 `safety_identifier` 稳定，并在遇到 429 时等待额度重置。

## 已知限制

| 项目 | 限制 |
| --- | --- |
| 输入模态 | 纯文本，不支持图片附件 |
| 请求体 | 2 MiB（`2,097,152` 字节），超出返回 HTTP 413 |
| 单次输出 | 16,384 token；`max_tokens` 设更大也会被截断 |
| 非流式长输出 | 约 60 秒后可能被 Cloudflare 502 截断，建议使用流式 |

## 代理与网络

- 直连失败时自动读取 Windows 系统代理（`ProxyServer`）
- 支持 `HTTPS_PROXY` / `HTTP_PROXY` 环境变量
- 可在设置页或 `proxyUrl` 中显式指定代理
- 代理隧道使用 Node 标准库实现，零外部运行时依赖

## 故障排查

| 现象 | 处理 |
| --- | --- |
| 未配置密钥 | 在设置页保存 Key，或设置环境变量 `KADO_API_KEY` |
| 连接测试失败 | 检查网络/代理；直连受阻时填写代理地址 |
| 持续 429 | 当日公平使用额度已用尽，等待 UTC 00:00 重置；请勿轮换 `safety_identifier`（违反 Kado 政策，可能导致封禁） |
| 413 请求体过大 | 减少上下文长度或附件 |

## 开发

```bash
git clone https://github.com/Phoeky/dsh-kado-connect.git
cd dsh-kado-connect
```

将本目录链接到 DSH profile 的 `node_modules/dsh-kado-connect` 即可热调试，修改 `lib/` 后重新加载插件生效。

## License

[MITNC-1.0](./LICENSE)
