# 状态监控修复测试指南

## 修复内容
修复了状态监控代码中的循环引用错误：
- 使用 `Boolean()` 强制转换为布尔值
- 避免序列化可能包含 React 元素的复杂对象

## 测试步骤

### 1. 打开应用
应用已在 http://localhost:3000 运行

### 2. 打开开发者工具
按 `F12` 打开浏览器开发者工具，切换到 Console 标签

### 3. 运行测试脚本
复制 `test-state-monitoring.js` 的内容并粘贴到控制台，按回车运行

### 4. 观察测试结果

#### 预期结果：
✅ **测试 1**: 显示当前 localStorage 状态
✅ **测试 2**: 10秒内应该看到状态监控日志（如果状态一致则无警告）
✅ **测试 3**: 自动恢复被修改的无效状态值
✅ **测试 4**: 没有循环引用错误

#### 成功标志：
- 控制台没有出现 "Converting circular structure to JSON" 错误
- 看到 `[状态监控]` 相关日志
- 无效状态值被自动恢复为正确的布尔值

#### 失败标志：
- 出现循环引用错误
- 状态监控日志中出现异常
- 无效状态值未被恢复

### 5. 手动测试

#### 测试对话框状态持久化：
1. 打开 AI 对话框
2. 在控制台运行：
   ```javascript
   console.log('AI面板状态:', localStorage.getItem('柠檬_showAIPanel'));
   ```
3. 应该看到 `"true"`

4. 关闭 AI 对话框
5. 再次检查：
   ```javascript
   console.log('AI面板状态:', localStorage.getItem('柠檬_showAIPanel'));
   ```
6. 应该看到 `"false"`

#### 测试状态恢复：
1. 打开 AI 对话框
2. 在控制台手动破坏状态：
   ```javascript
   localStorage.setItem('柠檬_showAIPanel', 'corrupted');
   ```
3. 等待 10 秒
4. 检查状态是否恢复：
   ```javascript
   console.log('恢复后的状态:', localStorage.getItem('柠檬_showAIPanel'));
   ```
5. 应该看到 `"true"` 而不是 `"corrupted"`

### 6. 长时间测试

测试对话框是否会自动消失：
1. 打开 AI 对话框或附件分析对话框
2. 保持应用打开但不操作
3. 等待 30 分钟以上
4. 观察对话框是否仍然打开
5. 检查控制台是否有异常日志

## 验证清单

- [ ] 应用正常启动
- [ ] 控制台没有循环引用错误
- [ ] 状态监控日志正常显示
- [ ] 对话框状态正确持久化
- [ ] 损坏的状态能自动恢复
- [ ] 长时间不操作后对话框不会消失

## 如果测试失败

### 循环引用错误仍然存在
检查 `showAIPanel` 和 `showAnalyzeDialog` 的值类型：
```javascript
console.log('AI面板类型:', typeof showAIPanel, showAIPanel);
console.log('附件分析类型:', typeof showAnalyzeDialog, showAnalyzeDialog);
```

### 状态未恢复
检查状态监控是否运行：
```javascript
// 应该每10秒看到一次检查
console.log('等待状态监控日志...');
```

### 对话框仍然消失
1. 查看完整的控制台日志
2. 搜索 `setShowAIPanel(false)` 或 `setShowAnalyzeDialog(false)`
3. 查看调用堆栈，找出是什么触发了关闭

## 报告问题

如果测试失败，请提供：
1. 完整的控制台日志（包括错误和警告）
2. 测试脚本的输出
3. localStorage 的完整内容：
   ```javascript
   console.log(JSON.stringify(localStorage, null, 2));
   ```
4. 浏览器和操作系统版本
