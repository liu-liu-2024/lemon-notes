# 开发工作流文档

## 代码质量工具

### ESLint - 代码检查

```bash
npm run lint          # 检查代码
npm run lint:fix      # 自动修复问题
```

### Prettier - 代码格式化

```bash
npm run format        # 格式化代码
npm run format:check  # 检查格式
```

### Git Hooks - 自动化检查

- **pre-commit**: 提交前自动运行 lint 和格式化
- 使用 Husky + lint-staged 实现

## 开发流程

### 1. 启动开发环境

```bash
npm run dev
```

### 2. 代码开发

- 遵循 ESLint 规则
- 使用 React Hooks 最佳实践
- 保持组件单一职责

### 3. 提交代码

```bash
git add .
git commit -m "feat: 添加新功能"
```

自动触发代码检查和格式化

### 4. 构建应用

```bash
npm run build              # 构建 Web 资源
npm run build:electron     # 打包桌面应用
```

## 提交规范

使用 Conventional Commits 格式：

- `feat:` 新功能
- `fix:` 修复 bug
- `docs:` 文档更新
- `style:` 代码格式调整
- `refactor:` 重构
- `test:` 测试相关
- `chore:` 构建/工具配置

## 安全检查

定期运行安全审计：

```bash
npm audit
npm audit fix
```

## 项目结构规范

```
src/
├── components/     # 可复用组件
├── pages/         # 页面组件
├── hooks/         # 自定义 Hooks
├── utils/         # 工具函数
├── styles/        # 全局样式
└── assets/        # 静态资源
```
