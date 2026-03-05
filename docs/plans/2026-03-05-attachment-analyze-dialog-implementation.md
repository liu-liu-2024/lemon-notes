# 附件分析对话框重新设计 - 实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 重新设计附件分析对话框，实现可拖动、可调整大小、可停靠的现代简约风格对话框

**Architecture:** 使用 React Hooks 管理对话框状态（位置、尺寸、停靠状态），通过原生 DOM 事件处理拖动和调整大小，使用 CSS transitions 实现平滑动画。保持原有的附件分析功能不变。

**Tech Stack:** React, CSS3 Transitions, 原生 DOM 事件

---

## Task 1: 添加对话框状态管理

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.jsx:1-50`

**Step 1: 添加新的状态变量**

在现有的 useState 声明后添加对话框状态：

```javascript
// 在现有的 useState 后添加
const [dialogState, setDialogState] = useState({
  position: { x: window.innerWidth / 2 - 460, y: window.innerHeight / 2 - 300 },
  size: { width: 920, height: 600 },
  isDocked: false,
  dockedSide: null,
  isMinimized: false,
  isDragging: false,
  isResizing: false,
  dragOffset: { x: 0, y: 0 },
});

const [showDockPreview, setShowDockPreview] = useState(null);
```

**Step 2: 添加辅助函数**

```javascript
// 计算对话框是否靠近边缘
const checkDockZone = (x, y, width) => {
  const threshold = 50;
  if (x < threshold) return 'left';
  if (x + width > window.innerWidth - threshold) return 'right';
  return null;
};

// 限制尺寸范围
const constrainSize = (width, height) => {
  const minWidth = 600;
  const minHeight = 400;
  const maxWidth = window.innerWidth * 0.9;
  const maxHeight = window.innerHeight * 0.9;

  return {
    width: Math.max(minWidth, Math.min(maxWidth, width)),
    height: Math.max(minHeight, Math.min(maxHeight, height)),
  };
};
```

**Step 3: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 添加对话框状态管理和辅助函数"
```

---

## Task 2: 实现拖动功能

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.jsx:50-150`

**Step 1: 添加拖动事件处理函数**

```javascript
const handleDragStart = (e) => {
  if (dialogState.isDocked) {
    // 从停靠状态开始拖动
    setDialogState(prev => ({
      ...prev,
      isDocked: false,
      dockedSide: null,
      isDragging: true,
      dragOffset: {
        x: e.clientX - prev.position.x,
        y: e.clientY - prev.position.y,
      },
    }));
  } else {
    setDialogState(prev => ({
      ...prev,
      isDragging: true,
      dragOffset: {
        x: e.clientX - prev.position.x,
        y: e.clientY - prev.position.y,
      },
    }));
  }
};

const handleDragMove = (e) => {
  if (!dialogState.isDragging) return;

  const newX = e.clientX - dialogState.dragOffset.x;
  const newY = e.clientY - dialogState.dragOffset.y;

  setDialogState(prev => ({
    ...prev,
    position: { x: newX, y: newY },
  }));

  // 检查停靠区域
  const dockZone = checkDockZone(newX, newY, dialogState.size.width);
  setShowDockPreview(dockZone);
};

const handleDragEnd = () => {
  if (!dialogState.isDragging) return;

  const dockZone = showDockPreview;

  if (dockZone) {
    // 执行停靠
    const dockedPosition = dockZone === 'left'
      ? { x: 0, y: 0 }
      : { x: window.innerWidth - 480, y: 0 };

    setDialogState(prev => ({
      ...prev,
      isDocked: true,
      dockedSide: dockZone,
      isDragging: false,
      position: dockedPosition,
      size: { width: 480, height: window.innerHeight },
    }));
  } else {
    setDialogState(prev => ({
      ...prev,
      isDragging: false,
    }));
  }

  setShowDockPreview(null);
};
```

**Step 2: 添加全局鼠标事件监听**

```javascript
useEffect(() => {
  if (dialogState.isDragging) {
    window.addEventListener('mousemove', handleDragMove);
    window.addEventListener('mouseup', handleDragEnd);

    return () => {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
    };
  }
}, [dialogState.isDragging, dialogState.dragOffset, dialogState.size.width]);
```

**Step 3: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 实现对话框拖动功能"
```

---

## Task 3: 实现调整大小功能

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.jsx:150-250`

**Step 1: 添加调整大小状态和处理函数**

```javascript
const [resizeHandle, setResizeHandle] = useState(null);

const handleResizeStart = (handle) => (e) => {
  e.stopPropagation();
  setResizeHandle(handle);
  setDialogState(prev => ({
    ...prev,
    isResizing: true,
    dragOffset: {
      x: e.clientX,
      y: e.clientY,
    },
  }));
};

const handleResizeMove = (e) => {
  if (!dialogState.isResizing || !resizeHandle) return;

  const deltaX = e.clientX - dialogState.dragOffset.x;
  const deltaY = e.clientY - dialogState.dragOffset.y;

  let newSize = { ...dialogState.size };
  let newPosition = { ...dialogState.position };

  // 根据手柄位置计算新尺寸
  if (resizeHandle.includes('e')) {
    newSize.width += deltaX;
  }
  if (resizeHandle.includes('w')) {
    newSize.width -= deltaX;
    newPosition.x += deltaX;
  }
  if (resizeHandle.includes('s')) {
    newSize.height += deltaY;
  }
  if (resizeHandle.includes('n')) {
    newSize.height -= deltaY;
    newPosition.y += deltaY;
  }

  // 限制尺寸
  const constrained = constrainSize(newSize.width, newSize.height);

  setDialogState(prev => ({
    ...prev,
    size: constrained,
    position: newPosition,
    dragOffset: {
      x: e.clientX,
      y: e.clientY,
    },
  }));
};

const handleResizeEnd = () => {
  setDialogState(prev => ({
    ...prev,
    isResizing: false,
  }));
  setResizeHandle(null);
};
```

**Step 2: 添加调整大小事件监听**

```javascript
useEffect(() => {
  if (dialogState.isResizing) {
    window.addEventListener('mousemove', handleResizeMove);
    window.addEventListener('mouseup', handleResizeEnd);

    return () => {
      window.removeEventListener('mousemove', handleResizeMove);
      window.removeEventListener('mouseup', handleResizeEnd);
    };
  }
}, [dialogState.isResizing, resizeHandle, dialogState.dragOffset]);
```

**Step 3: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 实现对话框调整大小功能"
```

---

## Task 4: 实现最小化功能

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.jsx:250-300`

**Step 1: 添加最小化处理函数**

```javascript
const handleMinimize = () => {
  setDialogState(prev => ({
    ...prev,
    isMinimized: true,
  }));
};

const handleRestore = () => {
  setDialogState(prev => ({
    ...prev,
    isMinimized: false,
  }));
};
```

**Step 2: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 实现对话框最小化功能"
```

---

## Task 5: 更新 JSX 结构

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.jsx:235-410`

**Step 1: 更新 return 语句**

将现有的 JSX 替换为新的结构：

```jsx
if (!isOpen) return null;

// 最小化图标
if (dialogState.isMinimized) {
  return (
    <div className="analyze-minimized-icon" onClick={handleRestore}>
      <span className="icon">📎</span>
      <span className="label">附件分析</span>
    </div>
  );
}

// 计算对话框样式
const dialogStyle = {
  position: 'fixed',
  left: dialogState.position.x,
  top: dialogState.position.y,
  width: dialogState.size.width,
  height: dialogState.size.height,
  transition: dialogState.isDragging || dialogState.isResizing ? 'none' : 'all 200ms ease-out',
};

return (
  <>
    <div className="analyze-overlay" onClick={onClose}>
      {/* 停靠预览 */}
      {showDockPreview && (
        <div className={`analyze-dock-preview analyze-dock-preview-${showDockPreview}`} />
      )}

      <div
        className={`analyze-dialog ${dialogState.isDocked ? 'docked' : ''} ${dialogState.isDocked ? `docked-${dialogState.dockedSide}` : ''}`}
        style={dialogStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - 可拖动 */}
        <div
          className="analyze-header"
          onMouseDown={handleDragStart}
          style={{ cursor: dialogState.isDragging ? 'grabbing' : 'grab' }}
        >
          <h2>附件分析</h2>
          <div className="analyze-header-actions">
            <button
              className="analyze-minimize"
              onClick={handleMinimize}
              title="最小化"
            >
              −
            </button>
            <button className="analyze-close" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {/* Body - 保持原有内容 */}
        <div className="analyze-body">
          {/* 左侧面板 - 保持原有代码 */}
          <div className="analyze-left">
            {/* ... 原有的文件选择、模型选择、提示词等代码 ... */}
          </div>

          {/* 右侧面板 - 保持原有代码 */}
          <div className="analyze-right">
            {/* ... 原有的分析结果显示代码 ... */}
          </div>
        </div>

        {/* 调整大小手柄 */}
        {!dialogState.isDocked && (
          <>
            <div className="resize-handle resize-handle-n" onMouseDown={handleResizeStart('n')} />
            <div className="resize-handle resize-handle-s" onMouseDown={handleResizeStart('s')} />
            <div className="resize-handle resize-handle-w" onMouseDown={handleResizeStart('w')} />
            <div className="resize-handle resize-handle-e" onMouseDown={handleResizeStart('e')} />
            <div className="resize-handle resize-handle-nw" onMouseDown={handleResizeStart('nw')} />
            <div className="resize-handle resize-handle-ne" onMouseDown={handleResizeStart('ne')} />
            <div className="resize-handle resize-handle-sw" onMouseDown={handleResizeStart('sw')} />
            <div className="resize-handle resize-handle-se" onMouseDown={handleResizeStart('se')} />
          </>
        )}
      </div>
    </div>
  </>
);
```

**Step 2: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx
git commit -m "feat: 更新对话框 JSX 结构"
```

---

## Task 6: 更新 CSS 样式 - 基础样式

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.css:1-100`

**Step 1: 更新对话框基础样式**

```css
/* ============================================
   AttachmentAnalyzeDialog — 可停靠对话框
   ============================================ */

.analyze-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(12, 10, 9, 0.5);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: analyzeOverlayIn 150ms var(--ease-out);
}

.analyze-dialog {
  background: var(--surface-primary);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.05),
    0 10px 40px rgba(0, 0, 0, 0.15),
    0 20px 60px rgba(0, 0, 0, 0.1);
  animation: analyzeDialogIn 250ms var(--ease-out);
  border: 1px solid var(--border-light);
  overflow: hidden;
  user-select: none;
}

/* 停靠状态 */
.analyze-dialog.docked {
  border-radius: 0;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.05);
}

.analyze-dialog.docked-left {
  border-left: none;
  border-top: none;
  border-bottom: none;
}

.analyze-dialog.docked-right {
  border-right: none;
  border-top: none;
  border-bottom: none;
}
```

**Step 2: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.css
git commit -m "style: 更新对话框基础样式"
```

---

## Task 7: 更新 CSS 样式 - Header 和按钮

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.css:54-90`

**Step 1: 更新 Header 样式**

```css
/* — Header — */
.analyze-header {
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--surface-secondary);
  user-select: none;
}

.analyze-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--ink-900);
  letter-spacing: -0.01em;
}

.analyze-header-actions {
  display: flex;
  gap: 4px;
  align-items: center;
}

.analyze-minimize,
.analyze-close {
  padding: 6px 10px;
  background: transparent;
  border: none;
  font-size: 16px;
  color: var(--ink-400);
  cursor: pointer;
  border-radius: var(--radius-sm);
  transition: all 150ms;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.analyze-minimize:hover,
.analyze-close:hover {
  background-color: var(--ink-100);
  color: var(--ink-800);
}

.analyze-minimize {
  font-size: 20px;
  font-weight: 300;
}
```

**Step 2: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.css
git commit -m "style: 更新 Header 和按钮样式"
```

---

## Task 8: 添加调整大小手柄样式

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.css:398-450`

**Step 1: 添加手柄样式**

在文件末尾添加：

```css
/* — 调整大小手柄 — */
.resize-handle {
  position: absolute;
  z-index: 10;
}

.resize-handle-n,
.resize-handle-s {
  left: 0;
  right: 0;
  height: 8px;
  cursor: ns-resize;
}

.resize-handle-n {
  top: 0;
}

.resize-handle-s {
  bottom: 0;
}

.resize-handle-w,
.resize-handle-e {
  top: 0;
  bottom: 0;
  width: 8px;
  cursor: ew-resize;
}

.resize-handle-w {
  left: 0;
}

.resize-handle-e {
  right: 0;
}

.resize-handle-nw,
.resize-handle-ne,
.resize-handle-sw,
.resize-handle-se {
  width: 16px;
  height: 16px;
}

.resize-handle-nw {
  top: 0;
  left: 0;
  cursor: nwse-resize;
}

.resize-handle-ne {
  top: 0;
  right: 0;
  cursor: nesw-resize;
}

.resize-handle-sw {
  bottom: 0;
  left: 0;
  cursor: nesw-resize;
}

.resize-handle-se {
  bottom: 0;
  right: 0;
  cursor: nwse-resize;
}
```

**Step 2: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.css
git commit -m "style: 添加调整大小手柄样式"
```

---

## Task 9: 添加停靠预览和最小化图标样式

**Files:**
- Modify: `src/components/AttachmentAnalyzeDialog.css:450-520`

**Step 1: 添加停靠预览样式**

```css
/* — 停靠预览 — */
.analyze-dock-preview {
  position: fixed;
  top: 0;
  bottom: 0;
  width: 480px;
  background: var(--ai-500);
  opacity: 0.2;
  pointer-events: none;
  z-index: 999;
  animation: dockPreviewIn 150ms ease-out;
}

.analyze-dock-preview-left {
  left: 0;
}

.analyze-dock-preview-right {
  right: 0;
}

@keyframes dockPreviewIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 0.2;
  }
}

/* — 最小化图标 — */
.analyze-minimized-icon {
  position: fixed;
  bottom: 24px;
  right: 24px;
  padding: 12px 20px;
  background: var(--surface-primary);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 150ms;
  z-index: 1000;
  animation: minimizedIconIn 200ms ease-out;
}

.analyze-minimized-icon:hover {
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.2);
  transform: translateY(-2px);
}

.analyze-minimized-icon .icon {
  font-size: 20px;
}

.analyze-minimized-icon .label {
  font-size: 14px;
  font-weight: 500;
  color: var(--ink-700);
}

@keyframes minimizedIconIn {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
```

**Step 2: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.css
git commit -m "style: 添加停靠预览和最小化图标样式"
```

---

## Task 10: 测试和优化

**Files:**
- Test: `src/components/AttachmentAnalyzeDialog.jsx`

**Step 1: 手动测试拖动功能**

启动应用并测试：
1. 打开附件分析对话框
2. 拖动 header 移动对话框
3. 拖到左边缘，观察停靠预览
4. 释放鼠标，确认对话框停靠
5. 再次拖动，确认可以取消停靠

**Step 2: 手动测试调整大小功能**

测试：
1. 拖动四个角调整大小
2. 拖动四条边调整大小
3. 确认最小尺寸限制生效
4. 确认最大尺寸限制生效

**Step 3: 手动测试最小化功能**

测试：
1. 点击最小化按钮
2. 确认显示浮动图标
3. 点击图标恢复对话框
4. 确认位置和大小保持不变

**Step 4: 测试原有功能**

测试：
1. 选择附件
2. 选择模型
3. 输入提示词
4. 点击分析
5. 确认分析结果正常显示
6. 测试插入功能

**Step 5: 性能优化（如需要）**

如果发现性能问题，添加优化：
- 使用 `useCallback` 包装事件处理函数
- 使用 `useMemo` 缓存计算结果
- 添加节流（throttle）到 mousemove 事件

**Step 6: 提交**

```bash
git add src/components/AttachmentAnalyzeDialog.jsx src/components/AttachmentAnalyzeDialog.css
git commit -m "test: 完成功能测试和性能优化"
```

---

## Task 11: 最终检查和文档

**Files:**
- Test: 所有功能
- Modify: `docs/plans/2026-03-05-attachment-analyze-dialog-redesign.md`

**Step 1: 最终功能检查**

确认所有成功标准：
- ✅ 对话框可以自由拖动
- ✅ 对话框可以调整大小
- ✅ 拖到边缘自动停靠
- ✅ 可以最小化和恢复
- ✅ 视觉效果现代简约
- ✅ 所有原有功能正常工作
- ✅ 动画流畅，无卡顿
- ✅ 边界情况处理正确

**Step 2: 更新设计文档**

在设计文档末尾添加实现总结：

```markdown
## 实现总结

已完成所有设计目标：
- ✅ 可拖动对话框
- ✅ 可调整大小
- ✅ 自动停靠到边缘
- ✅ 最小化功能
- ✅ 现代简约风格
- ✅ 保持原有功能

实现细节：
- 使用 React Hooks 管理状态
- 原生 DOM 事件处理交互
- CSS transitions 实现动画
- 无第三方依赖
```

**Step 3: 最终提交**

```bash
git add docs/plans/2026-03-05-attachment-analyze-dialog-redesign.md
git commit -m "docs: 更新设计文档，添加实现总结"
```

---

## 完成

所有任务已完成！附件分析对话框已成功重新设计，具备以下特性：

1. **可拖动** - 点击 header 拖动对话框
2. **可调整大小** - 8 个调整手柄（4角 + 4边）
3. **自动停靠** - 拖到边缘自动吸附
4. **最小化** - 最小化为浮动图标
5. **现代简约风格** - Notion/Linear 风格设计
6. **保持原有功能** - 所有分析功能正常工作
