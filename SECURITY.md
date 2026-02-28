# 安全规范

## Electron 安全最佳实践

### ✅ 已实施的安全措施

1. **Context Isolation**: 启用上下文隔离
2. **Node Integration**: 禁用 Node.js 集成
3. **Sandbox**: 启用沙箱模式
4. **Preload Script**: 使用预加载脚本安全桥接
5. **CSP**: 配置内容安全策略
6. **Navigation Control**: 拦截外部导航
7. **Window Control**: 限制新窗口打开

### 🔒 代码安全规范

#### 1. 输入验证

- 所有用户输入必须验证和清理
- 防止 XSS 攻击
- 防止 SQL 注入（如使用数据库）

#### 2. 敏感数据处理

- 不在代码中硬编码密钥
- 使用环境变量存储敏感配置
- 加密存储用户数据

#### 3. 依赖管理

```bash
# 定期检查依赖漏洞
npm audit

# 更新依赖
npm update

# 检查过时的包
npm outdated
```

#### 4. IPC 通信安全

- 验证所有 IPC 消息
- 使用白名单机制
- 限制可调用的 API

### 📋 安全检查清单

开发前：

- [ ] 审查第三方依赖
- [ ] 配置 CSP 策略
- [ ] 设置安全的 IPC 通道

开发中：

- [ ] 验证所有输入
- [ ] 使用参数化查询
- [ ] 避免 eval() 和 innerHTML

发布前：

- [ ] 运行安全审计
- [ ] 代码签名
- [ ] 测试所有安全措施

### 🚨 常见安全风险

1. **远程代码执行**: 禁用 nodeIntegration
2. **跨站脚本**: 使用 CSP 和输入验证
3. **中间人攻击**: 使用 HTTPS
4. **依赖漏洞**: 定期更新依赖

### 📚 参考资源

- [Electron Security Checklist](https://www.electronjs.org/docs/latest/tutorial/security)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
