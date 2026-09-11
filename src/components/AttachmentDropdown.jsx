import { useState, useRef, useEffect } from 'react';
import { ArrowDown, ArrowUp, Paperclip, ChevronDown } from 'lucide-react';
import './AttachmentDropdown.css';

function AttachmentDropdown({
  attachments = [],
  onSelectAttachment,
  onPreviewAttachment,
  onDownloadAttachment,
  onInsertAttachment,
  onReorderAttachment,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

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

  const handleToggle = (event) => {
    event.stopPropagation();
    setIsOpen(!isOpen);
  };

  const handleAttachmentClick = (attachment, event) => {
    event.stopPropagation();
    if (onSelectAttachment) {
      onSelectAttachment(attachment);
    }
    setIsOpen(false);
  };

  if (!attachments || attachments.length === 0) {
    return null;
  }

  return (
    <div className="attachment-dropdown" ref={dropdownRef}>
      <button
        type="button"
        className="attachment-dropdown__trigger"
        onClick={handleToggle}
        onPointerDown={(e) => e.stopPropagation()}
        title="查看附件"
        aria-label="附件菜单"
      >
        <Paperclip size={14} aria-hidden="true" />
        <span className="attachment-dropdown__count">{attachments.length}</span>
        <ChevronDown
          size={12}
          aria-hidden="true"
          className={`attachment-dropdown__chevron ${isOpen ? 'open' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="attachment-dropdown__menu">
          <div className="attachment-dropdown__header">
            附件顺序 ({attachments.length})
          </div>
          <div className="attachment-dropdown__list">
            {attachments.map((att, index) => {
              const fileIcon = getFileIcon(att.file_type);

              return (
                <div
                  key={att.id}
                  className="attachment-dropdown__item"
                  onClick={(e) => handleAttachmentClick(att, e)}
                >
                  {onReorderAttachment && (
                    <div className="attachment-dropdown__order">
                      <span className="attachment-dropdown__order-number">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        className="attachment-dropdown__order-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          onReorderAttachment(att.id, -1);
                        }}
                        title="上移附件"
                        aria-label="上移附件"
                        disabled={index === 0}
                      >
                        <ArrowUp size={14} strokeWidth={2.5} />
                      </button>
                      <button
                        type="button"
                        className="attachment-dropdown__order-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          onReorderAttachment(att.id, 1);
                        }}
                        title="下移附件"
                        aria-label="下移附件"
                        disabled={index === attachments.length - 1}
                      >
                        <ArrowDown size={14} strokeWidth={2.5} />
                      </button>
                    </div>
                  )}
                  <div className="attachment-dropdown__item-main">
                    <span className="attachment-dropdown__icon">{fileIcon}</span>
                    <div className="attachment-dropdown__info">
                      <span className="attachment-dropdown__name" title={att.file_name}>
                        {att.file_name}
                      </span>
                      <span className="attachment-dropdown__size">
                        {formatFileSize(att.file_size)}
                      </span>
                    </div>
                  </div>

                  <div className="attachment-dropdown__actions">
                    {onPreviewAttachment && (
                      <button
                        className="attachment-dropdown__action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPreviewAttachment(att);
                          setIsOpen(false);
                        }}
                        title="预览"
                      >
                        👁️
                      </button>
                    )}
                    {onDownloadAttachment && (
                      <button
                        className="attachment-dropdown__action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownloadAttachment(att);
                          setIsOpen(false);
                        }}
                        title="下载"
                      >
                        ⬇️
                      </button>
                    )}
                    {onInsertAttachment && (
                      <button
                        className="attachment-dropdown__action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInsertAttachment(att);
                          setIsOpen(false);
                        }}
                        title="插入到笔记"
                      >
                        📥
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default AttachmentDropdown;
