# 柠檬 🍋 - 项目上下文文档

> 最后更新：2026-03-10
> 此文档由 project-context skill 自动生成，用于帮助 AI 助手快速了解项目结构

## 项目概览

- **项目名称**：柠檬 (Lemon App)
- **项目类型**：Electron 桌面应用
- **主要技术栈**：React 18 + Electron 28 + Vite 5
- **构建工具**：Vite
- **包管理器**：npm
- **版本**：1.0.0
- **描述**：办公效率桌面工具，集成笔记管理和 AI 辅助功能

## 核心技术栈

### 前端框架

- **React 18.2.0** - UI 框架
- **TipTap 3.20.0** - 富文本编辑器（基于 ProseMirror）
- **Tippy.js 6.3.7** - 工具提示和弹出菜单

### 桌面框架

- **Electron 28.0.0** - 跨平台桌面应用框架

### 数据存储

- **LocalForage 1.10.0** - 浏览器端数据持久化（IndexedDB/WebSQL/localStorage）

### 网络请求

- **Axios 1.13.6** - HTTP 客户端

### 开发工具

- **Vite 5.0.0** - 构建工具和开发服务器
- **ESLint 9.39.3** - 代码检查
- **Prettier 3.8.1** - 代码格式化
- **Vitest 1.0.0** - 单元测试框架
- **Husky 9.1.7** - Git hooks 管理
- **Lint-staged 16.2.7** - Git 暂存文件检查

## 目录结构

```
柠檬/
├── .claude/                    # Claude Code 配置和 Skills
│   ├── skills/                 # 自定义 Skills
│   │   ├── project-context/    # 项目上下文管理 skill
│   │   ├── find-skills/        # Skills 查找工具
│   │   ├── lemon-*.json        # 项目自定义 skills 配置
│   │   └── README.md
│   └── PROJECT_CONTEXT.md      # 本文档
├── src/                        # 源代码目录
│   ├── components/             # React 组件
│   ├── services/               # 业务服务层
│   ├── utils/                  # 工具函数
│   ├── App.jsx                 # 应用主组件
│   ├── App.css                 # 应用样式
│   ├── main.jsx                # React 入口
│   └── index.css               # 全局样式
├── scripts/                    # 自定义脚本
│   └── skills/                 # Skills 实现脚本
├── dist/                       # 构建输出目录
├── main.js                     # Electron 主进程
├── preload.js                  # Electron 预加载脚本
├── screenshot-overlay.html     # 截图覆盖层
├── package.json                # 项目配置
├── vite.config.js              # Vite 配置
└── eslint.config.js            # ESLint 配置
```

## 功能模块

### 1. 笔记管理模块

- **代码位置**：`src/components/NoteEditor.jsx`, `src/components/NoteList.jsx`
- **功能描述**：提供富文本笔记编辑、管理和组织功能
- **主要文件**：
  - `NoteEditor.jsx` - 富文本编辑器组件（基于 TipTap）
  - `NoteList.jsx` - 笔记列表组件
  - `Sidebar.jsx` - 侧边栏，包含主题和笔记导航
- **数据服务**：`src/services/dataService.js` - noteService
- **依赖模块**：主题管理、附件管理

### 2. 主题管理模块

- **代码位置**：`src/components/Sidebar.jsx`
- **功能描述**：笔记的分类和组织，支持主题创建、编辑、删除
- **主要文件**：
  - `Sidebar.jsx` - 主题列表和管理界面
- **数据服务**：`src/services/dataService.js` - themeService
- **依赖模块**：笔记管理

### 3. AI 辅助模块

- **代码位置**：`src/components/AIPanel.jsx`, `src/components/AIModelManager.jsx`
- **功能描述**：集成多个 AI 提供商，提供文本生成、图片生成等 AI 功能
- **主要文件**：
  - `AIPanel.jsx` - AI 对话面板
  - `AIModelManager.jsx` - AI 模型管理器
  - `AIDetachedDialog.jsx` - 独立 AI 对话窗口
  - `AIGenerateDialog.jsx` - AI 生成对话框
  - `AttachmentAnalyzeDialog.jsx` - 附件分析对话框
- **数据服务**：`src/services/dataService.js` - aiModelService, apiKeyService
- **工具模块**：`src/utils/aiProviders.js` - AI 提供商配置
- **支持的 AI 提供商**：
  - OpenAI (GPT-4, GPT-3.5, DALL-E)
  - Anthropic (Claude 3)
  - Google (Gemini)
  - Azure OpenAI
  - 自定义端点
- **依赖模块**：笔记编辑器、附件管理

### 4. 附件管理模块

- **代码位置**：`src/components/AttachmentPanel.jsx`
- **功能描述**：管理笔记附件，支持文件上传、预览、下载、插入
- **主要文件**：
  - `AttachmentPanel.jsx` - 附件面板组件
  - `AttachmentAnalyzeDialog.jsx` - 附件分析对话框
- **数据服务**：`src/services/dataService.js` - attachmentService
- **Electron API**：`window.electronAPI.attachment.*` - 文件系统操作
- **支持的操作**：
  - 添加附件（手动上传、AI 生成）
  - 删除附件
  - 重命名附件
  - 预览附件
  - 下载附件
  - 插入到笔记
  - AI 分析附件
- **依赖模块**：笔记管理、AI 辅助

### 5. 截图功能模块

- **代码位置**：`src/components/ScreenshotDialog.jsx`, `screenshot-overlay.html`
- **功能描述**：提供截图功能，支持区域选择和标注
- **主要文件**：
  - `ScreenshotDialog.jsx` - 截图对话框
  - `screenshot-overlay.html` - 截图覆盖层界面
  - `screenshot-overlay-preload.js` - 截图窗口预加载脚本
- **Electron API**：`window.electronAPI.screenshot.*` - 截图相关操作
- **依赖模块**：附件管理、笔记编辑器

### 6. 数据备份模块

- **代码位置**：`src/services/backupService.js`
- **功能描述**：自动备份用户数据，防止数据丢失
- **主要文件**：
  - `backupService.js` - 备份服务
- **功能特性**：
  - 自动定时备份
  - 手动备份
  - 备份恢复
- **依赖模块**：数据服务

### 7. 命令菜单模块

- **代码位置**：`src/components/CommandMenu.jsx`, `src/utils/slashCommand.js`
- **功能描述**：提供斜杠命令快捷操作
- **主要文件**：
  - `CommandMenu.jsx` - 命令菜单组件
  - `slashCommand.js` - 斜杠命令配置和逻辑
- **支持的命令**：
  - 文本格式化（标题、列表、引用等）
  - AI 生成
  - 插入元素（图片、代码块等）
- **依赖模块**：笔记编辑器、AI 辅助

## 组件清单

### 核心组件

#### App

- **文件路径**：`src/App.jsx`
- **功能描述**：应用主组件，管理全局状态和组件协调
- **主要 State**：
  - `themes` - 主题列表
  - `selectedTheme` - 当前选中的主题
  - `notes` - 笔记列表
  - `selectedNote` - 当前选中的笔记
  - `showAIPanel` - AI 面板显示状态
  - `attachments` - 附件列表
  - `sidebarWidth` - 侧边栏宽度（默认 280px，范围 200-500px）
  - `aiPanelWidth` - AI 面板宽度（默认 400px，范围 300-800px）
  - `isResizingSidebar` - 侧边栏调整状态
  - `isResizingAIPanel` - AI 面板调整状态
- **主要功能**：
  - 全局状态管理
  - 组件协调和通信
  - 面板宽度拖拽调整
  - 状态持久化（localStorage）
- **UI 交互**（2026-03-10）：
  - 侧边栏和 AI 面板之间有可拖拽的分界线
  - 拖拽分界线可调整面板宽度
  - 宽度限制：侧边栏 200-500px，AI 面板 300-800px
  - 宽度状态自动保存到 localStorage
- **子组件**：Sidebar, NoteEditor, AIPanel, AIModelManager, AttachmentAnalyzeDialog, ScreenshotDialog
- **使用位置**：应用入口

#### Sidebar

- **文件路径**：`src/components/Sidebar.jsx`
- **功能描述**：侧边栏，显示主题和笔记列表，支持创建、编辑、删除操作
- **主要 Props**：
  - `themes` - 主题列表
  - `selectedTheme` - 当前选中的主题
  - `notes` - 笔记列表
  - `selectedNote` - 当前选中的笔记
  - `onThemeSelect` - 主题选择回调
  - `onThemeCreate` - 主题创建回调
  - `onNoteCreate` - 笔记创建回调
  - `style` - 自定义样式（用于动态宽度）
- **UI 优化**（2026-03-10）：
  - 可拖拽调整侧边栏宽度（200-500px）
  - 宽度状态持久化到 localStorage
  - 减小标题字体和内边距以节省空间
  - 主题项和笔记项内边距优化
- **使用位置**：App 组件

#### NoteEditor

- **文件路径**：`src/components/NoteEditor.jsx`
- **功能描述**：富文本编辑器，基于 TipTap，支持多种格式和 AI 辅助
- **主要 Props**：
  - `note` - 当前笔记对象
  - `onUpdate` - 笔记更新回调
  - `onToggleAIPanel` - AI 面板切换回调
  - `onAIGenerate` - AI 生成回调
  - `attachments` - 附件列表
- **主要功能**：
  - 富文本编辑（标题、列表、引用、代码块等）
  - 文本格式化（加粗、斜体、下划线、颜色、高亮）
  - 图片插入和调整大小
  - 斜杠命令
  - AI 辅助生成
  - 附件管理
  - 截图功能
  - 工具栏折叠/展开功能
- **UI 优化**（2026-03-10）：
  - 工具栏可折叠，节省空间
  - 减小笔记标题字体（20px）和字重（600）
  - 减小编辑器头部内边距
  - 工具栏按钮尺寸优化（30px）
  - 折叠状态持久化到 localStorage
- **使用位置**：App 组件
- **暴露方法**（通过 ref）：
  - `insertContent(content)` - 插入内容
  - `insertImage(url)` - 插入图片

#### AIPanel

- **文件路径**：`src/components/AIPanel.jsx`
- **功能描述**：AI 对话面板，支持多轮对话和内容生成
- **主要 Props**：
  - `isVisible` - 面板可见性
  - `selectedText` - 选中的文本
  - `requestId` - 请求 ID（用于触发新请求）
  - `modelsVersion` - 模型版本（用于刷新模型列表）
  - `noteContent` - 笔记内容（作为上下文）
  - `onInsert` - 插入内容回调
  - `onSaveAsAttachment` - 保存为附件回调
  - `currentNoteId` - 当前笔记 ID
  - `attachments` - 附件列表
  - `style` - 自定义样式（用于动态宽度）
- **主要功能**：
  - 多轮 AI 对话
  - 文本生成
  - 图片生成（支持多个参考图片）
  - 参考图片上传和从附件选择
  - 附件内容分析（支持 PDF、图片、文本文件）
  - 笔记上下文支持
  - 内容插入到笔记
  - 保存为附件
  - 独立窗口模式
  - 齿轮图标模型选择器（下拉菜单）
  - 可拖拽调整面板宽度（200-500px）
- **UI 优化**（2026-03-10）：
  - 模型选择改为右上角齿轮图标
  - 点击齿轮显示下拉菜单选择模型
  - 面板宽度可通过拖拽分界线调整
  - 宽度状态持久化到 localStorage
- **使用位置**：App 组件

#### AIModelManager

- **文件路径**：`src/components/AIModelManager.jsx`
- **功能描述**：AI 模型管理器，配置和管理 AI 模型
- **主要 Props**：
  - `isOpen` - 对话框打开状态
  - `onClose` - 关闭回调
- **主要功能**：
  - 添加 AI 模型
  - 编辑模型配置
  - 删除模型
  - 设置默认模型
  - API Key 管理
- **使用位置**：App 组件

#### AttachmentPanel

- **文件路径**：`src/components/AttachmentPanel.jsx`
- **功能描述**：附件面板，显示和管理笔记附件
- **主要 Props**：
  - `attachments` - 附件列表
  - `onAdd` - 添加附件回调
  - `onDelete` - 删除附件回调
  - `onRename` - 重命名附件回调
  - `onInsert` - 插入附件回调
  - `onPreview` - 预览附件回调
  - `onDownload` - 下载附件回调
  - `onAnalyze` - 分析附件回调
- **使用位置**：NoteEditor 组件

#### CommandMenu

- **文件路径**：`src/components/CommandMenu.jsx`
- **功能描述**：斜杠命令菜单，提供快捷操作
- **主要 Props**：
  - `items` - 命令项列表
  - `command` - 命令执行函数
- **使用位置**：NoteEditor 组件（通过 TipTap suggestion）

#### ScreenshotDialog

- **文件路径**：`src/components/ScreenshotDialog.jsx`
- **功能描述**：截图对话框，提供截图功能
- **主要 Props**：
  - `isOpen` - 对话框打开状态
  - `onClose` - 关闭回调
  - `onInsertToNote` - 插入到笔记回调
  - `onSaveAsAttachment` - 保存为附件回调
- **使用位置**：App 组件

#### AttachmentAnalyzeDialog

- **文件路径**：`src/components/AttachmentAnalyzeDialog.jsx`
- **功能描述**：附件分析对话框，使用 AI 分析附件内容，支持可拖动、可调整大小、可停靠的现代交互
- **主要 Props**：
  - `isOpen` - 对话框打开状态
  - `onClose` - 关闭回调
  - `attachments` - 附件列表
  - `currentNoteId` - 当前笔记 ID
  - `onInsert` - 插入分析结果回调
  - `onInsertImage` - 插入图片回调
  - `onSaveAsAttachment` - 保存为附件回调
- **交互特性**（2026-03-05 更新）：
  - **可拖动** - 点击 header 拖动对话框到任意位置
  - **可调整大小** - 8 个调整手柄（4 角 + 4 边）支持自由调整尺寸
  - **自动停靠** - 拖到屏幕边缘（< 50px）自动吸附到左右两侧
  - **最小化** - 最小化为右下角浮动图标，点击恢复
  - **现代简约风格** - Notion/Linear 风格设计，柔和圆角，微妙阴影
- **使用位置**：App 组件

#### AIDetachedDialog

- **文件路径**：`src/components/AIDetachedDialog.jsx`
- **功能描述**：独立 AI 对话窗口，可拖拽和调整大小
- **主要 Props**：
  - `isOpen` - 窗口打开状态
  - `onClose` - 关闭回调
  - `initialMessages` - 初始消息列表
  - `initialModel` - 初始选中的模型
  - `noteContent` - 笔记内容
  - `onInsert` - 插入内容回调
  - `onSaveAsAttachment` - 保存为附件回调
  - `currentNoteId` - 当前笔记 ID
  - `attachments` - 附件列表
- **主要功能**：
  - 独立窗口模式（使用 react-rnd）
  - 多轮 AI 对话
  - 支持多个参考图片
  - 附件内容分析
  - 齿轮图标模型选择器
  - 紧凑控制栏设计
- **UI 优化**（2026-03-10）：
  - 模型选择改为右上角齿轮图标
  - 紧凑控制栏布局
  - 齿轮图标缩小（14px）
- **使用位置**：AIPanel 组件

### 工具组件

#### ResizableImage

- **文件路径**：`src/utils/resizableImage.jsx`
- **功能描述**：可调整大小的图片扩展（TipTap Extension）
- **使用位置**：NoteEditor 组件

## 服务和工具

### 数据服务

#### dataService

- **文件路径**：`src/services/dataService.js`
- **功能描述**：统一的数据访问层，使用 LocalForage 进行数据持久化
- **主要服务**：
  - `themeService` - 主题数据管理
  - `noteService` - 笔记数据管理
  - `aiModelService` - AI 模型配置管理
  - `apiKeyService` - API Key 管理
  - `attachmentService` - 附件元数据管理
- **主要方法**：
  - `create()` - 创建数据
  - `getAll()` - 获取所有数据
  - `getById(id)` - 根据 ID 获取数据
  - `update(id, data)` - 更新数据
  - `delete(id)` - 删除数据
- **存储方案**：LocalForage (IndexedDB)

#### backupService

- **文件路径**：`src/services/backupService.js`
- **功能描述**：数据备份和恢复服务
- **主要方法**：
  - `startAutoBackup()` - 启动自动备份
  - `stopAutoBackup()` - 停止自动备份
  - `backup()` - 手动备份
  - `restore(backupData)` - 恢复备份
- **备份内容**：主题、笔记、AI 模型配置、API Keys、附件元数据

### 工具函数

#### aiProviders

- **文件路径**：`src/utils/aiProviders.js`
- **功能描述**：AI 提供商配置和定义
- **主要内容**：
  - `AI_PROVIDERS` - AI 提供商配置对象
  - 支持的提供商：OpenAI, Anthropic, Google, Azure, 自定义
  - 每个提供商的模型列表、端点、图标等信息

#### slashCommand

- **文件路径**：`src/utils/slashCommand.js`
- **功能描述**：斜杠命令配置和实现
- **主要函数**：
  - `getSuggestionItems()` - 获取命令建议列表
  - `SlashCommand` - TipTap 扩展，实现斜杠命令功能

## Electron 主进程

### main.js

- **文件路径**：`main.js`
- **功能描述**：Electron 主进程，管理窗口和系统交互
- **主要功能**：
  - 创建主窗口
  - 注册 IPC 通信
  - 文件系统操作（附件管理）
  - 截图功能
  - 自定义协议（lemon://）
- **IPC 通道**：
  - `attachment:*` - 附件相关操作
  - `screenshot:*` - 截图相关操作

### preload.js

- **文件路径**：`preload.js`
- **功能描述**：Electron 预加载脚本，暴露安全的 API 给渲染进程
- **暴露的 API**：
  - `window.electronAPI.attachment.*` - 附件操作 API
  - `window.electronAPI.screenshot.*` - 截图操作 API

## 数据模型

### Theme（主题）

- **存储位置**：LocalForage - themes store
- **字段**：
  - `id` - Number - 主题 ID（时间戳）
  - `name` - String - 主题名称
  - `created_at` - String - 创建时间（ISO 8601）
  - `updated_at` - String - 更新时间（ISO 8601）

### Note（笔记）

- **存储位置**：LocalForage - notes store
- **字段**：
  - `id` - Number - 笔记 ID（时间戳）
  - `theme_id` - Number - 所属主题 ID
  - `title` - String - 笔记标题
  - `content` - String - 笔记内容（HTML）
  - `created_at` - String - 创建时间（ISO 8601）
  - `updated_at` - String - 更新时间（ISO 8601）

### AIModel（AI 模型）

- **存储位置**：LocalForage - ai_models store
- **字段**：
  - `id` - Number - 模型 ID（时间戳）
  - `name` - String - 模型显示名称
  - `provider` - String - 提供商（openai/anthropic/google/azure/custom）
  - `model_id` - String - 模型标识符
  - `model_type` - String - 模型类型（text/image）
  - `endpoint` - String - API 端点
  - `is_default` - Boolean - 是否为默认模型
  - `created_at` - String - 创建时间（ISO 8601）

### APIKey（API 密钥）

- **存储位置**：LocalForage - api_keys store
- **字段**：
  - `id` - Number - 密钥 ID（时间戳）
  - `provider` - String - 提供商
  - `api_key` - String - API 密钥（加密存储）
  - `created_at` - String - 创建时间（ISO 8601）

### Attachment（附件）

- **存储位置**：LocalForage - attachments store
- **字段**：
  - `id` - Number - 附件 ID（时间戳）
  - `note_id` - Number - 所属笔记 ID
  - `file_name` - String - 文件名
  - `file_path` - String - 文件路径
  - `file_type` - String - 文件 MIME 类型
  - `file_size` - Number - 文件大小（字节）
  - `source` - String - 来源（manual/ai）
  - `created_at` - String - 创建时间（ISO 8601）

## 开发指南

### 启动项目

```bash
# 安装依赖
npm install

# 启动开发服务器（React + Electron）
npm run dev

# 仅启动 React 开发服务器
npm run dev:react

# 仅启动 Electron
npm start
```

### 构建项目

```bash
# 构建 React 应用
npm run build

# 构建 Electron 应用
npm run build:electron
```

### 代码质量

```bash
# 运行 ESLint 检查
npm run lint

# 自动修复 ESLint 问题
npm run lint:fix

# 检查代码格式
npm run format:check

# 格式化代码
npm run format
```

### 测试

```bash
# 运行测试
npm test

# 监听模式运行测试
npm run test:watch

# 生成测试覆盖率报告
npm run test:coverage
```

### 自定义 Skills

项目包含多个自定义 Skills，可通过以下命令使用：

```bash
npm run lemon:init      # 初始化项目
npm run lemon:test      # 运行测试
npm run lemon:review    # 代码审查
npm run lemon:commit    # 创建提交
npm run lemon:doc       # 生成文档
npm run lemon:db        # 数据库操作
npm run lemon:ai        # AI 相关操作
npm run lemon:build     # 构建项目
npm run lemon:security  # 安全审计
npm run lemon:perf      # 性能优化
npm run lemon:feature   # 功能开发
```

## 架构特点

### 1. 数据持久化

- 使用 LocalForage 进行客户端数据存储
- 支持 IndexedDB、WebSQL、localStorage 多种存储方案
- 自动备份机制，防止数据丢失

### 2. 富文本编辑

- 基于 TipTap（ProseMirror）的富文本编辑器
- 支持多种文本格式和扩展
- 自定义图片调整大小功能
- 斜杠命令快捷操作

### 3. AI 集成

- 支持多个 AI 提供商（OpenAI、Anthropic、Google、Azure）
- 统一的 AI 接口抽象
- 支持文本生成和图片生成
- 参考图片和笔记上下文支持

### 4. 附件管理

- 文件系统级别的附件存储
- 附件元数据与笔记关联
- 支持图片、文档等多种文件类型
- AI 分析附件内容

### 5. Electron 集成

- 主进程和渲染进程分离
- 安全的 IPC 通信
- 自定义协议（lemon://）用于图片加载
- 截图功能集成

## 注意事项

### 开发注意事项

1. **数据安全**：API Keys 存储在 LocalForage 中，需要考虑加密
2. **图片加载**：使用 `lemon://` 协议加载本地图片，避免 base64 嵌入
3. **Electron 安全**：preload 脚本限制了可访问的 API，保持最小权限原则
4. **状态管理**：使用 React 状态和 props 传递，未使用 Redux 等状态管理库
5. **错误处理**：需要完善错误处理和用户提示

### 已知问题

1. API Key 存储未加密
2. 大文件附件可能影响性能
3. 截图功能在某些系统上可能有兼容性问题

### 特殊配置

1. **Vite 配置**：`base: './'` 用于 Electron 打包
2. **端口配置**：开发服务器固定使用 3000 端口
3. **ESLint 配置**：使用 ESLint 9 的扁平配置格式

## 更新日志

- 2026-03-10 - 更新项目上下文
  - 添加 AI 模型选择器优化：齿轮图标和下拉菜单设计
  - 添加可拖拽调整面板宽度功能（侧边栏和 AI 面板）
  - 添加多参考图片支持
  - 优化界面布局，减小标题和工具栏尺寸
  - 添加工具栏折叠功能
- 2026-03-05 - 初始创建，包含完整的项目结构和组件说明
- 2026-03-05 - 更新 AttachmentAnalyzeDialog 组件说明，添加可拖动、可调整大小、可停靠等交互特性
- 包含功能模块、组件清单、服务和工具的详细描述
- 记录了数据模型和开发指南
