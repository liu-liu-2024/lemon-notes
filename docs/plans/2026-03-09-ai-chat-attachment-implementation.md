# AI 对话窗口附件功能实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**目标**: 为 AI 对话窗口添加附件选择和上传功能，支持将附件内容作为上下文发送给 AI

**架构**: 在 AIPanel 和 AIDetachedDialog 组件中添加附件选择器 UI，通过 props 接收附件列表，在发送消息时读取附件内容并添加到系统提示词中

**技术栈**: React 18.2.0, Electron 28.0.0, 现有的 Electron API (attachment.readFile, attachment.pickAndSave, attachment.extractPdfText)

---

## Task 1: 修改 App.jsx 传递附件相关 props

**文件**:

- Modify: `src/App.jsx:414-437` (AIPanel 组件调用)
- Modify: `src/App.jsx:414-437` (AIDetachedDialog 通过 AIPanel 传递)

**步骤 1: 为 AIPanel 添加 attachments 和 onAddAttachment props**

在 `src/App.jsx` 中找到 AIPanel 组件的调用位置（约第 414 行），添加两个新的 props：

```jsx
<AIPanel
  isVisible={showAIPanel}
  onClose={() => setShowAIPanel(false)}
  selectedText={selectedText}
  requestId={aiRequestId}
  modelsVersion={modelsVersion}
  noteContent={currentNote ? currentNote.content : ''}
  onInsert={handleInsertFromAI}
  onSaveAsAttachment={handleSaveAsAttachment}
  currentNoteId={currentNote?.id}
  attachments={attachments} // 新增
  onAddAttachment={handleAddAttachment} // 新增
/>
```

**步骤 2: 验证 props 传递**

运行应用，打开 React DevTools，检查 AIPanel 组件是否正确接收到 `attachments` 和 `onAddAttachment` props。

**步骤 3: 提交更改**

```bash
git add src/App.jsx
git commit -m "feat: 为 AIPanel 添加附件相关 props

- 添加 attachments prop 传递当前笔记的附件列表
- 添加 onAddAttachment prop 用于上传新附件

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 2: 在 AIPanel.jsx 中添加附件选择器状态和 UI

**文件**:

- Modify: `src/components/AIPanel.jsx:6-16` (添加 props)
- Modify: `src/components/AIPanel.jsx:17-31` (添加状态)
- Modify: `src/components/AIPanel.jsx:562-639` (添加 UI)

**步骤 1: 添加新的 props 接收**

在 AIPanel 函数参数中添加新的 props：

```jsx
function AIPanel({
  isVisible,
  onClose,
  selectedText,
  requestId,
  modelsVersion,
  noteContent,
  onInsert,
  onSaveAsAttachment,
  currentNoteId,
  attachments,  // 新增
  onAddAttachment,  // 新增
}) {
```

**步骤 2: 添加附件相关状态**

在现有状态声明后添加：

```jsx
const [selectedAttachments, setSelectedAttachments] = useState([]);
const [showAttachmentList, setShowAttachmentList] = useState(false);
const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
```

**步骤 3: 添加切换笔记时清空选中附件的 effect**

```jsx
useEffect(() => {
  // 切换笔记时清空选中的附件
  setSelectedAttachments([]);
}, [currentNoteId]);
```

**步骤 4: 添加附件选择处理函数**

```jsx
const handleToggleAttachment = (attachment) => {
  setSelectedAttachments((prev) => {
    const exists = prev.find((a) => a.id === attachment.id);
    if (exists) {
      return prev.filter((a) => a.id !== attachment.id);
    } else {
      return [...prev, attachment];
    }
  });
};

const handleRemoveAttachment = (attachmentId) => {
  setSelectedAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
};

const handleUploadAttachment = async () => {
  if (!currentNoteId) return;

  const newAttachment =
    await window.electronAPI.attachment.pickAndSave(currentNoteId);

  if (!newAttachment) {
    // 用户取消
    return;
  }

  // 调用回调更新 App.jsx 的状态
  if (onAddAttachment) {
    await onAddAttachment();
  }

  // 自动选中新上传的附件
  setSelectedAttachments((prev) => [...prev, newAttachment]);
};
```

**步骤 5: 在 chat-input-area 前添加附件选择器 UI**

在 `<div className="chat-input-area">` 之前添加：

```jsx
{
  /* 附件选择器区域 */
}
{
  currentNoteId && (
    <div className="attachment-selector-area">
      <div className="attachment-buttons-row">
        <button
          className="btn-select-attachments"
          onClick={() => setShowAttachmentList(!showAttachmentList)}
          disabled={isGenerating}
        >
          📎 选择附件{' '}
          {attachments && attachments.length > 0 && `(${attachments.length})`}
        </button>
        <button
          className="btn-upload-attachment"
          onClick={handleUploadAttachment}
          disabled={isGenerating}
        >
          ➕ 上传新附件
        </button>
      </div>

      {/* 附件列表 */}
      {showAttachmentList && attachments && attachments.length > 0 && (
        <div className="attachment-list">
          {attachments.map((att) => {
            const isSelected = selectedAttachments.some((a) => a.id === att.id);
            return (
              <div key={att.id} className="attachment-item">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => handleToggleAttachment(att)}
                />
                <span className="file-icon">📄</span>
                <span className="file-name">{att.fileName}</span>
                <span className="file-size">
                  {(att.size / 1024).toFixed(1)} KB
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* 选中的附件标签 */}
      {selectedAttachments.length > 0 && (
        <div className="selected-attachments-tags">
          {selectedAttachments.map((att) => (
            <div key={att.id} className="attachment-tag">
              <span className="tag-name">{att.fileName}</span>
              <button
                className="tag-remove"
                onClick={() => handleRemoveAttachment(att.id)}
                title="移除"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

**步骤 6: 验证 UI 显示**

运行应用，打开 AI 对话面板，检查：

- 附件选择器区域是否正确显示
- 点击"选择附件"按钮，附件列表是否展开
- 勾选附件后，标签是否正确显示
- 点击标签的 × 按钮，附件是否正确移除

**步骤 7: 提交更改**

```bash
git add src/components/AIPanel.jsx
git commit -m "feat: 在 AIPanel 中添加附件选择器 UI

- 添加 attachments 和 onAddAttachment props 接收
- 添加附件选择相关状态管理
- 实现附件选择、上传、移除逻辑
- 添加附件选择器 UI 组件

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 3: 在 AIPanel.jsx 中实现附件内容读取和发送逻辑

**文件**:

- Modify: `src/components/AIPanel.jsx:231-301` (handleSend 函数)
- Modify: `src/components/AIPanel.jsx:65-130` (handleAutoGenerate 函数)

**步骤 1: 创建读取附件内容的辅助函数**

在组件内部添加：

```jsx
const readAttachmentContent = async (attachment) => {
  const MAX_ATTACHMENT_SIZE = 50000;

  try {
    // 根据文件类型处理内容
    if (attachment.fileType === 'application/pdf') {
      // PDF 提取文本
      const pdfText = await window.electronAPI.attachment.extractPdfText(
        currentNoteId,
        attachment.fileName
      );

      if (!pdfText || pdfText.trim() === '') {
        return `[PDF 附件: ${attachment.fileName}，无法提取文本内容]`;
      }

      let content = pdfText;
      if (content.length > MAX_ATTACHMENT_SIZE) {
        content =
          content.substring(0, MAX_ATTACHMENT_SIZE) +
          '\n\n[内容过长，已截断...]';
      }

      return `[附件: ${attachment.fileName}]\n${content}`;
    } else if (attachment.fileType.startsWith('image/')) {
      // 图片附件（暂时只提供文件名）
      return `[图片附件: ${attachment.fileName}]`;
    } else {
      // 文本文件
      const result = await window.electronAPI.attachment.readFile(
        currentNoteId,
        attachment.fileName
      );

      let content = result.content;
      if (content.length > MAX_ATTACHMENT_SIZE) {
        content =
          content.substring(0, MAX_ATTACHMENT_SIZE) +
          '\n\n[内容过长，已截断...]';
      }

      return `[附件: ${attachment.fileName}]\n${content}`;
    }
  } catch (error) {
    console.error(`读取附件 ${attachment.fileName} 失败:`, error);
    return `[附件 ${attachment.fileName} 读取失败]`;
  }
};
```

**步骤 2: 修改 handleSend 函数添加附件处理**

在 `handleSend` 函数中，在构建系统提示词之前添加附件内容读取：

```jsx
const handleSend = async () => {
  if (!selectedModel) {
    setErrorMsg('请先选择一个 AI 模型');
    return;
  }

  if (!inputText.trim()) return;

  // 添加用户消息到历史
  const userMessage = { role: 'user', content: inputText.trim() };
  const newMessages = [...messages, userMessage];
  setMessages(newMessages);
  setInputText('');
  setIsGenerating(true);
  setErrorMsg(null);
  setIsTruncated(false);

  try {
    // 获取 API Key
    const apiKey = await apiKeyService.getByProvider(selectedModel.provider);

    if (!apiKey) {
      setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
      setIsGenerating(false);
      return;
    }

    // 读取选中附件的内容
    let attachmentContext = '';
    if (selectedAttachments.length > 0) {
      setIsLoadingAttachments(true);
      try {
        const attachmentContents = await Promise.all(
          selectedAttachments.map((att) => readAttachmentContent(att))
        );
        attachmentContext = attachmentContents.join('\n\n');
      } catch (error) {
        setErrorMsg('读取附件失败: ' + error.message);
        setIsLoadingAttachments(false);
        setIsGenerating(false);
        return;
      }
      setIsLoadingAttachments(false);
    }

    // 构建系统提示词（如果启用笔记上下文或有附件）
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

    // 调用 AI API（通过主进程）
    const result = await window.electronAPI.ai.generateText({
      provider: selectedModel.provider,
      model: selectedModel.model_identifier,
      apiKey: apiKey,
      apiEndpoint: selectedModel.api_endpoint,
      modelType: selectedModel.model_type,
      messages: newMessages,
      systemPrompt: systemPrompt,
      referenceImage:
        selectedModel.model_type === 'image' ? referenceImage : null,
    });

    if (result.success) {
      // 添加 AI 回复到历史
      const assistantMessage = {
        role: 'assistant',
        content: result.content,
        type: result.type === 'image' ? 'image' : 'text',
      };
      setMessages([...newMessages, assistantMessage]);
      if (result.finishReason === 'length') {
        setIsTruncated(true);
      }
    } else {
      setErrorMsg(`生成失败: ${result.error}`);
      // 移除失败的用户消息
      setMessages(messages);
    }
  } catch (error) {
    console.error('Generation error:', error);
    setErrorMsg('生成失败，请检查网络连接和 API 配置');
    // 移除失败的用户消息
    setMessages(messages);
  } finally {
    setIsGenerating(false);
  }
};
```

**步骤 3: 修改 handleAutoGenerate 函数添加附件处理**

使用相同的逻辑修改 `handleAutoGenerate` 函数。

**步骤 4: 修改发送按钮禁用条件**

在发送按钮的 `disabled` 属性中添加 `isLoadingAttachments`：

```jsx
<button
  className="btn-primary"
  onClick={handleSend}
  disabled={
    isGenerating ||
    isLoadingAttachments ||
    models.length === 0 ||
    !inputText.trim()
  }
>
  {isLoadingAttachments ? '读取附件中...' : isGenerating ? '发送中...' : '发送'}
</button>
```

**步骤 5: 测试附件发送功能**

1. 选择一个文本附件，发送消息，检查 AI 是否基于附件内容回答
2. 选择多个附件，检查所有内容是否都包含在上下文中
3. 同时启用"笔记上下文"和附件，检查两者是否都正确发送

**步骤 6: 提交更改**

```bash
git add src/components/AIPanel.jsx
git commit -m "feat: 实现 AIPanel 附件内容读取和发送

- 添加 readAttachmentContent 辅助函数
- 修改 handleSend 和 handleAutoGenerate 添加附件处理
- 支持文本、PDF、图片附件
- 添加内容大小限制和错误处理
- 更新发送按钮状态显示

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 4: 为 AIPanel 添加附件选择器样式

**文件**:

- Modify: `src/components/AIPanel.css` (末尾添加)

**步骤 1: 添加附件选择器样式**

在 `AIPanel.css` 文件末尾添加：

```css
/* 附件选择器区域 */
.attachment-selector-area {
  margin-bottom: 12px;
  padding: 12px;
  background: #f7f6f3;
  border-radius: 6px;
}

.attachment-buttons-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.btn-select-attachments,
.btn-upload-attachment {
  padding: 6px 12px;
  font-size: 13px;
  border: 1px solid #d3d3d3;
  border-radius: 4px;
  background: white;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-select-attachments:hover,
.btn-upload-attachment:hover {
  background: #f0f0f0;
  border-color: #b0b0b0;
}

.btn-select-attachments:disabled,
.btn-upload-attachment:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 附件列表 */
.attachment-list {
  max-height: 200px;
  overflow-y: auto;
  margin-top: 8px;
  padding: 8px;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

.attachment-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
}

.attachment-item:hover {
  background: #f5f5f5;
}

.attachment-item input[type='checkbox'] {
  cursor: pointer;
}

.attachment-item .file-icon {
  font-size: 16px;
}

.attachment-item .file-name {
  flex: 1;
  font-size: 13px;
  color: #37352f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment-item .file-size {
  font-size: 12px;
  color: #9b9a97;
}

/* 选中的附件标签 */
.selected-attachments-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.attachment-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: #e3e2e0;
  border-radius: 4px;
  font-size: 12px;
  color: #37352f;
}

.attachment-tag .tag-name {
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment-tag .tag-remove {
  border: none;
  background: none;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  color: #9b9a97;
  padding: 0;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}

.attachment-tag .tag-remove:hover {
  color: #37352f;
}
```

**步骤 2: 验证样式**

运行应用，检查：

- 附件选择器区域的背景和边距是否正确
- 按钮样式和悬停效果是否正常
- 附件列表的滚动和项目样式是否正确
- 选中的附件标签样式是否美观

**步骤 3: 提交更改**

```bash
git add src/components/AIPanel.css
git commit -m "style: 添加 AIPanel 附件选择器样式

- 添加附件选择器区域样式
- 添加附件列表和项目样式
- 添加选中附件标签样式
- 支持悬停和禁用状态

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 5: 在 AIDetachedDialog.jsx 中实现相同的附件功能

**文件**:

- Modify: `src/components/AIDetachedDialog.jsx:5-14` (添加 props)
- Modify: `src/components/AIDetachedDialog.jsx:15-27` (添加状态)
- Modify: `src/components/AIDetachedDialog.jsx:417-493` (添加 UI)
- Modify: `src/components/AIDetachedDialog.jsx:62-125` (修改 handleSend)

**步骤 1: 复制 AIPanel 的附件相关代码到 AIDetachedDialog**

将以下内容从 AIPanel.jsx 复制到 AIDetachedDialog.jsx：

- Props 接收（attachments, onAddAttachment）
- 状态声明（selectedAttachments, showAttachmentList, isLoadingAttachments）
- useEffect（切换笔记时清空附件）
- 处理函数（handleToggleAttachment, handleRemoveAttachment, handleUploadAttachment, readAttachmentContent）
- UI 组件（attachment-selector-area）
- handleSend 修改（附件内容读取和系统提示词构建）

**步骤 2: 验证独立窗口的附件功能**

1. 打开 AI 对话面板
2. 点击"脱离主界面"按钮
3. 在独立窗口中测试附件选择、上传、发送功能
4. 确认功能与主面板一致

**步骤 3: 提交更改**

```bash
git add src/components/AIDetachedDialog.jsx
git commit -m "feat: 在 AIDetachedDialog 中实现附件功能

- 添加与 AIPanel 相同的附件选择器功能
- 支持附件选择、上传、移除
- 支持附件内容读取和发送
- 保持与主面板功能一致

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 6: 为 AIDetachedDialog 添加附件选择器样式

**文件**:

- Modify: `src/components/AIDetachedDialog.css` (末尾添加)

**步骤 1: 复制 AIPanel.css 的附件样式到 AIDetachedDialog.css**

将 AIPanel.css 中的附件选择器样式复制到 AIDetachedDialog.css 末尾。

**步骤 2: 验证独立窗口的样式**

打开独立窗口，检查附件选择器的样式是否与主面板一致。

**步骤 3: 提交更改**

```bash
git add src/components/AIDetachedDialog.css
git commit -m "style: 添加 AIDetachedDialog 附件选择器样式

- 添加与 AIPanel 相同的附件选择器样式
- 保持独立窗口与主面板样式一致

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 7: 功能测试和边界情况处理

**测试场景**:

**步骤 1: 基础功能测试**

1. 选择文本附件，发送消息，验证 AI 基于附件内容回答
2. 选择 PDF 附件，验证文本正确提取
3. 选择多个附件，验证所有内容都包含在上下文中
4. 同时使用"笔记上下文"和附件，验证两者都正确发送
5. 上传新附件，验证附件保存成功并自动选中
6. 切换笔记，验证选中的附件自动清空

**步骤 2: 边界情况测试**

1. 没有附件时，验证按钮显示正确
2. 附件被删除后，验证选中列表正确更新
3. 发送消息后，验证选中的附件保持不变
4. 测试大文件附件，验证内容正确截断
5. 测试 PDF 提取失败的情况，验证降级处理

**步骤 3: 错误处理测试**

1. 模拟附件读取失败，验证错误提示
2. 模拟 PDF 提取失败，验证降级处理
3. 模拟用户取消上传，验证静默处理

**步骤 4: 集成测试**

1. 验证 AIPanel 和 AIDetachedDialog 功能一致
2. 验证附件功能不影响现有的参考图功能
3. 验证附件列表与笔记附件面板同步

**步骤 5: 记录测试结果**

创建测试报告，记录所有测试场景的结果。

**步骤 6: 修复发现的问题**

根据测试结果修复任何发现的问题。

**步骤 7: 提交测试相关的修复**

```bash
git add .
git commit -m "fix: 修复附件功能测试中发现的问题

- [列出修复的具体问题]

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## 完成标准

- [ ] AIPanel 和 AIDetachedDialog 都实现了附件选择器 UI
- [ ] 可以选择已有附件和上传新附件
- [ ] 选中的附件以标签形式显示，可以移除
- [ ] 发送消息时，附件内容正确添加到系统提示词
- [ ] 支持文本、PDF、图片附件
- [ ] 附件内容过大时正确截断
- [ ] 错误处理完善，用户体验良好
- [ ] 附件列表与笔记附件面板同步
- [ ] 所有测试场景通过
- [ ] 代码已提交到 git

## 技术注意事项

1. **性能优化**: 读取多个大附件时使用 Promise.all 并行处理
2. **错误处理**: 每个附件读取失败不应影响其他附件
3. **用户体验**: 提供清晰的加载状态和错误提示
4. **代码复用**: AIPanel 和 AIDetachedDialog 的代码保持一致

## 未来扩展

1. 支持图片内容分析（需要支持视觉的 AI 模型）
2. 附件预览功能
3. 附件内容缓存
4. 智能截断策略
