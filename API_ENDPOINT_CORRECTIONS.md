# API 端点配置修正报告

## 修正日期
2026-02-28

## 问题概述
在检查 AI 提供商的 API 端点配置时，发现部分端点设置不正确，需要根据官方文档进行修正。

## 已修正的端点

### 1. 阿里云通义千问 (Qwen)
**错误配置:**
```
endpoint: 'https://dashscope.aliyuncs.com/api/v1'
```

**正确配置:**
```
endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1'
```

**修正原因:**
- 根据[阿里云官方文档](https://www.alibabacloud.com/help/en/model-studio/qwen-api-reference/)，OpenAI 兼容模式的端点应为 `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions`
- 基础端点应为 `https://dashscope.aliyuncs.com/compatible-mode/v1`

## 已验证正确的端点

### 1. OpenRouter ✅
```
endpoint: 'https://openrouter.ai/api/v1'
```
- 来源: [OpenRouter 官方文档](https://openrouter.ai/docs/api-reference/overview)
- 完整端点: `https://openrouter.ai/api/v1/chat/completions`

### 2. DeepSeek ✅
```
endpoint: 'https://api.deepseek.com/v1'
```
- 来源: [DeepSeek 官方文档](https://api-docs.deepseek.com/)
- 使用 OpenAI 兼容格式

### 3. Moonshot (Kimi) ✅
```
endpoint: 'https://api.moonshot.cn/v1'
```
- 来源: [Kimi API 文档](https://kimi-ai.chat/docs/api/)
- 支持 OpenAI 兼容 API

### 4. SiliconFlow (胜算云) ✅
```
endpoint: 'https://api.siliconflow.cn/v1'
```
- 来源: [SiliconFlow 官方文档](https://docs.siliconflow.cn/api-reference/chat-completions/chat-completions)
- 完整端点: `https://api.siliconflow.cn/v1/chat/completions`

### 5. 智谱 AI (ChatGLM) ✅
```
endpoint: 'https://open.bigmodel.cn/api/paas/v4'
```
- 来源: 智谱 AI 官方平台
- GLM-4 和 GLM-3 系列模型使用此端点

## 需要注意的端点

### 1. 百度文心一言 (Baidu ERNIE)
**当前配置:**
```
endpoint: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1'
```

**说明:**
- 百度的 API 端点结构较为特殊，需要在具体调用时拼接完整路径
- 完整端点格式: `https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/{model_name}`
- 不同模型有不同的路径后缀
- 当前配置作为基础端点是合理的，但在实际调用时需要特殊处理

**建议:**
- 在 AI 服务实现中，针对百度 API 添加特殊处理逻辑
- 根据模型标识符动态构建完整端点

### 2. Azure OpenAI
**当前配置:**
```
endpoint: 'https://{resource}.openai.azure.com'
```

**说明:**
- 这是一个模板端点，`{resource}` 需要用户替换为实际的资源名称
- 完整格式: `https://{resource}.openai.azure.com/openai/deployments/{deployment-id}/chat/completions?api-version=2024-02-15-preview`
- 当前配置合理，用户需要在添加模型时填写完整端点

### 3. Packycode
**当前配置:**
```
endpoint: 'https://api.packycode.com/v1'
```

**说明:**
- 搜索结果中未找到 Packycode 的官方 API 文档
- 此端点基于常见的 API 聚合服务命名规范推测
- **建议用户在使用前验证此端点是否正确**

## 端点配置最佳实践

### 1. OpenAI 兼容端点
大多数现代 AI API 都采用 OpenAI 兼容格式，基础端点通常为:
```
https://api.{provider}.com/v1
```

完整的聊天补全端点为:
```
https://api.{provider}.com/v1/chat/completions
```

### 2. 端点验证
在添加新的 AI 提供商时，应该:
1. 查阅官方文档确认端点
2. 测试 API 连接
3. 验证响应格式是否符合预期

### 3. 错误处理
实现 AI 服务时应该:
1. 对不同提供商的端点格式进行适配
2. 处理特殊情况（如百度、Azure 的动态端点）
3. 提供清晰的错误提示

## 修正影响

### 已修正
- ✅ 阿里云通义千问端点已更新为正确的 OpenAI 兼容模式端点

### 需要用户注意
- ⚠️ Packycode 端点未经官方文档验证，使用前请确认
- ⚠️ 百度文心一言需要在调用时动态构建完整端点
- ⚠️ Azure OpenAI 需要用户填写完整的资源端点

## 参考资料

### 官方文档链接
- [OpenRouter API 文档](https://openrouter.ai/docs/api-reference/overview)
- [DeepSeek API 文档](https://api-docs.deepseek.com/)
- [Moonshot Kimi API 文档](https://kimi-ai.chat/docs/api/)
- [SiliconFlow API 文档](https://docs.siliconflow.cn/api-reference/chat-completions/chat-completions)
- [阿里云通义千问 API 文档](https://www.alibabacloud.com/help/en/model-studio/qwen-api-reference/)

## 后续建议

### 1. 端点测试功能
建议在 AI 模型管理界面添加"测试连接"功能:
- 验证端点是否可访问
- 检查 API Key 是否有效
- 确认模型标识符是否正确

### 2. 端点配置文档
为每个提供商添加详细的配置说明:
- 如何获取 API Key
- 端点的正确格式
- 特殊配置要求

### 3. 动态端点支持
对于需要动态构建端点的提供商（如百度、Azure），在代码中添加特殊处理逻辑。

---

**更新版本**: 1.2.1
**更新人**: Claude Code Assistant
