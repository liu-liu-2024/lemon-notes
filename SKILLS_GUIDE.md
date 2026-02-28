# 柠檬 Skills 使用指南

## 快速开始

柠檬项目提供了一套完整的 Skills 工具集，帮助开发者提升效率、保证代码质量。

## 安装依赖

首先安装 Skills 所需的依赖：

```bash
npm install
```

## 可用 Skills

### 1. 测试工具 (lemon:test)

运行测试并生成报告。

```bash
# 运行所有测试
npm run lemon:test

# 运行单元测试
npm run lemon:test unit

# 生成覆盖率报告
npm run lemon:test -- --coverage

# 监听模式
npm run lemon:test -- --watch
```

### 2. 代码审查 (lemon:review)

自动代码审查和质量检查。

```bash
# 审查所有代码
npm run lemon:review

# 审查特定目录
npm run lemon:review src/components

# 包含安全检查
npm run lemon:review -- --security

# 包含性能检查
npm run lemon:review -- --performance
```

### 3. 安全检查 (lemon:security)

安全审计和加固。

```bash
# 全面扫描
npm run lemon:security scan

# 仅检查依赖
npm run lemon:security deps

# 仅检查 API Keys
npm run lemon:security keys

# 仅检查 Electron 配置
npm run lemon:security electron
```

## 典型工作流

### 开发新功能

```bash
# 1. 开始开发
git checkout -b feature/new-feature

# 2. 编写代码
# ...

# 3. 运行测试
npm run lemon:test

# 4. 代码审查
npm run lemon:review

# 5. 安全检查
npm run lemon:security

# 6. 提交代码
git add .
git commit -m "feat: 添加新功能"
```

### 发布前检查

```bash
# 1. 完整测试
npm run lemon:test -- --coverage

# 2. 代码审查
npm run lemon:review -- --security

# 3. 安全扫描
npm run lemon:security scan

# 4. 构建应用
npm run build
npm run build:electron
```

## 自定义 Skills

你可以在 `scripts/skills/` 目录下添加自定义 Skills：

1. 创建新的 JS 文件
2. 在 `package.json` 中添加脚本
3. 实现功能逻辑

示例：

```javascript
#!/usr/bin/env node

const { program } = require('commander');
const chalk = require('chalk');

program
  .name('lemon-custom')
  .description('自定义功能')
  .action(async () => {
    console.log(chalk.cyan('执行自定义功能...'));
    // 你的逻辑
  });

program.parse();
```

## 更多信息

查看 `SKILLS.md` 获取完整的 Skills 文档。

## 故障排除

### 权限问题

如果遇到权限错误，确保脚本有执行权限：

```bash
chmod +x scripts/skills/*.js
```

### 依赖问题

如果 Skills 无法运行，重新安装依赖：

```bash
rm -rf node_modules package-lock.json
npm install
```

## 贡献

欢迎贡献新的 Skills！请参考现有 Skills 的实现方式。
