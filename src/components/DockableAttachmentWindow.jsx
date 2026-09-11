import React, { useState, useRef, useEffect } from 'react';
import { ArrowDown, ArrowUp, X, Maximize2, Minimize2 } from 'lucide-react';
import './DockableAttachmentWindow.css';

function DockableAttachmentWindow({
  windowState,
  onUpdateWindow,
  onClose,
  attachments = [],
  onPreview,
  onDownload,
  onInsertToNote,
  onRename,
  onDelete,
  onAdd,
  onReorder,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const windowRef = useRef(null);

  const { x, y, width, height, isDocked } = windowState;

  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e) => {
      if (isDragging && !isDocked) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        onUpdateWindow({
          x: x + dx,
          y: y + dy,
        });
        setDragStart({ x: e.clientX, y: e.clientY });
      } else if (isResizing) {
        const newWidth = Math.max(300, e.clientX - x);
        const newHeight = Math.max(200, e.clientY - y);
        onUpdateWindow({ width: newWidth, height: newHeight });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragStart, x, y, isDocked, onUpdateWindow]);

  const handleMouseDownTitle = (e) => {
    if (e.target.closest('button')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseDownResize = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
  };

  const toggleDock = () => {
    onUpdateWindow({ isDocked: !isDocked });
  };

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
    if (renameValue.trim() && onRename) {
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
      if (onDelete) {
        onDelete(attachment.id, attachment.file_path);
      }
    }
  };

  const windowStyle = isDocked
    ? {}
    : {
        position: 'fixed',
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
        zIndex: 1000,
      };

  const windowClass = `dockable-attachment-window ${isDocked ? 'docked' : 'floating'}`;

  return (
    <div ref={windowRef} className={windowClass} style={windowStyle}>
      <div
        className="dockable-attachment-titlebar"
        onMouseDown={handleMouseDownTitle}
      >
        <div className="dockable-attachment-title">
          📎 附件顺序 ({attachments.length})
        </div>
        <div className="dockable-attachment-controls">
          {onAdd && (
            <button
              className="dockable-attachment-btn"
              onClick={onAdd}
              title="添加附件"
            >
              ＋
            </button>
          )}
          <button
            className="dockable-attachment-btn"
            onClick={toggleDock}
            title={isDocked ? '分离窗口' : '停靠窗口'}
          >
            {isDocked ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
          </button>
          <button
            className="dockable-attachment-btn"
            onClick={onClose}
            title="关闭"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="dockable-attachment-content">
        {attachments.length === 0 ? (
          <div className="dockable-attachment-empty">
            <span>暂无附件</span>
            {onAdd && (
              <button className="dockable-attachment-add-btn" onClick={onAdd}>
                + 添加附件
              </button>
            )}
          </div>
        ) : (
          <div className="dockable-attachment-list">
            {attachments.map((attachment, index) => (
              <div key={attachment.id} className="dockable-attachment-item">
                {onReorder && (
                  <div
                    className="dockable-attachment-order"
                    aria-label={`附件 ${index + 1} 排序`}
                  >
                    <div className="dockable-attachment-order-buttons">
                      <button
                        className="dockable-attachment-order-btn"
                        onClick={() => onReorder(attachment.id, -1)}
                        title="上移附件"
                        aria-label="上移附件"
                        disabled={index === 0}
                      >
                        <ArrowUp size={15} strokeWidth={2.5} />
                      </button>
                      <button
                        className="dockable-attachment-order-btn"
                        onClick={() => onReorder(attachment.id, 1)}
                        title="下移附件"
                        aria-label="下移附件"
                        disabled={index === attachments.length - 1}
                      >
                        <ArrowDown size={15} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                )}
                <div className="dockable-attachment-item-main">
                  <span className="dockable-attachment-icon">
                    {getFileIcon(attachment.file_type)}
                  </span>
                  <div className="dockable-attachment-info">
                    {renamingId === attachment.id ? (
                      <input
                        className="dockable-attachment-rename-input"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => confirmRename(attachment)}
                        onKeyDown={(e) => handleRenameKeyDown(e, attachment)}
                        autoFocus
                      />
                    ) : (
                      <span
                        className="dockable-attachment-name"
                        title={attachment.file_name}
                      >
                        {attachment.file_name}
                      </span>
                    )}
                    <div className="dockable-attachment-meta">
                      <span>{formatFileSize(attachment.file_size)}</span>
                      <span>{formatDate(attachment.created_at)}</span>
                      {attachment.source === 'ai' && (
                        <span className="dockable-attachment-ai-tag">AI 生成</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="dockable-attachment-actions">
                  {onPreview && (
                    <button
                      className="dockable-attachment-action-btn"
                      onClick={() => onPreview(attachment)}
                      title="预览"
                    >
                      👁️
                    </button>
                  )}
                  {onDownload && (
                    <button
                      className="dockable-attachment-action-btn"
                      onClick={() => onDownload(attachment)}
                      title="下载"
                    >
                      ⬇️
                    </button>
                  )}
                  {onInsertToNote && (
                    <button
                      className="dockable-attachment-action-btn"
                      onClick={() => onInsertToNote(attachment)}
                      title="插入到笔记"
                    >
                      📥
                    </button>
                  )}
                  {onRename && (
                    <button
                      className="dockable-attachment-action-btn"
                      onClick={() => startRename(attachment)}
                      title="重命名"
                    >
                      ✏️
                    </button>
                  )}
                  {onDelete && (
                    <button
                      className="dockable-attachment-action-btn dockable-attachment-delete-btn"
                      onClick={() => handleDelete(attachment)}
                      title="删除"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!isDocked && (
        <div
          className="dockable-attachment-resize-handle"
          onMouseDown={handleMouseDownResize}
        />
      )}
    </div>
  );
}

export default DockableAttachmentWindow;
