import React, { useState, useEffect, useRef } from 'react';
import { Rnd } from 'react-rnd';
import { aiModelService, apiKeyService } from '../services/dataService';
import './AIDetachedDialog.css';

function AIDetachedDialog({
  isOpen,
  onClose,
  initialMessages,
  initialModel,
  initialReferenceImages,
  noteContent,
  onInsert,
  onSaveAsAttachment,
  currentNoteId,
  attachments,
  onAddAttachment,
  onDeleteAttachment,
  onPreviewAttachment,
  onDownloadAttachment,
  onRenameAttachment,
  onInsertAttachment,
}) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(initialModel);
  const [messages, setMessages] = useState(initialMessages || []);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [useNoteContext, setUseNoteContext] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [lastFailedText, setLastFailedText] = useState(null);
  const [isTruncated, setIsTruncated] = useState(false);
  const [referenceImages, setReferenceImages] = useState([]);
  const [showAttachmentImageList, setShowAttachmentImageList] = useState(false);
  const messagesEndRef = useRef(null);
  const referenceImageInputRef = useRef(null);
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [showAttachmentList, setShowAttachmentList] = useState(false);
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const modelSelectorRef = useRef(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  // 点击外部关闭模型选择器
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        modelSelectorRef.current &&
        !modelSelectorRef.current.contains(event.target)
      ) {
        setShowModelSelector(false);
      }
    };

    if (showModelSelector) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showModelSelector]);

  // ESC 键关闭窗口
  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === 'Escape' && isOpen) {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscKey);
      return () => {
        document.removeEventListener('keydown', handleEscKey);
      };
    }
  }, [isOpen]);

  // 当 isOpen 变为 true 时，同步 initialMessages 和 initialReferenceImages
  useEffect(() => {
    if (isOpen) {
      if (initialMessages) {
        setMessages(initialMessages);
      }
      if (initialReferenceImages && Array.isArray(initialReferenceImages)) {
        setReferenceImages(initialReferenceImages);
      }
    }
  }, [isOpen, initialMessages, initialReferenceImages]);

  useEffect(() => {
    if (isOpen) {
      loadModels();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedModel?.model_type !== 'image') {
      setReferenceImages([]);
    }
  }, [selectedModel?.model_type]);

  // 切换笔记时清空选中的附件
  useEffect(() => {
    setSelectedAttachments([]);
    // 切换笔记时清空附件图片列表显示状态
    setShowAttachmentImageList(false);
    // 切换笔记时清空参考图
    setReferenceImages([]);
  }, [currentNoteId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadModels = async () => {
    const allModels = await aiModelService.getAll();
    const enabledModels = allModels.filter((m) => m.is_enabled);
    setModels(enabledModels);

    if (enabledModels.length === 0) return;

    if (!selectedModel) {
      const defaultModel =
        enabledModels.find((m) => m.is_default) || enabledModels[0];
      setSelectedModel(defaultModel);
    }
  };

  // 辅助函数：读取附件内容
  const readAttachmentContent = async (attachment) => {
    const isImage =
      attachment.file_type && attachment.file_type.startsWith('image');
    const isPdf =
      attachment.file_type === 'application/pdf' ||
      (attachment.file_name &&
        attachment.file_name.toLowerCase().endsWith('.pdf'));

    if (isPdf) {
      // PDF: 提取文本
      const pdfResult = await window.electronAPI.attachment.extractPdfText({
        filePath: attachment.file_path,
      });

      if (pdfResult.success && pdfResult.pages) {
        let content = pdfResult.pages
          .map((p) => `[第${p.page}页]\n${p.text}`)
          .join('\n\n');
        // 限制内容大小
        if (content.length > 50000) {
          content =
            content.substring(0, 50000) +
            `\n...(内容已截断，共 ${pdfResult.total_pages} 页)`;
        }
        return `--- PDF 文件: ${attachment.file_name} (共 ${pdfResult.total_pages} 页) ---\n${content}`;
      } else {
        return `--- PDF 文件: ${attachment.file_name} ---\n(PDF 文本提取失败: ${pdfResult.error || '未知错误'})`;
      }
    } else if (isImage) {
      // 图片：返回文件名提示
      return `[图片文件: ${attachment.file_name}]（图片内容无法以文本分析，请使用支持多模态的模型）`;
    } else {
      // 文本文件：直接读取
      const readResult = await window.electronAPI.attachment.readFile({
        filePath: attachment.file_path,
        asBase64: false,
      });

      if (readResult.success) {
        let content = readResult.content;
        // 限制内容大小
        if (content.length > 50000) {
          content =
            content.substring(0, 50000) +
            `\n...(内容已截断，原始长度 ${readResult.content.length} 字符)`;
        }
        return `--- 文件: ${attachment.file_name} ---\n${content}`;
      } else {
        return `--- 文件: ${attachment.file_name} ---\n(读取失败: ${readResult.error})`;
      }
    }
  };

  const handleSend = async () => {
    if (!selectedModel) {
      setErrorMsg('请先选择一个 AI 模型');
      return;
    }

    if (!inputText.trim()) return;

    const userMessage = { role: 'user', content: inputText.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputText('');
    setIsGenerating(true);
    setErrorMsg(null);
    setIsTruncated(false);

    try {
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);

      if (!apiKey) {
        setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
        setIsGenerating(false);
        return;
      }

      // 读取选中附件的内容
      let attachmentContext = '';
      if (selectedAttachments.length > 0) {
        setIsLoadingAttachments(true);
        try {
          const selected = attachments.filter((a) =>
            selectedAttachments.includes(a.id)
          );
          const attachmentContents = await Promise.all(
            selected.map((att) => readAttachmentContent(att))
          );
          attachmentContext =
            '\n\n=== 附件内容 ===\n' + attachmentContents.join('\n\n');
        } catch (error) {
          console.error('读取附件失败:', error);
          setErrorMsg('读取附件内容失败，请重试');
          setIsGenerating(false);
          setIsLoadingAttachments(false);
          return;
        } finally {
          setIsLoadingAttachments(false);
        }
      }

      let systemPrompt = '';
      if (useNoteContext && noteContent) {
        systemPrompt = `当前笔记内容：\n${noteContent}\n\n请基于以上笔记内容回答用户的问题。`;
      }
      // 添加附件内容到系统提示
      if (attachmentContext) {
        systemPrompt += attachmentContext;
      }

      const result = await window.electronAPI.ai.generateText({
        provider: selectedModel.provider,
        model: selectedModel.model_identifier,
        apiKey: apiKey,
        apiEndpoint: selectedModel.api_endpoint,
        modelType: selectedModel.model_type,
        messages: newMessages,
        systemPrompt: systemPrompt,
        referenceImage:
          selectedModel.model_type === 'image' && referenceImages.length > 0
            ? referenceImages[0]
            : undefined,
        referenceImages:
          selectedModel.model_type === 'image' && referenceImages.length > 1
            ? referenceImages
            : undefined,
      });

      if (result.success) {
        const assistantMessage = {
          role: 'assistant',
          content: result.content,
          type: result.type === 'image' ? 'image' : 'text',
        };
        setMessages([...newMessages, assistantMessage]);
        if (result.finishReason === 'length') {
          setIsTruncated(true);
        }
      } else {
        setErrorMsg(`生成失败: ${result.error}`);
        setMessages(messages);
      }
    } catch (error) {
      console.error('Generation error:', error);
      setErrorMsg('生成失败，请检查网络连接和 API 配置');
      setMessages(messages);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleContinueGenerate = async () => {
    if (!selectedModel || messages.length === 0) return;

    const continueMessage = { role: 'user', content: '请继续' };
    const newMessages = [...messages, continueMessage];
    setMessages(newMessages);
    setIsGenerating(true);
    setIsTruncated(false);
    setErrorMsg(null);

    try {
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);
      if (!apiKey) {
        setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
        setIsGenerating(false);
        return;
      }

      // 读取选中附件的内容
      let attachmentContext = '';
      if (selectedAttachments.length > 0) {
        setIsLoadingAttachments(true);
        try {
          const selected = attachments.filter((a) =>
            selectedAttachments.includes(a.id)
          );
          const attachmentContents = await Promise.all(
            selected.map((att) => readAttachmentContent(att))
          );
          attachmentContext =
            '\n\n=== 附件内容 ===\n' + attachmentContents.join('\n\n');
        } catch (error) {
          console.error('读取附件失败:', error);
          setErrorMsg('读取附件内容失败，请重试');
          setIsGenerating(false);
          setIsLoadingAttachments(false);
          return;
        } finally {
          setIsLoadingAttachments(false);
        }
      }

      let systemPrompt = '';
      if (useNoteContext && noteContent) {
        systemPrompt = `当前笔记内容：\n${noteContent}\n\n请基于以上笔记内容回答用户的问题。`;
      }
      // 添加附件内容到系统提示
      if (attachmentContext) {
        systemPrompt += attachmentContext;
      }

      const result = await window.electronAPI.ai.generateText({
        provider: selectedModel.provider,
        model: selectedModel.model_identifier,
        apiKey: apiKey,
        apiEndpoint: selectedModel.api_endpoint,
        modelType: selectedModel.model_type,
        messages: newMessages,
        systemPrompt: systemPrompt,
        referenceImage:
          selectedModel.model_type === 'image' && referenceImages.length > 0
            ? referenceImages[0]
            : undefined,
        referenceImages:
          selectedModel.model_type === 'image' && referenceImages.length > 1
            ? referenceImages
            : undefined,
      });

      if (result.success) {
        const assistantMessage = {
          role: 'assistant',
          content: result.content,
          type: result.type === 'image' ? 'image' : 'text',
        };
        setMessages([...newMessages, assistantMessage]);
        if (result.finishReason === 'length') {
          setIsTruncated(true);
        }
      } else {
        setErrorMsg(`生成失败: ${result.error}`);
        setMessages(messages);
      }
    } catch (error) {
      console.error('Continue generation error:', error);
      setErrorMsg('继续生成失败，请检查网络连接');
      setMessages(messages);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm('确定要清空对话历史吗？')) {
      setMessages([]);
      setErrorMsg(null);
      setLastFailedText(null);
    }
  };

  const handleInsertToNote = () => {
    const conversationHtml = messages
      .map((msg) => {
        const role = msg.role === 'user' ? '我' : 'AI';
        if (msg.type === 'image') {
          return `<p><strong>${role}：</strong></p><img src="${msg.content}" style="max-width:100%;" />`;
        }
        const escapedContent = msg.content
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n/g, '<br>');
        return `<p><strong>${role}：</strong>${escapedContent}</p>`;
      })
      .join('');

    if (onInsert) {
      onInsert(conversationHtml);
    }
  };

  const handleInsertSingleMessage = (content, type) => {
    if (type === 'image') {
      if (onInsert) {
        onInsert(`<img src="${content}" style="max-width:100%;" />`);
      }
      return;
    }
    const escapedContent = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');
    const html = `<p>${escapedContent}</p>`;

    if (onInsert) {
      onInsert(html);
    }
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

  const handleToggleAttachment = (attachmentId) => {
    setSelectedAttachments((prev) => {
      if (prev.includes(attachmentId)) {
        return prev.filter((id) => id !== attachmentId);
      } else {
        return [...prev, attachmentId];
      }
    });
  };

  const handleRemoveAttachment = (attachmentId) => {
    setSelectedAttachments((prev) => prev.filter((id) => id !== attachmentId));
  };

  // 附件管理功能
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

  // 切换附件图片列表显示
  const handleSelectFromAttachments = () => {
    setShowAttachmentImageList(!showAttachmentImageList);
  };

  // 选择附件图片作为参考图
  const handleSelectAttachmentImage = async (attachment) => {
    try {
      // 读取附件文件
      const result = await window.electronAPI.attachment.readFile({
        filePath: attachment.file_path,
        asBase64: true, // 图片需要 base64 格式
      });

      if (!result.success) {
        throw new Error(result.error || '读取失败');
      }

      // 添加到参考图列表
      setReferenceImages((prev) => [...prev, result.content]);
      setShowAttachmentImageList(false);
    } catch (error) {
      console.error('读取附件图片失败:', error);
      setErrorMsg('读取附件图片失败: ' + error.message);
    }
  };

  // 删除附件图片
  const handleDeleteAttachmentImage = async (e, attachment) => {
    e.stopPropagation(); // 阻止事件冒泡，避免触发选择

    if (!window.confirm(`确定要删除附件 "${attachment.file_name}" 吗？`)) {
      return;
    }

    try {
      if (onDeleteAttachment) {
        await onDeleteAttachment(attachment.id, attachment.file_path);
      }
    } catch (error) {
      console.error('删除附件失败:', error);
      setErrorMsg('删除附件失败: ' + error.message);
    }
  };

  const handleClose = () => {
    // 关闭时将当前的 messages 和 referenceImages 传递回父组件
    if (onClose) {
      onClose(messages, referenceImages);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="ai-detached-overlay">
      <Rnd
        default={{
          x: window.innerWidth * 0.05,
          y: window.innerHeight * 0.075,
          width: Math.min(1400, window.innerWidth * 0.9),
          height: window.innerHeight * 0.85,
        }}
        minWidth={600}
        minHeight={400}
        bounds="parent"
        dragHandleClassName="ai-detached-header"
        className="ai-detached-rnd"
        enableResizing={{
          top: false,
          right: true,
          bottom: true,
          left: true,
          topRight: false,
          bottomRight: true,
          bottomLeft: true,
          topLeft: false,
        }}
      >
        <div
          className="ai-detached-dialog"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="ai-detached-header">
            <div className="header-left">
              <h2>AI 对话 - 独立窗口 <span className="hint-text">(ESC 关闭)</span></h2>
              {/* 模型选择下拉框 */}
              <select
                className="model-select-compact"
                value={selectedModel?.id || ''}
                onChange={(e) => {
                  const m = models.find((m) => m.id === parseInt(e.target.value));
                  setSelectedModel(m);
                }}
                disabled={isGenerating}
                title={selectedModel ? `${selectedModel.name} (${selectedModel.provider})` : '选择模型'}
              >
                {models.length === 0 ? (
                  <option value="">请先添加模型</option>
                ) : (
                  models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}{m.model_type === 'image' ? ' 🖼' : ''}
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
                  selectedModel
                    ? `当前模型: ${selectedModel.name}`
                    : '选择AI模型'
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
              <button
                className="btn-icon"
                onClick={handleClearChat}
                title="清空对话"
              >
                🗑️
              </button>
              <button className="btn-close" onClick={handleClose} title="关闭">
                ✕
              </button>
            </div>
          </div>

          {/* 模型选择菜单 */}
          {showModelSelector && (
            <div className="model-selector-dropdown" ref={modelSelectorRef}>
              <div className="model-selector-header">选择 AI 模型</div>
              <div className="model-list">
                {models.length === 0 ? (
                  <div className="no-models">请先添加模型</div>
                ) : (
                  models.map((model) => (
                    <div
                      key={model.id}
                      className={`model-item ${selectedModel?.id === model.id ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedModel(model);
                        setShowModelSelector(false);
                      }}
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

          <div className="ai-detached-content">
            <div className="chat-messages">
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
                    <div className="message-content">{msg.content}</div>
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
                    <button
                      className="btn-retry"
                      onClick={handleContinueGenerate}
                    >
                      ▶ 继续生成
                    </button>
                  </div>
                </div>
              )}
              {errorMsg && !isGenerating && (
                <div className="message error">
                  <div className="message-content">{errorMsg}</div>
                  <div className="error-actions">
                    <button
                      className="btn-dismiss"
                      onClick={() => setErrorMsg(null)}
                    >
                      关闭
                    </button>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-area">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  selectedModel?.model_type === 'image'
                    ? '描述你想生成的图片... (Enter 发送)'
                    : '输入消息... (Enter 发送, Shift+Enter 换行)'
                }
                rows={4}
                disabled={isGenerating || models.length === 0}
              />
              {/* 紧凑控制栏：附件 + 参考图按钮 + 操作按钮 */}
              <div className="compact-controls-row">
                {/* 附件选择按钮 */}
                {currentNoteId && attachments && attachments.length > 0 && (
                  <button
                    className="btn-compact btn-attachments"
                    onClick={() => setShowAttachmentList(!showAttachmentList)}
                    title={`附件 (${attachments.length}个)${selectedAttachments.length > 0 ? ` - 已选${selectedAttachments.length}个` : ''}`}
                  >
                    📎 附件
                    {selectedAttachments.length > 0 &&
                      ` (${selectedAttachments.length})`}
                  </button>
                )}

                {/* 参考图按钮 — 仅图片模型显示 */}
                {selectedModel?.model_type === 'image' && (
                  <>
                    <input
                      ref={referenceImageInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const reader = new window.FileReader();
                        reader.onload = (ev) =>
                          setReferenceImages((prev) => [
                            ...prev,
                            ev.target.result,
                          ]);
                        reader.readAsDataURL(file);
                      }}
                    />

                    <button
                      className="btn-compact btn-reference"
                      onClick={() => referenceImageInputRef.current?.click()}
                      title="上传参考图"
                    >
                      🖼 上传
                    </button>
                    <button
                      className="btn-compact btn-select"
                      onClick={handleSelectFromAttachments}
                      disabled={
                        !currentNoteId ||
                        !attachments ||
                        attachments.filter(
                          (att) =>
                            att.file_type && att.file_type.startsWith('image/')
                        ).length === 0
                      }
                      title="从附件选择"
                    >
                      📎 选择
                    </button>
                  </>
                )}

                {/* 操作按钮 */}
                <div className="compact-actions">
                  {messages.length > 0 && (
                    <button
                      className="btn-compact btn-secondary"
                      onClick={handleInsertToNote}
                      disabled={isGenerating}
                      title="插入对话到笔记"
                    >
                      插入
                    </button>
                  )}
                  <button
                    className="btn-compact btn-primary"
                    onClick={handleSend}
                    disabled={
                      isGenerating ||
                      isLoadingAttachments ||
                      models.length === 0 ||
                      !inputText.trim()
                    }
                  >
                    {isLoadingAttachments
                      ? '读取中'
                      : isGenerating
                        ? '发送中'
                        : '发送'}
                  </button>
                </div>
              </div>

              {/* 附件列表弹出层 */}
              {currentNoteId &&
                attachments &&
                attachments.length > 0 &&
                showAttachmentList && (
                  <div className="compact-attachment-list">
                    {attachments.map((att) => (
                      <div
                        key={att.id}
                        className={`compact-attachment-item ${
                          selectedAttachments.includes(att.id) ? 'selected' : ''
                        }`}
                      >
                        <div className="attachment-item-main">
                          <input
                            type="checkbox"
                            checked={selectedAttachments.includes(att.id)}
                            onChange={() => handleToggleAttachment(att.id)}
                          />
                          <span className="attachment-icon">
                            {getFileIcon(att.file_type)}
                          </span>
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
                              className="attachment-name"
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
                        </div>
                      </div>
                    ))}
                  </div>
                )}
            </div>

            {/* 参考图和附件图片列表 */}
            {selectedModel?.model_type === 'image' && (
              <>
                {/* 附件图片列表 */}
                {showAttachmentImageList && (
                  <div className="attachment-image-list">
                    {(() => {
                      const imageAttachments = attachments.filter(
                        (att) =>
                          att.file_type && att.file_type.startsWith('image/')
                      );

                      if (imageAttachments.length === 0) {
                        return (
                          <div className="no-image-attachments">
                            当前笔记没有图片附件
                          </div>
                        );
                      }

                      return imageAttachments.map((att) => {
                        // 从 file_path 中提取实际的文件名
                        const actualFileName = att.file_path
                          ? att.file_path.split(/[/\\]/).pop()
                          : att.file_name;

                        return (
                          <div
                            key={att.id}
                            className="attachment-image-item"
                            onClick={() => handleSelectAttachmentImage(att)}
                            role="button"
                            tabIndex={0}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleSelectAttachmentImage(att);
                              }
                            }}
                          >
                            <button
                              className="attachment-image-delete"
                              onClick={(e) =>
                                handleDeleteAttachmentImage(e, att)
                              }
                              title="删除附件"
                              aria-label="删除附件"
                            >
                              ×
                            </button>
                            <img
                              src={`lemon://img/${encodeURIComponent(String(att.note_id || currentNoteId))}/${encodeURIComponent(actualFileName)}`}
                              alt={att.file_name}
                              className="attachment-image-thumb"
                              onError={(e) => {
                                console.error('图片加载失败:', att);
                                e.target.style.display = 'none';
                              }}
                            />
                            <span className="attachment-image-name">
                              {att.file_name}
                            </span>
                          </div>
                        );
                      });
                    })()}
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
                          onClick={() =>
                            setReferenceImages((prev) =>
                              prev.filter((_, i) => i !== index)
                            )
                          }
                          title="移除参考图"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </Rnd>
    </div>
  );
}

export default AIDetachedDialog;
