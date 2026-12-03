window.__ModuleLoader__.load({
  id: 'dsh-kado-connect',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const SECTION_ID = 'kado-connect';
    const LOCALE_NS = 'dsh-kado-connect';
    const ROUTE_PREFIX = '/plugins/dsh-kado-connect';
    const DEFAULT_CONTEXT_WINDOW = 1_048_576;
    const DEFAULT_MAX_TOKENS = 32_768;
    const MIN_CONTEXT_WINDOW = 1024;
    const MIN_MAX_TOKENS = 256;

    const ZH_DICT = {
      navLabel: 'Kado',
      title: 'Kado 模型供应商',
      subtitle: 'OpenAI 兼容接口接入 · 自动注入稳定的非 PII safety_identifier',
      testBtn: '测试连接',
      testingBtn: '测试中…',
      refreshBtn: '刷新模型',
      refreshingBtn: '刷新中…',
      statusReady: '已就绪',
      statusMissingKey: '未配置密钥',
      statusError: '注册异常',
      badgeModels: '个模型',
      proxyDirect: '直连',
      proxyEnv: '环境变量代理',
      proxyExplicit: '指定代理',
      proxyFallback: '自动代理',
      loading: '正在读取 Kado 插件状态…',
      retryLoad: '重试读取',
      credTitle: 'API 密钥与身份标识',
      credStatusLabel: '当前状态',
      credConfigured: '已配置',
      credUnconfigured: '未配置',
      credSourceCredentials: 'DSH 凭据存储',
      credSourceEnv: '环境变量',
      credSourceConfig: '插件配置覆写',
      credInputLabel: '更新 API Key',
      credInputPlaceholder: '粘贴 kado_live_... 密钥，保存至 DSH 凭据存储',
      credSaveBtn: '保存密钥',
      credSavingBtn: '保存中…',
      credClearBtn: '清除已存密钥',
      credConfirmClearBtn: '确认清除',
      credCancelClearBtn: '取消',
      credClearingBtn: '清除中…',
      credShow: '显示',
      credHide: '隐藏',
      credInlineHint: '当前插件配置中设置了明文 apiKey 覆写，优先于凭据存储生效。',
      credReadonlyHint: '当前 profile 未挂载可写凭据存储，请通过环境变量设置 API Key。',
      safetyLabel: '当前 safety_identifier',
      safetyAutoTag: '自动稳定 SHA-256',
      safetyCustomTag: '自定义覆盖',
      safetyRotatedTag: '已因 429 轮换',
      safetyRotationInfoPrefix: '已因 HTTP 429 自动重新生成 ',
      safetyRotationInfoSuffix: ' 次 safety_identifier',
      safetyRotationLastPrefix: '最近轮换：',
      safetyHelp: 'Kado 商业 API Key 要求每次请求携带稳定、非 PII 的 safety_identifier（≤128 字符）；遇到 429 时插件会自动换用新的标识符重试。',
      safetyQuotaHint: '实测每日约 2,000,000 计费 token（不含缓存命中）的公平使用额度按 safety_identifier 累计；用尽后同一标识符当日 429（UTC 00:00 重置），换新标识符可立即恢复。',
      connTitle: '连接与推理参数',
      dirtyHint: '当前表单有未保存修改；顶部的「测试连接」和「刷新模型」将基于已保存配置执行。',
      baseUrlLabel: 'API 地址',
      baseUrlPlaceholder: 'https://api.kado.so/v1',
      proxyUrlLabel: '代理地址（可选）',
      proxyUrlPlaceholder: '留空自动检测；例如 http://127.0.0.1:7897',
      proxyActiveHint: '当前生效代理：',
      safetyInputLabel: '自定义 safety_identifier（可选）',
      safetyInputPlaceholder: '留空则自动使用本机匿名 ID 的稳定 SHA-256 哈希',
      contextWindowLabel: '上下文窗口',
      maxTokensLabel: '最大输出 Token',
      contextHint: '实测 kado / kado-overflow 模型上限均为 1,048,576（1M）；注意网关单次 HTTP 请求体上限为 2 MiB。',
      discoverLabel: '启动时自动同步模型目录',
      discoverDesc: '插件激活后后台请求 /v1/models 合并新上线模型',
      rotateOn429Label: '遇到 429 自动重新生成 safety_identifier',
      rotateOn429Desc: '上游限流（HTTP 429）时换用新的标识符并重试当前请求，最多 2 次',
      saveConfigBtn: '保存配置',
      savingConfigBtn: '保存中…',
      resetConfigBtn: '还原修改',
      configReadonlyHint: '当前 profile 暂不支持在线保存插件配置，请在 cordis.patch.yml 中调整。',
      modelsTitle: '已注册模型',
      modelsEmpty: '暂无已注册模型，请先配置 API Key 后点击「刷新模型」。',
      lastSyncErrorPrefix: '最近一次后台同步失败：',
      capTextOnly: '纯文本',
      capMultimodal: '文本 + 图片',
      capReasoningSuffix: '档思考',
      capTools: '工具调用',
      capCtxPrefix: '上下文',
      capOutPrefix: '输出',
      testSuccessPrefix: '连接成功',
      testLatencyUnit: 'ms',
      testModelsPrefix: '发现模型：',
      testFailedFallback: '连接测试失败，请检查网络、代理或 API Key。',
      refreshSuccess: '模型目录已刷新并同步至 DSH 模型选择器。',
      refreshFailedFallback: '刷新模型目录失败，请稍后重试。',
      credSaved: 'API Key 已安全保存至 DSH 凭据存储。',
      credCleared: '已清除 DSH 凭据存储中的 Kado API Key。',
      configSaved: '配置已保存并生效。',
      configSavedPending: '配置已写入，插件仍在热重载中，请稍后刷新查看最新状态。',
      lastSyncLabel: '最近同步：',
      updatedLabel: '状态更新于：',
      errEmptyKey: '请先输入 API Key。',
      errInvalidContextWindow: '上下文窗口必须为不小于 1024 的整数。',
      errInvalidMaxTokens: '最大输出 Token 必须为 256 至上下文窗口之间的整数。',
      errInvalidBaseUrl: 'API 地址格式无效，仅支持 http:// 或 https://。',
      errInvalidProxyUrl: '代理地址格式无效，仅支持 http:// 或 https://。',
      errInvalidSafetyId: 'safety_identifier 长度不能超过 128 个字符。',
      errMissingApiKey: '尚未配置 API Key，请先在上方保存密钥。',
      errCredentialsUnavailable: '当前 profile 未挂载凭据存储服务，无法在线保存密钥。',
      errConfigReadonly: '当前 profile 不支持在线保存插件配置。',
      errPayloadTooLarge: '请求体过大，请精简输入后重试。',
      errLoadFailed: '无法读取插件状态：',
    };

    const EN_DICT = {
      navLabel: 'Kado',
      title: 'Kado provider',
      subtitle: 'OpenAI-compatible endpoint with automatic stable non-PII safety_identifier injection',
      testBtn: 'Test connection',
      testingBtn: 'Testing…',
      refreshBtn: 'Refresh models',
      refreshingBtn: 'Refreshing…',
      statusReady: 'Ready',
      statusMissingKey: 'Key required',
      statusError: 'Error',
      badgeModels: 'models',
      proxyDirect: 'Direct',
      proxyEnv: 'Env proxy',
      proxyExplicit: 'Custom proxy',
      proxyFallback: 'Auto proxy',
      loading: 'Loading Kado provider status…',
      retryLoad: 'Retry',
      credTitle: 'API key & safety identifier',
      credStatusLabel: 'Credential status',
      credConfigured: 'Configured',
      credUnconfigured: 'Not configured',
      credSourceCredentials: 'DSH credentials',
      credSourceEnv: 'Environment',
      credSourceConfig: 'Config override',
      credInputLabel: 'Update API key',
      credInputPlaceholder: 'Paste kado_live_... key to store in DSH credentials',
      credSaveBtn: 'Save key',
      credSavingBtn: 'Saving…',
      credClearBtn: 'Clear stored key',
      credConfirmClearBtn: 'Confirm clear',
      credCancelClearBtn: 'Cancel',
      credClearingBtn: 'Clearing…',
      credShow: 'Show',
      credHide: 'Hide',
      credInlineHint: 'An inline apiKey is configured in plugin settings and takes precedence over stored credentials.',
      credReadonlyHint: 'Writable credential storage is unavailable in this profile; configure the API key via environment variable.',
      safetyLabel: 'Active safety_identifier',
      safetyAutoTag: 'Auto stable SHA-256',
      safetyCustomTag: 'Custom override',
      safetyRotatedTag: 'Rotated on 429',
      safetyRotationInfoPrefix: 'Regenerated safety_identifier ',
      safetyRotationInfoSuffix: ' time(s) after HTTP 429',
      safetyRotationLastPrefix: 'Last rotated: ',
      safetyHelp: 'Kado commercial keys require a stable, non-PII safety_identifier (<=128 chars); the plugin rotates it automatically and retries on HTTP 429.',
      safetyQuotaHint: 'Measured: a daily fair-use quota of about 2,000,000 billed tokens (cache hits excluded) is tracked per safety_identifier; once exhausted that identifier gets 429 until 00:00 UTC, while a new identifier works immediately.',
      connTitle: 'Connection & model defaults',
      dirtyHint: 'You have unsaved changes; Test connection and Refresh models use the currently saved settings.',
      baseUrlLabel: 'API base URL',
      baseUrlPlaceholder: 'https://api.kado.so/v1',
      proxyUrlLabel: 'Proxy URL (optional)',
      proxyUrlPlaceholder: 'Leave empty for auto detection, e.g. http://127.0.0.1:7897',
      proxyActiveHint: 'Active proxy: ',
      safetyInputLabel: 'Custom safety_identifier (optional)',
      safetyInputPlaceholder: 'Leave empty to derive a stable SHA-256 hash automatically',
      contextWindowLabel: 'Context window',
      maxTokensLabel: 'Max output tokens',
      contextHint: 'Verified model context length is 1,048,576 (1M) for both kado and kado-overflow; gateway request body limit is 2 MiB.',
      discoverLabel: 'Auto-discover models on startup',
      discoverDesc: 'Query /v1/models in the background after activation to merge new models',
      rotateOn429Label: 'Regenerate safety_identifier on HTTP 429',
      rotateOn429Desc: 'Rotate the identifier and retry the current request on upstream rate limiting (max 2 retries)',
      saveConfigBtn: 'Save settings',
      savingConfigBtn: 'Saving…',
      resetConfigBtn: 'Reset',
      configReadonlyHint: 'This profile does not support editing plugin configuration from the UI.',
      modelsTitle: 'Registered models',
      modelsEmpty: 'No models registered yet. Configure an API key and click Refresh models.',
      lastSyncErrorPrefix: 'Last background sync failed: ',
      capTextOnly: 'Text only',
      capMultimodal: 'Text + Image',
      capReasoningSuffix: ' reasoning levels',
      capTools: 'Tools',
      capCtxPrefix: 'Context',
      capOutPrefix: 'Max output',
      testSuccessPrefix: 'Connected',
      testLatencyUnit: 'ms',
      testModelsPrefix: 'Discovered: ',
      testFailedFallback: 'Connection test failed. Check network, proxy, or API key.',
      refreshSuccess: 'Model catalog refreshed and synced to DSH.',
      refreshFailedFallback: 'Failed to refresh model catalog.',
      credSaved: 'API key saved to DSH credentials.',
      credCleared: 'Stored Kado API key cleared.',
      configSaved: 'Settings saved and applied.',
      configSavedPending: 'Settings saved, but the plugin is still reloading. Refresh shortly to verify.',
      lastSyncLabel: 'Last sync: ',
      updatedLabel: 'Updated: ',
      errEmptyKey: 'Please enter an API key first.',
      errInvalidContextWindow: 'Context window must be an integer >= 1024.',
      errInvalidMaxTokens: 'Max output tokens must be an integer between 256 and the context window.',
      errInvalidBaseUrl: 'Invalid API base URL. Only http:// and https:// are supported.',
      errInvalidProxyUrl: 'Invalid proxy URL. Only http:// and https:// are supported.',
      errInvalidSafetyId: 'safety_identifier must be at most 128 characters.',
      errMissingApiKey: 'API key is not configured yet. Save one above first.',
      errCredentialsUnavailable: 'Credentials service is unavailable in this profile.',
      errConfigReadonly: 'Configuration cannot be edited in this profile.',
      errPayloadTooLarge: 'Request payload is too large.',
      errLoadFailed: 'Failed to load provider status: ',
    };

    const ERROR_CODE_KEY = {
      MISSING_API_KEY: 'errMissingApiKey',
      EMPTY_API_KEY: 'errEmptyKey',
      CREDENTIALS_UNAVAILABLE: 'errCredentialsUnavailable',
      CONFIG_READONLY: 'errConfigReadonly',
      INVALID_BASE_URL: 'errInvalidBaseUrl',
      INVALID_PROXY_URL: 'errInvalidProxyUrl',
      INVALID_SAFETY_ID: 'errInvalidSafetyId',
      INVALID_CONTEXT_WINDOW: 'errInvalidContextWindow',
      INVALID_MAX_TOKENS: 'errInvalidMaxTokens',
      PAYLOAD_TOO_LARGE: 'errPayloadTooLarge',
    };

    const CSS = `
      .dsh-kado-root {
        display: flex;
        flex-direction: column;
        gap: 16px;
        width: 100%;
        max-width: 720px;
        padding: 2px 0 16px;
        box-sizing: border-box;
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 1.5;
      }
      .dsh-kado-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .dsh-kado-title-block {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        flex: 1 1 260px;
      }
      .dsh-kado-title {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        color: var(--dsw-alias-label-primary);
      }
      .dsh-kado-subtitle {
        margin: 0;
        font-size: 12px;
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-kado-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dsh-kado-badges {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 4px;
      }
      .dsh-kado-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 500;
        line-height: 18px;
        background: var(--dsw-alias-bg-layer-2);
        border: 1px solid var(--dsw-alias-border-l1);
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-kado-badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        flex: 0 0 auto;
        background: var(--dsw-alias-state-idle-primary);
      }
      .dsh-kado-badge-ok {
        color: var(--dsw-alias-state-success-primary);
        border-color: var(--dsw-alias-border-l1);
      }
      .dsh-kado-badge-ok .dsh-kado-badge-dot {
        background: var(--dsw-alias-state-success-primary);
      }
      .dsh-kado-badge-warn {
        color: var(--dsw-alias-state-warn-primary);
      }
      .dsh-kado-badge-warn .dsh-kado-badge-dot {
        background: var(--dsw-alias-state-warn-primary);
      }
      .dsh-kado-badge-err {
        color: var(--dsw-alias-state-error-primary);
      }
      .dsh-kado-badge-err .dsh-kado-badge-dot {
        background: var(--dsw-alias-state-error-primary);
      }
      .dsh-kado-card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 14px 16px;
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
        border: 1px solid var(--dsw-alias-border-l1);
      }
      .dsh-kado-card-title {
        margin: 0;
        font-size: 13px;
        font-weight: 600;
        color: var(--dsw-alias-label-primary);
      }
      .dsh-kado-banner {
        padding: 9px 12px;
        border-radius: 8px;
        font-size: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        word-break: break-word;
      }
      .dsh-kado-banner-ok {
        border-color: var(--dsw-alias-state-success-primary);
        color: var(--dsw-alias-state-success-primary);
      }
      .dsh-kado-banner-err {
        border-color: var(--dsw-alias-state-error-primary);
        color: var(--dsw-alias-state-error-primary);
      }
      .dsh-kado-banner-warn {
        border-color: var(--dsw-alias-state-warn-primary);
        color: var(--dsw-alias-state-warn-primary);
      }
      .dsh-kado-kv {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 8px 10px;
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
        border: 1px solid var(--dsw-alias-border-l1);
      }
      .dsh-kado-kv-label {
        font-size: 12px;
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-kado-kv-val {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 12px;
        color: var(--dsw-alias-label-primary);
      }
      .dsh-kado-mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
      }
      .dsh-kado-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
      }
      .dsh-kado-label {
        font-size: 12px;
        font-weight: 500;
        color: var(--dsw-alias-label-primary);
      }
      .dsh-kado-hint {
        font-size: 11.5px;
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-kado-grid-2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .dsh-kado-grid-2 {
          grid-template-columns: 1fr;
        }
      }
      .dsh-kado-input-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dsh-kado-input {
        display: block;
        width: 100%;
        min-width: 0;
        height: 32px;
        flex: 0 0 auto;
        padding: 0 10px;
        border-radius: 7px;
        border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
        font-size: 12.5px;
        font-family: inherit;
        box-sizing: border-box;
        outline: none;
      }
      .dsh-kado-input-row .dsh-kado-input {
        width: auto;
        flex: 1 1 200px;
      }
      .dsh-kado-input:focus {
        border-color: var(--dsw-alias-border-selected);
      }
      .dsh-kado-input:focus-visible {
        border-color: var(--dsw-alias-brand-primary);
        box-shadow: 0 0 0 1px var(--dsw-alias-border-selected);
      }
      .dsh-kado-input:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .dsh-kado-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 32px;
        padding: 0 12px;
        border-radius: 7px;
        border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        white-space: nowrap;
      }
      .dsh-kado-btn:hover:not(:disabled) {
        border-color: var(--dsw-alias-brand-primary);
      }
      .dsh-kado-btn:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 1px;
      }
      .dsh-kado-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .dsh-kado-btn-primary {
        background: var(--dsw-alias-button-primary-fill);
        border-color: var(--dsw-alias-button-primary-fill);
        color: var(--dsw-alias-label-primary-foreground);
      }
      .dsh-kado-btn-primary:hover:not(:disabled) {
        background: var(--dsw-alias-button-primary-hover);
        border-color: var(--dsw-alias-button-primary-hover);
      }
      .dsh-kado-btn-danger {
        color: var(--dsw-alias-state-error-primary);
        border-color: var(--dsw-alias-state-error-primary);
      }
      .dsh-kado-switch-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-top: 2px;
      }
      .dsh-kado-switch {
        position: relative;
        width: 36px;
        height: 20px;
        border-radius: 999px;
        border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-2);
        padding: 0;
        cursor: pointer;
        flex: 0 0 auto;
        transition: background 120ms ease, border-color 120ms ease;
      }
      .dsh-kado-switch[aria-checked="true"] {
        background: var(--dsw-alias-brand-primary);
        border-color: var(--dsw-alias-brand-primary);
      }
      .dsh-kado-switch:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .dsh-kado-switch:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .dsh-kado-switch-thumb {
        position: absolute;
        top: 2px;
        left: 2px;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--dsw-alias-label-primary);
        transition: transform 120ms ease, background 120ms ease;
      }
      .dsh-kado-switch[aria-checked="true"] .dsh-kado-switch-thumb {
        transform: translateX(16px);
        background: var(--dsw-alias-label-primary-foreground);
      }
      .dsh-kado-model-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .dsh-kado-model-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 9px 12px;
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
        border: 1px solid var(--dsw-alias-border-l1);
      }
      .dsh-kado-model-main {
        display: flex;
        align-items: baseline;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dsh-kado-model-name {
        font-weight: 600;
        color: var(--dsw-alias-label-primary);
      }
      .dsh-kado-model-id {
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-kado-model-meta {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .dsh-kado-tag {
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 11px;
        background: var(--dsw-alias-bg-layer-1);
        border: 1px solid var(--dsw-alias-border-l1);
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-kado-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        font-size: 11.5px;
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-kado-row-end {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        flex-wrap: wrap;
      }
    `;

    function formatTokens(n) {
      if (typeof n !== 'number' || !Number.isFinite(n)) return '-';
      if (n >= 1_048_576 && n % 1_048_576 === 0) return `${n / 1_048_576}M`;
      if (n >= 1_000_000 && n % 1_000_000 === 0) return `${n / 1_000_000}M`;
      if (n >= 1024 && n % 1024 === 0) return `${n / 1024}K`;
      if (n >= 1000) return `${Math.round(n / 1000)}K`;
      return String(n);
    }

    function statusMatchesExpected(status, expected) {
      if (!status || !expected) return false;
      return (
        status.baseUrl === expected.baseUrl &&
        (status.proxy?.configured || '') === (expected.proxyUrl || '') &&
        (status.safetyIdentifier?.customValue || '') === (expected.safetyIdentifier || '') &&
        status.contextWindow === expected.contextWindow &&
        status.maxTokens === expected.maxTokens &&
        (status.discoverModels !== false) === Boolean(expected.discoverModels) &&
        (status.safetyIdentifier?.rotateOn429 !== false) === (expected.rotateSafetyIdentifierOn429 !== false)
      );
    }

    function KadoNavIcon(props) {
      const size = typeof props?.size === 'number' && props.size > 0 ? props.size : 16;
      return h(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          width: size,
          height: size,
          viewBox: '0 0 36 36',
          'aria-hidden': true,
          style: { display: 'block', flex: '0 0 auto' },
        },
        h('rect', { x: 8, y: 7, width: 4.5, height: 22, rx: 2.25, fill: 'currentColor' }),
        h('path', {
          d: 'M15 18 L24.8 8.6 A2.2 2.2 0 0 1 27.8 11.7 L20.7 18 L27.8 24.3 A2.2 2.2 0 0 1 24.8 27.4 Z',
          fill: 'currentColor',
          opacity: props?.active ? 1 : 0.85,
        }),
      );
    }

    function createTranslate(ctx) {
      const locale = ctx.get?.('locale');
      if (locale && typeof locale.bind === 'function') {
        const bound = locale.bind(LOCALE_NS);
        return (key) => {
          try {
            const val = bound(key);
            if (typeof val === 'string' && val && val !== key) return val;
          } catch {
            // fallback below
          }
          const active = locale.getLocale?.()?.active || locale.getLocale?.()?.locale || '';
          return String(active).toLowerCase().startsWith('en') ? EN_DICT[key] || key : ZH_DICT[key] || key;
        };
      }
      return (key) => ZH_DICT[key] || key;
    }

    function apply(ctx) {
      const locale = ctx.get?.('locale');

      function KadoSettingsPage() {
        const [, setLocaleTick] = React.useState(0);
        React.useEffect(() => {
          if (!locale || typeof locale.subscribe !== 'function') return undefined;
          return locale.subscribe(() => setLocaleTick((v) => v + 1));
        }, []);

        const t = createTranslate(ctx);

        const mountedRef = React.useRef(true);
        const controllersRef = React.useRef(new Set());
        React.useEffect(() => {
          mountedRef.current = true;
          return () => {
            mountedRef.current = false;
            for (const ctrl of controllersRef.current) {
              try {
                ctrl.abort();
              } catch {
                // ignore
              }
            }
            controllersRef.current.clear();
          };
        }, []);

        const requestJson = React.useCallback(async (subPath, options = {}, timeoutMs = 20_000) => {
          const controller = new AbortController();
          controllersRef.current.add(controller);
          const timer = setTimeout(() => controller.abort(), timeoutMs);
          try {
            const res = await fetch(`${ROUTE_PREFIX}${subPath}`, {
              cache: 'no-store',
              ...options,
              headers: {
                accept: 'application/json',
                ...(options.body ? { 'content-type': 'application/json' } : {}),
                ...(options.headers || {}),
              },
              signal: controller.signal,
            });
            const text = await res.text();
            let data = null;
            try {
              data = text ? JSON.parse(text) : {};
            } catch {
              data = { ok: false, error: text || `HTTP ${res.status}` };
            }
            if (!res.ok) {
              const err = new Error(data?.error || `HTTP ${res.status}`);
              if (data?.errorCode) err.errorCode = data.errorCode;
              throw err;
            }
            return data;
          } finally {
            clearTimeout(timer);
            controllersRef.current.delete(controller);
          }
        }, []);

        const formatServerError = (errorOrResult, fallbackKey) => {
          const code = errorOrResult?.errorCode;
          if (code && ERROR_CODE_KEY[code]) {
            return t(ERROR_CODE_KEY[code]);
          }
          const msg =
            errorOrResult instanceof Error
              ? errorOrResult.message
              : typeof errorOrResult?.error === 'string' && errorOrResult.error
                ? errorOrResult.error
                : '';
          return msg || (fallbackKey ? t(fallbackKey) : '');
        };

        const [status, setStatus] = React.useState(null);
        const [loading, setLoading] = React.useState(true);
        const [loadErrorRaw, setLoadErrorRaw] = React.useState('');
        const [notice, setNotice] = React.useState(null);

        const [testing, setTesting] = React.useState(false);
        const [refreshing, setRefreshing] = React.useState(false);

        const [apiKeyDraft, setApiKeyDraft] = React.useState('');
        const [showApiKey, setShowApiKey] = React.useState(false);
        const [savingKey, setSavingKey] = React.useState(false);
        const [confirmingClear, setConfirmingClear] = React.useState(false);
        const [clearingKey, setClearingKey] = React.useState(false);

        const [baseUrlDraft, setBaseUrlDraft] = React.useState('');
        const [proxyUrlDraft, setProxyUrlDraft] = React.useState('');
        const [safetyDraft, setSafetyDraft] = React.useState('');
        const [contextWindowDraft, setContextWindowDraft] = React.useState(String(DEFAULT_CONTEXT_WINDOW));
        const [maxTokensDraft, setMaxTokensDraft] = React.useState(String(DEFAULT_MAX_TOKENS));
        const [discoverDraft, setDiscoverDraft] = React.useState(true);
        const [rotateOn429Draft, setRotateOn429Draft] = React.useState(true);
        const [savingConfig, setSavingConfig] = React.useState(false);

        const syncFormFromStatus = React.useCallback((next) => {
          if (!next) return;
          setBaseUrlDraft(next.baseUrl || 'https://api.kado.so/v1');
          setProxyUrlDraft(next.proxy?.configured || '');
          setSafetyDraft(next.safetyIdentifier?.customValue || '');
          setContextWindowDraft(String(next.contextWindow ?? DEFAULT_CONTEXT_WINDOW));
          setMaxTokensDraft(String(next.maxTokens ?? DEFAULT_MAX_TOKENS));
          setDiscoverDraft(next.discoverModels !== false);
          setRotateOn429Draft(next.safetyIdentifier?.rotateOn429 !== false);
        }, []);

        const fetchStatus = React.useCallback(
          async (opts = { syncForm: false }) => {
            if (mountedRef.current) {
              setLoading(true);
              setLoadErrorRaw('');
            }
            try {
              const data = await requestJson('/status', { method: 'GET' }, 10_000);
              if (!mountedRef.current) return null;
              setStatus(data);
              if (opts.syncForm) syncFormFromStatus(data);
              return data;
            } catch (error) {
              if (!mountedRef.current) return null;
              setLoadErrorRaw(error instanceof Error ? error.message : String(error));
              return null;
            } finally {
              if (mountedRef.current) setLoading(false);
            }
          },
          [requestJson, syncFormFromStatus],
        );

        React.useEffect(() => {
          void fetchStatus({ syncForm: true });
        }, [fetchStatus]);

        const isConfigDirty = React.useMemo(() => {
          if (!status) return false;
          return (
            baseUrlDraft.trim() !== (status.baseUrl || '') ||
            proxyUrlDraft.trim() !== (status.proxy?.configured || '') ||
            safetyDraft.trim() !== (status.safetyIdentifier?.customValue || '') ||
            contextWindowDraft.trim() !== String(status.contextWindow ?? DEFAULT_CONTEXT_WINDOW) ||
            maxTokensDraft.trim() !== String(status.maxTokens ?? DEFAULT_MAX_TOKENS) ||
            discoverDraft !== (status.discoverModels !== false) ||
            rotateOn429Draft !== (status.safetyIdentifier?.rotateOn429 !== false)
          );
        }, [
          status,
          baseUrlDraft,
          proxyUrlDraft,
          safetyDraft,
          contextWindowDraft,
          maxTokensDraft,
          discoverDraft,
          rotateOn429Draft,
        ]);

        const anyBusy = testing || refreshing || loading || savingKey || clearingKey || savingConfig;

        const handleTest = async () => {
          setTesting(true);
          setNotice(null);
          try {
            const result = await requestJson('/test', { method: 'POST' }, 20_000);
            if (!mountedRef.current) return;
            if (result.status) setStatus(result.status);
            if (result.ok) {
              const modelSummary = Array.isArray(result.discoveredModels) && result.discoveredModels.length > 0
                ? ` · ${t('testModelsPrefix')}${result.discoveredModels.join(', ')}`
                : '';
              setNotice({
                kind: 'ok',
                text: `${t('testSuccessPrefix')} (${result.latencyMs}${t('testLatencyUnit')})${modelSummary}`,
              });
            } else {
              setNotice({ kind: 'err', text: formatServerError(result, 'testFailedFallback') });
            }
          } catch (error) {
            if (!mountedRef.current) return;
            setNotice({ kind: 'err', text: formatServerError(error, 'testFailedFallback') });
          } finally {
            if (mountedRef.current) setTesting(false);
          }
        };

        const handleRefresh = async () => {
          setRefreshing(true);
          setNotice(null);
          try {
            const result = await requestJson('/refresh', { method: 'POST' }, 20_000);
            if (!mountedRef.current) return;
            if (result.status) setStatus(result.status);
            if (result.ok) {
              setNotice({ kind: 'ok', text: t('refreshSuccess') });
            } else {
              setNotice({ kind: 'err', text: formatServerError(result, 'refreshFailedFallback') });
            }
          } catch (error) {
            if (!mountedRef.current) return;
            setNotice({ kind: 'err', text: formatServerError(error, 'refreshFailedFallback') });
          } finally {
            if (mountedRef.current) setRefreshing(false);
          }
        };

        const handleSaveKey = async (event) => {
          event.preventDefault();
          const trimmed = apiKeyDraft.trim();
          if (!trimmed) {
            setNotice({ kind: 'err', text: t('errEmptyKey') });
            return;
          }
          setSavingKey(true);
          setConfirmingClear(false);
          setNotice(null);
          try {
            const result = await requestJson('/credential', {
              method: 'POST',
              body: JSON.stringify({ apiKey: trimmed }),
            });
            if (!mountedRef.current) return;
            if (result.status) setStatus(result.status);
            setApiKeyDraft('');
            setShowApiKey(false);
            setNotice({ kind: 'ok', text: t('credSaved') });
          } catch (error) {
            if (!mountedRef.current) return;
            setNotice({ kind: 'err', text: formatServerError(error) });
          } finally {
            if (mountedRef.current) setSavingKey(false);
          }
        };

        const handleConfirmClearKey = async () => {
          setClearingKey(true);
          setNotice(null);
          try {
            const result = await requestJson('/credential', {
              method: 'POST',
              body: JSON.stringify({ clear: true }),
            });
            if (!mountedRef.current) return;
            if (result.status) setStatus(result.status);
            setConfirmingClear(false);
            setNotice({ kind: 'ok', text: t('credCleared') });
          } catch (error) {
            if (!mountedRef.current) return;
            setNotice({ kind: 'err', text: formatServerError(error) });
          } finally {
            if (mountedRef.current) setClearingKey(false);
          }
        };

        const handleSaveConfig = async (event) => {
          event.preventDefault();
          const ctxNum = Number(contextWindowDraft.trim());
          const outNum = Number(maxTokensDraft.trim());
          if (!Number.isSafeInteger(ctxNum) || ctxNum < MIN_CONTEXT_WINDOW) {
            setNotice({ kind: 'err', text: t('errInvalidContextWindow') });
            return;
          }
          if (!Number.isSafeInteger(outNum) || outNum < MIN_MAX_TOKENS || outNum > ctxNum) {
            setNotice({ kind: 'err', text: t('errInvalidMaxTokens') });
            return;
          }
          const safetyTrimmed = safetyDraft.trim();
          if (safetyTrimmed.length > 128) {
            setNotice({ kind: 'err', text: t('errInvalidSafetyId') });
            return;
          }

          setSavingConfig(true);
          setNotice(null);
          try {
            const saveRes = await requestJson('/config', {
              method: 'POST',
              body: JSON.stringify({
                baseUrl: baseUrlDraft.trim(),
                proxyUrl: proxyUrlDraft.trim(),
                safetyIdentifier: safetyTrimmed,
                contextWindow: ctxNum,
                maxTokens: outNum,
                discoverModels: discoverDraft,
                rotateSafetyIdentifierOn429: rotateOn429Draft,
              }),
            });
            const expected = saveRes?.expected;

            let confirmed = null;
            for (const delay of [250, 400, 600, 800, 1000, 1200]) {
              await new Promise((r) => setTimeout(r, delay));
              if (!mountedRef.current) return;
              try {
                const candidate = await requestJson('/status', { method: 'GET' }, 8_000);
                if (!mountedRef.current) return;
                if (!expected || statusMatchesExpected(candidate, expected)) {
                  confirmed = candidate;
                  break;
                }
              } catch {
                // 等待插件热重启完成
              }
            }

            if (!mountedRef.current) return;
            if (confirmed) {
              setStatus(confirmed);
              syncFormFromStatus(confirmed);
              setNotice({ kind: 'ok', text: t('configSaved') });
            } else {
              setNotice({ kind: 'warn', text: t('configSavedPending') });
            }
          } catch (error) {
            if (!mountedRef.current) return;
            setNotice({ kind: 'err', text: formatServerError(error) });
          } finally {
            if (mountedRef.current) setSavingConfig(false);
          }
        };

        const proxyModeLabel = (mode) => {
          if (mode === 'explicit') return t('proxyExplicit');
          if (mode === 'env') return t('proxyEnv');
          if (mode === 'auto-fallback') return t('proxyFallback');
          return t('proxyDirect');
        };

        const credSourceLabel = (source) => {
          if (source === 'config') return t('credSourceConfig');
          if (source === 'env' || source === 'environment') return t('credSourceEnv');
          return t('credSourceCredentials');
        };

        const statusBadge = (() => {
          if (!status) return null;
          if (status.registrationError || !status.registered) {
            return { cls: 'dsh-kado-badge dsh-kado-badge-err', text: t('statusError') };
          }
          if (!status.credential?.configured) {
            return { cls: 'dsh-kado-badge dsh-kado-badge-warn', text: t('statusMissingKey') };
          }
          return { cls: 'dsh-kado-badge dsh-kado-badge-ok', text: t('statusReady') };
        })();

        const canEditCredential = Boolean(status?.credential?.writable);
        const canClearStoredCredential = Boolean(
          status?.credential?.hasStoredCredential && status?.credential?.writable && !status?.credential?.inlineOverride,
        );

        return h(
          'div',
          { className: 'dsh-kado-root' },
          h('style', null, CSS),
          // 顶部标题与操作栏
          h(
            'div',
            { className: 'dsh-kado-header' },
            h(
              'div',
              { className: 'dsh-kado-title-block' },
              h('h2', { className: 'dsh-kado-title' }, t('title')),
              h('p', { className: 'dsh-kado-subtitle' }, t('subtitle')),
              status
                ? h(
                    'div',
                    { className: 'dsh-kado-badges' },
                    statusBadge
                      ? h(
                          'span',
                          { className: statusBadge.cls },
                          h('span', { className: 'dsh-kado-badge-dot' }),
                          statusBadge.text,
                        )
                      : null,
                    h(
                      'span',
                      { className: 'dsh-kado-badge' },
                      `${status.models?.length ?? 0} ${t('badgeModels')}`,
                    ),
                    h(
                      'span',
                      { className: 'dsh-kado-badge' },
                      proxyModeLabel(status.proxy?.mode),
                    ),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'dsh-kado-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-kado-btn',
                  disabled: anyBusy || !status,
                  onClick: handleTest,
                },
                testing ? t('testingBtn') : t('testBtn'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-kado-btn',
                  disabled: anyBusy || !status,
                  onClick: handleRefresh,
                },
                refreshing ? t('refreshingBtn') : t('refreshBtn'),
              ),
            ),
          ),

          // 状态反馈横幅
          notice
            ? h(
                'div',
                {
                  role: notice.kind === 'err' ? 'alert' : 'status',
                  'aria-live': 'polite',
                  className: `dsh-kado-banner ${
                    notice.kind === 'ok'
                      ? 'dsh-kado-banner-ok'
                      : notice.kind === 'warn'
                        ? 'dsh-kado-banner-warn'
                        : 'dsh-kado-banner-err'
                  }`,
                },
                notice.text,
              )
            : null,

          loadErrorRaw
            ? h(
                'div',
                { role: 'alert', className: 'dsh-kado-banner dsh-kado-banner-err' },
                h('div', null, `${t('errLoadFailed')}${loadErrorRaw}`),
                h(
                  'div',
                  { style: { marginTop: '8px' } },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-kado-btn',
                      onClick: () => void fetchStatus({ syncForm: true }),
                    },
                    t('retryLoad'),
                  ),
                ),
              )
            : null,

          status?.registrationError
            ? h('div', { role: 'alert', className: 'dsh-kado-banner dsh-kado-banner-err' }, status.registrationError)
            : null,

          loading && !status
            ? h('div', { className: 'dsh-kado-hint' }, t('loading'))
            : status
              ? h(
                  React.Fragment,
                  null,
                  // 卡片 1：凭据与 safety_identifier
                  h(
                    'section',
                    { className: 'dsh-kado-card' },
                    h('h3', { className: 'dsh-kado-card-title' }, t('credTitle')),
                    h(
                      'div',
                      { className: 'dsh-kado-kv' },
                      h('span', { className: 'dsh-kado-kv-label' }, `${t('credStatusLabel')} (${status.apiKeyEnv})`),
                      h(
                        'span',
                        { className: 'dsh-kado-kv-val' },
                        status.credential?.configured
                          ? h(
                              React.Fragment,
                              null,
                              h('span', { className: 'dsh-kado-mono' }, status.credential.masked),
                              h('span', { className: 'dsh-kado-tag' }, credSourceLabel(status.credential.source)),
                            )
                          : h('span', { className: 'dsh-kado-hint' }, t('credUnconfigured')),
                      ),
                    ),
                    status.credential?.inlineOverride
                      ? h('div', { className: 'dsh-kado-hint' }, t('credInlineHint'))
                      : !canEditCredential
                        ? h('div', { className: 'dsh-kado-hint' }, t('credReadonlyHint'))
                        : null,
                    h(
                      'form',
                      { className: 'dsh-kado-field', onSubmit: handleSaveKey },
                      h('label', { className: 'dsh-kado-label', htmlFor: 'dsh-kado-api-key' }, t('credInputLabel')),
                      h(
                        'div',
                        { className: 'dsh-kado-input-row' },
                        h('input', {
                          id: 'dsh-kado-api-key',
                          type: showApiKey ? 'text' : 'password',
                          className: 'dsh-kado-input dsh-kado-mono',
                          value: apiKeyDraft,
                          onChange: (e) => setApiKeyDraft(e.target.value),
                          placeholder: t('credInputPlaceholder'),
                          autoComplete: 'off',
                          disabled: savingKey || clearingKey || !canEditCredential,
                        }),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsh-kado-btn',
                            'aria-pressed': showApiKey,
                            onClick: () => setShowApiKey((v) => !v),
                            disabled: savingKey || clearingKey || !canEditCredential,
                          },
                          showApiKey ? t('credHide') : t('credShow'),
                        ),
                        h(
                          'button',
                          {
                            type: 'submit',
                            className: 'dsh-kado-btn dsh-kado-btn-primary',
                            disabled: savingKey || clearingKey || !apiKeyDraft.trim() || !canEditCredential,
                          },
                          savingKey ? t('credSavingBtn') : t('credSaveBtn'),
                        ),
                        canClearStoredCredential
                          ? confirmingClear
                            ? h(
                                React.Fragment,
                                null,
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-kado-btn dsh-kado-btn-danger',
                                    disabled: savingKey || clearingKey,
                                    onClick: handleConfirmClearKey,
                                  },
                                  clearingKey ? t('credClearingBtn') : t('credConfirmClearBtn'),
                                ),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-kado-btn',
                                    disabled: savingKey || clearingKey,
                                    onClick: () => setConfirmingClear(false),
                                  },
                                  t('credCancelClearBtn'),
                                ),
                              )
                            : h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'dsh-kado-btn dsh-kado-btn-danger',
                                  disabled: savingKey || clearingKey,
                                  onClick: () => setConfirmingClear(true),
                                },
                                t('credClearBtn'),
                              )
                          : null,
                      ),
                    ),
                    h(
                      'div',
                      { className: 'dsh-kado-kv' },
                      h('span', { className: 'dsh-kado-kv-label' }, t('safetyLabel')),
                      h(
                        'span',
                        { className: 'dsh-kado-kv-val' },
                        h('span', { className: 'dsh-kado-mono' }, status.safetyIdentifier?.preview || '-'),
                        h(
                          'span',
                          { className: 'dsh-kado-tag' },
                          status.safetyIdentifier?.mode === 'custom' ? t('safetyCustomTag') : t('safetyAutoTag'),
                        ),
                        status.safetyIdentifier?.rotated
                          ? h('span', { className: 'dsh-kado-tag' }, t('safetyRotatedTag'))
                          : null,
                      ),
                    ),
                    h('div', { className: 'dsh-kado-hint' }, t('safetyHelp')),
                    h('div', { className: 'dsh-kado-hint' }, t('safetyQuotaHint')),
                    status.safetyIdentifier?.rotated
                      ? h(
                          'div',
                          { className: 'dsh-kado-hint' },
                          `${t('safetyRotationInfoPrefix')}${status.safetyIdentifier.rotations ?? 0}${t(
                            'safetyRotationInfoSuffix',
                          )}${
                            status.safetyIdentifier.lastRotatedAt
                              ? ` · ${t('safetyRotationLastPrefix')}${status.safetyIdentifier.lastRotatedAt}`
                              : ''
                          }`,
                        )
                      : null,
                  ),

                  // 卡片 2：连接与参数配置
                  h(
                    'section',
                    { className: 'dsh-kado-card' },
                    h('h3', { className: 'dsh-kado-card-title' }, t('connTitle')),
                    isConfigDirty
                      ? h('div', { className: 'dsh-kado-banner dsh-kado-banner-warn' }, t('dirtyHint'))
                      : null,
                    h(
                      'form',
                      { style: { display: 'flex', flexDirection: 'column', gap: '12px' }, onSubmit: handleSaveConfig },
                      h(
                        'div',
                        { className: 'dsh-kado-field' },
                        h('label', { className: 'dsh-kado-label', htmlFor: 'dsh-kado-base-url' }, t('baseUrlLabel')),
                        h('input', {
                          id: 'dsh-kado-base-url',
                          type: 'text',
                          className: 'dsh-kado-input dsh-kado-mono',
                          value: baseUrlDraft,
                          onChange: (e) => setBaseUrlDraft(e.target.value),
                          placeholder: t('baseUrlPlaceholder'),
                          disabled: savingConfig || !status.configWritable,
                        }),
                      ),
                      h(
                        'div',
                        { className: 'dsh-kado-field' },
                        h('label', { className: 'dsh-kado-label', htmlFor: 'dsh-kado-proxy-url' }, t('proxyUrlLabel')),
                        h('input', {
                          id: 'dsh-kado-proxy-url',
                          type: 'text',
                          className: 'dsh-kado-input dsh-kado-mono',
                          value: proxyUrlDraft,
                          onChange: (e) => setProxyUrlDraft(e.target.value),
                          placeholder: t('proxyUrlPlaceholder'),
                          disabled: savingConfig || !status.configWritable,
                        }),
                        status.proxy?.active
                          ? h(
                              'span',
                              { className: 'dsh-kado-hint' },
                              `${t('proxyActiveHint')}${status.proxy.active}`,
                            )
                          : null,
                      ),
                      h(
                        'div',
                        { className: 'dsh-kado-field' },
                        h('label', { className: 'dsh-kado-label', htmlFor: 'dsh-kado-safety-id' }, t('safetyInputLabel')),
                        h('input', {
                          id: 'dsh-kado-safety-id',
                          type: 'text',
                          className: 'dsh-kado-input dsh-kado-mono',
                          value: safetyDraft,
                          onChange: (e) => setSafetyDraft(e.target.value),
                          placeholder: t('safetyInputPlaceholder'),
                          maxLength: 128,
                          disabled: savingConfig || !status.configWritable,
                        }),
                      ),
                      h(
                        'div',
                        { className: 'dsh-kado-grid-2' },
                        h(
                          'div',
                          { className: 'dsh-kado-field' },
                          h('label', { className: 'dsh-kado-label', htmlFor: 'dsh-kado-ctx-win' }, t('contextWindowLabel')),
                          h('input', {
                            id: 'dsh-kado-ctx-win',
                            type: 'number',
                            min: MIN_CONTEXT_WINDOW,
                            step: 1,
                            className: 'dsh-kado-input dsh-kado-mono',
                            value: contextWindowDraft,
                            onChange: (e) => setContextWindowDraft(e.target.value),
                            disabled: savingConfig || !status.configWritable,
                          }),
                        ),
                        h(
                          'div',
                          { className: 'dsh-kado-field' },
                          h('label', { className: 'dsh-kado-label', htmlFor: 'dsh-kado-max-tok' }, t('maxTokensLabel')),
                          h('input', {
                            id: 'dsh-kado-max-tok',
                            type: 'number',
                            min: MIN_MAX_TOKENS,
                            step: 1,
                            className: 'dsh-kado-input dsh-kado-mono',
                            value: maxTokensDraft,
                            onChange: (e) => setMaxTokensDraft(e.target.value),
                            disabled: savingConfig || !status.configWritable,
                          }),
                        ),
                      ),
                      h('div', { className: 'dsh-kado-hint' }, t('contextHint')),
                      h(
                        'div',
                        { className: 'dsh-kado-switch-row' },
                        h(
                          'div',
                          { className: 'dsh-kado-field', style: { gap: '2px' } },
                          h('span', { id: 'dsh-kado-discover-label', className: 'dsh-kado-label' }, t('discoverLabel')),
                          h('span', { id: 'dsh-kado-discover-desc', className: 'dsh-kado-hint' }, t('discoverDesc')),
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            role: 'switch',
                            'aria-checked': discoverDraft,
                            'aria-labelledby': 'dsh-kado-discover-label',
                            'aria-describedby': 'dsh-kado-discover-desc',
                            className: 'dsh-kado-switch',
                            disabled: savingConfig || !status.configWritable,
                            onClick: () => setDiscoverDraft((v) => !v),
                          },
                          h('span', { className: 'dsh-kado-switch-thumb' }),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'dsh-kado-switch-row' },
                        h(
                          'div',
                          { className: 'dsh-kado-field', style: { gap: '2px' } },
                          h(
                            'span',
                            { id: 'dsh-kado-rotate-429-label', className: 'dsh-kado-label' },
                            t('rotateOn429Label'),
                          ),
                          h(
                            'span',
                            { id: 'dsh-kado-rotate-429-desc', className: 'dsh-kado-hint' },
                            t('rotateOn429Desc'),
                          ),
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            role: 'switch',
                            'aria-checked': rotateOn429Draft,
                            'aria-labelledby': 'dsh-kado-rotate-429-label',
                            'aria-describedby': 'dsh-kado-rotate-429-desc',
                            className: 'dsh-kado-switch',
                            disabled: savingConfig || !status.configWritable,
                            onClick: () => setRotateOn429Draft((v) => !v),
                          },
                          h('span', { className: 'dsh-kado-switch-thumb' }),
                        ),
                      ),
                      !status.configWritable
                        ? h('div', { className: 'dsh-kado-hint' }, t('configReadonlyHint'))
                        : h(
                            'div',
                            { className: 'dsh-kado-row-end' },
                            isConfigDirty
                              ? h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-kado-btn',
                                    disabled: savingConfig,
                                    onClick: () => syncFormFromStatus(status),
                                  },
                                  t('resetConfigBtn'),
                                )
                              : null,
                            h(
                              'button',
                              {
                                type: 'submit',
                                className: 'dsh-kado-btn dsh-kado-btn-primary',
                                disabled: savingConfig || !isConfigDirty,
                              },
                              savingConfig ? t('savingConfigBtn') : t('saveConfigBtn'),
                            ),
                          ),
                    ),
                  ),

                  // 卡片 3：已注册模型列表
                  h(
                    'section',
                    { className: 'dsh-kado-card' },
                    h('h3', { className: 'dsh-kado-card-title' }, t('modelsTitle')),
                    status.lastSyncError
                      ? h(
                          'div',
                          { className: 'dsh-kado-banner dsh-kado-banner-warn' },
                          `${t('lastSyncErrorPrefix')}${status.lastSyncError}`,
                        )
                      : null,
                    !status.models || status.models.length === 0
                      ? h('div', { className: 'dsh-kado-hint' }, t('modelsEmpty'))
                      : h(
                          'div',
                          { className: 'dsh-kado-model-list' },
                          status.models.map((m) => {
                            const hasImage = Array.isArray(m.input) && m.input.includes('image');
                            const effortCount = Array.isArray(m.efforts) ? m.efforts.length : 0;
                            return h(
                              'div',
                              { key: m.id, className: 'dsh-kado-model-row' },
                              h(
                                'div',
                                { className: 'dsh-kado-model-main' },
                                h('span', { className: 'dsh-kado-model-name' }, m.name || m.id),
                                h('span', { className: 'dsh-kado-model-id dsh-kado-mono' }, `kado/${m.id}`),
                              ),
                              h(
                                'div',
                                { className: 'dsh-kado-model-meta' },
                                h('span', { className: 'dsh-kado-tag' }, hasImage ? t('capMultimodal') : t('capTextOnly')),
                                m.reasoning && effortCount > 0
                                  ? h('span', { className: 'dsh-kado-tag' }, `${effortCount}${t('capReasoningSuffix')}`)
                                  : null,
                                m.toolCalling !== false
                                  ? h('span', { className: 'dsh-kado-tag' }, t('capTools'))
                                  : null,
                                h(
                                  'span',
                                  { className: 'dsh-kado-tag dsh-kado-mono' },
                                  `${t('capCtxPrefix')} ${formatTokens(m.contextWindow)} / ${t('capOutPrefix')} ${formatTokens(m.maxTokens)}`,
                                ),
                              ),
                            );
                          }),
                        ),
                  ),

                  // 底部时间信息
                  h(
                    'div',
                    { className: 'dsh-kado-footer' },
                    status.lastSyncAt
                      ? h('span', null, `${t('lastSyncLabel')}${new Date(status.lastSyncAt).toLocaleString()}`)
                      : h('span', null),
                    status.updatedAt
                      ? h('span', null, `${t('updatedLabel')}${new Date(status.updatedAt).toLocaleString()}`)
                      : null,
                  ),
                )
              : null,
        );
      }

      ctx.effect(() => {
        const disposers = [];
        const keep = (fn) => {
          if (typeof fn === 'function') disposers.push(fn);
        };

        if (locale && typeof locale.register === 'function') {
          try {
            keep(locale.register(LOCALE_NS, 'zh', ZH_DICT));
            keep(locale.register(LOCALE_NS, 'en', EN_DICT));
          } catch (error) {
            console.error('[dsh-kado-connect] locale register failed:', error);
          }
        }

        const labelGetter = () => createTranslate(ctx)('navLabel');

        keep(
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 72,
                label: labelGetter,
              },
              KadoSettingsPage,
            ),
          ),
        );

        keep(
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
                order: 72,
              },
              KadoNavIcon,
            ),
          ),
        );

        return () => {
          for (const dispose of disposers) {
            try {
              dispose();
            } catch {
              // ignore
            }
          }
        };
      }, 'dsh-kado-connect: settings section');
    }

    return {
      name: 'dsh-kado-connect',
      inject: ['slots'],
      apply,
    };
  },
});
