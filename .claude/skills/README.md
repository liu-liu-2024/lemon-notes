# 柠檬项目 Skills 配置

本目录包含柠檬项目的自定义 Skills 配置文件。

## 可用 Skills

### 开发工具
- **lemon-test** - 运行测试并生成报告
- **lemon-review** - 自动代码审查和质量检查
- **lemon-security** - 安全审计和加固

### 工作流工具
- **lemon-commit** - 创建符合规范的 Git 提交
- **lemon-build** - 构建和打包应用
- **lemon-doc** - 自动生成和更新文档

## 使用方法

在 Claude Code 中使用 `/skills` 命令查看所有可用的 skills，然后使用 `/skill-name` 调用特定的 skill。

例如：
```
/lemon-test
/lemon-review
/lemon-security
```

## 配置格式

每个 skill 配置文件包含：
- `name`: Skill 名称
- `description`: Skill 描述
- `command`: 执行的命令
- `args`: 命令参数
- `cwd`: 工作目录

## 添加新 Skills

1. 在此目录创建新的 JSON 配置文件
2. 在 `package.json` 中添加对应的 npm script
3. 在 `scripts/skills/` 中实现功能脚本

## 更多信息

查看项目根目录的 `SKILLS.md` 和 `SKILLS_GUIDE.md` 获取详细文档。
