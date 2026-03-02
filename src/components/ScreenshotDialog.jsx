import React, { useState, useCallback } from 'react';
import './ScreenshotDialog.css';

// phase: 'ready' | 'capturing' | 'preview' | 'error'
function ScreenshotDialog({
  isOpen,
  onClose,
  onInsertToNote,
  onSaveAsAttachment,
}) {
  const [phase, setPhase] = useState('ready');
  const [dataUrl, setDataUrl] = useState(null);
  const [error, setError] = useState('');

  const reset = () => {
    setPhase('ready');
    setDataUrl(null);
    setError('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const startCapture = useCallback(async () => {
    setPhase('capturing');
    setError('');

    try {
      const result = await window.electronAPI.screenshot.startCapture();

      if (result.canceled) {
        // User pressed Esc in overlay — just go back to ready
        reset();
        return;
      }

      if (!result.success) {
        setError(result.error || '截图失败，请重试');
        setPhase('error');
        return;
      }

      setDataUrl(result.dataUrl);
      setPhase('preview');
    } catch (err) {
      console.error('截图失败:', err);
      setError(err.message || '截图失败，请重试');
      setPhase('error');
    }
  }, []);

  const handleInsert = () => {
    if (dataUrl && onInsertToNote) {
      onInsertToNote(dataUrl);
      handleClose();
    }
  };

  const handleSave = () => {
    if (dataUrl && onSaveAsAttachment) {
      onSaveAsAttachment(dataUrl);
      handleClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="screenshot-overlay" onClick={handleClose}>
      <div className="screenshot-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="screenshot-header">
          <span className="screenshot-title">📷 截图</span>
          <button
            className="screenshot-close-btn"
            onClick={handleClose}
            title="关闭"
          >
            ✕
          </button>
        </div>

        <div className="screenshot-body">
          {phase === 'ready' && (
            <div className="screenshot-ready">
              <div className="screenshot-icon-area">📷</div>
              <p className="screenshot-hint">
                点击下方按钮后，截图选框将弹出。
                <br />
                拖动鼠标框选需要截取的区域，
                <br />按 Enter 或点击 ✓ 确认。
              </p>
              <button className="screenshot-capture-btn" onClick={startCapture}>
                开始截图
              </button>
            </div>
          )}

          {phase === 'capturing' && (
            <div className="screenshot-capturing">
              <div className="screenshot-spinner"></div>
              <p>截图窗口已打开，请在屏幕上框选区域…</p>
            </div>
          )}

          {phase === 'error' && (
            <div className="screenshot-error">
              <div className="screenshot-error-icon">⚠️</div>
              <p className="screenshot-error-msg">{error}</p>
              <p className="screenshot-error-tip">
                macOS 用户请在「系统设置 › 隐私与安全性 ›
                屏幕录制」中允许此应用访问。
              </p>
              <button className="screenshot-capture-btn" onClick={startCapture}>
                重新截图
              </button>
            </div>
          )}

          {phase === 'preview' && dataUrl && (
            <div className="screenshot-preview">
              <div className="screenshot-preview-img-wrap">
                <img
                  src={dataUrl}
                  alt="截图预览"
                  className="screenshot-preview-img"
                />
              </div>
              <div className="screenshot-preview-actions">
                <button
                  className="screenshot-action-btn primary"
                  onClick={handleInsert}
                >
                  📥 插入到笔记
                </button>
                <button
                  className="screenshot-action-btn secondary"
                  onClick={handleSave}
                >
                  📎 保存为附件
                </button>
                <button
                  className="screenshot-action-btn ghost"
                  onClick={startCapture}
                >
                  🔄 重新截图
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ScreenshotDialog;
