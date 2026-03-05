# API Key 管理优化 - 模型添加时配置

## 更新日期
2026-02-28

## 改进说明

根据用户反馈，将 API Key 配置集成到模型添加流程中，使用户在添加模型时就能同时配置对应的 API Key。

## 设计理念

### 原设计问题
- API Key 和模型分开管理，需要在两个标签页之间切换
- 用户添加模型时可能忘记配置 API Key
- 操作流程不够流畅

### 新设计优势
- ✅ 一站式配置：添加模型时同时配置 API Key
- ✅ 智能提示：自动检测该提供商是否已配置 API Key
- ✅ 灵活更新：可以在编辑模型时更新 API Key
- ✅ 保留集中管理：API Keys 标签页仍可用于批量管理

## 功能实现

### 1. 表单字段增强

在添加/编辑模型表单中新增 API Key 字段：

```jsx
<label>
  API Key
  <div className="apikey-input-wrapper">
    {/* 如果已配置，显示状态提示 */}
    {apiKeys[selectedProvider] && (
      <div className="apikey-status-inline">
        <span className="status-badge configured">✓ 已配置</span>
        <code className="apikey-preview">
          sk-proj12...ab34
        </code>
      </div>
    )}

    {/* API Key 输入框 */}
    <input
      type="password"
      value={formData.api_key}
      placeholder={
        apiKeys[selectedProvider]
          ? "留空保持不变，或输入新的 API Key"
          : "输入 API Key"
      }
      required={!apiKeys[selectedProvider]}
    />
  </div>

  {/* 智能提示 */}
  <span className="field-hint">
    {apiKeys[selectedProvider]
      ? "已配置 API Key，留空则保持不变"
      : "此提供商尚未配置 API Key，请输入"}
  </span>
</label>
```

### 2. 智能状态检测

#### 场景 1：提供商已配置 API Key
```
┌─────────────────────────────────────┐
│ API Key                             │
│ ┌─────────────────────────────────┐ │
│ │ ✓ 已配置  sk-proj12...ab34     │ │
│ └─────────────────────────────────┘ │
│ [留空保持不变，或输入新的 API Key] │
│ 已配置 API Key，留空则保持不变      │
└─────────────────────────────────────┘
```
- 显示绿色"已配置"徽章
- 显示部分隐藏的现有 API Key
- 输入框非必填（留空保持不变）
- 提示用户可以留空或更新

#### 场景 2：提供商未配置 API Key
```
┌─────────────────────────────────────┐
│ API Key                             │
│ [输入 API Key]                  *   │
│ 此提供商尚未配置 API Key，请输入    │
└─────────────────────────────────────┘
```
- 不显示状态提示
- 输入框必填（required）
- 提示用户必须输入

### 3. 保存逻辑

```javascript
const handleSubmit = async (e) => {
  e.preventDefault();

  // 1. 如果提供了新的 API Key，先保存
  if (formData.api_key && formData.api_key.trim()) {
    await apiKeyService.set(formData.provider, formData.api_key.trim());
    await loadApiKeys();
  }

  // 2. 保存模型（不包含 api_key 字段）
  const { api_key, ...modelData } = formData;
  if (editingModel) {
    await aiModelService.update(editingModel.id, modelData);
  } else {
    await aiModelService.create(modelData);
  }

  // 3. 清理并刷新
  setShowAddForm(false);
  setEditingModel(null);
  resetForm();
  loadModels();
};
```

**关键点：**
- API Key 和模型数据分开存储
- API Key 存储在 `apiKeyStore`（按提供商）
- 模型数据存储在 `aiModelStore`（不包含 API Key）
- 只有在提供了新 API Key 时才更新

### 4. 编辑模型时的处理

```javascript
const handleEdit = (model) => {
  setEditingModel(model);
  setSelectedProvider(model.provider);
  setFormData({
    name: model.name,
    provider: model.provider,
    model_identifier: model.model_identifier,
    model_type: model.model_type,
    api_endpoint: model.api_endpoint || '',
    api_key: '', // 编辑时不显示现有的 API Key
    parameters: model.parameters || '{}'
  });
  setShowAddForm(true);
};
```

**安全考虑：**
- 编辑模型时，API Key 字段默认为空
- 不会在表单中回显现有的 API Key（安全）
- 只在状态提示区域显示部分隐藏的 Key

## 用户操作流程

### 添加新模型（提供商未配置 API Key）

1. 点击"添加模型"
2. 选择提供商（如 OpenAI）
3. 看到提示："此提供商尚未配置 API Key，请输入"
4. 填写模型信息
5. **必须输入 API Key**（必填字段）
6. 点击"添加模型"
7. ✅ 模型和 API Key 同时保存

### 添加新模型（提供商已配置 API Key）

1. 点击"添加模型"
2. 选择提供商（如 OpenAI）
3. 看到提示："✓ 已配置 sk-proj12...ab34"
4. 填写模型信息
5. API Key 字段可以留空（使用现有的）
6. 点击"添加模型"
7. ✅ 模型保存，使用现有 API Key

### 编辑模型并更新 API Key

1. 点击模型卡片的"编辑"按钮
2. 看到提示："✓ 已配置 sk-proj12...ab34"
3. 修改模型信息
4. 在 API Key 字段输入新的 Key
5. 点击"更新模型"
6. ✅ 模型和 API Key 都更新

### 编辑模型但不更新 API Key

1. 点击模型卡片的"编辑"按钮
2. 看到提示："✓ 已配置 sk-proj12...ab34"
3. 修改模型信息
4. API Key 字段留空
5. 点击"更新模型"
6. ✅ 只更新模型，API Key 保持不变

## 界面设计

### API Key 输入区域样式

```css
.apikey-input-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.apikey-status-inline {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background-color: #f0f9ff;
  border-radius: 4px;
  border: 1px solid #bae6fd;
}

.apikey-preview {
  font-size: 12px;
  color: #0369a1;
  font-family: 'Courier New', monospace;
}
```

**视觉效果：**
- 浅蓝色背景的状态提示框
- 绿色"已配置"徽章
- 等宽字体显示部分隐藏的 Key
- 清晰的视觉层次

## 数据流程

### 添加模型时的数据流

```
用户输入
  ↓
formData {
  name: "GPT-4 Turbo",
  provider: "openai",
  model_identifier: "gpt-4-turbo-preview",
  model_type: "text",
  api_endpoint: "https://api.openai.com/v1",
  api_key: "sk-proj1234567890abcdef",
  parameters: "{}"
}
  ↓
handleSubmit()
  ↓
1. apiKeyService.set("openai", "sk-proj1234567890abcdef")
   → 存储到 apiKeyStore
  ↓
2. aiModelService.create({
     name: "GPT-4 Turbo",
     provider: "openai",
     model_identifier: "gpt-4-turbo-preview",
     model_type: "text",
     api_endpoint: "https://api.openai.com/v1",
     parameters: "{}"
   })
   → 存储到 aiModelStore（不包含 api_key）
  ↓
3. 刷新列表
```

### 数据存储结构

#### apiKeyStore
```javascript
[
  {
    provider: "openai",
    api_key: "sk-proj1234567890abcdef",
    created_at: "2026-02-28T15:30:00.000Z",
    updated_at: "2026-02-28T15:30:00.000Z"
  },
  {
    provider: "anthropic",
    api_key: "sk-ant-api03-xyz...",
    created_at: "2026-02-28T15:31:00.000Z",
    updated_at: "2026-02-28T15:31:00.000Z"
  }
]
```

#### aiModelStore
```javascript
[
  {
    id: 1709132400000,
    name: "GPT-4 Turbo",
    provider: "openai",
    model_identifier: "gpt-4-turbo-preview",
    model_type: "text",
    api_endpoint: "https://api.openai.com/v1",
    parameters: "{}",
    is_enabled: true,
    is_default: false,
    created_at: "2026-02-28T15:30:00.000Z",
    updated_at: "2026-02-28T15:30:00.000Z"
  }
]
```

**关键点：**
- API Key 按提供商存储，一个提供商一个 Key
- 模型数据不包含 API Key
- 使用时通过 `provider` 字段关联

## 安全性

### 1. 密码输入框
```jsx
<input type="password" />
```
- 输入时不显示明文
- 防止肩窥攻击

### 2. 不回显现有 Key
```javascript
api_key: '' // 编辑时不显示现有的 API Key
```
- 编辑模型时，API Key 字段为空
- 只在状态提示中显示部分隐藏的 Key

### 3. 部分隐藏显示
```javascript
{apiKeys[selectedProvider].substring(0, 8)}...
{apiKeys[selectedProvider].substring(apiKeys[selectedProvider].length - 4)}
```
- 只显示前 8 位和后 4 位
- 示例：`sk-proj12...ab34`

### 4. 本地加密存储
- 使用 localforage 存储
- 数据加密保存在 IndexedDB
- 不会发送到服务器

## 兼容性

### 与现有功能的兼容

1. **API Keys 标签页仍然保留**
   - 可以集中查看所有提供商的 API Key 状态
   - 可以批量管理 API Key
   - 可以删除不需要的 API Key

2. **两种方式都可以配置 API Key**
   - 方式 1：添加模型时配置（推荐）
   - 方式 2：在 API Keys 标签页配置

3. **数据一致性**
   - 两种方式操作的是同一个数据源
   - 在任何地方更新 API Key 都会立即生效

## 优势总结

### 用户体验
- ✅ 一站式配置，减少操作步骤
- ✅ 智能提示，清晰的状态反馈
- ✅ 灵活更新，可选择是否更新 Key
- ✅ 安全可靠，密码输入 + 部分隐藏

### 技术实现
- ✅ 数据分离，API Key 和模型独立存储
- ✅ 关联查询，通过 provider 字段关联
- ✅ 条件必填，根据状态动态设置 required
- ✅ 安全处理，不在模型数据中存储 Key

### 向后兼容
- ✅ 保留 API Keys 标签页
- ✅ 支持两种配置方式
- ✅ 数据结构不变
- ✅ 现有功能不受影响

## 测试场景

### 场景 1：首次添加模型
- [ ] 选择未配置 API Key 的提供商
- [ ] 验证 API Key 字段为必填
- [ ] 输入 API Key 并保存
- [ ] 验证模型和 API Key 都保存成功

### 场景 2：添加同提供商的第二个模型
- [ ] 选择已配置 API Key 的提供商
- [ ] 验证显示"已配置"状态
- [ ] API Key 字段留空
- [ ] 验证模型保存成功，使用现有 Key

### 场景 3：编辑模型并更新 API Key
- [ ] 编辑现有模型
- [ ] 输入新的 API Key
- [ ] 验证 API Key 更新成功
- [ ] 验证其他同提供商的模型也使用新 Key

### 场景 4：编辑模型但不更新 API Key
- [ ] 编辑现有模型
- [ ] API Key 字段留空
- [ ] 验证只更新模型信息
- [ ] 验证 API Key 保持不变

### 场景 5：切换提供商
- [ ] 在表单中切换提供商
- [ ] 验证 API Key 字段清空
- [ ] 验证状态提示更新
- [ ] 验证端点自动填充

## 文件修改清单

### 修改的文件

1. **src/components/AIModelManager.jsx**
   - 在 `formData` 中添加 `api_key` 字段
   - 修改 `handleSubmit` 函数，先保存 API Key 再保存模型
   - 修改 `handleEdit` 函数，API Key 字段默认为空
   - 修改 `handleProviderChange` 函数，切换时清空 API Key
   - 修改 `resetForm` 函数，包含 API Key 字段
   - 在表单中添加 API Key 输入区域

2. **src/components/AIModelManager.css**
   - 添加 `.apikey-input-wrapper` 样式
   - 添加 `.apikey-status-inline` 样式
   - 添加 `.apikey-preview` 样式

### 未修改的文件
- `src/services/dataService.js` - 数据服务保持不变
- `src/utils/aiProviders.js` - 提供商配置保持不变

## 后续优化建议

### 1. API Key 验证
在保存前验证 API Key 格式：
```javascript
const validateApiKey = (provider, key) => {
  const patterns = {
    openai: /^sk-[a-zA-Z0-9]{48}$/,
    anthropic: /^sk-ant-api03-[a-zA-Z0-9-_]{95}$/,
    // ... 其他提供商
  };
  return patterns[provider]?.test(key) ?? true;
};
```

### 2. 测试连接
添加"测试连接"按钮，验证 API Key 是否有效：
```jsx
<button
  type="button"
  onClick={() => testConnection(formData.provider, formData.api_key)}
>
  测试连接
</button>
```

### 3. API Key 强度提示
显示 API Key 的安全强度：
- 长度检查
- 字符复杂度
- 是否包含特殊字符

### 4. 批量导入
支持从文件导入多个 API Key：
```javascript
const handleImportKeys = (file) => {
  // 解析 JSON 或 CSV 文件
  // 批量保存 API Key
};
```

## 总结

此次优化将 API Key 配置集成到模型添加流程中，实现了：
- 更流畅的用户体验
- 智能的状态检测
- 灵活的更新机制
- 完善的安全保护

用户现在可以在添加模型时一次性完成所有配置，大大简化了操作流程。

---

**更新版本**: 1.3.1
**更新人**: Claude Code Assistant
