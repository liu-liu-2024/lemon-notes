# 柠檬项目 Skills 设计文档

## 概述

本文档定义了"柠檬"项目的自定义 Skills 工具集，用于提升开发效率、保证代码质量和规范开发流程。

## Skills 列表

### 1. /lemon-init - 项目初始化

**用途**：初始化新功能模块或组件

**功能**：
- 创建标准的文件结构
- 生成模板代码
- 添加必要的测试文件
- 更新相关配置

**使用场景**：
```bash
/lemon-init component NoteEditor
/lemon-init feature ai-generation
/lemon-init model Theme
```

**执行流程**：
1. 检查项目结构
2. 根据类型创建文件
3. 生成样板代码
4. 创建对应测试文件
5. 更新导入和配置

---

### 2. /lemon-test - 智能测试

**用途**：运行测试并生成报告

**功能**：
- 运行单元测试
- 运行集成测试
- 生成覆盖率报告
- 识别未测试的代码
- 建议测试用例

**使用场景**：
```bash
/lemon-test                    # 运行所有测试
/lemon-test unit               # 仅单元测试
/lemon-test src/components/NoteEditor.jsx  # 测试特定文件
/lemon-test --coverage         # 生成覆盖率报告
```

**执行流程**：
1. 分析测试范围
2. 运行相关测试
3. 收集测试结果
4. 生成报告
5. 提供改进建议

---

### 3. /lemon-review - 代码审查

**用途**：自动代码审查和质量检查

**功能**：
- 检查代码规范
- 识别潜在问题
- 安全漏洞扫描
- 性能问题检测
- 最佳实践建议

**使用场景**：
```bash
/lemon-review                  # 审查所有更改
/lemon-review src/ai/          # 审查特定目录
/lemon-review --security       # 安全审查
```

**检查项**：
- ESLint 规则
- React 最佳实践
- Electron 安全规范
- API Key 安全处理
- 性能优化建议
- 可访问性检查

---

### 4. /lemon-commit - 规范提交

**用途**：创建符合规范的 Git 提交

**功能**：
- 分析代码变更
- 生成提交信息
- 运行 pre-commit 检查
- 自动分类变更类型
- 关联需求文档

**使用场景**：
```bash
/lemon-commit                  # 智能生成提交信息
/lemon-commit "添加AI模型管理"  # 自定义描述
```

**提交格式**：
```
<type>(<scope>): <subject>

<body>

<footer>
```

**类型**：
- feat: 新功能
- fix: 修复
- docs: 文档
- style: 格式
- refactor: 重构
- test: 测试
- chore: 构建/工具

---

### 5. /lemon-doc - 文档生成

**用途**：自动生成和更新文档

**功能**：
- 生成 API 文档
- 更新 README
- 生成组件文档
- 创建使用示例
- 更新变更日志

**使用场景**：
```bash
/lemon-doc api                 # 生成 API 文档
/lemon-doc component NoteEditor # 组件文档
/lemon-doc changelog           # 更新变更日志
```

**生成内容**：
- JSDoc 注释
- 组件 Props 说明
- 使用示例
- 截图和演示
- 版本历史

---

### 6. /lemon-db - 数据库管理

**用途**：数据库迁移和管理

**功能**：
- 创建迁移文件
- 执行迁移
- 回滚迁移
- 数据库备份
- 数据验证

**使用场景**：
```bash
/lemon-db migrate create add_attachments_table
/lemon-db migrate up           # 执行迁移
/lemon-db migrate down         # 回滚
/lemon-db backup               # 备份数据
/lemon-db validate             # 验证数据完整性
```

**迁移模板**：
```javascript
export const up = async (db) => {
  // 升级逻辑
};

export const down = async (db) => {
  // 回滚逻辑
};
```

---

### 7. /lemon-ai - AI 功能测试

**用途**：测试 AI 模型集成

**功能**：
- 测试 API 连接
- 验证 API Key
- 测试文字生成
- 测试图片生成
- 性能基准测试

**使用场景**：
```bash
/lemon-ai test                 # 测试所有模型
/lemon-ai test gpt-4           # 测试特定模型
/lemon-ai benchmark            # 性能测试
/lemon-ai validate-keys        # 验证 API Keys
```

**测试内容**：
- API 连接状态
- 响应时间
- 生成质量
- 错误处理
- 限流处理

---

### 8. /lemon-build - 构建和打包

**用途**：构建和打包应用

**功能**：
- 开发构建
- 生产构建
- 打包桌面应用
- 生成安装包
- 代码签名

**使用场景**：
```bash
/lemon-build dev               # 开发构建
/lemon-build prod              # 生产构建
/lemon-build electron          # 打包 Electron
/lemon-build installer         # 生成安装包
```

**构建流程**：
1. 清理旧文件
2. 运行测试
3. 构建前端资源
4. 打包 Electron
5. 生成安装包
6. 验证构建结果

---

### 9. /lemon-refactor - 智能重构

**用途**：代码重构辅助

**功能**：
- 识别重构机会
- 提取组件
- 提取函数
- 重命名变量
- 优化导入

**使用场景**：
```bash
/lemon-refactor analyze        # 分析重构机会
/lemon-refactor extract-component # 提取组件
/lemon-refactor optimize-imports  # 优化导入
```

**重构建议**：
- 过长的函数
- 重复的代码
- 复杂的组件
- 未使用的代码
- 性能瓶颈

---

### 10. /lemon-security - 安全检查

**用途**：安全审计和加固

**功能**：
- 依赖漏洞扫描
- API Key 安全检查
- XSS 防护验证
- Electron 安全配置
- 敏感数据检测

**使用场景**：
```bash
/lemon-security scan           # 全面扫描
/lemon-security deps           # 依赖检查
/lemon-security keys           # API Key 检查
/lemon-security electron       # Electron 配置检查
```

**检查项**：
- npm audit 结果
- API Key 是否加密
- Context Isolation 启用
- Node Integration 禁用
- CSP 配置
- 文件上传验证

---

### 11. /lemon-perf - 性能分析

**用途**：性能分析和优化

**功能**：
- 性能基准测试
- 内存泄漏检测
- 渲染性能分析
- 数据库查询优化
- 打包体积分析

**使用场景**：
```bash
/lemon-perf analyze            # 性能分析
/lemon-perf memory             # 内存检测
/lemon-perf bundle             # 打包分析
/lemon-perf db                 # 数据库优化
```

**分析内容**：
- 组件渲染时间
- 内存使用情况
- 数据库查询性能
- 打包体积分布
- 优化建议

---

### 12. /lemon-feature - 功能开发流程

**用途**：完整的功能开发流程

**功能**：
- 创建功能分支
- 生成功能模板
- 创建测试文件
- 更新文档
- 提交和推送

**使用场景**：
```bash
/lemon-feature start "AI图片生成"
/lemon-feature complete
```

**执行流程**：
1. 创建 feature 分支
2. 生成功能模板代码
3. 创建测试文件
4. 开发功能
5. 运行测试
6. 代码审查
7. 更新文档
8. 提交代码

---

## Skills 配置文件

### skills.json
```json
{
  "skills": [
    {
      "name": "lemon-init",
      "description": "初始化新功能模块或组件",
      "command": "node scripts/skills/init.js",
      "args": ["type", "name"]
    },
    {
      "name": "lemon-test",
      "description": "运行测试并生成报告",
      "command": "node scripts/skills/test.js",
      "args": ["scope", "options"]
    },
    {
      "name": "lemon-review",
      "description": "自动代码审查和质量检查",
      "command": "node scripts/skills/review.js",
      "args": ["path", "options"]
    },
    {
      "name": "lemon-commit",
      "description": "创建符合规范的 Git 提交",
      "command": "node scripts/skills/commit.js",
      "args": ["message"]
    },
    {
      "name": "lemon-doc",
      "description": "自动生成和更新文档",
      "command": "node scripts/skills/doc.js",
      "args": ["type", "target"]
    },
    {
      "name": "lemon-db",
      "description": "数据库迁移和管理",
      "command": "node scripts/skills/db.js",
      "args": ["action", "params"]
    },
    {
      "name": "lemon-ai",
      "description": "测试 AI 模型集成",
      "command": "node scripts/skills/ai.js",
      "args": ["action", "model"]
    },
    {
      "name": "lemon-build",
      "description": "构建和打包应用",
      "command": "node scripts/skills/build.js",
      "args": ["target"]
    },
    {
      "name": "lemon-refactor",
      "description": "代码重构辅助",
      "command": "node scripts/skills/refactor.js",
      "args": ["action"]
    },
    {
      "name": "lemon-security",
      "description": "安全审计和加固",
      "command": "node scripts/skills/security.js",
      "args": ["action"]
    },
    {
      "name": "lemon-perf",
      "description": "性能分析和优化",
      "command": "node scripts/skills/perf.js",
      "args": ["action"]
    },
    {
      "name": "lemon-feature",
      "description": "完整的功能开发流程",
      "command": "node scripts/skills/feature.js",
      "args": ["action", "name"]
    }
  ]
}
```

---

## 实现优先级

### 第一阶段（必需）
1. /lemon-test - 测试是核心
2. /lemon-commit - 规范提交
3. /lemon-review - 代码质量
4. /lemon-security - 安全检查

### 第二阶段（重要）
5. /lemon-init - 提升效率
6. /lemon-doc - 文档完善
7. /lemon-db - 数据管理
8. /lemon-build - 构建流程

### 第三阶段（增强）
9. /lemon-ai - AI 测试
10. /lemon-perf - 性能优化
11. /lemon-refactor - 代码重构
12. /lemon-feature - 完整流程

---

## 使用示例

### 典型开发流程

```bash
# 1. 开始新功能
/lemon-feature start "笔记附件管理"

# 2. 初始化组件
/lemon-init component AttachmentList

# 3. 开发过程中运行测试
/lemon-test src/components/AttachmentList.jsx

# 4. 代码审查
/lemon-review src/components/

# 5. 安全检查
/lemon-security scan

# 6. 性能分析
/lemon-perf analyze

# 7. 提交代码
/lemon-commit

# 8. 完成功能
/lemon-feature complete
```

### 发布流程

```bash
# 1. 运行完整测试
/lemon-test --coverage

# 2. 安全审计
/lemon-security scan

# 3. 性能检查
/lemon-perf analyze

# 4. 更新文档
/lemon-doc changelog

# 5. 构建应用
/lemon-build prod

# 6. 打包安装程序
/lemon-build installer
```

---

## 技术实现

### 目录结构
```
柠檬/
├── scripts/
│   └── skills/
│       ├── init.js
│       ├── test.js
│       ├── review.js
│       ├── commit.js
│       ├── doc.js
│       ├── db.js
│       ├── ai.js
│       ├── build.js
│       ├── refactor.js
│       ├── security.js
│       ├── perf.js
│       └── feature.js
├── skills.json
└── package.json
```

### 依赖包
```json
{
  "devDependencies": {
    "commander": "^11.0.0",
    "chalk": "^5.3.0",
    "ora": "^7.0.0",
    "inquirer": "^9.2.0",
    "eslint": "^9.0.0",
    "jest": "^29.0.0",
    "prettier": "^3.0.0"
  }
}
```

---

## 扩展性

### 自定义 Skills
开发者可以添加自定义 Skills：

1. 在 `scripts/skills/` 创建新脚本
2. 在 `skills.json` 注册
3. 实现命令逻辑
4. 添加文档

### 插件系统
未来可以支持插件：
- 社区贡献的 Skills
- 第三方工具集成
- 自定义工作流

---

## 总结

这套 Skills 工具集覆盖了软件工程的完整生命周期：

- **开发阶段**：init, refactor, doc
- **测试阶段**：test, ai, perf
- **审查阶段**：review, security
- **构建阶段**：build
- **维护阶段**：db, doc
- **流程管理**：feature, commit

通过这些工具，可以显著提升开发效率、保证代码质量、规范开发流程。
