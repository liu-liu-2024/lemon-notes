# 柠檬笔记 🍋

> 一个现代化的桌面笔记应用，集成 AI 对话、附件管理和富文本编辑功能

[![GitHub](https://img.shields.io/badge/GitHub-liu--liu--2024%2Flemon--notes-blue?logo=github)](https://github.com/liu-liu-2024/lemon-notes)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)](https://nodejs.org/)

## ✨ 特性

- 🤖 **AI 对话集成** - 支持多种 AI 模型（OpenAI、Claude、Gemini 等）
- 📎 **智能附件管理** - 支持图片、PDF、文档等多种格式
- 📝 **富文本编辑** - 基于 TipTap 的强大编辑器
- 🎨 **现代化界面** - 简洁美观的用户体验
- 🔒 **安全可靠** - 完整的安全配置和数据保护
- 💾 **本地存储** - 数据完全保存在本地，保护隐私
- 🎯 **主题分类** - 灵活的笔记组织方式
- 🖼️ **图片支持** - 支持参考图和图片生成

## 🚀 最新更新

### v1.0.0 (2024-03)

- ✅ AI 对话界面全面优化
- ✅ 添加紧凑的模型选择下拉框
- ✅ 实现参考图状态同步
- ✅ 完整的附件管理功能（预览、下载、重命名、删除）
- ✅ ESC 键快捷关闭对话框
- ✅ 修复状态持久化问题
- ✅ 优化工具栏布局

## 技术栈

- **Electron** - 跨平台桌面应用框架
- **React** - 用户界面库
- **Vite** - 快速构建工具
- **TipTap** - 富文本编辑器
- **LocalForage** - 本地数据存储

## 系统要求

- Node.js 16.x 或更高版本
- npm 7.x 或更高版本
- Windows 10/11、macOS 10.13+ 或 Linux

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/liu-liu-2024/lemon-notes.git
cd lemon-notes
```

### 2. 安装依赖

```bash
npm install
```

如果安装过程中遇到网络问题，可以使用国内镜像：

```bash
npm install --registry=https://registry.npmmirror.com
```

### 3. 启动开发环境

```bash
npm run dev
```

这将同时启动 Vite 开发服务器和 Electron 应用。应用会自动打开。

### 4. 构建生产版本

```bash
# 构建 React 应用
npm run build

# 打包 Electron 应用
npm run build:electron
```

打包完成后，可执行文件将在 `dist` 目录中。

## 安全特性

- ✅ Context Isolation 启用
- ✅ Node Integration 禁用
- ✅ Sandbox 模式启用
- ✅ Content Security Policy 配置
- ✅ 外部导航拦截
- ✅ 新窗口打开限制

## 可用命令

### 开发相关

- `npm run dev` - 启动开发环境（热重载）
- `npm run dev:react` - 仅启动 Vite 开发服务器
- `npm start` - 生产模式运行（需先构建）

### 构建相关

- `npm run build` - 构建 React 应用
- `npm run build:electron` - 打包 Electron 应用

### 代码质量

- `npm run lint` - 运行 ESLint 检查
- `npm run lint:fix` - 自动修复 ESLint 问题
- `npm run format` - 格式化代码
- `npm run format:check` - 检查代码格式

### 测试相关

- `npm test` - 运行测试
- `npm run test:watch` - 监听模式运行测试
- `npm run test:coverage` - 生成测试覆盖率报告

### 柠檬技能命令

- `npm run lemon:init` - 初始化项目
- `npm run lemon:test` - 运行测试技能
- `npm run lemon:review` - 代码审查
- `npm run lemon:commit` - 智能提交
- `npm run lemon:doc` - 生成文档
- `npm run lemon:db` - 数据库操作
- `npm run lemon:ai` - AI 辅助功能
- `npm run lemon:build` - 构建技能
- `npm run lemon:security` - 安全检查
- `npm run lemon:perf` - 性能分析
- `npm run lemon:feature` - 功能管理

## 常见问题

### 安装依赖失败

如果遇到 `node-gyp` 相关错误，可能需要安装构建工具：

Windows:

```bash
npm install --global windows-build-tools
```

macOS:

```bash
xcode-select --install
```

Linux:

```bash
sudo apt-get install build-essential
```

### Electron 下载慢

设置 Electron 镜像：

```bash
npm config set electron_mirror https://npmmirror.com/mirrors/electron/
```

### 应用无法启动

1. 确保已安装所有依赖：`npm install`
2. 清除缓存：`npm cache clean --force`
3. 删除 `node_modules` 和 `package-lock.json`，重新安装
4. 检查 Node.js 版本是否符合要求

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

## 功能特性

### 📝 笔记管理

- 主题分类组织
- 富文本编辑
- 实时保存
- 快速搜索

### 🤖 AI 对话

- 支持多种 AI 模型
- 图片生成功能
- 参考图上传
- 对话历史保存
- 脱离窗口模式

### 📎 附件管理

- 多格式支持（图片、PDF、文档）
- 预览和下载
- 智能分析
- 截图功能

### 🎨 界面特性

- 现代化设计
- 可调整面板宽度
- 紧凑的工具栏
- 响应式布局

## 开发规范

1. 遵循 React Hooks 最佳实践
2. 使用 ESLint 进行代码检查
3. 保持组件单一职责
4. 注重安全性和性能优化
