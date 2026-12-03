# dsh-kado-connect

将 [Kado](https://api.kado.so/v1) OpenAI 兼容模型供应商接入 DeepSeek Harness 的官方风格插件包（含 **设置 → Kado** 管理界面）。

## 安装方式

在 DeepSeek Harness 的 **插件管理** 页面中搜索或通过包名安装：

```text
dsh-kado-connect
```

启用后刷新界面，即可在 **设置 → Kado** 中填入 Kado API Key（自动安全保存至 DSH 凭据存储 `KADO_API_KEY`），并直接在模型选择器中使用 `kado` 分组。

## 功能特性

- 提供专属设置页 **设置 → Kado**：可查看注册状态与已注册模型、一键测试连接延迟、刷新上游模型目录、安全更新或清除 DSH 凭据存储中的 `KADO_API_KEY`，以及在线调整 API 地址、代理地址、自定义 `safety_identifier`、上下文窗口与最大输出参数。
- 注册独立模型供应商路由 `kado`（显示名 `Kado`），默认提供 `kado` 与 `kado-overflow` 模型，并在启动后后台同步 `/v1/models` 目录。
- 自动在每个 JSON 请求体顶层注入稳定、非 PII 的 `safety_identifier`（默认使用 `$DSH_HOME/.anonymous-user-id` 的 SHA-256 哈希，64 位十六进制，不随会话轮换），满足 Kado 商业 API Key 协议要求。
- 凭据通过 DSH 凭据存储管理（默认读取 `KADO_API_KEY`），不把明文密钥写入插件源码或配置文件。
- 支持流式输出、`reasoning_content` 思考过程、`reasoning_effort`（`off`/`minimal`/`low`/`medium`/`high`/`xhigh`/`max`）以及工具调用。
- 仅声明纯文本输入模态（`text`），与上游 `api.kado.so` 实际能力一致。
- 零外部运行时依赖：支持直连、环境变量代理、显式 `proxyUrl` 配置，以及在 Windows 直连受阻时自动探测本机代理地址并通过 Node 标准库 HTTP CONNECT 隧道转发。

## 主要配置项

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `baseUrl` | `https://api.kado.so/v1` | Kado OpenAI 兼容 API 根地址 |
| `apiKeyEnv` | `KADO_API_KEY` | DSH 凭据存储中的密钥引用名 |
| `apiKey` | `""` | 可选的直接 API Key 覆盖值（优先于 `apiKeyEnv`） |
| `safetyIdentifier` | `""` | 可选的固定 `safety_identifier`（留空则自动基于本机匿名 ID 生成稳定的 SHA-256 哈希） |
| `proxyUrl` | `""` | 可选代理地址（例如 `http://127.0.0.1:7897`；留空则自动遵循环境变量并在必要时回退本机代理） |
| `models` | `["kado", "kado-overflow"]` | 默认模型 ID 列表 |
| `discoverModels` | `true` | 启动后是否后台调用 `/v1/models` 同步可用模型 |
| `contextWindow` | `1048576` | 模型上下文窗口大小（实测 `kado` / `kado-overflow` 上限均为 1,048,576） |
| `maxTokens` | `32768` | 模型单次最大输出 token 数 |

## 使用限制

- 当前上游接口仅接受文本输入，不支持图片附件直传。
- 经实测 `kado` 与 `kado-overflow` 模型上下文窗口均为 `1,048,576` tokens（1M），但上游网关限制单次 HTTP 请求体最大为 **2 MiB (`2,097,152` 字节)**，超出将返回 HTTP 413。
- 上游对短时间内完全相同的重复请求会触发 `rate_limit_exceeded`（Runaway agent loop detected）保护。

## License

MIT
