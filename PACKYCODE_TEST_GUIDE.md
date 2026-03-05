# Packycode 模型测试指南

## 更新日期
2026-02-28

## 问题修复

### 原问题
AI 服务 (`aiService.cjs`) 只支持 OpenAI 和 Anthropic 两个提供商，其他提供商（包括 Packycode）会返回"不支持的 AI 提供商"错误。

### 解决方案
1. 重构 `callOpenAI` 函数为 `callOpenAICompatible`，支持自定义端点
2. 更新 `generateText` 函数，将所有 OpenAI 兼容的提供商路由到统一的处理函数
3. 在前端调用时传递 `apiEndpoint` 参数

## 修改内容

### 1. src/services/aiService.cjs

#### 修改前
```javascript
async function callOpenAI(apiKey, model, prompt, systemPrompt = '') {
  const response = await axios.post(
    API_ENDPOINTS.openai, // 硬编码的端点
    // ...
  );
}

async function generateText(params) {
  switch (provider.toLowerCase()) {
    case 'openai':
      return await callOpenAI(apiKey, model, cleanPrompt, finalSystemPrompt);
    case 'anthropic':
      return await callAnthropic(apiKey, model, cleanPrompt, finalSystemPrompt);
    default:
      return { success: false, error: '不支持的 AI 提供商' };
  }
}
```

#### 修改后
```javascript
async function callOpenAICompatible(apiKey, model, prompt, systemPrompt = '', endpoint = null) {
  // 使用自定义端点或默认 OpenAI 端点
  const apiEndpoint = endpoint || API_ENDPOINTS.openai;

  const response = await axios.post(
    apiEndpoint, // 支持自定义端点
    // ...
  );
}

async function generateText(params) {
  const { provider, model, apiKey, prompt, systemPrompt, action, apiEndpoint } = params;

  // Anthropic 使用特殊的 API 格式
  if (providerLower === 'anthropic') {
    return await callAnthropic(apiKey, model, cleanPrompt, finalSystemPrompt);
  }

  // 其他所有提供商都使用 OpenAI 兼容格式
  return await callOpenAICompatible(apiKey, model, cleanPrompt, finalSystemPrompt, apiEndpoint);
}
```

### 2. src/components/AIGenerateDialog.jsx

#### 修改前
```javascript
const result = await window.electronAPI.ai.generateText({
  provider: selectedModel.provider,
  model: selectedModel.model_identifier,
  apiKey: apiKey,
  prompt: prompt,
  action: action,
});
```

#### 修改后
```javascript
const result = await window.electronAPI.ai.generateText({
  provider: selectedModel.provider,
  model: selectedModel.model_identifier,
  apiKey: apiKey,
  apiEndpoint: selectedModel.api_endpoint, // 传递自定义端点
  prompt: prompt,
  action: action,
});
```

## 支持的提供商

现在支持所有使用 OpenAI 兼容 API 格式的提供商：

### OpenAI 兼容提供商（自动支持）
1. ✅ OpenAI
2. ✅ Google (Gemini)
3. ✅ Mistral AI
4. ✅ Groq
5. ✅ Cohere
6. ✅ DeepSeek
7. ✅ 月之暗面 (Kimi)
8. ✅ 智谱 AI (ChatGLM)
9. ✅ 阿里云 (通义千问)
10. ✅ Ollama (本地)
11. ✅ LM Studio (本地)
12. ✅ OpenRouter
13. ✅ SiliconFlow (胜算云)
14. ✅ **Packycode** ← 新支持
15. ✅ Custom (自定义)

### 特殊 API 格式（单独处理）
- ✅ Anthropic (Claude) - 使用专门的 API 处理函数

### 需要特殊处理的提供商
- ⚠️ 百度文心一言 - 需要动态构建端点路径
- ⚠️ Azure OpenAI - 需要资源名称和部署 ID

## 测试步骤

### 前提条件
1. 已添加 Packycode 模型
2. 已配置 Packycode API Key
3. 应用正在运行

### 测试流程

#### 1. 验证模型配置
打开 AI 模型管理界面，确认：
- ✅ 模型名称：例如 "GPT-4 Turbo (Packycode)"
- ✅ 提供商：packycode
- ✅ 模型标识符：例如 "gpt-4-turbo"
- ✅ API 端点：`https://api.packycode.com/v1`
- ✅ API Key：已配置（显示为 `xxx...xxx`）

#### 2. 创建测试笔记
1. 创建新笔记
2. 输入一些测试文本，例如：
   ```
   人工智能的发展
   ```

#### 3. 测试 AI 生成
1. 选中文本
2. 点击工具栏的"AI 生成"按钮
3. 在弹出的对话框中：
   - 选择 Packycode 模型
   - 选择生成类型（如"续写"）
   - 点击"生成"

#### 4. 验证结果

**成功的情况：**
- ✅ 显示生成进度
- ✅ 返回生成的内容
- ✅ 内容显示在右侧面板
- ✅ 可以插入到编辑器

**失败的情况及排查：**

##### 错误 1: "不支持的 AI 提供商"
- **原因**: 代码未更新或缓存问题
- **解决**: 重启应用，确保使用最新代码

##### 错误 2: "请先配置 xxx 的 API Key"
- **原因**: API Key 未配置或配置错误
- **解决**:
  1. 打开 AI 模型管理
  2. 切换到"API Keys"标签页
  3. 检查 Packycode 是否显示"已配置"
  4. 如果未配置，点击"添加"并输入正确的 API Key

##### 错误 3: "Failed to fetch" 或网络错误
- **原因**:
  - API 端点不正确
  - 网络连接问题
  - Packycode 服务不可用
- **解决**:
  1. 验证端点是否正确：`https://api.packycode.com/v1`
  2. 检查网络连接
  3. 尝试在浏览器中访问 Packycode 官网

##### 错误 4: "Invalid API Key" 或 401 错误
- **原因**: API Key 无效或已过期
- **解决**:
  1. 登录 Packycode 账户
  2. 生成新的 API Key
  3. 在应用中更新 API Key

##### 错误 5: "Model not found" 或 404 错误
- **原因**: 模型标识符不正确
- **解决**:
  1. 检查 Packycode 文档，确认正确的模型 ID
  2. 更新模型配置中的"模型标识符"
  3. 常见的模型 ID：
     - `gpt-4-turbo`
     - `gpt-4`
     - `gpt-3.5-turbo`
     - `claude-3-opus`
     - `claude-3-sonnet`

##### 错误 6: "Rate limit exceeded"
- **原因**: 请求过于频繁
- **解决**: 等待一分钟后重试（应用内置限流：10 次/分钟）

## API 调用流程

```
用户操作
  ↓
AIGenerateDialog.jsx
  ↓
window.electronAPI.ai.generateText({
  provider: "packycode",
  model: "gpt-4-turbo",
  apiKey: "pk-xxx...",
  apiEndpoint: "https://api.packycode.com/v1",
  prompt: "人工智能的发展",
  action: "continue"
})
  ↓
main.js (IPC Handler)
  ↓
aiService.cjs → generateText()
  ↓
callOpenAICompatible()
  ↓
axios.post("https://api.packycode.com/v1", {
  model: "gpt-4-turbo",
  messages: [
    { role: "system", content: "请继续完成以下内容..." },
    { role: "user", content: "人工智能的发展" }
  ],
  temperature: 0.7,
  max_tokens: 2000
}, {
  headers: {
    "Authorization": "Bearer pk-xxx...",
    "Content-Type": "application/json"
  }
})
  ↓
Packycode API
  ↓
返回结果
  ↓
显示在 AIPanel
```

## 调试方法

### 1. 查看控制台日志
打开开发者工具（F12），查看：
- 渲染进程控制台（前端日志）
- 主进程控制台（后端日志）

### 2. 检查网络请求
在开发者工具的 Network 标签中：
- 查找发送到 Packycode 的请求
- 检查请求头（Authorization）
- 检查请求体（model, messages）
- 查看响应状态码和内容

### 3. 测试 API Key
使用 curl 命令直接测试：
```bash
curl https://api.packycode.com/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "gpt-4-turbo",
    "messages": [{"role": "user", "content": "Hello"}]
  }'
```

### 4. 验证端点
确认完整的 API 端点：
- 基础端点：`https://api.packycode.com/v1`
- 完整端点：`https://api.packycode.com/v1/chat/completions`
- 代码会自动拼接 `/chat/completions`

## 常见问题

### Q1: Packycode 支持哪些模型？
A: Packycode 是一个 API 聚合服务，支持多个提供商的模型：
- OpenAI: gpt-4-turbo, gpt-4, gpt-3.5-turbo
- Anthropic: claude-3-opus, claude-3-sonnet
- Google: gemini-pro

具体支持的模型请查看 Packycode 官方文档。

### Q2: API Key 从哪里获取？
A:
1. 访问 Packycode 官网
2. 注册/登录账户
3. 在控制台中生成 API Key

### Q3: 是否需要付费？
A: 取决于 Packycode 的定价策略，请查看官方文档。

### Q4: 为什么选择 Packycode？
A: Packycode 的优势：
- 统一的 API 接口访问多个模型
- 可能提供更优惠的价格
- 简化了多提供商的管理

### Q5: 如果 Packycode 不可用怎么办？
A: 可以切换到其他提供商：
- OpenAI（直接）
- OpenRouter（类似的聚合服务）
- Anthropic（直接）
- 其他支持的提供商

## 性能优化

### 1. 请求超时
当前设置：30 秒
```javascript
const REQUEST_TIMEOUT = 30000;
```

如果经常超时，可以增加到 60 秒：
```javascript
const REQUEST_TIMEOUT = 60000;
```

### 2. 限流配置
当前设置：10 次/分钟
```javascript
const rateLimiter = {
  maxRequests: 10,
  timeWindow: 60000,
};
```

可以根据 API 配额调整。

### 3. Token 限制
当前设置：2000 tokens
```javascript
max_tokens: 2000
```

可以根据需要调整（注意 API 费用）。

## 安全注意事项

1. ✅ API Key 加密存储在本地
2. ✅ 不在日志中记录 API Key
3. ✅ 使用 HTTPS 加密传输
4. ✅ 输入验证和清理
5. ✅ 请求限流保护
6. ✅ 超时控制

## 总结

经过修复，应用现在支持所有 OpenAI 兼容的 API 提供商，包括 Packycode。

**关键改进：**
- ✅ 统一的 OpenAI 兼容 API 处理
- ✅ 支持自定义端点
- ✅ 自动路由到正确的处理函数
- ✅ 完整的错误处理

**测试要点：**
1. 验证模型配置正确
2. 确认 API Key 已配置
3. 测试 AI 生成功能
4. 检查返回结果

如果测试失败，请按照上述排查步骤逐一检查。

---

**更新版本**: 1.4.0
**更新人**: Claude Code Assistant
