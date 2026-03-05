---
name: project-context
description: "Generate and maintain comprehensive project documentation to avoid re-analyzing codebase on every restart. Maps modules, components, services with exact file locations and functionality descriptions."
---

# Project Context - 项目工程上下文管理

这个 skill 用于生成和维护项目工程的完整描述文档，避免智能体每次重启都需要重新分析项目代码。

## 何时使用此 Skill

当用户请求以下操作时使用：
- "生成项目描述" / "Generate project description"
- "更新项目文档" / "Update project documentation"
- "分析项目结构" / "Analyze project structure"
- "创建项目上下文" / "Create project context"
- "记录项目架构" / "Document project architecture"
- 或任何需要了解项目整体结构的场景

## Skill 功能

此 skill 会执行以下操作：

1. **分析项目结构** - 扫描项目目录，识别关键文件和目录
2. **识别技术栈** - 检测使用的框架、库和工具
3. **映射功能模块** - 识别主要功能模块及其代码位置
4. **记录组件元素** - 列出所有组件及其功能和位置
5. **生成持久化文档** - 创建 `.claude/PROJECT_CONTEXT.md` 文件

## 执行步骤

### 第一步：扫描项目结构

使用以下工具扫描项目：

```bash
# 查看项目根目录结构
ls -la

# 查看 package.json 了解项目配置
cat package.json

# 查看源代码目录结构
find src -type f -name "*.js" -o -name "*.jsx" -o -name "*.ts" -o -name "*.tsx" -o -name "*.vue" | head -50
```

识别以下关键信息：
- 项目名称和版本
- 主要技术栈（React/Vue/Angular 等）
- 构建工具（Vite/Webpack/etc）
- 目录结构约定

### 第二步：分析技术栈和依赖

检查以下文件：
- `package.json` - 依赖和脚本
- `vite.config.js` / `webpack.config.js` - 构建配置
- `tsconfig.json` - TypeScript 配置
- `.env` 文件 - 环境变量

记录：
- 核心框架和版本
- 主要依赖库
- 开发工具链
- API 端点配置

### 第三步：映射功能模块

扫描 `src` 目录，识别功能模块：

```bash
# 查看主要目录
ls -R src/

# 查看路由配置
cat src/router/* 或 cat src/App.jsx
```

对于每个功能模块，记录：
- **模块名称**：例如 "用户认证"、"笔记管理"
- **代码位置**：例如 `src/features/auth/`
- **主要文件**：列出关键文件及其作用
- **依赖关系**：与其他模块的关联

### 第四步：记录组件元素

扫描 `src/components` 目录：

```bash
# 列出所有组件
find src/components -name "*.jsx" -o -name "*.tsx" -o -name "*.vue"
```

对于每个组件，记录：
- **组件名称**：例如 "Sidebar"、"NoteEditor"
- **文件路径**：例如 `src/components/Sidebar.jsx`
- **功能描述**：组件的主要功能
- **Props/API**：主要的输入参数
- **使用位置**：在哪些页面/模块中使用

### 第五步：分析服务和工具

检查以下目录：
- `src/services/` - API 服务、业务逻辑
- `src/utils/` - 工具函数
- `src/hooks/` - 自定义 Hooks
- `src/store/` 或 `src/state/` - 状态管理

记录每个服务/工具的：
- 名称和位置
- 功能描述
- 主要方法/函数
- 使用场景

### 第六步：生成项目上下文文档

创建 `.claude/PROJECT_CONTEXT.md` 文件，包含以下结构：

```markdown
# 项目上下文文档

> 最后更新：[日期]
> 此文档由 project-context skill 自动生成，用于帮助 AI 助手快速了解项目结构

## 项目概览

- **项目名称**：[名称]
- **项目类型**：[Web应用/移动应用/桌面应用]
- **主要技术栈**：[React/Vue/etc]
- **构建工具**：[Vite/Webpack/etc]
- **包管理器**：[npm/yarn/pnpm]

## 目录结构

```
project-root/
├── src/
│   ├── components/     # UI 组件
│   ├── pages/          # 页面组件
│   ├── services/       # API 服务
│   ├── utils/          # 工具函数
│   ├── hooks/          # 自定义 Hooks
│   └── ...
├── public/             # 静态资源
└── ...
```

## 功能模块

### [模块1名称]
- **代码位置**：`src/features/module1/`
- **功能描述**：[描述]
- **主要文件**：
  - `file1.js` - [作用]
  - `file2.js` - [作用]
- **依赖模块**：[列出依赖]

### [模块2名称]
...

## 组件清单

### UI 组件

#### ComponentName
- **文件路径**：`src/components/ComponentName.jsx`
- **功能描述**：[描述组件功能]
- **主要 Props**：
  - `prop1` - [描述]
  - `prop2` - [描述]
- **使用位置**：[列出使用该组件的页面]

## 服务和工具

### API 服务

#### ServiceName
- **文件路径**：`src/services/serviceName.js`
- **功能描述**：[描述]
- **主要方法**：
  - `method1()` - [描述]
  - `method2()` - [描述]

### 工具函数

#### UtilityName
- **文件路径**：`src/utils/utilityName.js`
- **功能描述**：[描述]
- **主要函数**：
  - `function1()` - [描述]

## 状态管理

- **方案**：[Redux/Zustand/Context/etc]
- **Store 位置**：`src/store/`
- **主要 State**：
  - `state1` - [描述]
  - `state2` - [描述]

## 路由结构

- **路由配置**：`src/router/index.js` 或 `src/App.jsx`
- **主要路由**：
  - `/` - 首页
  - `/path1` - [描述]
  - `/path2` - [描述]

## API 端点

- **Base URL**：[API 基础地址]
- **主要端点**：
  - `GET /api/endpoint1` - [描述]
  - `POST /api/endpoint2` - [描述]

## 数据模型

### Model1
- **位置**：[文件路径]
- **字段**：
  - `field1` - [类型] - [描述]
  - `field2` - [类型] - [描述]

## 开发指南

### 启动项目
```bash
npm install
npm run dev
```

### 构建项目
```bash
npm run build
```

### 测试
```bash
npm test
```

## 注意事项

- [列出重要的开发注意事项]
- [列出已知问题或限制]
- [列出特殊配置要求]

## 更新日志

- [日期] - 初始创建
- [日期] - 更新内容描述
```

## 使用示例

### 生成项目上下文

用户说："生成项目上下文" 或 "分析项目结构"

你应该：
1. 按照上述步骤扫描项目
2. 收集所有必要信息
3. 生成 `.claude/PROJECT_CONTEXT.md` 文件
4. 向用户确认完成

### 更新项目上下文

用户说："更新项目文档" 或 "刷新项目上下文"

你应该：
1. 读取现有的 `.claude/PROJECT_CONTEXT.md`
2. 重新扫描项目，识别变化
3. 更新文档内容
4. 在更新日志中记录变更

### 查询项目信息

当用户询问项目相关问题时：
1. 首先检查是否存在 `.claude/PROJECT_CONTEXT.md`
2. 如果存在，读取该文件获取项目信息
3. 基于文档内容回答问题
4. 如果文档不存在或过时，建议用户运行此 skill

## 最佳实践

1. **定期更新**：在项目结构发生重大变化后更新文档
2. **详细记录**：尽可能详细地记录每个模块和组件的功能
3. **保持同步**：确保文档与实际代码保持同步
4. **版本控制**：将 `.claude/PROJECT_CONTEXT.md` 加入版本控制
5. **团队共享**：让团队成员都能访问和更新此文档

## 输出格式

生成的文档应该：
- 使用清晰的 Markdown 格式
- 包含代码块和列表
- 使用相对路径引用文件
- 包含更新时间戳
- 易于人类和 AI 阅读

## 注意事项

- 不要包含敏感信息（API 密钥、密码等）
- 忽略 `node_modules`、`dist`、`.git` 等目录
- 专注于源代码和配置文件
- 保持文档简洁但完整
- 使用中英文双语描述（如果项目是中文项目）

## 维护建议

建议在以下情况下更新项目上下文：
- 添加新的功能模块
- 创建新的组件
- 修改项目结构
- 更新主要依赖
- 重构代码架构

---

**提示**：此 skill 生成的文档将帮助 AI 助手在后续对话中快速了解项目，无需每次都重新分析代码库。建议在项目开始时就生成此文档，并在项目演进过程中定期更新。
