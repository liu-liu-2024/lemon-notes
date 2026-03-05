// 诊断脚本 - 检查应用中的配置问题

console.log('🔍 开始诊断...\n');

// 检查点 1: 端点格式
console.log('📋 检查端点格式:');
console.log('   ❌ 错误: https://www.packyapi.com');
console.log('   ✅ 正确: https://www.packyapi.com/v1/chat/completions\n');

// 检查点 2: 常见问题
console.log('🔧 常见问题排查:\n');

console.log('1. 端点配置错误');
console.log('   问题: 端点缺少 /v1/chat/completions 路径');
console.log('   解决: 在模型管理中编辑模型，更新端点为完整路径\n');

console.log('2. API Key 未配置');
console.log('   问题: 提供商的 API Key 未设置');
console.log('   解决: 在 API Keys 标签页添加 Packycode 的 API Key\n');

console.log('3. 模型标识符错误');
console.log('   问题: 模型 ID 不正确');
console.log('   解决: 确认模型 ID 为 claude-haiku-4-5-20251001\n');

console.log('4. 网络问题');
console.log('   问题: 无法连接到 API 服务器');
console.log('   解决: 检查网络连接，确认可以访问 www.packyapi.com\n');

// 检查点 3: 如何修复
console.log('📝 修复步骤:\n');
console.log('步骤 1: 打开 AI 模型管理');
console.log('步骤 2: 找到你的 claude-haiku-4-5 模型');
console.log('步骤 3: 点击编辑按钮 ✏️');
console.log('步骤 4: 将 API 端点改为: https://www.packyapi.com/v1/chat/completions');
console.log('步骤 5: 点击"更新模型"');
console.log('步骤 6: 重新测试生成功能\n');

// 检查点 4: 验证配置
console.log('✅ 正确的配置应该是:\n');
console.log('   模型名称: claude-haiku-4-5');
console.log('   提供商: packycode');
console.log('   模型标识符: claude-haiku-4-5-20251001');
console.log('   API 端点: https://www.packyapi.com/v1/chat/completions');
console.log('   API Key: sk-Ej2usQUGibJcvK3fRuzN8dWPCHmcr9KwQzD2N0fDMPU5IwhM\n');

// 检查点 5: 测试命令
console.log('🧪 测试 API 连接:\n');
console.log('   运行: node quick-test.js');
console.log('   如果成功，说明 API 配置正确');
console.log('   如果失败，检查网络和 API Key\n');

console.log('═══════════════════════════════════════════════════════\n');
console.log('💡 提示: 如果修改了端点，记得刷新浏览器页面！\n');
