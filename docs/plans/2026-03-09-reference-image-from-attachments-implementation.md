# AI 对话窗口参考图关联附件功能实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**目标**: 为 AI 对话窗口添加从附件选择参考图的功能，用户可以直接使用笔记中已有的图片作为参考图

**架构**: 在参考图区域添加"从附件选择"按钮，点击后展开图片附件列表，用户选择后读取图片文件并设置为参考图。修改发送逻辑，只在有参考图时传递给 AI。

**技术栈**: React 18.2.0, Electron 28.0.0, 现有的 Electron API (attachment.readFile), lemon:// 协议

---

## Task 1: 在 AIPanel.jsx 中添加状态和处理函数

**文件**:

- Modify: `src/components/AIPanel.jsx:29-33` (添加状态)
- Modify: `src/components/AIPanel.jsx` (添加处理函数)

**步骤 1: 添加 showAttachmentImageList 状态**

在现有的 `referenceImage` 状态后添加：

```javascript
const [referenceImage, setReferenceImage] = useState(null);
const [showAttachmentImageList, setShowAttachmentImageList] = useState(false);
```

**步骤 2: 添加切换笔记时清空状态的 useEffect**

在现有的 useEffect 后添加：

```javascript
useEffect(() => {
  // 切换笔记时清空附件图片列表显示状态
  setShowAttachmentImageList(false);
}, [currentNoteId]);
```

**步骤 3: 添加处理函数**

在组件内部添加两个处理函数：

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

    // 设置为参考图
    setReferenceImage(result.content);
    setShowAttachmentImageList(false);
  } catch (error) {
    console.error('读取附件图片失败:', error);
    setErrorMsg('读取附件图片失败: ' + error.message);
  }
};
```

**步骤 4: 验证代码语法**

检查代码是否有语法错误。

**步骤 5: 提交更改**

```bash
git add src/components/AIPanel.jsx
git commit -m "feat: 在 AIPanel 中添加从附件选择参考图的状态和处理函数

- 添加 showAttachmentImageList 状态
- 添加切换笔记时清空状态的 useEffect
- 添加 handleSelectFromAttachments 和 handleSelectAttachmentImage 函数

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 2: 在 AIPanel.jsx 中添加 UI 组件

**文件**:

- Modify: `src/components/AIPanel.jsx:770-814` (参考图区域)

**步骤 1: 修改参考图区域的 UI 结构**

找到 `reference-image-row` 区域（约第 772 行），修改为：

```jsx
{
  selectedModel?.model_type === 'image' && (
    <div className="reference-image-row">
      {/* 参考图按钮区域 */}
      <div className="reference-image-buttons">
        <input
          ref={referenceImageInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            const reader = new window.FileReader();
            reader.onload = (ev) => setReferenceImage(ev.target.result);
            reader.readAsDataURL(file);
          }}
        />

        {!referenceImage && (
          <>
            <button
              className="btn-reference-image"
              onClick={() => referenceImageInputRef.current?.click()}
              title="上传参考图（可选）"
            >
              🖼 上传参考图
            </button>
            <button
              className="btn-select-from-attachments"
              onClick={handleSelectFromAttachments}
              disabled={
                !currentNoteId ||
                !attachments ||
                attachments.filter(
                  (att) => att.fileType && att.fileType.startsWith('image/')
                ).length === 0
              }
              title="从附件选择参考图"
            >
              📎 从附件选择
            </button>
          </>
        )}
      </div>

      {/* 附件图片列表 */}
      {showAttachmentImageList && !referenceImage && (
        <div className="attachment-image-list">
          {(() => {
            const imageAttachments = attachments.filter(
              (att) => att.fileType && att.fileType.startsWith('image/')
            );

            if (imageAttachments.length === 0) {
              return (
                <div className="no-image-attachments">当前笔记没有图片附件</div>
              );
            }

            return imageAttachments.map((att) => (
              <div
                key={att.id}
                className="attachment-image-item"
                onClick={() => handleSelectAttachmentImage(att)}
                role="button"
                tabIndex={0}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectAttachmentImage(att);
                  }
                }}
              >
                <img
                  src={`lemon://${currentNoteId}/${att.fileName}`}
                  alt={att.fileName}
                  className="attachment-image-thumb"
                />
                <span className="attachment-image-name">{att.fileName}</span>
              </div>
            ));
          })()}
        </div>
      )}

      {/* 参考图预览 */}
      {referenceImage && (
        <div className="reference-image-preview">
          <img
            src={referenceImage}
            alt="参考图"
            className="reference-image-thumb"
          />
          <button
            className="reference-image-remove"
            onClick={() => setReferenceImage(null)}
            title="移除参考图"
          >
            ×
          </button>
          <span className="reference-image-label">参考图已设置</span>
        </div>
      )}
    </div>
  );
}
```

**步骤 2: 验证 UI 显示**

检查代码语法是否正确。

**步骤 3: 提交更改**

```bash
git add src/components/AIPanel.jsx
git commit -m "feat: 在 AIPanel 中添加从附件选择参考图的 UI

- 添加\"从附件选择\"按钮
- 添加附件图片列表展示
- 支持点击图片缩略图选择
- 添加无图片附件时的提示

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 3: 修改 AIPanel.jsx 的发送逻辑

**文件**:

- Modify: `src/components/AIPanel.jsx` (handleSend, handleAutoGenerate, handleContinueGenerate 函数)

**步骤 1: 修改 handleAutoGenerate 函数**

找到 `handleAutoGenerate` 函数中的 `referenceImage` 参数（约第 194 行），修改为：

```javascript
referenceImage:
  selectedModel.model_type === 'image' && referenceImage && referenceImage.trim()
    ? referenceImage
    : undefined,
```

**步骤 2: 修改 handleSend 函数**

找到 `handleSend` 函数中的 `referenceImage` 参数（约第 296 行），修改为：

```javascript
referenceImage:
  selectedModel.model_type === 'image' && referenceImage && referenceImage.trim()
    ? referenceImage
    : undefined,
```

**步骤 3: 修改 handleContinueGenerate 函数**

找到 `handleContinueGenerate` 函数中的 `referenceImage` 参数（约第 393 行），修改为：

```javascript
referenceImage:
  selectedModel.model_type === 'image' && referenceImage && referenceImage.trim()
    ? referenceImage
    : undefined,
```

**步骤 4: 验证修改**

检查所有三个函数的修改是否正确。

**步骤 5: 提交更改**

```bash
git add src/components/AIPanel.jsx
git commit -m "feat: 修改 AIPanel 发送逻辑，只在有参考图时传递

- 修改 handleAutoGenerate 函数
- 修改 handleSend 函数
- 修改 handleContinueGenerate 函数
- 只有当 referenceImage 有值时才传递给 AI

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 4: 为 AIPanel 添加样式

**文件**:

- Modify: `src/components/AIPanel.css` (末尾添加)

**步骤 1: 添加参考图按钮样式**

在 `AIPanel.css` 文件末尾添加：

```css
/* 参考图按钮区域 */
.reference-image-buttons {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.btn-select-from-attachments {
  padding: 8px 14px;
  background-color: var(--surface-primary);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-700);
  cursor: pointer;
  transition: all var(--duration-fast);
}

.btn-select-from-attachments:hover:not(:disabled) {
  background-color: var(--surface-tertiary);
  border-color: var(--border-strong);
}

.btn-select-from-attachments:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 附件图片列表 */
.attachment-image-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 8px;
  padding: 12px;
  background: var(--surface-secondary);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  margin-bottom: 8px;
  max-height: 200px;
  overflow-y: auto;
}

.attachment-image-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  background: var(--surface-primary);
  border: 2px solid var(--border-default);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--duration-fast);
}

.attachment-image-item:hover {
  border-color: var(--lemon-400);
  background: var(--lemon-50);
}

.attachment-image-thumb {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: var(--radius-sm);
}

.attachment-image-name {
  font-size: 11px;
  color: var(--ink-600);
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.no-image-attachments {
  padding: 20px;
  text-align: center;
  color: var(--ink-500);
  font-size: 13px;
}
```

**步骤 2: 验证样式**

检查 CSS 语法是否正确。

**步骤 3: 提交更改**

```bash
git add src/components/AIPanel.css
git commit -m "style: 添加 AIPanel 从附件选择参考图的样式

- 添加参考图按钮区域样式
- 添加附件图片列表网格布局
- 添加图片缩略图和悬停效果
- 添加无图片附件提示样式

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 5: 在 AIDetachedDialog.jsx 中实现相同功能

**文件**:

- Modify: `src/components/AIDetachedDialog.jsx`

**步骤 1: 复制 AIPanel 的修改到 AIDetachedDialog**

将 Task 1-3 中对 AIPanel.jsx 的所有修改复制到 AIDetachedDialog.jsx：

1. 添加 `showAttachmentImageList` 状态
2. 添加 useEffect 清空状态
3. 添加 `handleSelectFromAttachments` 和 `handleSelectAttachmentImage` 函数
4. 修改参考图区域的 UI 结构
5. 修改 `handleSend` 和 `handleContinueGenerate` 函数的 `referenceImage` 参数

**步骤 2: 验证代码**

检查所有修改是否正确应用。

**步骤 3: 提交更改**

```bash
git add src/components/AIDetachedDialog.jsx
git commit -m "feat: 在 AIDetachedDialog 中实现从附件选择参考图功能

- 添加与 AIPanel 相同的状态和处理函数
- 添加从附件选择参考图的 UI
- 修改发送逻辑，只在有参考图时传递
- 保持与 AIPanel 功能一致

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 6: 为 AIDetachedDialog 添加样式

**文件**:

- Modify: `src/components/AIDetachedDialog.css` (末尾添加)

**步骤 1: 复制 AIPanel.css 的样式**

将 Task 4 中添加到 AIPanel.css 的样式复制到 AIDetachedDialog.css 末尾。

**步骤 2: 验证样式**

检查样式是否正确应用。

**步骤 3: 提交更改**

```bash
git add src/components/AIDetachedDialog.css
git commit -m "style: 添加 AIDetachedDialog 从附件选择参考图的样式

- 添加与 AIPanel 相同的样式
- 保持独立窗口与主面板样式一致

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 7: 功能测试

**测试场景**:

**步骤 1: 基础功能测试**

1. 打开 AI 对话面板，选择图片生成模型
2. 点击"从附件选择"按钮，验证图片列表正确显示
3. 点击某个图片缩略图，验证参考图正确设置
4. 发送消息，验证参考图正确发送给 AI
5. 点击"上传参考图"按钮，验证上传功能仍然正常

**步骤 2: 边界情况测试**

1. 没有图片附件时，验证按钮禁用或显示提示
2. 切换笔记后，验证参考图自动清空
3. 切换到非图片模型，验证参考图区域隐藏
4. 没有选择参考图时，验证不传递给 AI

**步骤 3: 错误处理测试**

1. 模拟附件读取失败，验证错误提示
2. 测试大图片文件，验证性能

**步骤 4: 集成测试**

1. 验证 AIPanel 和 AIDetachedDialog 功能一致
2. 验证与现有附件功能不冲突
3. 验证与现有上传功能不冲突

**步骤 5: 记录测试结果**

创建测试报告，记录所有测试场景的结果。

**步骤 6: 修复发现的问题**

根据测试结果修复任何发现的问题。

**步骤 7: 提交测试相关的修复**

```bash
git add .
git commit -m "fix: 修复从附件选择参考图功能测试中发现的问题

- [列出修复的具体问题]

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## 完成标准

- [ ] AIPanel 和 AIDetachedDialog 都实现了从附件选择参考图功能
- [ ] 保留了原有的上传参考图功能
- [ ] 两种方式可以自由切换
- [ ] 只在有参考图时传递给 AI
- [ ] 附件图片列表正确显示和过滤
- [ ] 错误处理完善，用户体验良好
- [ ] 所有测试场景通过
- [ ] 代码已提交到 git

## 技术注意事项

1. **图片读取**: 使用 `window.electronAPI.attachment.readFile()` 读取附件
2. **图片显示**: 使用 `lemon://` 协议显示缩略图
3. **状态管理**: 复用现有的 `referenceImage` 状态
4. **错误处理**: 读取失败时显示错误提示，不影响其他功能
5. **性能优化**: 图片列表使用网格布局，限制最大高度并支持滚动

## 未来扩展

1. 支持图片预览放大
2. 支持图片编辑（裁剪、调整大小）
3. 支持批量选择多张参考图
