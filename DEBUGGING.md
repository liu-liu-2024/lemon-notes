# 对话框状态调试指南

## 问题描述
长时间不使用项目后，AI对话框和附件分析对话框会自动消失并回到主界面。

## 已实施的解决方案

### 1. 增强的状态持久化
- 添加了写入验证机制
- 失败时自动重试
- 详细的错误日志

### 2. 状态监控机制
- 每 10 秒检查一次 localStorage 与内存状态的一致性
- 自动恢复不一致的状态
- 记录所有状态变化

### 3. 调试工具
使用 `debug-dialog-state.js` 脚本监控状态变化：

```javascript
// 在浏览器控制台中运行
// 将 debug-dialog-state.js 的内容复制粘贴到控制台
```

## 调试步骤

### 1. 启用详细日志
打开应用后，按 F12 打开开发者工具，查看控制台输出。

### 2. 观察日志
关注以下日志：
- `[对话框状态]` - 对话框状态变化
- `[状态监控]` - 状态一致性检查
- `[localStorage]` - 存储操作

### 3. 复现问题
1. 打开 AI 对话框或附件分析对话框
2. 长时间不操作（建议 30 分钟以上）
3. 观察对话框是否自动关闭
4. 检查控制台日志，找出触发关闭的原因

### 4. 分析日志
查找以下关键信息：
- 是否有 `setShowAIPanel(false)` 或 `setShowAnalyzeDialog(false)` 的调用
- 是否有 localStorage 写入失败的错误
- 是否有状态不一致的警告

## 可能的原因

### 1. localStorage 配额限制
**症状**：控制台出现 "QuotaExceededError"
**解决方案**：清理不必要的 localStorage 数据

### 2. 浏览器内存管理
**症状**：长时间不活动后状态丢失
**解决方案**：已实施状态监控机制自动恢复

### 3. React 组件重新挂载
**症状**：组件树重新渲染导致状态重置
**解决方案**：检查是否有不必要的组件卸载/挂载

### 4. Electron 窗口事件
**症状**：窗口失焦或最小化后状态丢失
**解决方案**：添加窗口事件监听器

## 手动检查

### 检查 localStorage
在控制台运行：
```javascript
console.log('AI面板:', localStorage.getItem('柠檬_showAIPanel'));
console.log('附件分析:', localStorage.getItem('柠檬_showAnalyzeDialog'));
```

### 强制恢复状态
在控制台运行：
```javascript
localStorage.setItem('柠檬_showAIPanel', 'true');
localStorage.setItem('柠檬_showAnalyzeDialog', 'true');
// 然后刷新页面
location.reload();
```

## 报告问题

如果问题持续存在，请提供以下信息：
1. 完整的控制台日志
2. 问题复现步骤
3. 不活动的时长
4. 操作系统和浏览器版本
5. localStorage 中的所有 `柠檬_` 开头的键值对

## 临时解决方案

如果对话框频繁消失，可以：
1. 定期保存工作
2. 使用快捷键快速重新打开对话框
3. 减少不活动时间
4. 定期刷新页面以重置状态
