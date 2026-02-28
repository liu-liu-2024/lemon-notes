# 柠檬 🍋

办公效率桌面工具

## 技术栈

- **Electron** - 跨平台桌面应用框架
- **React** - 用户界面库
- **Vite** - 快速构建工具

## 安全特性

- ✅ Context Isolation 启用
- ✅ Node Integration 禁用
- ✅ Sandbox 模式启用
- ✅ Content Security Policy 配置
- ✅ 外部导航拦截
- ✅ 新窗口打开限制

## 开发指南

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建应用

```bash
npm run build
npm run build:electron
```

### 生产模式运行

```bash
npm start
```

## 项目结构

```
柠檬/
├── src/                # React 源代码
│   ├── App.jsx        # 主应用组件
│   ├── App.css        # 应用样式
│   ├── main.jsx       # React 入口
│   └── index.css      # 全局样式
├── main.js            # Electron 主进程
├── preload.js         # 预加载脚本（安全桥接）
├── index.html         # HTML 模板
├── vite.config.js     # Vite 配置
└── package.json       # 项目配置

```

## 功能规划

- 📝 笔记管理
- ✅ 任务清单
- ⏰ 时间追踪
- 📊 数据统计

## 开发规范

1. 遵循 React Hooks 最佳实践
2. 使用 ESLint 进行代码检查
3. 保持组件单一职责
4. 注重安全性和性能优化
