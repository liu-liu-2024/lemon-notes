# Lucide React 图标快速参考

本项目使用的所有 Lucide React 图标清单。

---

## 📝 当前使用的图标

### Sidebar 组件
```jsx
import {
  Citrus,        // 品牌图标（柠檬/柑橘）
  Folder,        // 文件夹（关闭状态）
  FolderOpen,    // 文件夹（打开状态）
  Edit3,         // 编辑
  Trash2,        // 删除
  Plus,          // 添加/新建
  Check,         // 确认
  X,             // 取消/关闭
  ChevronRight,  // 向右箭头（收起）
  ChevronDown,   // 向下箭头（展开）
} from 'lucide-react';
```

### App 组件
```jsx
import {
  Globe,         // 网页/全球
  Settings,      // 设置
} from 'lucide-react';
```

### NoteEditor 组件
```jsx
import {
  Sparkles,      // AI/魔法效果
  Bold,          // 加粗
  Italic,        // 斜体
  Strikethrough, // 删除线
  Code,          // 行内代码
  Heading1,      // 标题1
  Heading2,      // 标题2
  Heading3,      // 标题3
  Palette,       // 调色板
  List,          // 无序列表
  ListOrdered,   // 有序列表
  Quote,         // 引用
  CodeSquare,    // 代码块
  AlignLeft,     // 左对齐
  AlignCenter,   // 居中对齐
  AlignRight,    // 右对齐
  Minus,         // 减号/分隔线
  Image,         // 图片
  Paperclip,     // 附件
  Camera,        // 相机/截图
  Undo,          // 撤销
  Redo,          // 重做
  ChevronUp,     // 向上箭头
  ChevronDown,   // 向下箭头
} from 'lucide-react';
```

---

## 🎨 常用图标推荐

### 文件和文件夹
- `File` - 通用文件
- `FileText` - 文本文件
- `Folder` - 文件夹（关闭）
- `FolderOpen` - 文件夹（打开）
- `FolderPlus` - 新建文件夹
- `Archive` - 归档

### 操作按钮
- `Plus` - 添加
- `Minus` - 删除/减少
- `X` / `XCircle` - 关闭/取消
- `Check` / `CheckCircle` - 确认/完成
- `Edit` / `Edit2` / `Edit3` - 编辑
- `Trash` / `Trash2` - 删除
- `Save` - 保存
- `Download` - 下载
- `Upload` - 上传
- `Copy` - 复制
- `Search` - 搜索

### 导航
- `ChevronLeft` - 向左
- `ChevronRight` - 向右
- `ChevronUp` - 向上
- `ChevronDown` - 向下
- `ArrowLeft` - 返回
- `ArrowRight` - 前进
- `Menu` - 菜单
- `MoreVertical` - 更多选项（竖）
- `MoreHorizontal` - 更多选项（横）

### 媒体和内容
- `Image` - 图片
- `Camera` - 相机
- `Video` - 视频
- `Music` - 音乐
- `Mic` - 麦克风
- `Volume2` - 音量
- `Link` - 链接
- `Paperclip` - 附件

### 文本编辑
- `Bold` - 加粗
- `Italic` - 斜体
- `Strikethrough` - 删除线
- `Underline` - ❌ 不存在（需要自定义）
- `Code` - 行内代码
- `CodeSquare` - 代码块
- `Quote` - 引用
- `List` - 无序列表
- `ListOrdered` - 有序列表
- `Heading1` / `Heading2` / `Heading3` - 标题
- `AlignLeft` / `AlignCenter` / `AlignRight` - 对齐
- `Palette` - 颜色

### 状态和通知
- `Info` - 信息
- `AlertCircle` - 警告
- `AlertTriangle` - 错误
- `CheckCircle` - 成功
- `XCircle` - 失败
- `HelpCircle` - 帮助
- `Bell` - 通知
- `Eye` - 查看
- `EyeOff` - 隐藏

### 用户和社交
- `User` - 用户
- `Users` - 多用户
- `UserPlus` - 添加用户
- `Heart` - 喜欢
- `Star` - 收藏
- `Share` - 分享
- `MessageCircle` - 消息

### 系统和工具
- `Settings` - 设置
- `Sliders` - 调节
- `Filter` - 筛选
- `Calendar` - 日历
- `Clock` - 时钟
- `Globe` - 网络/全球
- `Wifi` - WiFi
- `Lock` - 锁定
- `Unlock` - 解锁
- `Shield` - 安全

### AI 和特效
- `Sparkles` - AI/魔法
- `Zap` - 闪电/快速
- `Rocket` - 火箭
- `Trophy` - 奖杯
- `Award` - 奖章

### 水果和食物（品牌相关）
- `Citrus` - 柑橘类（柠檬、橙子）
- `Apple` - 苹果
- `Cherry` - 樱桃
- `Coffee` - 咖啡
- `Pizza` - 披萨

---

## 📋 使用说明

### 基本用法
```jsx
import { IconName } from 'lucide-react';

<IconName size={24} strokeWidth={2} color="#000000" />
```

### 常用属性
- `size`: 图标大小（px），默认24
- `strokeWidth`: 线条粗细，推荐1.5-2.5
- `color`: 颜色，默认继承CSS color
- `className`: 自定义类名

### 示例
```jsx
// 基础用法
<Folder size={20} strokeWidth={2} />

// 带颜色
<Trash2 size={16} color="#ef4444" />

// 带类名（使用CSS控制）
<Settings className="icon-primary" size={18} />
```

---

## ⚠️ 注意事项

### 不存在的图标
以下常用图标在 Lucide React 中**不存在**：
- ❌ `Lemon` - 使用 `Citrus` 替代
- ❌ `Underline` - 需要自定义或使用其他图标库

### 命名规范
- 使用 PascalCase（大驼峰）
- 多词连接：`ChevronDown`, `FileText`, `UserPlus`
- 数字后缀表示变体：`Edit`, `Edit2`, `Edit3`

### 性能优化
- 只导入使用的图标（tree-shaking）
- 避免在循环中创建图标组件
- 使用 `memo` 包裹图标密集的组件

---

## 🔗 资源链接

- **官方文档**: https://lucide.dev/
- **图标浏览器**: https://lucide.dev/icons/
- **React 文档**: https://lucide.dev/guide/packages/lucide-react
- **GitHub**: https://github.com/lucide-icons/lucide

---

## 🎯 项目规范

### 图标尺寸规范
```css
--icon-xs: 14px;   /* 小图标（辅助） */
--icon-sm: 16px;   /* 按钮图标 */
--icon-md: 20px;   /* 常规图标 */
--icon-lg: 24px;   /* 大图标（品牌） */
--icon-xl: 32px;   /* 特大图标 */
```

### strokeWidth 规范
- **细**: 1.5 - 轻量感、优雅
- **常规**: 2 - 标准粗细（推荐）
- **中**: 2.5 - 强调、品牌图标
- **粗**: 3 - 特殊强调

### 颜色规范
- 继承CSS color（推荐）
- 使用CSS变量：`var(--ink-700)`
- 避免硬编码颜色

---

**最后更新**: 2026-03-31
