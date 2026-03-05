# Project Context Skill

一个用于生成和维护项目工程完整描述文档的全局 skill，避免智能体每次重启都需要重新分析项目代码。

## 功能特性

- 📁 **自动扫描项目结构** - 识别目录、文件和技术栈
- 🧩 **映射功能模块** - 记录每个模块的代码位置和功能
- 🎨 **组件清单** - 列出所有组件及其 Props、功能和使用位置
- 🔧 **服务和工具** - 记录 API 服务、工具函数和数据模型
- 📝 **持久化文档** - 生成 `.claude/PROJECT_CONTEXT.md` 文件
- 🔄 **增量更新** - 支持更新现有文档，记录变更历史

## 安装

### 全局安装（推荐）

```bash
# 从本地路径安装
npx skills add <path-to-project-context> -g -y

# 或者如果已经发布到 GitHub
npx skills add <owner>/<repo>@project-context -g -y
```

### 项目级安装

```bash
npx skills add <path-to-project-context> -y
```

## 使用方法

### 1. 生成项目上下文

在任何项目中，直接调用 skill：

```bash
/project-context
```

或者在对话中说：
- "生成项目上下文"
- "分析项目结构"
- "创建项目文档"

### 2. 更新项目上下文

当项目结构发生变化时：

```bash
/project-context
```

或者说：
- "更新项目文档"
- "刷新项目上下文"

### 3. AI 助手自动读取

在新的对话中，AI 助手会自动检查并读取 `.claude/PROJECT_CONTEXT.md` 文件，快速了解项目结构，无需重新分析代码库。

## 生成的文档结构

生成的 `.claude/PROJECT_CONTEXT.md` 包含：

```markdown
# 项目上下文文档

## 项目概览
- 项目名称、类型、技术栈
- 构建工具、包管理器

## 目录结构
- 完整的目录树
- 每个目录的用途说明

## 功能模块
- 模块名称和描述
- 代码位置（精确到文件路径）
- 主要文件及其作用
- 依赖关系

## 组件清单
- 组件名称和文件路径
- 功能描述
- Props/API 定义
- 使用位置

## 服务和工具
- API 服务
- 工具函数
- 自定义 Hooks
- 状态管理

## 数据模型
- 模型定义
- 字段类型和描述

## 开发指南
- 启动命令
- 构建命令
- 测试命令
- 注意事项
```

## 支持的项目类型

- ✅ React / Vue / Angular 应用
- ✅ Node.js / Express 后端
- ✅ Electron 桌面应用
- ✅ Next.js / Nuxt.js 全栈应用
- ✅ TypeScript / JavaScript 项目
- ✅ Python / Django / Flask 应用
- ✅ 任何有明确目录结构的项目

## 最佳实践

1. **项目初始化时生成** - 在项目开始时就生成文档
2. **定期更新** - 在以下情况更新文档：
   - 添加新的功能模块
   - 创建新的组件
   - 修改项目结构
   - 更新主要依赖
   - 重构代码架构
3. **版本控制** - 将 `.claude/PROJECT_CONTEXT.md` 加入 Git
4. **团队共享** - 让团队成员都能访问和更新此文档

## 示例

### 生成文档

```bash
$ /project-context

正在扫描项目结构...
✓ 已识别技术栈: React 18 + Electron 28 + Vite 5
✓ 已映射 7 个功能模块
✓ 已记录 13 个组件
✓ 已分析 5 个数据模型

✓ 项目上下文文档已生成: .claude/PROJECT_CONTEXT.md
```

### 在新对话中使用

```
用户: 笔记编辑器在哪里？

AI: 根据项目上下文文档，笔记编辑器位于：
- 文件路径: src/components/NoteEditor.jsx
- 功能: 富文本编辑器，基于 TipTap
- 主要功能: 支持多种格式、AI 辅助、附件管理
```

## 配置选项

可以在 SKILL.md 中自定义：
- 扫描的目录范围
- 忽略的文件类型
- 文档输出位置
- 文档模板格式

## 故障排除

### 文档未生成

检查项目根目录是否有 `.claude` 目录：
```bash
mkdir -p .claude
```

### 扫描不完整

确保项目有标准的目录结构（如 `src/`, `components/` 等）

### 权限问题

确保有写入 `.claude/` 目录的权限

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 相关链接

- [Skills 生态系统](https://skills.sh/)
- [Claude Code 文档](https://docs.anthropic.com/claude-code)
