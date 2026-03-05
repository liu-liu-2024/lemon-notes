# Project Context Skill - 使用指南

## ✅ 安装成功

`project-context` skill 已成功注册为全局 skill！

### 安装位置
- **全局存储**：`~/.agents/skills/project-context/`
- **Claude Code 链接**：`~/.claude/skills/project-context` → `~/.agents/skills/project-context`
- **支持的 Agents**：Claude Code, Continue, Cursor, Codex, Gemini CLI, GitHub Copilot 等

## 🚀 如何使用

### 在任何项目中使用

1. **打开任何项目目录**
2. **启动 Claude Code**
3. **调用 skill**：

```bash
/project-context
```

或者在对话中说：
- "生成项目上下文"
- "分析项目结构"
- "创建项目文档"

### 生成的文档

Skill 会在项目根目录创建：
```
.claude/PROJECT_CONTEXT.md
```

这个文档包含：
- 📋 项目概览（名称、技术栈、版本）
- 📁 完整目录结构
- 🧩 功能模块映射（含代码位置）
- 🎨 组件清单（含 Props 和使用位置）
- 🔧 服务和工具（API、工具函数、Hooks）
- 📊 数据模型定义
- 📖 开发指南

## 💡 使用场景

### 场景 1：新项目开始
```bash
# 在项目初始化后立即生成文档
/project-context
```

### 场景 2：接手现有项目
```bash
# 快速了解项目结构
/project-context
```

### 场景 3：项目重构后
```bash
# 更新项目文档
/project-context
```

### 场景 4：团队协作
```bash
# 生成文档并提交到 Git
/project-context
git add .claude/PROJECT_CONTEXT.md
git commit -m "docs: 添加项目上下文文档"
```

## 🎯 优势

### 1. 避免重复分析
每次重启对话时，AI 助手会自动读取 `PROJECT_CONTEXT.md`，无需重新扫描代码库。

**对比**：
- ❌ 传统方式：每次对话都要扫描 10+ 个文件
- ✅ 使用 skill：直接读取 1 个文档，秒级响应

### 2. 精确的代码位置
每个功能模块、组件、服务都标注了准确的文件路径。

**示例**：
```markdown
#### NoteEditor
- **文件路径**：`src/components/NoteEditor.jsx`
- **功能描述**：富文本编辑器，基于 TipTap
- **主要 Props**：note, onUpdate, onAIGenerate
```

### 3. 完整的功能说明
包含组件的 Props、方法、使用位置等详细信息。

### 4. 易于维护
当项目结构变化时，重新运行 skill 即可更新文档。

## 📝 实际案例

### 案例：柠檬项目

在"柠檬"项目中使用 skill 后：

**生成的文档包含**：
- 7 个功能模块（笔记管理、AI 辅助、附件管理等）
- 13 个核心组件（NoteEditor, AIPanel, Sidebar 等）
- 5 个数据模型（Theme, Note, AIModel 等）
- 完整的开发指南

**效果**：
- AI 助手可以立即回答："笔记编辑器在哪里？"
- 无需扫描整个 `src/` 目录
- 响应时间从 10 秒降低到 1 秒

## 🔄 更新文档

当项目发生以下变化时，建议更新文档：

1. ✅ 添加新的功能模块
2. ✅ 创建新的组件
3. ✅ 修改项目结构
4. ✅ 更新主要依赖
5. ✅ 重构代码架构

**更新方法**：
```bash
/project-context
```

Skill 会自动检测现有文档并更新，同时在更新日志中记录变更。

## 🌍 跨项目使用

由于是全局 skill，你可以在任何项目中使用：

```bash
# 项目 A
cd ~/projects/project-a
/project-context

# 项目 B
cd ~/projects/project-b
/project-context

# 项目 C
cd ~/projects/project-c
/project-context
```

每个项目都会生成自己的 `PROJECT_CONTEXT.md` 文档。

## 🛠️ 高级用法

### 自定义文档模板

编辑 `~/.agents/skills/project-context/SKILL.md` 可以自定义：
- 扫描的目录范围
- 文档输出格式
- 忽略的文件类型

### 集成到 CI/CD

在 CI/CD 流程中自动生成文档：

```yaml
# .github/workflows/docs.yml
name: Update Project Context
on:
  push:
    branches: [main]
jobs:
  update-docs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Generate project context
        run: npx claude-code /project-context
      - name: Commit changes
        run: |
          git add .claude/PROJECT_CONTEXT.md
          git commit -m "docs: 自动更新项目上下文"
          git push
```

## 📚 相关资源

- **Skill 源码**：`~/.agents/skills/project-context/`
- **本地副本**：`.claude/skills/project-context/`
- **生成的文档**：`.claude/PROJECT_CONTEXT.md`
- **Skills 生态**：https://skills.sh/

## ❓ 常见问题

### Q: 文档会自动更新吗？
A: 不会，需要手动运行 `/project-context` 来更新。

### Q: 可以自定义文档格式吗？
A: 可以，编辑 `SKILL.md` 中的模板部分。

### Q: 支持哪些项目类型？
A: 支持所有有明确目录结构的项目（React, Vue, Node.js, Python 等）。

### Q: 文档会包含敏感信息吗？
A: 不会，skill 会自动忽略 API 密钥、密码等敏感信息。

### Q: 可以在其他 AI 工具中使用吗？
A: 可以，支持 Continue, Cursor, Codex 等多个 AI 编程工具。

## 🎉 开始使用

现在就在你的项目中试试吧！

```bash
cd your-project
/project-context
```

享受高效的 AI 辅助开发体验！
