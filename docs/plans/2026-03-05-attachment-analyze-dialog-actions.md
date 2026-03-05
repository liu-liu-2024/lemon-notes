# 附件分析对话框操作功能实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 为附件分析对话框添加预览、删除、重命名、下载、插入到笔记等完整的附件管理功能

**Architecture:** 通过 props 传递方式，将 App.jsx 中现有的附件操作回调函数传递给 AttachmentAnalyzeDialog 组件。在附件列表项中添加"更多操作"按钮（⋯），点击后显示下拉菜单，提供所有操作选项。使用 React 状态管理菜单开关和重命名状态。

**Tech Stack:** React, React Hooks (useState, useEffect, useCallback), CSS

---

## Task 1: 添加状态管理和 Props 接收

**Files:**

- Modify: `src/components/AttachmentAnalyzeDialog.jsx:5-13`

**Step 1: 在组件参数中添加新的 props**

在 AttachmentAnalyzeDialog 函数参数中添加新的回调函数 props：

```javascript
function AttachmentAnalyzeDialog({
  isOpen,
  onClose,
  attachments,
  onInsert,
  onInsertImage,
  onSaveAsAttachment,
  currentNoteId,
  // 新增的 props
  onPreview,
  onDelete,
  onRename,
  onDownload,
  onInsertToNote,
  onRefresh,
}) {
```

**Step 2: 添加状态管理**

在现有状态声明后添加新的状态（在第 23 行 resultRef 声明之后）：

```javascript
const [actionMenuOpen, setActionMenuOpen] = useState(null); // 当前打开的菜单（附件ID）
const [renamingId, setRenamingId] = useState(null); // 正在重命名的附件ID
const [renameValue, setRenameValue] = useState(''); // 重命名输入框的值
```

**Step 3: 提交更改**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 添加附件操作相关的 props 和状态管理

- 新增 onPreview, onDelete, onRename, onDownload, onInsertToNote, onRefresh props
- 新增 actionMenuOpen, renamingId, renameValue 状态

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 2: 实现操作处理函数

**Files:**

- Modify: `src/components/AttachmentAnalyzeDialog.jsx` (在 handleSave 函数之后添加)

**Step 1: 实现删除处理函数**

在 handleSave 函数之后添加删除处理函数：

```javascript
const handleDelete = async (attachment) => {
  if (window.confirm(`确定要删除附件 "${attachment.file_name}" 吗？`)) {
    setActionMenuOpen(null);
    await onDelete(attachment.id, attachment.file_path);
    // 如果被删除的附件在选中列表中，移除它
    if (selectedIds.has(attachment.id)) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(attachment.id);
        return next;
      });
    }
    if (onRefresh) {
      onRefresh();
    }
  }
};
```

**Step 2: 实现重命名相关函数**

```javascript
const startRename = (attachment) => {
  setActionMenuOpen(null);
  setRenamingId(attachment.id);
  const nameWithoutExt = attachment.file_name.replace(/\.[^.]+$/, '');
  setRenameValue(nameWithoutExt);
};

const confirmRename = async (attachment) => {
  if (renameValue.trim()) {
    const ext = attachment.file_name.match(/\.[^.]+$/)?.[0] || '';
    await onRename(attachment.id, renameValue.trim() + ext);
    if (onRefresh) {
      onRefresh();
    }
  }
  setRenamingId(null);
  setRenameValue('');
};

const handleRenameKeyDown = (e, attachment) => {
  if (e.key === 'Enter') {
    confirmRename(attachment);
  } else if (e.key === 'Escape') {
    setRenamingId(null);
    setRenameValue('');
  }
};
```

**Step 3: 实现其他操作处理函数**

```javascript
const handlePreview = (attachment) => {
  setActionMenuOpen(null);
  onPreview(attachment);
};

const handleDownload = (attachment) => {
  setActionMenuOpen(null);
  onDownload(attachment);
};

const handleInsertToNote = (attachment) => {
  setActionMenuOpen(null);
  onInsertToNote(attachment);
};

const toggleActionMenu = (attachmentId) => {
  setActionMenuOpen((prev) => (prev === attachmentId ? null : attachmentId));
};
```

**Step 4: 添加点击外部关闭菜单的效果**

```javascript
useEffect(() => {
  const handleClickOutside = (e) => {
    if (actionMenuOpen !== null) {
      // 检查点击是否在菜单或按钮外部
      const target = e.target;
      const isMenuClick = target.closest('.analyze-action-menu');
      const isButtonClick = target.closest('.analyze-action-btn');

      if (!isMenuClick && !isButtonClick) {
        setActionMenuOpen(null);
      }
    }
  };

  if (actionMenuOpen !== null) {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }
}, [actionMenuOpen]);
```

**Step 5: 提交更改**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 实现附件操作处理函数

- 实现删除、重命名、预览、下载、插入到笔记的处理函数
- 添加点击外部关闭菜单的效果
- 删除附件时自动从选中列表移除

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 3: 修改附件列表项 UI

**Files:**

- Modify: `src/components/AttachmentAnalyzeDialog.jsx:544-566` (附件列表项渲染部分)

**Step 1: 修改附件列表项结构**

将现有的附件列表项（第 544-566 行）替换为包含操作按钮和菜单的新结构：

```javascript
attachments.map((att) => (
  <div
    key={att.id}
    className={`analyze-file-item ${selectedIds.has(att.id) ? 'selected' : ''}`}
  >
    <label className="analyze-file-item-main">
      <input
        type="checkbox"
        checked={selectedIds.has(att.id)}
        onChange={() => toggleSelect(att.id)}
      />
      <span className="analyze-file-icon">{getFileIcon(att.file_type)}</span>
      <div className="analyze-file-info">
        {renamingId === att.id ? (
          <input
            className="analyze-rename-input"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={() => confirmRename(att)}
            onKeyDown={(e) => handleRenameKeyDown(e, att)}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="analyze-file-name">{att.file_name}</span>
        )}
        <span className="analyze-file-size">
          {formatFileSize(att.file_size)}
        </span>
      </div>
    </label>

    {/* 更多操作按钮 */}
    <button
      className="analyze-action-btn"
      onClick={(e) => {
        e.stopPropagation();
        toggleActionMenu(att.id);
      }}
      title="更多操作"
    >
      ⋯
    </button>

    {/* 下拉菜单 */}
    {actionMenuOpen === att.id && (
      <div className="analyze-action-menu">
        <button
          className="analyze-action-menu-item"
          onClick={() => handlePreview(att)}
        >
          <span className="analyze-action-icon">👁️</span>
          <span>预览</span>
        </button>
        <button
          className="analyze-action-menu-item"
          onClick={() => handleInsertToNote(att)}
        >
          <span className="analyze-action-icon">📥</span>
          <span>插入到笔记</span>
        </button>
        <button
          className="analyze-action-menu-item"
          onClick={() => handleDownload(att)}
        >
          <span className="analyze-action-icon">⬇️</span>
          <span>下载</span>
        </button>
        <button
          className="analyze-action-menu-item"
          onClick={() => startRename(att)}
        >
          <span className="analyze-action-icon">✏️</span>
          <span>重命名</span>
        </button>
        <div className="analyze-action-menu-divider"></div>
        <button
          className="analyze-action-menu-item analyze-action-menu-item-danger"
          onClick={() => handleDelete(att)}
        >
          <span className="analyze-action-icon">🗑️</span>
          <span>删除</span>
        </button>
      </div>
    )}
  </div>
));
```

**Step 2: 提交更改**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 修改附件列表项 UI 添加操作按钮和菜单

- 添加\"更多操作\"按钮（⋯）
- 添加下拉菜单显示所有操作选项
- 添加重命名输入框支持
- 调整列表项布局结构

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 4: 添加 CSS 样式

**Files:**

- Modify: `src/components/AttachmentAnalyzeDialog.css` (在文件末尾添加)

**Step 1: 添加附件列表项布局样式**

在 CSS 文件末尾添加新样式：

```css
/* — 附件列表项操作 — */
.analyze-file-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
}

.analyze-file-item-main {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

/* — 更多操作按钮 — */
.analyze-action-btn {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 50%;
  font-size: 16px;
  color: var(--ink-400);
  cursor: pointer;
  transition: all 150ms;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.analyze-action-btn:hover {
  background-color: var(--ink-100);
  color: var(--ink-700);
}

/* — 下拉菜单 — */
.analyze-action-menu {
  position: absolute;
  right: 0;
  top: 100%;
  margin-top: 4px;
  min-width: 160px;
  background: var(--surface-primary);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  animation: menuFadeIn 150ms ease-out;
  overflow: hidden;
}

@keyframes menuFadeIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.analyze-action-menu-item {
  width: 100%;
  padding: 8px 12px;
  background: transparent;
  border: none;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--ink-700);
  cursor: pointer;
  transition: background-color 150ms;
  text-align: left;
}

.analyze-action-menu-item:hover {
  background-color: var(--ai-50);
}

.analyze-action-icon {
  font-size: 14px;
  width: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.analyze-action-menu-divider {
  height: 1px;
  background-color: var(--border-light);
  margin: 4px 0;
}

.analyze-action-menu-item-danger {
  color: var(--error-600, #dc2626);
}

.analyze-action-menu-item-danger:hover {
  background-color: var(--error-50, #fef2f2);
}

/* — 重命名输入框 — */
.analyze-rename-input {
  width: 100%;
  padding: 2px 6px;
  border: 1px solid var(--ai-500);
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-family: inherit;
  color: var(--ink-700);
  background-color: var(--surface-primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}
```

**Step 2: 提交更改**

```bash
git add src/components/AttachmentAnalyzeDialog.css
git commit -m "style: 添加附件操作按钮和菜单样式

- 添加\"更多操作\"按钮样式
- 添加下拉菜单样式和动画
- 添加菜单项样式（包括危险操作的红色样式）
- 添加重命名输入框样式

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 5: 修改 App.jsx 传递 Props

**Files:**

- Modify: `src/App.jsx` (查找 AttachmentAnalyzeDialog 组件调用位置)

**Step 1: 查找 AttachmentAnalyzeDialog 调用位置**

运行命令查找组件调用位置：

```bash
grep -n "AttachmentAnalyzeDialog" src/App.jsx
```

预期输出：显示组件调用的行号

**Step 2: 修改组件调用，添加新的 props**

在 AttachmentAnalyzeDialog 组件调用处添加新的 props（保持现有 props 不变）：

```javascript
<AttachmentAnalyzeDialog
  isOpen={showAnalyzeDialog}
  onClose={() => setShowAnalyzeDialog(false)}
  attachments={currentNote ? attachments[currentNote.id] || [] : []}
  onInsert={handleInsertAnalysisResult}
  onInsertImage={handleInsertImage}
  onSaveAsAttachment={handleSaveAsAttachment}
  currentNoteId={currentNote?.id}
  // 新增的 props
  onPreview={handleAttachmentPreview}
  onDelete={handleAttachmentDelete}
  onRename={handleAttachmentRename}
  onDownload={handleAttachmentDownload}
  onInsertToNote={handleAttachmentInsert}
  onRefresh={() => currentNote && loadAttachments(currentNote.id)}
/>
```

**Step 3: 提交更改**

```bash
git add src/App.jsx
git commit -m "feat: 为 AttachmentAnalyzeDialog 传递附件操作回调函数

- 传递 onPreview, onDelete, onRename, onDownload, onInsertToNote props
- 传递 onRefresh 回调用于刷新附件列表
- 复用现有的附件操作处理函数

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## Task 6: 手动测试所有功能

**Files:**

- Test: 手动测试所有功能

**Step 1: 启动应用并打开附件分析对话框**

1. 启动应用
2. 打开一个包含附件的笔记
3. 点击"分析"按钮打开附件分析对话框

**Step 2: 测试"更多操作"按钮和菜单**

测试项：

- 点击"⋯"按钮，验证下拉菜单显示
- 点击菜单外部，验证菜单关闭
- 点击另一个附件的"⋯"按钮，验证前一个菜单关闭

预期结果：菜单正确显示和关闭，同时只能打开一个菜单

**Step 3: 测试预览功能**

测试项：

- 点击菜单中的"预览"选项
- 验证预览窗口/功能正常打开

预期结果：预览功能正常工作，与 AttachmentPanel 行为一致

**Step 4: 测试下载功能**

测试项：

- 点击菜单中的"下载"选项
- 验证文件下载到下载文件夹

预期结果：文件成功下载

**Step 5: 测试插入到笔记功能**

测试项：

- 点击菜单中的"插入到笔记"选项
- 验证附件内容插入到笔记编辑器

预期结果：内容成功插入

**Step 6: 测试重命名功能**

测试项：

- 点击菜单中的"重命名"选项
- 验证输入框显示，预填充文件名（不含扩展名）
- 修改文件名，按 Enter 确认
- 验证文件名更新，扩展名保留
- 测试按 Escape 取消重命名
- 测试输入空白字符后确认（应不执行重命名）

预期结果：重命名功能正常，扩展名保留，空白输入被忽略

**Step 7: 测试删除功能**

测试项：

- 选中一个附件用于分析
- 点击该附件的"删除"选项
- 验证确认对话框显示
- 确认删除
- 验证附件从列表中移除
- 验证该附件从选中列表中移除
- 验证"分析"按钮的文件计数更新
- 验证 AttachmentPanel 中的附件列表也更新

预期结果：删除功能正常，数据同步正确

**Step 8: 测试边界情况**

测试项：

- 同时打开多个附件的菜单（应只能打开一个）
- 在重命名时点击其他附件的"⋯"按钮（应关闭重命名）
- 删除所有附件后验证界面显示

预期结果：所有边界情况处理正确

**Step 9: 记录测试结果**

如果所有测试通过，继续下一步。如果有问题，记录问题并修复。

---

## Task 7: 最终提交和清理

**Files:**

- All modified files

**Step 1: 运行 git status 检查所有更改**

```bash
git status
```

预期输出：显示所有已提交的更改

**Step 2: 查看提交历史**

```bash
git log --oneline -7
```

预期输出：显示本次功能的所有提交

**Step 3: 如果需要，创建功能分支的最终提交**

如果在测试过程中有额外的修复，创建最终提交：

```bash
git add .
git commit -m "fix: 修复附件操作功能的测试问题

[描述具体修复的问题]

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

**Step 4: 完成**

功能实现完成！所有附件操作功能已添加到附件分析对话框中。

---

## 验收标准

- [ ] 附件列表项显示"更多操作"按钮（⋯）
- [ ] 点击按钮显示包含5个操作的下拉菜单
- [ ] 预览功能正常工作
- [ ] 下载功能正常工作
- [ ] 插入到笔记功能正常工作
- [ ] 重命名功能正常工作，扩展名保留
- [ ] 删除功能正常工作，显示确认对话框
- [ ] 删除后数据同步，AttachmentPanel 和 AttachmentAnalyzeDialog 都更新
- [ ] 删除已选中的附件后，选中状态正确更新
- [ ] 同时只能打开一个操作菜单
- [ ] 点击菜单外部自动关闭菜单
- [ ] 菜单样式与应用整体风格一致
- [ ] 删除项使用红色文字显示
