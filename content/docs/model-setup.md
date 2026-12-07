---
title: 配置模型
description: 在 3Studio 中接入可用模型并完成首次对话验证，为使用 Agent 做好准备。
---

# 配置模型

安装完成后，先配置模型。Agent 需要可用的模型才能回复消息、处理文件或调用工程软件。

打开左侧栏底部的「设置」。当前 Windows x64 和 Apple 芯片 Mac 公开包使用「模型」。较早版本使用「LLM」。标准商业版使用「模型与额度」。

## 商业版使用「模型与额度」

如果设置显示「模型与额度」，请用组织分配的模型。按提示完成授权，查看剩余额度，然后到会话里发一条测试消息。[商业版授权](./guides/commercial-license.md)

## 配置模型

在「设置」中打开「模型」（较早版本为「LLM」），进入模型厂商页面。根据模型服务的来源，选择下面一种方式。

### 企业内部模型配置

向管理员获取内部模型服务的接口协议（OpenAI 兼容或 Anthropic 兼容）、服务地址（Base URL）、模型 ID 和所需的 API Key。点击「新增厂商」，选择「自定义」，按管理员提供的信息填写并添加模型。无需鉴权的 OpenAI 兼容端点可留空 API Key，Anthropic 兼容端点须填写 API Key。

### 公共模型提供商配置

在服务商的官方控制台创建 API Key。回到 3Studio，点击「新增厂商」，选择表中对应的预设，填入 API Key。预设会自动填入服务地址。若你的账号使用单独的服务地址，或下拉框里没有对应预设，选择「自定义」，按服务商文档填写协议、Base URL 和 API Key。

| 服务商 | 在 3Studio 中选择 | 配置要点 | 官方入口 |
| --- | --- | --- | --- |
| DeepSeek | `DeepSeek` | 使用 DeepSeek 开放平台的 API Key。 | [创建 API Key](https://platform.deepseek.com/api_keys) · [接入文档](https://api-docs.deepseek.com/zh-cn/) |
| 月之暗面 · Kimi 开放平台 | `Kimi (cn)` | 按量付费，使用中国站开放平台的 API Key。 | [创建 API Key](https://platform.kimi.com/console/api-keys) · [接入文档](https://platform.kimi.com/docs/get-api-key) |
| 月之暗面 · Kimi Code | `Kimi Code Plan (cn)` | 使用订阅权益中的 Kimi Code API Key。它和开放平台的 Key 各自独立。 | [Kimi Code 控制台](https://www.kimi.com/code/console) · [接入文档](https://www.kimi.com/code/docs/) |
| 阿里云百炼 · 通义千问 | `通义千问 (DashScope)` | 预设对应北京地域。其他地域或业务空间专属地址可用「自定义」，地址和 Key 要匹配。 | [获取 API Key](https://help.aliyun.com/zh/model-studio/get-api-key) · [接入文档](https://help.aliyun.com/zh/model-studio/compatibility-of-openai-with-dashscope) |
| 火山引擎 · 豆包 | `豆包 (火山方舟)` | 在火山方舟创建 API Key，并开通要使用的模型。 | [创建 API Key](https://ark.volcengine.com/region:cn-beijing/apikey) · [接入文档](https://console.volcengine.com/ark/region:cn-beijing/docs/quick-start) |
| 智谱 AI · GLM | `智谱 GLM` | 使用智谱开放平台的模型标准 API Key。 | [创建 API Key](https://bigmodel.cn/usercenter/proj-mgmt/apikeys) · [接入文档](https://docs.bigmodel.cn/cn/guide/start/quick-start) |
| MiniMax | `MiniMax 中国` | 按量调用时使用中国站的按量 API Key。订阅套餐的 Key 单独管理。 | [创建 API Key](https://platform.minimax.cn/console/keys) · [接入文档](https://platform.minimax.cn/docs/api-reference/api-overview) |

只在应用设置中填写 API Key。分享项目、截图或诊断材料前，检查其中是否有凭证。

## 启用模型并验证连接

自行新增厂商后，按下面的步骤启用模型。商业版用户完成授权后可直接发送测试消息。

1. 启用至少一个模型。如果列表里没有所需模型，按管理员或服务商提供的模型 ID 手动添加。需要 Agent 读写文件或调用工程软件时，选择支持工具调用的模型，并确认服务端也启用了这项能力。
2. 点击「测试连接」，按提示检查地址、鉴权和模型，再保存配置。以后改 API Key 或地址时，等正在运行的任务结束再保存，以免模型引擎重启中断任务。
3. 回到厂商列表，在「默认模型」下拉框中选择已启用的模型。

保存配置或完成商业版授权后，发一句「请只回复‘连接正常’」，确认能收到回复。

- 新项目界面可直接与小石头私聊。
- 旧界面可先打开任意练习目录，再选一个 Agent 发消息。

需要给已有会话或群成员切换模型时，请查看设置说明。[会话模型、主题与通知](./guides/settings.md)

## 常见问题排查

| 现象 | 排查动作 |
| --- | --- |
| 发送按钮呈灰色 | 确认输入框已键入文字，再回到设置检查是否已选中可用的默认模型。 |
| 鉴权失败 | 核对 API Key 是否多出空格、填错厂商，或 Anthropic 兼容端点漏填 Key。 |
| 额度不足 | 在服务商后台确认账户余额与权限，商业版则在「模型与额度」核对组织额度。 |
| 地址或连接报错 | 核对协议类型与 Base URL 拼写，检查是否缺少 `/v1` 等版本前缀。 |
| 模型未启用 | 进入对应厂商详情页，确认至少启用了一个模型并保存，再回列表设为默认模型。 |
| 能聊却不会用工具 | 核对当前会话实际选用的模型。检查模型和服务端是否支持工具调用，再用一个只读文件任务验证。 |

收到测试回复后，继续完成第一次工程任务。[完成第一次工程任务](./getting-started.md)
