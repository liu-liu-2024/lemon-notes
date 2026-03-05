# 附件分析对话框操作功能设计文档

**日期**: 2026-03-05
**状态**: 已批准
**作者**: Claude

## 概述

为附件分析对话框（AttachmentAnalyzeDialog）的附件列表添加完整的附件管理功能，包括预览、删除、重命名、下载、插入到笔记等操作，与 AttachmentPanel 保持功能一致。

## 需求

### 功能需求

1. **预览附件** - 复用 AttachmentPanel 的预览功能
2. **删除附件** - 删除附件文件并刷新列表
3. **重命名附件** - 修改附件文件名
4. **下载附件** - 保存附件到下载文件夹
5. **插入到笔记** - 将附件内容插入到当前笔记

### 非功能需求

1. **UI 紧凑性** - 使用"更多操作"按钮（⋯）+ 下拉菜单，节省空间
2. **数据同步** - 操作后完整同步父组件数据，确保 AttachmentPanel 和 AttachmentAnalyzeDialog 保持一致
3. **用户体验** - 操作流程与 AttachmentPanel 保持一致，降低学习成本

## 设计方案

### 方案选择

**选择方案 A：Props 传递方案**

将 AttachmentPanel 的所有回调函数通过 props 传递给 AttachmentAnalyzeDialog，完全复用现有逻辑。

**优点**：

- 实现简单直接，代码改动最小
- 完全复用现有逻辑，保证行为一致性
- 易于维护，所有附件操作逻辑集中在 App.jsx

**缺点**：

- 增加了组件的 props 数量

**备选方案**：

- 方案 B：Context 共享方案 - 适合未来有更多附件组件时使用
- 方案 C：组件组合方案 - 需要重构现有代码，工作量大

## 详细设计

### 1. 组件接口设计

#### AttachmentAnalyzeDialog 新增 Props

```javascript
AttachmentAnalyzeDialog({
  // 现有 props
  isOpen,
  onClose,
  attachments,
  onInsert,
  onInsertImage,
  onSaveAsAttachment,
  currentNoteId,

  // 新增 props
  onPreview, // (attachment) => void - 预览附件
  onDelete, // (attachmentId, filePath) => void - 删除附件
  onRename, // (attachmentId, newFileName) => void - 重命名附件
  onDownload, // (attachment) => void - 下载附件
  onInsertToNote, // (attachment) => void - 插入到笔记
  onRefresh, // () => void - 刷新附件列表
});
```

#### 下拉菜单操作项

"更多操作"按钮点击后显示的菜单项（从上到下）：

1. 👁️ 预览
2. 📥 插入到笔记
3. ⬇️ 下载
4. ✏️ 重命名
5. 🗑️ 删除（红色，底部分隔）

### 2. UI 实现细节

#### 附件列表项布局

```
[checkbox] [icon] [文件名 + 文件大小] [⋯ 更多操作]
```

#### 下拉菜单组件

- 点击"⋯"按钮时显示，定位在按钮下方
- 使用绝对定位，确保不被对话框边界裁剪
- 点击菜单外部自动关闭（监听 document 点击事件）
- 菜单项样式与应用整体风格保持一致
- 删除项使用红色文字，与其他项用分隔线隔开

#### 重命名交互

- 点击"重命名"后，文件名区域变为输入框
- 输入框自动聚焦，预填充不含扩展名的文件名
- 按 Enter 确认，按 Escape 取消
- 失焦时自动确认
- 确认后调用 `onRename` 并调用 `onRefresh` 刷新列表

#### 删除确认

- 使用 `window.confirm` 显示确认对话框
- 确认消息：`确定要删除附件 "[文件名]" 吗？`
- 确认后调用 `onDelete`，然后调用 `onRefresh`
- 如果该附件已被选中，自动从 `selectedIds` 中移除

#### 样式设计

- "更多操作"按钮：圆形，透明背景，悬停时显示浅灰色背景
- 下拉菜单：白色背景，圆角，阴影效果
- 菜单项：左对齐，图标 + 文字，悬停时浅蓝色背景
- 删除项：红色文字，顶部有分隔线

### 3. 数据流和状态管理

#### 状态管理

在 AttachmentAnalyzeDialog 组件中新增以下状态：

```javascript
const [actionMenuOpen, setActionMenuOpen] = useState(null); // 当前打开的菜单（附件ID）
const [renamingId, setRenamingId] = useState(null); // 正在重命名的附件ID
const [renameValue, setRenameValue] = useState(''); // 重命名输入框的值
```

#### 数据流

**删除操作流程**：

1. 用户点击"删除" → 显示确认对话框
2. 确认后 → 调用 `onDelete(attachmentId, filePath)`
3. `onDelete` 在 App.jsx 中执行删除操作
4. 删除成功后 → 调用 `onRefresh()` 刷新附件列表
5. AttachmentAnalyzeDialog 接收新的 `attachments` prop
6. 如果被删除的附件在 `selectedIds` 中 → 自动移除

**重命名操作流程**：

1. 用户点击"重命名" → 显示输入框，预填充文件名（不含扩展名）
2. 用户输入新名称，按 Enter 或失焦 → 调用 `onRename(attachmentId, newFileName)`
3. `onRename` 在 App.jsx 中执行重命名操作
4. 重命名成功后 → 调用 `onRefresh()` 刷新附件列表
5. AttachmentAnalyzeDialog 接收新的 `attachments` prop

**其他操作流程**：

- 预览：直接调用 `onPreview(attachment)`
- 下载：直接调用 `onDownload(attachment)`
- 插入到笔记：直接调用 `onInsertToNote(attachment)`

#### App.jsx 调用示例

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
  onPreview={handlePreviewAttachment}
  onDelete={handleDeleteAttachment}
  onRename={handleRenameAttachment}
  onDownload={handleDownloadAttachment}
  onInsertToNote={handleInsertAttachmentToNote}
  onRefresh={() => loadAttachments(currentNote.id)}
/>
```

### 4. 错误处理和边界情况

#### 错误处理

**删除失败**：

- 如果 `onDelete` 执行失败，不调用 `onRefresh`
- 保持附件在列表中，用户可以重试
- 错误信息由 App.jsx 中的错误处理机制显示

**重命名失败**：

- 如果 `onRename` 执行失败，保持输入框状态
- 用户可以修改后重试或按 Escape 取消
- 错误信息由 App.jsx 中的错误处理机制显示

**预览/下载/插入失败**：

- 由各自的回调函数处理错误
- 不影响对话框状态

#### 边界情况

**删除已选中的附件**：

- 删除成功后，自动从 `selectedIds` 中移除该附件 ID
- 更新"分析"按钮的文件计数

**重命名时的验证**：

- 空文件名：不执行重命名，保持原名称
- 只输入空格：trim 后为空，不执行重命名
- 扩展名自动保留，用户只需输入文件名主体

**菜单状态管理**：

- 同时只能打开一个附件的操作菜单
- 点击其他附件的"⋯"按钮时，自动关闭当前打开的菜单
- 执行任何操作后自动关闭菜单

**重命名状态管理**：

- 同时只能重命名一个附件
- 开始重命名时自动关闭所有操作菜单

#### 用户体验优化

- 操作菜单使用淡入动画（150ms）
- 删除确认对话框使用原生 `window.confirm`，保持一致性
- 重命名输入框自动聚焦并选中文本
- 操作按钮使用合适的 cursor 样式（pointer）

## 实现要点

### 文件修改清单

1. **AttachmentAnalyzeDialog.jsx**
   - 新增 props 接收
   - 新增状态管理（actionMenuOpen, renamingId, renameValue）
   - 实现下拉菜单组件
   - 实现重命名输入框
   - 实现各操作的事件处理函数
   - 修改附件列表项布局

2. **AttachmentAnalyzeDialog.css**
   - 新增"更多操作"按钮样式
   - 新增下拉菜单样式
   - 新增重命名输入框样式
   - 新增菜单项样式（包括删除项的红色样式）

3. **App.jsx**
   - 修改 AttachmentAnalyzeDialog 调用，传入新增的 props

### 关键技术点

1. **下拉菜单定位** - 使用绝对定位，相对于按钮位置
2. **点击外部关闭** - 使用 useEffect 监听 document 点击事件
3. **重命名输入框** - 使用 autoFocus 和 onBlur 处理
4. **删除后更新选中状态** - 使用 useEffect 监听 attachments 变化

## 测试要点

1. 验证所有操作功能正常（预览、删除、重命名、下载、插入）
2. 验证删除后数据同步（AttachmentPanel 和 AttachmentAnalyzeDialog 都更新）
3. 验证删除已选中附件后，选中状态正确更新
4. 验证重命名时扩展名保留
5. 验证菜单状态管理（同时只能打开一个菜单）
6. 验证重命名状态管理（同时只能重命名一个附件）
7. 验证点击外部关闭菜单
8. 验证删除确认对话框

## 未来优化

1. 考虑使用 Context 方案，避免 props drilling
2. 考虑抽取 AttachmentListItem 组件，实现更好的代码复用
3. 考虑添加批量操作功能（批量删除、批量下载等）
4. 考虑添加拖拽排序功能
