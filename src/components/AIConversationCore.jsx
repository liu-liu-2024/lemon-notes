import React, { useState } from 'react';
import './AIConversationCore.css';

/**
 * 共享 AI 对话 UI 组件
 *
 * 接收 useAIConversation 返回的状态 + 外部动作 props，
 * 渲染完整的对话界面（Header、消息列表、输入区、附件选择器、参考图等）。
 */
function AIConversationCore({
  // ── 来自 useAIConversation 的状态 ──
  messages,
  models,
  selectedModel,
  inputText,
  isGenerating,
  useNoteContext,
  errorMsg,
  isTruncated,
  referenceImages,
  referenceImageIds,
  selectedAttachments,
  isLoadingAttachments,
  showAttachmentImageList,
  showModelSelector,
  lastFailedText,
  // Refs
  messagesEndRef,
  referenceImageInputRef,
  modelSelectorRef,
  // Setters
  setInputText,
  setUseNoteContext,
  setShowAttachmentImageList,
  setShowModelSelector,
  setMessages,
  setErrorMsg,
  setLastFailedText,
  // Actions
  handleSend,
  handleContinueGenerate,
  handleRetry,
  handleClearChat,
  handleModelChange,
  handleAttachmentToggle,
  handleAttachmentRemove,
  handleReferenceImageAdd,
  handleReferenceImageRemove,

  // ── 容器传入的外部 props ──
  noteContent,
  currentNoteId,
  attachments,
  onInsert,
  onSaveAsAttachment,
  onAddAttachment,
  onDeleteAttachment,
  onPreviewAttachment,
  onDownloadAttachment,
  onRenameAttachment,
  onInsertAttachment,
  showDetachButton,
  onDetach,
  onClose,
  headerTitle,
  headerTitleHint,
}) {
  // 附件重命名本地 UI 状态
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  // ── 内联 UI 工具函数 ───────────────────────────────────────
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

  const startRename = (attachment) => {
    setRenamingId(attachment.id);
    const nameWithoutExt = attachment.file_name.replace(/\.[^.]+$/, '');
    setRenameValue(nameWithoutExt);
  };

  const confirmRename = (attachment) => {
    if (renameValue.trim() && onRenameAttachment) {
      const ext = attachment.file_name.match(/\.[^.]+$/)?.[0] || '';
      onRenameAttachment(attachment.id, renameValue.trim() + ext);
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

  const handleDeleteAttachment = (attachment) => {
    if (window.confirm(`确定要删除附件 "${attachment.file_name}" 吗？`)) {
      if (onDeleteAttachment) {
        onDeleteAttachment(attachment.id, attachment.file_path);
      }
    }
  };

  // ── 插入 / 保存 ──────────────────────────────────────────────
  const handleInsertToNote = () => {
    const conversationHtml = messages
      .map((msg) => {
        const role = msg.role === 'user' ? '我' : 'AI';
        if (msg.type === 'image') {
          return `<p><strong>${role}：</strong></p><img src="${msg.content}" style="max-width:100%;" />`;
        }
        const escaped = (msg.displayContent ?? msg.content)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n/g, '<br>');
        return `<p><strong>${role}：</strong>${escaped}</p>`;
      })
      .join('');
    if (onInsert) onInsert(conversationHtml);
  };

  const handleInsertSingleMessage = (content, type) => {
    if (!onInsert) return;
    if (type === 'image') {
      onInsert(`<img src="${content}" style="max-width:100%;" />`);
      return;
    }
    const escaped = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');
    onInsert(`<p>${escaped}</p>`);
  };

  const handleSaveAsAttachmentClick = (content, type) => {
    if (!onSaveAsAttachment || !currentNoteId) return;
    const timestamp = Date.now();
    if (type === 'image') {
      const match = content.match(/^data:image\/([^;]+);/);
      const ext = match ? match[1] : 'png';
      onSaveAsAttachment({
        noteId: currentNoteId,
        fileName: `AI_生成图片_${timestamp}.${ext}`,
        content,
        isBase64: true,
        fileType: `image/${ext}`,
        source: 'ai',
      });
    } else {
      onSaveAsAttachment({
        noteId: currentNoteId,
        fileName: `AI_生成内容_${timestamp}.md`,
        content,
        isBase64: false,
        fileType: 'text/markdown',
        source: 'ai',
      });
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const totalSelectedCount =
    selectedAttachments.length + referenceImageIds.length;

  return (
    <div className="ai-core-root">
      {/* ── Header ────────────────────────────────────────────── */}
      <div className="ai-core-header">
        <div className="header-left">
          {headerTitle && (
            <h3 className="ai-core-title">
              {headerTitle}
              {headerTitleHint && (
                <span className="hint-text"> {headerTitleHint}</span>
              )}
            </h3>
          )}
          {/* 模型选择下拉框 */}
          <select
            className="model-select-compact"
            value={selectedModel?.id || ''}
            onChange={(e) => {
              const m = models.find((m) => m.id === parseInt(e.target.value));
              if (m) handleModelChange(m);
            }}
            disabled={isGenerating}
            title={
              selectedModel
                ? `${selectedModel.name} (${selectedModel.provider})`
                : '选择模型'
            }
          >
            {models.length === 0 ? (
              <option value="">请先添加模型</option>
            ) : (
              models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {m.model_type === 'image' ? ' 🖼' : ''}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="header-actions">
          <button
            className="btn-icon btn-icon-small"
            onClick={() => setShowModelSelector(!showModelSelector)}
            title={
              selectedModel ? `当前模型: ${selectedModel.name}` : '选择AI模型'
            }
          >
            ⚙️
          </button>
          {noteContent && (
            <label className="context-toggle">
              <input
                type="checkbox"
                checked={useNoteContext}
                onChange={(e) => setUseNoteContext(e.target.checked)}
              />
              使用笔记上下文
            </label>
          )}
          {showDetachButton && (
            <button className="btn-icon" onClick={onDetach} title="脱离主界面">
              ⛶
            </button>
          )}
          <button
            className="btn-icon"
            onClick={handleClearChat}
            title="清空对话"
          >
            🗑️
          </button>
          {onClose && (
            <button className="btn-close" onClick={onClose} title="关闭">
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ── 模型选择菜单（浮层） ──────────────────────────────── */}
      {showModelSelector && (
        <div className="model-selector-dropdown" ref={modelSelectorRef}>
          <div className="model-selector-header">选择 AI 模型</div>
          <div className="model-list">
            {models.length === 0 ? (
              <div className="no-models">请先在设置中添加 AI 模型</div>
            ) : (
              models.map((model) => (
                <div
                  key={model.id}
                  className={`model-item ${selectedModel?.id === model.id ? 'selected' : ''}`}
                  onClick={() => handleModelChange(model)}
                >
                  <span className="model-name">{model.name}</span>
                  <span className="model-provider">{model.provider}</span>
                  {model.model_type === 'image' && (
                    <span className="model-type-badge">🖼</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── 消息列表 ──────────────────────────────────────────── */}
      <div className="ai-core-messages chat-messages">
        {messages.length === 0 && (
          <div className="empty-chat">
            <p>开始与 AI 对话...</p>
            {noteContent && (
              <p className="hint">
                提示：可以启用"使用笔记上下文"来基于当前笔记内容对话
              </p>
            )}
          </div>
        )}
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.role}`}>
            <div className="message-role">
              {msg.role === 'user' ? '我' : 'AI'}
            </div>
            {msg.type === 'image' ? (
              <div className="message-content">
                <img
                  className="message-image"
                  src={msg.content}
                  alt="AI 生成的图片"
                />
              </div>
            ) : (
              <div className="message-content">
                {msg.sentImages?.length > 0 && (
                  <div className="message-sent-images">
                    {msg.sentImages.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt={`发送的图片 ${i + 1}`}
                        className="message-sent-image-thumb"
                      />
                    ))}
                  </div>
                )}
                {msg.attachmentNames?.length > 0 && (
                  <div className="message-attachment-tags">
                    {msg.attachmentNames.map((name) => (
                      <span key={name} className="message-attachment-tag">
                        📎 {name}
                      </span>
                    ))}
                  </div>
                )}
                {msg.displayContent ?? msg.content}
              </div>
            )}
            {msg.role === 'assistant' && (
              <div className="message-actions">
                <button
                  className="btn-insert-single"
                  onClick={() =>
                    handleInsertSingleMessage(msg.content, msg.type)
                  }
                  title="插入此回复到笔记"
                >
                  ➕ 插入
                </button>
                {currentNoteId && onSaveAsAttachment && (
                  <button
                    className="btn-save-attachment"
                    onClick={() =>
                      handleSaveAsAttachmentClick(msg.content, msg.type)
                    }
                    title="保存为附件"
                  >
                    💾 保存
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {isGenerating && (
          <div className="message assistant">
            <div className="message-role">AI</div>
            <div className="message-content typing">
              {selectedModel?.model_type === 'image'
                ? '正在生成图片...'
                : '正在思考...'}
            </div>
          </div>
        )}

        {isTruncated && !isGenerating && (
          <div className="message truncated-warning">
            <div className="message-content">
              内容未生成完整，已达到模型输出上限。
            </div>
            <div className="error-actions">
              <button className="btn-retry" onClick={handleContinueGenerate}>
                ▶ 继续生成
              </button>
            </div>
          </div>
        )}

        {errorMsg && !isGenerating && (
          <div className="message error">
            <div className="message-content">{errorMsg}</div>
            <div className="error-actions">
              {lastFailedText && (
                <button className="btn-retry" onClick={handleRetry}>
                  🔄 重试
                </button>
              )}
              <button className="btn-dismiss" onClick={() => setErrorMsg(null)}>
                关闭
              </button>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── 输入区 ────────────────────────────────────────────── */}
      <div className="chat-input-area">
        {/* 工具栏 */}
        <div className="input-toolbar">
          <>
            <input
              ref={referenceImageInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                handleReferenceImageAdd(file);
              }}
            />
            <button
              className="btn-reference-image"
              onClick={() => referenceImageInputRef.current?.click()}
              title="上传参考图（可选）"
            >
              🖼 上传参考图
            </button>
          </>

          {currentNoteId && attachments && attachments.length > 0 && (
            <button
              className={`btn-toggle-attachments${showAttachmentImageList ? ' active' : ''}`}
              onClick={() =>
                setShowAttachmentImageList(!showAttachmentImageList)
              }
            >
              📎 附件 ({attachments.length})
              {totalSelectedCount > 0 && ` · 已选 ${totalSelectedCount}`}
              <span className="toggle-icon">
                {showAttachmentImageList ? '▼' : '▶'}
              </span>
            </button>
          )}
        </div>

        {/* 已选附件标签 */}
        {selectedAttachments.length > 0 && (
          <div className="selected-attachments">
            {(attachments || [])
              .filter((att) => selectedAttachments.includes(att.id))
              .map((att) => (
                <span key={att.id} className="attachment-tag">
                  {att.file_name}
                  <button
                    className="remove-tag"
                    onClick={() => handleAttachmentRemove(att.id)}
                  >
                    ×
                  </button>
                </span>
              ))}
          </div>
        )}

        {/* 附件选择列表 */}
        {showAttachmentImageList && attachments && attachments.length > 0 && (
          <div className="attachment-select-list">
            {attachments.map((att) => {
              const isImage =
                att.file_type && att.file_type.startsWith('image/');
              const isPdf =
                att.file_type === 'application/pdf' ||
                att.file_name?.toLowerCase().endsWith('.pdf');
              const actualFileName = att.file_path
                ? att.file_path.split(/[/\\]/).pop()
                : att.file_name;
              const isRefImage = referenceImageIds.includes(att.id);
              const isSelected =
                isRefImage || selectedAttachments.includes(att.id);
              const fileIcon = isImage ? '🖼️' : isPdf ? '📕' : '📄';

              return (
                <div
                  key={att.id}
                  className={`attachment-select-item${isSelected ? ' selected' : ''}`}
                >
                  <div className="attachment-item-main">
                    <input
                      type="checkbox"
                      className="attachment-select-checkbox"
                      checked={isSelected}
                      onChange={() => handleAttachmentToggle(att)}
                      tabIndex={-1}
                    />
                    {isImage && isRefImage ? (
                      <img
                        src={`lemon://img/${encodeURIComponent(String(att.note_id || currentNoteId))}/${encodeURIComponent(actualFileName)}`}
                        alt={att.file_name}
                        className="attachment-select-thumb"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="attachment-select-icon">{fileIcon}</span>
                    )}
                    {renamingId === att.id ? (
                      <input
                        className="attachment-rename-input"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => confirmRename(att)}
                        onKeyDown={(e) => handleRenameKeyDown(e, att)}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span
                        className="attachment-select-name"
                        title={att.file_name}
                      >
                        {att.file_name}
                      </span>
                    )}
                    <span className="attachment-size">
                      {formatFileSize(att.file_size)}
                    </span>
                  </div>

                  <div className="attachment-item-actions">
                    {onPreviewAttachment && (
                      <button
                        className="btn-attachment-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPreviewAttachment(att);
                        }}
                        title="预览"
                      >
                        👁️
                      </button>
                    )}
                    {onDownloadAttachment && (
                      <button
                        className="btn-attachment-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownloadAttachment(att);
                        }}
                        title="下载"
                      >
                        ⬇️
                      </button>
                    )}
                    {onInsertAttachment && (
                      <button
                        className="btn-attachment-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInsertAttachment(att);
                        }}
                        title="插入到笔记"
                      >
                        📥
                      </button>
                    )}
                    {onRenameAttachment && (
                      <button
                        className="btn-attachment-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          startRename(att);
                        }}
                        title="重命名"
                      >
                        ✏️
                      </button>
                    )}
                    {onDeleteAttachment && (
                      <button
                        className="btn-attachment-action btn-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAttachment(att);
                        }}
                        title="删除"
                      >
                        🗑️
                      </button>
                    )}
                  </div>

                  {isRefImage && (
                    <span className="attachment-select-badge">参考图</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 参考图预览 */}
        {referenceImages.length > 0 && (
            <div className="reference-images-preview">
              {referenceImages.map((img, index) => (
                <div key={index} className="reference-image-item">
                  <img
                    src={img}
                    alt={`参考图 ${index + 1}`}
                    className="reference-image-thumb"
                  />
                  <button
                    className="reference-image-remove"
                    onClick={() => handleReferenceImageRemove(index)}
                    title="移除参考图"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

        {/* Textarea */}
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={
            selectedModel?.model_type === 'image'
              ? '描述你想生成的图片... (Enter 发送)'
              : '输入消息... (Enter 发送, Shift+Enter 换行)'
          }
          rows={3}
          disabled={isGenerating || models.length === 0}
        />

        {/* 底部操作栏 */}
        <div className="input-actions">
          {messages.length > 0 && (
            <button
              className="btn-secondary"
              onClick={handleInsertToNote}
              disabled={isGenerating}
            >
              插入对话到笔记
            </button>
          )}
          <button
            className="btn-primary"
            onClick={handleSend}
            disabled={
              isGenerating ||
              isLoadingAttachments ||
              models.length === 0 ||
              !inputText.trim()
            }
          >
            {isLoadingAttachments
              ? '读取附件中...'
              : isGenerating
                ? '发送中...'
                : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AIConversationCore;
