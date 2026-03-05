// Packycode 模型测试脚本
// 这个脚本会模拟 AI 生成调用来测试配置

const axios = require('axios');

// 测试配置（请根据实际情况修改）
const TEST_CONFIG = {
  // 从用户配置中获取
  apiEndpoint: 'https://api.packycode.com/v1/chat/completions',
  model: 'gpt-4-turbo', // 或其他模型
  apiKey: 'YOUR_API_KEY_HERE', // 需要替换为实际的 API Key
};

async function testPackycodeAPI() {
  console.log('🧪 开始测试 Packycode API...\n');

  console.log('📋 测试配置:');
  console.log(`   端点: ${TEST_CONFIG.apiEndpoint}`);
  console.log(`   模型: ${TEST_CONFIG.model}`);
  console.log(`   API Key: ${TEST_CONFIG.apiKey.substring(0, 8)}...${TEST_CONFIG.apiKey.substring(TEST_CONFIG.apiKey.length - 4)}\n`);

  try {
    console.log('📤 发送测试请求...');

    const startTime = Date.now();

    const response = await axios.post(
      TEST_CONFIG.apiEndpoint,
      {
        model: TEST_CONFIG.model,
        messages: [
          {
            role: 'system',
            content: '你是一个有帮助的助手。'
          },
          {
            role: 'user',
            content: '请用一句话介绍人工智能。'
          }
        ],
        temperature: 0.7,
        max_tokens: 100,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_CONFIG.apiKey}`,
        },
        timeout: 30000,
      }
    );

    const endTime = Date.now();
    const duration = endTime - startTime;

    console.log('✅ 请求成功!\n');
    console.log('📊 响应信息:');
    console.log(`   状态码: ${response.status}`);
    console.log(`   响应时间: ${duration}ms`);
    console.log(`   模型: ${response.data.model || 'N/A'}`);

    if (response.data.usage) {
      console.log(`   Token 使用:`);
      console.log(`     - Prompt: ${response.data.usage.prompt_tokens || 0}`);
      console.log(`     - Completion: ${response.data.usage.completion_tokens || 0}`);
      console.log(`     - Total: ${response.data.usage.total_tokens || 0}`);
    }

    console.log('\n💬 生成的内容:');
    if (response.data.choices && response.data.choices.length > 0) {
      const content = response.data.choices[0].message.content;
      console.log(`   ${content}\n`);
    } else {
      console.log('   (无内容)\n');
    }

    console.log('✨ 测试通过！Packycode 模型配置正确。\n');
    return true;

  } catch (error) {
    console.log('❌ 请求失败!\n');

    if (error.response) {
      // 服务器返回了错误响应
      console.log('📋 错误详情:');
      console.log(`   状态码: ${error.response.status}`);
      console.log(`   状态文本: ${error.response.statusText}`);

      if (error.response.data) {
        console.log(`   错误信息: ${JSON.stringify(error.response.data, null, 2)}`);
      }

      console.log('\n🔍 可能的原因:');
      if (error.response.status === 401) {
        console.log('   - API Key 无效或已过期');
        console.log('   - 请检查 API Key 是否正确');
      } else if (error.response.status === 404) {
        console.log('   - API 端点不正确');
        console.log('   - 模型标识符不存在');
      } else if (error.response.status === 429) {
        console.log('   - 请求过于频繁，触发限流');
        console.log('   - 请稍后再试');
      } else if (error.response.status === 500) {
        console.log('   - 服务器内部错误');
        console.log('   - Packycode 服务可能暂时不可用');
      }

    } else if (error.request) {
      // 请求已发送但没有收到响应
      console.log('📋 错误详情:');
      console.log('   无法连接到服务器');
      console.log(`   错误信息: ${error.message}`);

      console.log('\n🔍 可能的原因:');
      console.log('   - 网络连接问题');
      console.log('   - API 端点不正确');
      console.log('   - 防火墙阻止了请求');
      console.log('   - Packycode 服务不可用');

    } else {
      // 其他错误
      console.log('📋 错误详情:');
      console.log(`   ${error.message}`);
    }

    console.log('\n💡 建议:');
    console.log('   1. 检查 API Key 是否正确');
    console.log('   2. 验证 API 端点: https://api.packycode.com/v1');
    console.log('   3. 确认模型标识符是否正确');
    console.log('   4. 检查网络连接');
    console.log('   5. 查看 Packycode 官方文档\n');

    return false;
  }
}

// 使用说明
console.log('═══════════════════════════════════════════════════════');
console.log('  Packycode API 测试工具');
console.log('═══════════════════════════════════════════════════════\n');
console.log('📝 使用方法:');
console.log('   1. 修改 TEST_CONFIG 中的配置');
console.log('   2. 将 YOUR_API_KEY_HERE 替换为实际的 API Key');
console.log('   3. 运行: node test-packycode.js\n');
console.log('═══════════════════════════════════════════════════════\n');

// 检查是否配置了 API Key
if (TEST_CONFIG.apiKey === 'YOUR_API_KEY_HERE') {
  console.log('⚠️  请先配置 API Key!');
  console.log('   在脚本中找到 TEST_CONFIG.apiKey');
  console.log('   将 YOUR_API_KEY_HERE 替换为你的实际 API Key\n');
  process.exit(1);
}

// 运行测试
testPackycodeAPI()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('💥 未预期的错误:', error);
    process.exit(1);
  });
