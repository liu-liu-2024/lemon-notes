// Packycode API 快速测试
const axios = require('axios');

const config = {
  apiEndpoint: 'https://www.packyapi.com/v1/chat/completions',
  model: 'claude-haiku-4-5-20251001',
  apiKey: 'sk-Ej2usQUGibJcvK3fRuzN8dWPCHmcr9KwQzD2N0fDMPU5IwhM',
};

console.log('🧪 测试 Packycode API 配置...\n');
console.log('配置信息:');
console.log(`  端点: ${config.apiEndpoint}`);
console.log(`  模型: ${config.model}`);
console.log(`  API Key: ${config.apiKey.substring(0, 10)}...${config.apiKey.substring(config.apiKey.length - 4)}\n`);

async function test() {
  try {
    console.log('📤 发送测试请求...');

    const response = await axios.post(
      config.apiEndpoint,
      {
        model: config.model,
        messages: [
          { role: 'user', content: '请用一句话介绍人工智能。' }
        ],
        max_tokens: 100,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`,
        },
        timeout: 30000,
      }
    );

    console.log('✅ 成功!\n');
    console.log('响应内容:');
    console.log(JSON.stringify(response.data, null, 2));

  } catch (error) {
    console.log('❌ 失败!\n');

    if (error.response) {
      console.log(`状态码: ${error.response.status}`);
      console.log('错误信息:');
      console.log(JSON.stringify(error.response.data, null, 2));
    } else if (error.request) {
      console.log('无法连接到服务器');
      console.log(`错误: ${error.message}`);
    } else {
      console.log(`错误: ${error.message}`);
    }
  }
}

test();
