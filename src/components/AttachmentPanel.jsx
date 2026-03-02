import React, { useState } from 'react';
import './AttachmentPanel.css';

function AttachmentPanel({
  attachments,
  onAdd,
  onDelete,
  onRename,
  onInsertToNote,
  onPreview,
  onDownload,
  onAnalyze,
  onScreenshot,
}) {
  const [expanded, setExpanded] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  const count = attachments ? attachments.length : 0;

  const getFileIcon = (fileType) => {
    if (fileType && fileType.startsWith('image')) return '🖼️';
    if (fileType === 'text/markdown' || fileType === 'text/plain') return '📄';
    if (fileType === 'application/pdf') return '📕';
    return '📎';
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const startRename = (attachment) => {
    setRenamingId(attachment.id);
    const nameWithoutExt = attachment.file_name.replace(/\.[^.]+$/, '');
    setRenameValue(nameWithoutExt);
  };

  const confirmRename = (attachment) => {
    if (renameValue.trim()) {
      const ext = attachment.file_name.match(/\.[^.]+$/)?.[0] || '';
      onRename(attachment.id, renameValue.trim() + ext);
    }
    setRenamingId(null);
    setRenameValue('');
  };

  const handleRenameKeyDown = (e, attachment) => {
    if (e.key === 'Enter') {
      confirmRename(attachment);
    } else if (e.key === 'Escape') {
      setRenamingId(null);
      setRenameValue('');
    }
  };

  const handleDelete = (attachment) => {
    if (window.confirm(`确定要删除附件 "${attachment.file_name}" 吗？`)) {
      onDelete(attachment.id, attachment.file_path);
    }
  };

  return (
    <div className="attachment-panel">
      <div className="attachment-header">
        <div
          className="attachment-header-left"
          onClick={() => setExpanded(!expanded)}
        >
          <span className="attachment-toggle">{expanded ? '▼' : '▶'}</span>
          <span className="attachment-title">📎 附件 ({count})</span>
        </div>
        <div className="attachment-header-actions">
          {onAnalyze && count > 0 && (
            <button
              className="attachment-analyze-btn"
              onClick={onAnalyze}
              title="AI 分析附件"
            >
              分析
            </button>
          )}
          {onScreenshot && (
            <button
              className="attachment-screenshot-btn"
              onClick={onScreenshot}
              title="截图"
            >
              📷 截图
            </button>
          )}
          {onAdd && (
            <button
              className="attachment-add-btn"
              onClick={onAdd}
              title="添加附件"
            >
              + 添加
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="attachment-list">
          {count === 0 ? (
            <div className="attachment-empty">
              <span>暂无附件，点击上方"+ 添加"按钮添加文件</span>
            </div>
          ) : (
            attachments.map((attachment) => (
              <div key={attachment.id} className="attachment-item">
                <div className="attachment-info">
                  <span className="attachment-icon">
                    {getFileIcon(attachment.file_type)}
                  </span>
                  <div className="attachment-details">
                    {renamingId === attachment.id ? (
                      <input
                        className="attachment-rename-input"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => confirmRename(attachment)}
                        onKeyDown={(e) => handleRenameKeyDown(e, attachment)}
                        autoFocus
                      />
                    ) : (
                      <span
                        className="attachment-name"
                        title={attachment.file_name}
                      >
                        {attachment.file_name}
                      </span>
                    )}
                    <div className="attachment-meta">
                      <span>{formatFileSize(attachment.file_size)}</span>
                      <span>{formatDate(attachment.created_at)}</span>
                      {attachment.source === 'ai' && (
                        <span className="attachment-ai-tag">AI 生成</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="attachment-item-actions">
                  <button
                    onClick={() => handleDelete(attachment)}
                    title="删除"
                    className="btn-attachment-delete"
                  >
                    🗑️
                  </button>
                </div>
                <div className="attachment-hover-actions">
                  <button onClick={() => onPreview(attachment)} title="预览">
                    👁️
                  </button>
                  <button onClick={() => onDownload(attachment)} title="下载">
                    ⬇️
                  </button>
                  <button
                    onClick={() => onInsertToNote(attachment)}
                    title="插入到笔记"
                  >
                    📥
                  </button>
                  <button
                    onClick={() => startRename(attachment)}
                    title="重命名"
                  >
                    ✏️
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default AttachmentPanel;
