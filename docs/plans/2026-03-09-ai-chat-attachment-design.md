# AI 对话窗口附件功能设计文档

**日期**: 2026-03-09
**状态**: 已批准
**作者**: Claude Code

## 概述

为 AI 对话窗口（AIPanel 和 AIDetachedDialog）添加附件选择和上传功能，允许用户选择笔记中已有的附件或上传新附件，将附件内容作为上下文发送给 AI 进行分析和讨论。

## 需求

1. **选择已有附件**：从当前笔记的附件列表中选择一个或多个附件
2. **上传新附件**：上传新文件并自动保存到当前笔记的附件列表
3. **附件同步**：AI 对话窗口的附件列表与笔记附件列表保持同步
4. **多选支持**：支持同时选择多个附件
5. **上下文发送**：选中的附件内容作为系统提示词的一部分发送给 AI

## 设计方案

### 方案选择

采用**独立的附件选择区域**方案：

- 在输入框上方添加可折叠的附件选择区域
- 显示"📎 选择附件"和"➕ 上传新附件"按钮
- 选中的附件以标签形式显示，可单独移除
- 类似现有的"参考图"功能，用户学习成本低

### 架构设计

#### 核心功能模块

1. **附件选择器组件**
   - 显示附件选择和上传按钮
   - 展开/收起附件列表
   - 附件列表显示（带复选框）
   - 选中附件的标签显示

2. **状态管理**
   - `selectedAttachments`: 当前选中的附件列表（数组）
   - `showAttachmentList`: 是否显示附件列表（布尔值）
   - `attachments`: 当前笔记的所有附件（从 props 传入）
   - `isLoadingAttachments`: 是否正在读取附件内容（布尔值）

3. **数据流**
   - 从 `App.jsx` 传入当前笔记的附件列表
   - 用户选择附件 → 更新 `selectedAttachments` 状态
   - 用户上传新附件 → 调用 `onAddAttachment` 回调 → 附件列表更新
   - 发送消息时 → 读取选中附件的内容 → 添加到系统提示词

4. **集成点**
   - 修改 `AIPanel.jsx` 和 `AIDetachedDialog.jsx`
   - 复用现有的 `window.electronAPI.attachment.readFile()` 读取附件内容
   - 复用现有的 `window.electronAPI.attachment.pickAndSave()` 上传新附件
   - 复用现有的 `window.electronAPI.attachment.extractPdfText()` 提取 PDF 文本
   - 在 `handleSend()` 和 `handleAutoGenerate()` 中添加附件内容处理逻辑

#### 技术实现

- 使用 React Hooks 管理状态
- 附件内容读取使用异步操作
- 支持文本文件、PDF（提取文本）、图片（文件名描述）

### 组件设计

#### UI 结构

```
chat-input-area
├── attachment-selector-area (新增)
│   ├── attachment-buttons-row
│   │   ├── btn-select-attachments (📎 选择附件)
│   │   └── btn-upload-attachment (➕ 上传新附件)
│   ├── attachment-list (可展开/收起)
│   │   └── attachment-item × N
│   │       ├── checkbox
│   │       ├── file-icon
│   │       ├── file-name
│   │       └── file-size
│   └── selected-attachments-tags
│       └── attachment-tag × N
│           ├── file-name
│           └── remove-button (×)
├── reference-image-row (现有，仅图片模型)
├── textarea (现有)
└── input-actions (现有)
```

#### 组件状态

```javascript
// AIPanel.jsx / AIDetachedDialog.jsx 新增状态
const [selectedAttachments, setSelectedAttachments] = useState([]);
const [showAttachmentList, setShowAttachmentList] = useState(false);
const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
```

#### Props 传递

```javascript
// App.jsx 需要传递给 AIPanel/AIDetachedDialog
<AIPanel
  // ... 现有 props
  attachments={attachments} // 当前笔记的附件列表
  onAddAttachment={handleAddAttachment} // 上传新附件的回调
/>
```

#### 附件数据结构

```javascript
// 选中的附件对象
{
  id: number,           // 附件 ID
  fileName: string,     // 文件名
  fileType: string,     // MIME 类型
  size: number,         // 文件大小
  content?: string      // 读取的文件内容（发送时才读取）
}
```

### 数据流设计

#### 1. 附件选择流程

```
用户点击"选择附件"
→ 展开附件列表 (showAttachmentList = true)
→ 用户勾选附件
→ 更新 selectedAttachments 状态
→ 在标签区域显示选中的附件
→ 用户可以点击 × 移除某个附件
```

#### 2. 上传新附件流程

```
用户点击"上传新附件"
→ 调用 window.electronAPI.attachment.pickAndSave(currentNoteId)
→ 返回新附件对象
→ 调用 onAddAttachment 回调更新 App.jsx 的 attachments 状态
→ AIPanel 通过 props 接收更新后的 attachments
→ 自动将新上传的附件添加到 selectedAttachments
```

#### 3. 发送消息流程（核心逻辑）

```javascript
const handleSend = async () => {
  // ... 现有验证逻辑

  // 读取选中附件的内容
  let attachmentContext = '';
  if (selectedAttachments.length > 0) {
    setIsLoadingAttachments(true);
    try {
      const attachmentContents = await Promise.all(
        selectedAttachments.map(async (att) => {
          const result = await window.electronAPI.attachment.readFile(
            currentNoteId,
            att.fileName
          );

          // 根据文件类型处理内容
          if (att.fileType === 'application/pdf') {
            // PDF 提取文本
            const pdfText = await window.electronAPI.attachment.extractPdfText(
              currentNoteId,
              att.fileName
            );
            return `[附件: ${att.fileName}]\n${pdfText}`;
          } else if (att.fileType.startsWith('image/')) {
            // 图片附件（暂时只提供文件名）
            return `[图片附件: ${att.fileName}]`;
          } else {
            // 文本文件
            return `[附件: ${att.fileName}]\n${result.content}`;
          }
        })
      );

      attachmentContext = attachmentContents.join('\n\n');
    } catch (error) {
      setErrorMsg('读取附件失败: ' + error.message);
      setIsLoadingAttachments(false);
      return;
    }
    setIsLoadingAttachments(false);
  }

  // 构建系统提示词
  let systemPrompt = '';
  if (attachmentContext) {
    systemPrompt += `以下是用户提供的附件内容：\n\n${attachmentContext}\n\n`;
  }
  if (useNoteContext && noteContent) {
    systemPrompt += `当前笔记内容：\n${noteContent}\n\n`;
  }
  if (systemPrompt) {
    systemPrompt += '请基于以上内容回答用户的问题。';
  }

  // ... 继续现有的发送逻辑
};
```

#### 4. 状态同步

- `attachments` 从 `App.jsx` 通过 props 传入，保持与笔记附件列表同步
- 当用户切换笔记时，`currentNoteId` 变化，`attachments` 更新，自动清空 `selectedAttachments`
- 当用户上传新附件时，通过回调更新 `App.jsx` 的状态，然后通过 props 传回来

### 错误处理

#### 需要处理的错误场景

1. **附件读取失败**
   - 场景：文件被删除、权限问题、文件损坏
   - 处理：显示错误提示，跳过该附件，继续处理其他附件

   ```javascript
   try {
     const result = await window.electronAPI.attachment.readFile(...);
   } catch (error) {
     console.error(`读取附件 ${att.fileName} 失败:`, error);
     return `[附件 ${att.fileName} 读取失败]`;
   }
   ```

2. **PDF 文本提取失败**
   - 场景：PDF 加密、格式不支持
   - 处理：降级为文件名提示

   ```javascript
   const pdfText = await window.electronAPI.attachment.extractPdfText(...);
   if (!pdfText || pdfText.trim() === '') {
     return `[PDF 附件: ${att.fileName}，无法提取文本内容]`;
   }
   ```

3. **上传新附件失败**
   - 场景：用户取消选择、磁盘空间不足
   - 处理：静默处理（用户取消）或显示错误提示

   ```javascript
   const newAttachment =
     await window.electronAPI.attachment.pickAndSave(currentNoteId);
   if (!newAttachment) {
     // 用户取消，不显示错误
     return;
   }
   ```

4. **附件内容过大**
   - 场景：附件内容超过 AI 模型的上下文限制
   - 处理：截断内容并提示用户

   ```javascript
   const MAX_ATTACHMENT_SIZE = 50000; // 字符数限制
   if (content.length > MAX_ATTACHMENT_SIZE) {
     content =
       content.substring(0, MAX_ATTACHMENT_SIZE) + '\n\n[内容过长，已截断...]';
   }
   ```

5. **没有选中笔记**
   - 场景：`currentNoteId` 为空
   - 处理：禁用附件功能，显示提示
   ```javascript
   {
     !currentNoteId && <p className="hint">请先选择一个笔记</p>;
   }
   ```

#### 用户体验优化

- 读取附件时显示加载状态："正在读取附件..."
- 发送按钮在读取附件期间禁用
- 错误信息清晰明确，告诉用户具体哪个附件出错

### 测试策略

#### 功能测试场景

1. **基础附件选择**
   - 点击"选择附件"按钮，附件列表正确展开
   - 勾选附件后，标签正确显示
   - 点击标签的 × 按钮，附件正确移除
   - 选择多个附件，所有附件都正确显示

2. **上传新附件**
   - 点击"上传新附件"，文件选择对话框打开
   - 选择文件后，附件保存成功
   - 新附件自动添加到选中列表
   - 附件列表与笔记附件面板同步

3. **发送消息与附件**
   - 选中文本附件，发送消息，AI 能基于附件内容回答
   - 选中 PDF 附件，文本正确提取并发送
   - 选中多个附件，所有内容都包含在上下文中
   - 同时使用"笔记上下文"和附件，两者都正确发送

4. **边界情况**
   - 没有附件时，按钮显示正确的提示
   - 切换笔记后，选中的附件自动清空
   - 附件被删除后，选中列表正确更新
   - 发送消息后，选中的附件保持不变（可继续使用）

5. **错误处理**
   - 附件读取失败时，显示错误提示
   - PDF 提取失败时，降级处理
   - 附件内容过大时，正确截断

#### 集成测试

- AIPanel 和 AIDetachedDialog 两个组件都正确实现
- 独立窗口中的附件功能与主面板一致
- 附件功能不影响现有的参考图功能

#### 用户体验测试

- 操作流畅，无明显卡顿
- 加载状态清晰可见
- 错误提示友好易懂
- UI 布局合理，不遮挡其他内容

## 实现计划

实现将分为以下步骤：

1. **修改 App.jsx**
   - 添加 `attachments` 和 `onAddAttachment` props 传递给 AIPanel 和 AIDetachedDialog

2. **修改 AIPanel.jsx**
   - 添加附件选择器 UI
   - 实现附件选择、上传、移除逻辑
   - 修改 `handleSend()` 和 `handleAutoGenerate()` 添加附件处理

3. **修改 AIDetachedDialog.jsx**
   - 与 AIPanel.jsx 相同的修改

4. **添加样式**
   - 在 AIPanel.css 和 AIDetachedDialog.css 中添加附件选择器样式

5. **测试**
   - 功能测试
   - 边界测试
   - 集成测试

## 技术依赖

- React 18.2.0
- 现有的 Electron API：
  - `window.electronAPI.attachment.readFile()`
  - `window.electronAPI.attachment.pickAndSave()`
  - `window.electronAPI.attachment.extractPdfText()`
- 现有的数据服务：
  - `attachmentService` (dataService.js)

## 风险和限制

1. **附件内容大小限制**：大文件可能超过 AI 模型的上下文限制，需要截断
2. **PDF 提取质量**：某些 PDF 格式可能无法正确提取文本
3. **图片附件**：当前设计只发送文件名，未来可能需要支持图片内容分析
4. **性能**：读取多个大附件可能需要较长时间，需要良好的加载状态提示

## 未来扩展

1. **图片内容分析**：支持将图片内容发送给支持视觉的 AI 模型
2. **附件预览**：在选择附件时提供快速预览
3. **附件缓存**：缓存已读取的附件内容，避免重复读取
4. **智能截断**：根据 AI 模型的上下文限制智能截断附件内容

## 总结

本设计方案为 AI 对话窗口添加了完整的附件功能，支持选择已有附件和上传新附件，将附件内容作为上下文发送给 AI。设计充分考虑了用户体验、错误处理和扩展性，与现有功能良好集成。
