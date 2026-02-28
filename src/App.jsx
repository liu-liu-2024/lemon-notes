import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [version, setVersion] = useState('');

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getVersion().then(setVersion);
    }
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>🍋 柠檬</h1>
        <p className="subtitle">办公效率桌面工具</p>
        {version && <p className="version">版本 {version}</p>}
      </header>

      <main className="app-main">
        <div className="welcome-card">
          <h2>欢迎使用柠檬</h2>
          <p>您的高效办公助手</p>

          <div className="features">
            <div className="feature-item">
              <h3>📝 笔记管理</h3>
              <p>快速记录和整理您的想法</p>
            </div>
            <div className="feature-item">
              <h3>✅ 任务清单</h3>
              <p>高效管理日常工作任务</p>
            </div>
            <div className="feature-item">
              <h3>⏰ 时间追踪</h3>
              <p>记录和分析时间使用</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
