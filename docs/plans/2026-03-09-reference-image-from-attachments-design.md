# AI 对话窗口参考图关联附件功能设计文档

**日期**: 2026-03-09
**状态**: 已批准
**作者**: Claude Code

## 概述

为 AI 对话窗口的参考图功能添加"从附件选择"选项，允许用户直接从当前笔记的附件中选择图片作为参考图，而不必每次都重新上传。

## 需求

1. **从附件选择参考图**：用户可以从当前笔记的图片附件中选择参考图
2. **保留上传功能**：保持现有的上传新图片功能
3. **两种方式并存**：用户可以自由选择上传新图片或从附件选择
4. **条件传递**：只有当用户明确选择了参考图时，才传递给 AI

## 设计方案

### 方案选择

采用**双按钮 + 附件图片列表**方案：

- 保留现有的"🖼 上传参考图"按钮
- 添加"📎 从附件选择"按钮
- 点击后展开附件中的图片列表（只显示图片类型）
- 用户点击图片缩略图即可选择
- 列表可以折叠，不占用太多空间

**优点**：

- 功能清晰，两个按钮明确表达两种选择方式
- 与现有附件选择器设计风格一致
- 列表可折叠，灵活性好
- 易于实现，可复用现有代码

### 架构设计

#### 核心功能模块

1. **附件图片选择器**
   - 显示"从附件选择"按钮
   - 展开/收起图片附件列表
   - 图片缩略图显示和选择

2. **状态管理**
   - `showAttachmentImageList`: 控制附件图片列表的显示/隐藏（布尔值）
   - `referenceImage`: 存储选中的参考图（base64，现有状态）
   - `attachments`: 当前笔记的所有附件（从 props 传入，现有）

3. **数据流**
   - 用户点击"从附件选择" → 展开图片附件列表
   - 用户点击图片缩略图 → 读取附件文件
   - 将图片转为 base64 → 设置到 `referenceImage`
   - 发送消息时 → 仅当有参考图时才传递给 AI

4. **集成点**
   - 修改 `AIPanel.jsx` 和 `AIDetachedDialog.jsx`
   - 复用现有的 `window.electronAPI.attachment.readFile()` 读取附件
   - 复用现有的 `referenceImage` 状态管理
   - 修改发送逻辑，只在有参考图时传递

#### 技术实现

- 使用 React Hooks 管理状态
- 使用 `lemon://` 协议显示图片缩略图
- 附件读取使用异步操作
- 过滤只显示图片类型的附件

### 组件设计

#### UI 结构

```
reference-image-row (现有)
├── reference-image-buttons (新增)
│   ├── btn-reference-image (现有："上传参考图")
│   └── btn-select-from-attachments (新增："从附件选择")
├── attachment-image-list (新增，可折叠)
│   └── attachment-image-item × N
│       ├── image-thumbnail (图片缩略图)
│       └── image-name (文件名)
└── reference-image-preview (现有)
    ├── image-thumb
    ├── remove-button
    └── label
```

#### 组件状态

```javascript
// AIPanel.jsx / AIDetachedDialog.jsx 新增状态
const [showAttachmentImageList, setShowAttachmentImageList] = useState(false);
```

#### 处理函数

```javascript
// 切换附件图片列表显示
const handleSelectFromAttachments = () => {
  setShowAttachmentImageList(!showAttachmentImageList);
};

// 选择附件图片作为参考图
const handleSelectAttachmentImage = async (attachment) => {
  try {
    // 读取附件文件
    const result = await window.electronAPI.attachment.readFile(
      currentNoteId,
      attachment.fileName
    );

    // 设置为参考图（假设返回的是 base64）
    setReferenceImage(result.content);
    setShowAttachmentImageList(false);
  } catch (error) {
    console.error('读取附件图片失败:', error);
    setErrorMsg('读取附件图片失败: ' + error.message);
  }
};
```

#### 图片附件过滤

```javascript
// 只显示图片类型的附件
const imageAttachments = attachments.filter(
  (att) => att.fileType && att.fileType.startsWith('image/')
);
```

### 数据流设计

#### 1. 从附件选择参考图的完整流程

```
用户点击"从附件选择"按钮
→ setShowAttachmentImageList(true)
→ 过滤 attachments 获取图片类型附件
→ 显示图片缩略图列表
→ 用户点击某个图片缩略图
→ 调用 handleSelectAttachmentImage(attachment)
→ 读取附件文件：window.electronAPI.attachment.readFile(currentNoteId, fileName)
→ 将图片内容设置为 referenceImage
→ setShowAttachmentImageList(false)
→ 显示参考图预览
```

#### 2. 图片缩略图显示

使用 `lemon://` 协议显示附件图片：

```javascript
<img
  src={`lemon://${currentNoteId}/${attachment.fileName}`}
  alt={attachment.fileName}
  className="attachment-image-thumb"
/>
```

#### 3. 与现有上传功能的兼容

- 保持现有的文件上传功能不变
- 两种方式（上传 / 从附件选择）最终都设置 `referenceImage` 状态
- 发送给 AI 时使用相同的逻辑

#### 4. 发送给 AI 的逻辑（重要）

**只有当用户明确选择了参考图时，才传递给 AI**：

```javascript
// 修改前
referenceImage: selectedModel.model_type === 'image' ? referenceImage : null,

// 修改后
referenceImage:
  selectedModel.model_type === 'image' && referenceImage && referenceImage.trim()
    ? referenceImage
    : undefined, // 不传递该字段
```

这确保：

- 只有图片模型才考虑参考图
- 只有当用户明确选择了参考图（referenceImage 有值）时才传递
- 如果没有选择参考图，则不传递该参数给 AI

#### 5. 状态同步

- 当切换笔记时（`currentNoteId` 变化），清空 `referenceImage` 和 `showAttachmentImageList`
- 当附件列表更新时，自动刷新图片附件列表

### 错误处理

#### 需要处理的错误场景

1. **附件读取失败**
   - 场景：文件被删除、权限问题、文件损坏
   - 处理：显示错误提示，不设置参考图

   ```javascript
   try {
     const result = await window.electronAPI.attachment.readFile(...);
     setReferenceImage(result.content);
   } catch (error) {
     console.error('读取附件图片失败:', error);
     setErrorMsg('读取附件图片失败: ' + error.message);
   }
   ```

2. **没有图片附件**
   - 场景：当前笔记没有图片类型的附件
   - 处理：显示提示信息"当前笔记没有图片附件"

   ```javascript
   {
     imageAttachments.length === 0 && (
       <div className="no-image-attachments">当前笔记没有图片附件</div>
     );
   }
   ```

3. **图片格式不支持**
   - 场景：某些特殊格式的图片可能无法作为参考图
   - 处理：在选择时过滤，只显示常见图片格式（jpg, png, gif, webp）

4. **图片文件过大**
   - 场景：图片文件太大可能导致性能问题
   - 处理：显示警告，但仍允许选择

   ```javascript
   if (attachment.size > 5 * 1024 * 1024) {
     // 5MB
     console.warn('图片文件较大:', attachment.fileName);
   }
   ```

5. **没有选中笔记**
   - 场景：`currentNoteId` 为空
   - 处理：禁用"从附件选择"按钮

   ```javascript
   <button
     disabled={!currentNoteId || imageAttachments.length === 0}
     onClick={handleSelectFromAttachments}
   >
     📎 从附件选择
   </button>
   ```

#### 用户体验优化

- 读取附件时显示加载状态
- 错误信息清晰明确
- 按钮禁用状态有明确的视觉反馈

### 测试策略

#### 功能测试场景

1. **从附件选择参考图**
   - 打开 AI 对话面板，选择图片生成模型
   - 点击"从附件选择"按钮，验证图片列表正确显示
   - 点击某个图片缩略图，验证参考图正确设置
   - 发送消息，验证参考图正确发送给 AI

2. **上传新参考图**
   - 点击"上传参考图"按钮
   - 选择本地图片文件
   - 验证参考图正确显示

3. **两种方式切换**
   - 先从附件选择参考图
   - 再上传新参考图，验证能正确替换
   - 反之亦然

4. **边界情况**
   - 没有图片附件时，验证按钮禁用或显示提示
   - 切换笔记后，验证参考图自动清空
   - 切换到非图片模型，验证参考图区域隐藏
   - 没有选择参考图时，验证不传递给 AI

5. **错误处理**
   - 附件读取失败时，验证错误提示
   - 图片文件损坏时，验证降级处理

#### 集成测试

- 验证 AIPanel 和 AIDetachedDialog 功能一致
- 验证与现有附件功能不冲突
- 验证与现有上传功能不冲突

## 实现计划

实现将分为以下步骤：

1. **修改 AIPanel.jsx**
   - 添加 `showAttachmentImageList` 状态
   - 添加"从附件选择"按钮
   - 添加附件图片列表 UI
   - 实现图片选择逻辑
   - 修改发送逻辑，只在有参考图时传递

2. **修改 AIDetachedDialog.jsx**
   - 与 AIPanel.jsx 相同的修改

3. **添加样式**
   - 在 AIPanel.css 和 AIDetachedDialog.css 中添加附件图片列表样式

4. **测试**
   - 功能测试
   - 边界测试
   - 集成测试

## 技术依赖

- React 18.2.0
- 现有的 Electron API：
  - `window.electronAPI.attachment.readFile()`
- 现有的 `lemon://` 协议用于显示图片
- 现有的附件功能和状态管理

## 风险和限制

1. **图片格式兼容性**：某些特殊格式的图片可能无法正确显示或使用
2. **图片文件大小**：大图片可能影响性能
3. **附件读取性能**：读取附件需要异步操作，可能有延迟

## 未来扩展

1. **图片预览**：在选择前提供更大的预览
2. **图片编辑**：允许裁剪、调整大小等
3. **批量选择**：支持选择多张参考图（如果 AI 模型支持）

## 总结

本设计方案为 AI 对话窗口的参考图功能添加了"从附件选择"选项，允许用户直接使用笔记中已有的图片作为参考图。设计充分考虑了用户体验、错误处理和与现有功能的兼容性。
