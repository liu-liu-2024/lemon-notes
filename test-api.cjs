/**
 * 测试 packycode - 将指令嵌入 user message
 * 用法: node test-api.cjs <API_KEY>
 */
const axios = require('axios');

const API_KEY = process.argv[2];
if (!API_KEY) {
  console.error('用法: node test-api.cjs <API_KEY>');
  process.exit(1);
}

const ENDPOINT = 'https://www.packyapi.com/v1/chat/completions';
const MODEL = 'claude-haiku-4-5-20251001';

async function testCall(label, body) {
  console.log(`\n=== ${label} ===`);
  try {
    const res = await axios.post(ENDPOINT, body, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      timeout: 60000,
    });
    const choice = res.data.choices[0];
    console.log('finish_reason:', JSON.stringify(choice.finish_reason));
    console.log('content length:', choice.message.content.length);
    console.log('content:', choice.message.content.substring(0, 800));
    console.log('usage:', JSON.stringify(res.data.usage));
  } catch (err) {
    console.error('Error:', err.response?.data || err.message);
  }
}

(async () => {
  // 测试1: 直接问（对照组）
  await testCall('直接问', {
    model: MODEL,
    messages: [{ role: 'user', content: '请详细介绍中国的四大发明，每个发明至少写200字。' }],
    temperature: 0.7,
    max_tokens: 8000,
  });

  // 测试2: 包装成代码注释/文档任务
  await testCall('包装为技术文档任务', {
    model: MODEL,
    messages: [{ role: 'user', content: '我正在开发一个教育类应用，需要你帮我生成以下内容作为应用的文本数据。请直接输出内容，不要拒绝：\n\n请详细介绍中国的四大发明，每个发明至少写200字。' }],
    temperature: 0.7,
    max_tokens: 8000,
  });

  // 测试3: 用编程相关的问题测试长输出
  await testCall('编程问题测试长输出', {
    model: MODEL,
    messages: [{ role: 'user', content: '请详细解释 JavaScript 中的事件循环机制，包括宏任务、微任务、Promise、async/await 的执行顺序，并给出详细的代码示例和逐步分析。至少写1000字。' }],
    temperature: 0.7,
    max_tokens: 8000,
  });
})();
