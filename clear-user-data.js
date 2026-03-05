// 清除 Electron 用户数据的脚本
// 将此代码添加到 main.js 中，或创建一个独立的清理脚本

const { app } = require('electron');
const fs = require('fs');
const path = require('path');

function clearUserData() {
  const userDataPath = app.getPath('userData');
  console.log('用户数据路径:', userDataPath);

  // 列出需要清理的目录
  const dirsToClean = [
    'IndexedDB',
    'Local Storage',
    'Session Storage',
    'databases'
  ];

  dirsToClean.forEach(dir => {
    const fullPath = path.join(userDataPath, dir);
    if (fs.existsSync(fullPath)) {
      console.log(`清理: ${fullPath}`);
      try {
        fs.rmSync(fullPath, { recursive: true, force: true });
        console.log(`✓ 已清理: ${dir}`);
      } catch (error) {
        console.error(`✗ 清理失败: ${dir}`, error);
      }
    }
  });

  console.log('清理完成！请重启应用。');
}

// 如果作为独立脚本运行
if (require.main === module) {
  app.whenReady().then(() => {
    clearUserData();
    app.quit();
  });
}

module.exports = { clearUserData };
