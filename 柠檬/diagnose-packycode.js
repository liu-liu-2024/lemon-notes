// Packycode 快速诊断脚本
// 用于测试 API 连接和排查"访问被拒绝"错误

const axios = require('axios');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function diagnosePackycode() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  Packycode "访问被拒绝" 问题诊断工具');
  console.log('═══════════════════════════════════════════════════════\n');

  // 获取用户输入
  console.log('请提供以下信息进行诊断：\n');

  const apiKey = await question('1. 请输入你的 Packycode API Key: ');
  if (!apiKey || apiKey.trim() === '') {
    console.log('\n❌ API Key 不能为空');
    rl.close();
    return;
  }

  const model = await question('2. 请输入模型标识符 (默认: gpt-3.5-turbo): ') || 'gpt-3.5-turbo';

  rl.close();

  console.log('\n开始诊断...\n');

  // 测试1: 基础连接测试
  console.log('📋 测试 1: 基础 API 连接');
  console.log('─────────────────────────────────────────────────────');

  const endpoint = 'https://www.packyapi.com/v1/chat/completions';
  console.log(`端点: ${endpoint}`);
  console.log(`模型: ${model}`);
  console.log(`API Key: ${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}\n`);

  try {
    const response = await axios.post(
      endpoint,
      {
        model: model,
        messages: [
          {
            role: 'user',
            content: '你好，请回复"测试成功"'
          }
        ],
        temperature: 0.7,
        max_tokens: 50,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        timeout: 30000,
      }
    );

    console.log('✅ 连接成功!\n');
    console.log('响应信息:');
    console.log(`  状态码: ${response.status}`);
    console.log(`  模型: ${response.data.model || 'N/A'}`);

    if (response.data.choices && response.data.choices.length > 0) {
      const content = response.data.choices[0].message.content;
      console.log(`  回复: ${content}\n`);
    }

    if (response.data.usage) {
      console.log('Token 使用:');
      console.log(`  Prompt: ${response.data.usage.prompt_tokens || 0}`);
      console.log(`  Completion: ${response.data.usage.completion_tokens || 0}`);
      console.log(`  Total: ${response.data.usage.total_tokens || 0}\n`);
    }

    console.log('✨ 诊断结果: API 配置正确，可以正常使用\n');
    console.log('💡 如果在应用中仍然遇到"访问被拒绝"错误，可能是：');
    console.log('   1. 应用中配置的 API Key 与测试的不同');
    console.log('   2. 附件内容过大或包含敏感信息');
    console.log('   3. 使用了不支持的模型标识符');
    console.log('   4. 请求频率过高触发了限流\n');

  } catch (error) {
    console.log('❌ 连接失败!\n');

    if (error.response) {
      console.log('错误详情:');
      console.log(`  状态码: ${error.response.status}`);
      console.log(`  状态文本: ${error.response.statusText}`);

      if (error.response.data) {
        console.log(`  错误信息: ${JSON.stringify(error.response.data, null, 2)}\n`);
      }

      console.log('🔍 问题分析:');

      if (error.response.status === 401) {
        console.log('  ❌ API Key 无效或已过期');
        console.log('  解决方法:');
        console.log('     1. 登录 Packycode 官网检查 API Key');
        console.log('     2. 重新生成 API Key');
        console.log('     3. 确认 API Key 没有多余的空格或换行符\n');

      } else if (error.response.status === 403) {
        console.log('  ❌ 访问被拒绝 - 这就是你遇到的错误！');
        console.log('  可能原因:');
        console.log('     1. 账户权限不足（没有访问该模型的权限）');
        console.log('     2. 账户余额不足或配额用尽');
        console.log('     3. 请求内容违反了服务条款');
        console.log('     4. IP 地址被限制');
        console.log('  解决方法:');
        console.log('     1. 登录 Packycode 官网检查账户状态');
        console.log('     2. 检查账户余额和配额');
        console.log('     3. 确认是否有访问该模型的权限');
        console.log('     4. 联系 Packycode 客服支持\n');

      } else if (error.response.status === 404) {
        console.log('  ❌ 端点或模型不存在');
        console.log('  解决方法:');
        console.log('     1. 检查 API 端点是否正确');
        console.log('     2. 验证模型标识符是否正确');
        console.log('     3. 查看 Packycode 官方文档确认支持的模型\n');

      } else if (error.response.status === 429) {
        console.log('  ❌ 请求过于频繁');
        console.log('  解决方法:');
        console.log('     1. 等待一段时间后重试');
        console.log('     2. 降低请求频率');
        console.log('     3. 升级账户以获得更高的限流配额\n');

      } else if (error.response.status === 500 || error.response.status === 502 || error.response.status === 503) {
        console.log('  ❌ 服务器错误');
        console.log('  解决方法:');
        console.log('     1. Packycode 服务可能暂时不可用');
        console.log('     2. 稍后重试');
        console.log('     3. 查看 Packycode 服务状态页面\n');

      } else {
        console.log(`  ❌ 未知错误 (状态码: ${error.response.status})`);
        console.log('  建议联系 Packycode 客服支持\n');
      }

    } else if (error.request) {
      console.log('错误详情:');
      console.log('  无法连接到服务器');
      console.log(`  错误信息: ${error.message}\n`);

      console.log('🔍 问题分析:');
      console.log('  ❌ 网络连接问题');
      console.log('  可能原因:');
      console.log('     1. 网络连接不稳定');
      console.log('     2. 防火墙阻止了请求');
      console.log('     3. API 端点不正确');
      console.log('     4. Packycode 服务不可用');
      console.log('  解决方法:');
      console.log('     1. 检查网络连接');
      console.log('     2. 尝试使用 VPN');
      console.log('     3. 检查防火墙设置');
      console.log('     4. 验证 API 端点是否正确\n');

    } else {
      console.log('错误详情:');
      console.log(`  ${error.message}\n`);
    }
  }

  // 测试2: 检查常见模型
  console.log('\n📋 测试 2: 检查常见模型可用性');
  console.log('─────────────────────────────────────────────────────');

  const commonModels = [
    'gpt-3.5-turbo',
    'gpt-4',
    'gpt-4-turbo',
    'claude-3-opus',
    'claude-3-sonnet',
  ];

  console.log('正在测试以下模型的可用性...\n');

  for (const testModel of commonModels) {
    try {
      const response = await axios.post(
        endpoint,
        {
          model: testModel,
          messages: [{ role: 'user', content: 'hi' }],
          max_tokens: 5,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          timeout: 15000,
        }
      );
      console.log(`  ✅ ${testModel} - 可用`);
    } catch (error) {
      if (error.response?.status === 403) {
        console.log(`  ❌ ${testModel} - 访问被拒绝（权限不足）`);
      } else if (error.response?.status === 404) {
        console.log(`  ⚠️  ${testModel} - 模型不存在`);
      } else {
        console.log(`  ❌ ${testModel} - 错误: ${error.response?.status || error.message}`);
      }
    }
    // 添加延迟避免触发限流
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('诊断完成');
  console.log('═══════════════════════════════════════════════════════\n');
}

// 运行诊断
diagnosePackycode().catch(error => {
  console.error('💥 诊断过程出错:', error.message);
  process.exit(1);
});
