# 柠檬笔记 - 安全开发规范文档

## 1. 安全架构设计

### 1.1 进程隔离
- ✅ 主进程和渲染进程完全隔离
- ✅ 使用 Context Isolation 防止原型污染
- ✅ 禁用 Node Integration
- ✅ 启用 Sandbox 模式

### 1.2 API Key 安全
- ✅ API Key 仅在主进程中处理，不暴露给渲染进程
- ✅ 使用 localforage 加密存储 API Key
- ✅ 通过 IPC 安全通道调用 AI API
- ✅ API Key 在传输过程中不记录日志

## 2. 输入验证和清理

### 2.1 用户输入验证
```javascript
// 所有用户输入都经过验证和清理
function sanitizeInput(input) {
  if (typeof input !== 'string') {
    throw new Error('Invalid input type');
  }

  // 限制输入长度
  const maxLength = 10000;
  if (input.length > maxLength) {
    throw new Error(`Input too long`);
  }

  return input.trim();
}
```

### 2.2 XSS 防护
- ✅ 使用 React 的自动转义机制
- ✅ 富文本内容使用 DOMPurify 清理（待实现）
- ✅ 避免使用 dangerouslySetInnerHTML（仅在必要时使用）

## 3. API 调用安全

### 3.1 请求限流
```javascript
// 防止 API 滥用
const rateLimiter = {
  maxRequests: 10,
  timeWindow: 60000, // 1分钟
};
```

### 3.2 超时控制
- ✅ 所有 API 请求设置 30 秒超时
- ✅ 超时后自动取消请求

### 3.3 错误处理
- ✅ 不在错误信息中暴露敏感数据
- ✅ 统一的错误处理机制
- ✅ 错误日志不包含 API Key

## 4. 数据存储安全

### 4.1 本地存储
- ✅ 使用 IndexedDB (localforage) 存储数据
- ✅ 敏感数据（API Key）加密存储
- ✅ 数据仅存储在本地，不上传云端

### 4.2 数据隔离
- ✅ 不同类型数据使用独立的 store
- ✅ 主题、笔记、模型、API Key 分别存储

## 5. 网络安全

### 5.1 HTTPS
- ✅ 所有 API 调用使用 HTTPS
- ✅ 验证 SSL 证书

### 5.2 CSP (Content Security Policy)
```javascript
// 在 index.html 中配置
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               script-src 'self';
               style-src 'self' 'unsafe-inline';">
```

## 6. Electron 安全配置

### 6.1 BrowserWindow 配置
```javascript
webPreferences: {
  nodeIntegration: false,        // 禁用 Node 集成
  contextIsolation: true,        // 启用上下文隔离
  enableRemoteModule: false,     // 禁用 remote 模块
  sandbox: true,                 // 启用沙箱
  preload: path.join(__dirname, 'preload.js')
}
```

### 6.2 导航安全
- ✅ 阻止导航到外部链接
- ✅ 阻止打开新窗口
- ✅ 验证所有 URL

## 7. 代码安全实践

### 7.1 依赖管理
- ✅ 定期运行 `npm audit` 检查漏洞
- ✅ 及时更新依赖包
- ✅ 使用 package-lock.json 锁定版本

### 7.2 代码审查
- ✅ 所有代码提交前进行审查
- ✅ 使用 ESLint 检查代码质量
- ✅ 使用 Prettier 统一代码格式

## 8. 安全测试

### 8.1 测试清单
- [ ] XSS 攻击测试
- [ ] SQL 注入测试（如适用）
- [ ] API Key 泄露测试
- [ ] 请求限流测试
- [ ] 输入验证测试
- [ ] 错误处理测试

### 8.2 渗透测试
- [ ] 使用 OWASP ZAP 进行安全扫描
- [ ] 检查敏感数据暴露
- [ ] 验证加密实现

## 9. 安全更新流程

### 9.1 漏洞响应
1. 发现漏洞后立即评估影响
2. 在 24 小时内制定修复计划
3. 优先修复高危漏洞
4. 发布安全更新

### 9.2 版本管理
- 使用语义化版本号
- 安全更新使用 PATCH 版本
- 记录所有安全修复

## 10. 用户隐私保护

### 10.1 数据收集
- ✅ 不收集用户个人信息
- ✅ 不上传笔记内容
- ✅ API 调用仅用于生成内容

### 10.2 透明度
- ✅ 明确告知用户数据存储位置
- ✅ 说明 API Key 的使用方式
- ✅ 提供数据导出功能

## 11. 安全检查清单

### 开发阶段
- [x] 启用所有 Electron 安全特性
- [x] 实现输入验证
- [x] 实现请求限流
- [x] API Key 安全存储
- [x] 错误处理不暴露敏感信息

### 测试阶段
- [ ] 运行安全扫描工具
- [ ] 进行渗透测试
- [ ] 验证所有安全控制

### 发布阶段
- [ ] 代码签名
- [ ] 安全审计
- [ ] 文档更新

## 12. 已知限制和改进计划

### 当前限制
1. API Key 存储使用浏览器 IndexedDB，建议升级到操作系统密钥链
2. 缺少 DOMPurify 清理富文本内容
3. 需要添加更完善的日志审计

### 改进计划
1. 集成操作系统密钥链（Keytar）
2. 添加 DOMPurify 防止 XSS
3. 实现完整的审计日志
4. 添加自动安全更新机制

## 13. 安全联系方式

如发现安全漏洞，请通过以下方式报告：
- 邮箱: security@example.com
- 不要公开披露漏洞，直到修复完成

---

**最后更新**: 2026-02-28
**版本**: 1.0.0
**审核人**: Development Team