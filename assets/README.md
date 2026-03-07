# 资源文件

## 图标文件

请将应用图标放置在此目录:

- `icon.ico` - Windows 图标 (256x256 或更高)
- `icon.png` - 通用图标 (512x512 推荐)

## 图标制作建议

1. 使用在线工具将 PNG 转换为 ICO: https://www.icoconverter.com/
2. 或使用设计工具直接导出 ICO 格式
3. 确保图标清晰,适合小尺寸显示

## 临时方案

如果暂时没有图标,可以在 package.json 中移除 icon 配置,Electron 会使用默认图标。
