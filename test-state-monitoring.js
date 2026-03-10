// 测试脚本：验证状态监控修复
// 在浏览器控制台中运行此脚本

console.log('=== 开始测试状态监控修复 ===\n');

// 测试 1: 检查当前状态
console.log('测试 1: 检查当前 localStorage 状态');
const aiPanel = localStorage.getItem('柠檬_showAIPanel');
const analyzeDialog = localStorage.getItem('柠檬_showAnalyzeDialog');
console.log('- AI 面板:', aiPanel);
console.log('- 附件分析:', analyzeDialog);
console.log('✅ 测试 1 完成\n');

// 测试 2: 验证状态监控是否正常运行
console.log('测试 2: 等待状态监控日志（10秒内应该出现）');
console.log('请观察控制台，应该看到 [状态监控] 相关日志');
console.log('如果没有看到警告，说明状态一致性正常');
console.log('⏳ 等待中...\n');

// 测试 3: 模拟状态不一致
setTimeout(() => {
  console.log('测试 3: 模拟状态不一致');
  console.log('手动修改 localStorage 值...');

  // 保存原始值
  const originalAI = localStorage.getItem('柠檬_showAIPanel');
  const originalAnalyze = localStorage.getItem('柠檬_showAnalyzeDialog');

  // 修改为错误的值
  localStorage.setItem('柠檬_showAIPanel', 'invalid_value');
  localStorage.setItem('柠檬_showAnalyzeDialog', 'invalid_value');

  console.log('- 已设置为无效值: "invalid_value"');
  console.log('- 等待状态监控自动恢复（最多10秒）...');

  // 10秒后检查是否恢复
  setTimeout(() => {
    const recoveredAI = localStorage.getItem('柠檬_showAIPanel');
    const recoveredAnalyze = localStorage.getItem('柠檬_showAnalyzeDialog');

    console.log('\n测试 3 结果:');
    console.log('- AI 面板恢复值:', recoveredAI);
    console.log('- 附件分析恢复值:', recoveredAnalyze);

    if (recoveredAI !== 'invalid_value' && recoveredAnalyze !== 'invalid_value') {
      console.log('✅ 状态监控成功恢复了错误的值');
    } else {
      console.log('❌ 状态监控未能恢复，可能存在问题');
    }

    console.log('\n=== 测试完成 ===');
    console.log('如果看到 [状态监控] 警告日志，说明监控机制正常工作');
    console.log('如果没有看到循环引用错误，说明修复成功');
  }, 12000);
}, 2000);

// 测试 4: 监控错误
let errorCount = 0;
const originalError = console.error;
console.error = function(...args) {
  if (args[0] && args[0].includes('循环引用') || args[0].includes('circular')) {
    errorCount++;
    console.log('❌ 检测到循环引用错误！');
  }
  originalError.apply(console, args);
};

setTimeout(() => {
  if (errorCount === 0) {
    console.log('✅ 测试 4: 未检测到循环引用错误');
  } else {
    console.log(`❌ 测试 4: 检测到 ${errorCount} 个循环引用错误`);
  }
}, 15000);

console.log('测试脚本已启动，将在 15 秒内完成所有测试');
console.log('请保持控制台打开并观察输出\n');
