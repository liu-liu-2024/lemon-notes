# 柠檬笔记 - 设计系统

## 产品定位
AI驱动的现代笔记应用 - 优雅、高效、智能

---

## 🎨 颜色系统

### 主色调 - 柠檬黄（品牌色）
```css
--lemon-50: #fefce8;
--lemon-100: #fef9c3;
--lemon-200: #fef08a;
--lemon-300: #fde047;
--lemon-400: #facc15;  /* 主品牌色 */
--lemon-500: #eab308;
--lemon-600: #ca8a04;
--lemon-700: #a16207;
```

### 中性色 - 墨色系统（文本/背景）
```css
--ink-50: #fafaf9;     /* 最浅背景 */
--ink-100: #f5f5f4;
--ink-200: #e7e5e4;
--ink-300: #d6d3d1;
--ink-400: #a8a29e;
--ink-500: #78716c;
--ink-600: #57534e;
--ink-700: #44403c;    /* 次要文本 */
--ink-800: #292524;
--ink-900: #1c1917;    /* 主要文本 */
```

### 语义色
```css
--success: #10b981;    /* 绿色 */
--error: #ef4444;      /* 红色 */
--warning: #f59e0b;    /* 橙色 */
--info: #3b82f6;       /* 蓝色 */
```

### 功能色
```css
--border-light: rgba(0, 0, 0, 0.08);
--border-default: rgba(0, 0, 0, 0.12);
--border-strong: rgba(0, 0, 0, 0.18);
--overlay: rgba(0, 0, 0, 0.5);
```

---

## 📐 间距系统

```css
--space-xs: 4px;
--space-sm: 8px;
--space-md: 12px;
--space-lg: 16px;
--space-xl: 24px;
--space-2xl: 32px;
--space-3xl: 48px;
```

---

## 🔤 字体系统

### 字体族
```css
--font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--font-mono: "SF Mono", Monaco, "Cascadia Code", "Roboto Mono", Consolas, monospace;
```

### 字体大小
```css
--text-xs: 11px;
--text-sm: 13px;
--text-base: 15px;
--text-lg: 17px;
--text-xl: 20px;
--text-2xl: 24px;
--text-3xl: 30px;
```

### 字重
```css
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;
```

### 行高
```css
--leading-tight: 1.25;
--leading-normal: 1.5;
--leading-relaxed: 1.75;
```

---

## 🎭 阴影系统

```css
--shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.04);
--shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.03);
--shadow-md: 0 4px 8px rgba(0, 0, 0, 0.08), 0 2px 4px rgba(0, 0, 0, 0.04);
--shadow-lg: 0 8px 16px rgba(0, 0, 0, 0.1), 0 4px 8px rgba(0, 0, 0, 0.06);
--shadow-xl: 0 12px 24px rgba(0, 0, 0, 0.12), 0 6px 12px rgba(0, 0, 0, 0.08);
```

---

## ⚡ 动画系统

### 时长
```css
--duration-fast: 150ms;
--duration-normal: 200ms;
--duration-slow: 300ms;
```

### 缓动函数
```css
--ease-smooth: cubic-bezier(0.4, 0, 0.2, 1);
--ease-in: cubic-bezier(0.4, 0, 1, 1);
--ease-out: cubic-bezier(0, 0, 0.2, 1);
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
```

### Prefers Reduced Motion
所有动画必须支持：
```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 🔘 圆角系统

```css
--radius-sm: 4px;
--radius-md: 6px;
--radius-lg: 8px;
--radius-xl: 12px;
--radius-2xl: 16px;
--radius-full: 9999px;
```

---

## 🎯 图标系统

### 使用 Lucide React
所有图标使用专业SVG图标，**禁止使用Emoji**

```jsx
import {
  Citrus,       // 🍋 -> Citrus (柠檬/柑橘)
  Folder,       // 📁 -> Folder
  FolderOpen,   // 📂 -> FolderOpen
  Edit3,        // ✏️ -> Edit3
  Trash2,       // 🗑️ -> Trash2
  Settings,     // ⚙️ -> Settings
  Globe,        // 🌐 -> Globe
  Sparkles,     // ✨ -> Sparkles
  Palette,      // 🎨 -> Palette
  Camera,       // 📷 -> Camera
  Paperclip,    // 📎 -> Paperclip
  Image,        // 🖼️ -> Image
  Plus,         // + -> Plus
  Check,        // ✓ -> Check
  X,            // ✕ -> X
  ChevronRight, // ▶ -> ChevronRight
  ChevronDown,  // ▼ -> ChevronDown
} from 'lucide-react';
```

### 图标尺寸
```css
--icon-xs: 14px;
--icon-sm: 16px;
--icon-md: 20px;
--icon-lg: 24px;
--icon-xl: 32px;
```

---

## 🖱️ 交互原则

### 必须遵守的规则

1. **Cursor Pointer**: 所有可点击元素必须有 `cursor: pointer`
2. **Hover状态**: 必须有视觉反馈（颜色/阴影/边框变化）
3. **过渡动画**: 150-300ms，使用smooth缓动
4. **触摸目标**: 最小44x44px
5. **Focus状态**: 键盘导航时必须有可见的focus ring

### 标准Hover效果
```css
.interactive-element {
  cursor: pointer;
  transition: all var(--duration-normal) var(--ease-smooth);
}

.interactive-element:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}
```

---

## ♿ 可访问性（A11y）

### 必须满足

1. **颜色对比度**: 文本最低4.5:1，大文本3:1
2. **ARIA标签**: 所有图标按钮必须有 `aria-label`
3. **键盘导航**: Tab顺序符合视觉顺序
4. **Focus可见**: 使用 `outline` 或 `box-shadow`
5. **语义化HTML**: 使用正确的标签（button, nav, main等）

---

## 📱 响应式断点

```css
--breakpoint-sm: 640px;   /* 手机 */
--breakpoint-md: 768px;   /* 平板 */
--breakpoint-lg: 1024px;  /* 小笔记本 */
--breakpoint-xl: 1280px;  /* 桌面 */
--breakpoint-2xl: 1536px; /* 大屏 */
```

---

## 🚫 反模式（避免）

1. ❌ **不要使用Emoji作为UI图标**
2. ❌ **不要使用transform: scale() 在hover时**（会导致布局抖动）
3. ❌ **不要在动画中使用width/height**（性能差）
4. ❌ **不要使用超过500ms的动画**
5. ❌ **不要硬编码颜色值**（使用CSS变量）
6. ❌ **不要忽略prefers-reduced-motion**
7. ❌ **不要让可点击元素缺少cursor: pointer**

---

## ✅ 最佳实践

1. ✅ 使用CSS变量管理设计token
2. ✅ 使用SVG图标（Lucide React）
3. ✅ 使用transform和opacity做动画（GPU加速）
4. ✅ 提供清晰的hover/focus状态
5. ✅ 保持一致的间距和圆角
6. ✅ 确保足够的颜色对比度
7. ✅ 支持键盘导航

---

## 🎨 设计风格

**风格**: 现代极简主义（Modern Minimalism）
- 干净的白色空间
- 柔和的阴影和渐变
- 流畅的过渡动画
- 清晰的信息层级
- 专业的排版

**灵感来源**:
- Notion（信息密度）
- Linear（精致动画）
- Apple Notes（极简优雅）
- Craft（视觉层次）
