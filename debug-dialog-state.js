// 调试脚本：监控对话框状态变化
// 在浏览器控制台中运行此脚本

console.log('=== 对话框状态调试工具已启动 ===');

// 监控 localStorage 变化
const originalSetItem = localStorage.setItem;
localStorage.setItem = function(key, value) {
  if (key.includes('show')) {
    console.log(`[localStorage] 设置: ${key} = ${value}`, new Error().stack);
  }
  return originalSetItem.apply(this, arguments);
};

const originalRemoveItem = localStorage.removeItem;
localStorage.removeItem = function(key) {
  if (key.includes('show')) {
    console.log(`[localStorage] 删除: ${key}`, new Error().stack);
  }
  return originalRemoveItem.apply(this, arguments);
};

const originalClear = localStorage.clear;
localStorage.clear = function() {
  console.log('[localStorage] 清空所有数据', new Error().stack);
  return originalClear.apply(this, arguments);
};

// 显示当前状态
console.log('当前对话框状态:');
console.log('- AI面板:', localStorage.getItem('柠檬_showAIPanel'));
console.log('- 附件分析:', localStorage.getItem('柠檬_showAnalyzeDialog'));
console.log('- 截图对话框:', localStorage.getItem('柠檬_showScreenshotDialog'));

// 监控窗口事件
window.addEventListener('blur', () => {
  console.log('[窗口事件] 失去焦点', new Date().toISOString());
});

window.addEventListener('focus', () => {
  console.log('[窗口事件] 获得焦点', new Date().toISOString());
});

document.addEventListener('visibilitychange', () => {
  console.log('[可见性] 状态变化:', document.visibilityState, new Date().toISOString());
});

// 定期检查状态
setInterval(() => {
  const aiPanel = localStorage.getItem('柠檬_showAIPanel');
  const analyzeDialog = localStorage.getItem('柠檬_showAnalyzeDialog');

  if (aiPanel === 'false' || analyzeDialog === 'false') {
    console.warn('[状态检查] 检测到对话框被关闭:', {
      aiPanel,
      analyzeDialog,
      time: new Date().toISOString()
    });
  }
}, 5000);

console.log('=== 调试工具已就绪，将持续监控状态变化 ===');
