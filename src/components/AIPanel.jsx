import React, { useState, useEffect, useRef } from 'react';
import { aiModelService, apiKeyService } from '../services/dataService';
import AIDetachedDialog from './AIDetachedDialog';
import './AIPanel.css';

function AIPanel({
  isVisible,
  onClose,
  selectedText,
  requestId,
  modelsVersion,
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
  style,
}) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [useNoteContext, setUseNoteContext] = useState(false);
  const [pendingText, setPendingText] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [lastFailedText, setLastFailedText] = useState(null);
  const [isTruncated, setIsTruncated] = useState(false);
  const [referenceImages, setReferenceImages] = useState([]);
  const [referenceImageIds, setReferenceImageIds] = useState([]);
  const [showAttachmentImageList, setShowAttachmentImageList] = useState(false);
  const [showDetachedDialog, setShowDetachedDialog] = useState(false);
  const messagesEndRef = useRef(null);
  const selectedModelIdRef = useRef(null);
  const referenceImageInputRef = useRef(null);
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const modelSelectorRef = useRef(null);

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

  // 切换到非图片模型时清除参考图
  useEffect(() => {
    if (selectedModel?.model_type !== 'image') {
      setReferenceImages([]);
      setReferenceImageIds([]);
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
    if (isVisible) {
      loadModels();
    }
  }, [isVisible, modelsVersion]);

  useEffect(() => {
    // 如果有选中的文本且面板刚打开，标记为待处理
    // requestId 每次点击 AI 生成按钮都会递增，确保相同文本也能重新触发
    if (isVisible && selectedText && requestId > 0) {
      setMessages([]);
      setErrorMsg(null);
      setLastFailedText(null);
      setPendingText(selectedText);
    }
  }, [isVisible, selectedText, requestId]);

  // 当模型加载完成且有待处理的文本时，自动发送
  useEffect(() => {
    if (selectedModel && pendingText) {
      handleAutoGenerate(pendingText);
      setPendingText(null);
    }
  }, [selectedModel, pendingText]);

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

  const handleAutoGenerate = async (text) => {
    if (!text.trim()) return;

    setIsGenerating(true);
    setErrorMsg(null);
    setLastFailedText(null);
    setIsTruncated(false);

    try {
      // 获取 API Key
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);

      if (!apiKey) {
        setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
        setLastFailedText(text);
        setIsGenerating(false);
        return;
      }

      // 构建用户消息，若有选中附件则将内容嵌入消息并记录文件名
      let userMessage = { role: 'user', content: text.trim() };
      if (selectedAttachments.length > 0) {
        setIsLoadingAttachments(true);
        try {
          const selected = attachments.filter((a) =>
            selectedAttachments.includes(a.id)
          );
          const attachmentContents = await Promise.all(
            selected.map((att) => readAttachmentContent(att))
          );
          const attachmentContext = attachmentContents.join('\n\n');
          userMessage = {
            role: 'user',
            content: `=== 附件内容 ===\n${attachmentContext}\n\n${text.trim()}`,
            displayContent: text.trim(),
            attachmentNames: selected.map((a) => a.file_name),
          };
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

      // 添加用户消息到历史
      setMessages([userMessage]);

      // 构建系统提示（如果启用笔记上下文）
      let systemPrompt = '';
      if (useNoteContext && noteContent) {
        systemPrompt = `当前笔记内容：\n${noteContent}\n\n请基于以上笔记内容回答用户的问题。`;
      }

      // 调用 AI API（通过主进程）
      const result = await window.electronAPI.ai.generateText({
        provider: selectedModel.provider,
        model: selectedModel.model_identifier,
        apiKey: apiKey,
        apiEndpoint: selectedModel.api_endpoint,
        modelType: selectedModel.model_type,
        messages: [userMessage],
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
        setMessages([userMessage, assistantMessage]);
        // 检测内容是否被截断
        if (result.finishReason === 'length') {
          setIsTruncated(true);
        }
      } else {
        setErrorMsg(`生成失败: ${result.error}`);
        setLastFailedText(text);
        setMessages([userMessage]);
      }
    } catch (error) {
      console.error('Generation error:', error);
      setErrorMsg('生成失败，请检查网络连接和 API 配置');
      setLastFailedText(text);
      setMessages([]);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadModels = async () => {
    // 记住当前选中的模型 ID，然后重置 selectedModel 防止竞态
    selectedModelIdRef.current =
      selectedModel?.id || selectedModelIdRef.current;
    setSelectedModel(null);

    const allModels = await aiModelService.getAll();
    const enabledModels = allModels.filter((m) => m.is_enabled);
    setModels(enabledModels);

    if (enabledModels.length === 0) {
      return;
    }

    // 如果之前选中的模型仍然存在，保持选中；否则选默认模型
    const prevId = selectedModelIdRef.current;
    const stillExists = prevId && enabledModels.find((m) => m.id === prevId);
    const chosen =
      stillExists ||
      enabledModels.find((m) => m.is_default) ||
      enabledModels[0];
    setSelectedModel(chosen);
    selectedModelIdRef.current = chosen.id;
  };

  const handleRetry = () => {
    if (lastFailedText) {
      setErrorMsg(null);
      handleAutoGenerate(lastFailedText);
    }
  };

  const handleContinueGenerate = async () => {
    if (!selectedModel || messages.length === 0) return;

    // 在当前对话历史基础上追加"请继续"指令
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

      let systemPrompt = '';
      if (useNoteContext && noteContent) {
        systemPrompt = `当前笔记内容：\n${noteContent}\n\n请基于以上笔记内容回答用户的问题。`;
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

  const handleSend = async () => {
    if (!selectedModel) {
      setErrorMsg('请先选择一个 AI 模型');
      return;
    }

    if (!inputText.trim()) return;

    // 添加用户消息到历史
    const inputContent = inputText.trim();
    const prevMessages = messages; // 记录快照，用于失败回滚

    // 先显示用户消息（附件内容读取完成后会更新为完整版本）
    const cleanUserMessage = { role: 'user', content: inputContent };
    setMessages([...prevMessages, cleanUserMessage]);
    setInputText('');
    setIsGenerating(true);
    setErrorMsg(null);
    setIsTruncated(false);

    try {
      // 获取 API Key
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);

      if (!apiKey) {
        setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
        setIsGenerating(false);
        setMessages(prevMessages);
        return;
      }

      // 构建用户消息，若有选中附件则将内容嵌入消息并记录文件名
      let userMessage = cleanUserMessage;
      if (selectedAttachments.length > 0) {
        setIsLoadingAttachments(true);
        try {
          const selected = attachments.filter((a) =>
            selectedAttachments.includes(a.id)
          );
          const attachmentContents = await Promise.all(
            selected.map((att) => readAttachmentContent(att))
          );
          const attachmentContext = attachmentContents.join('\n\n');
          userMessage = {
            role: 'user',
            content: `=== 附件内容 ===\n${attachmentContext}\n\n${inputContent}`,
            displayContent: inputContent,
            attachmentNames: selected.map((a) => a.file_name),
          };
          // 用完整版本更新消息（附件名作为标签显示）
          setMessages([...prevMessages, userMessage]);
        } catch (error) {
          console.error('读取附件失败:', error);
          setErrorMsg('读取附件内容失败，请重试');
          setIsGenerating(false);
          setIsLoadingAttachments(false);
          setMessages(prevMessages);
          return;
        } finally {
          setIsLoadingAttachments(false);
        }
      }

      const newMessages = [...prevMessages, userMessage];

      // 构建系统提示（如果启用笔记上下文）
      let systemPrompt = '';
      if (useNoteContext && noteContent) {
        systemPrompt = `当前笔记内容：\n${noteContent}\n\n请基于以上笔记内容回答用户的问题。`;
      }

      // 调用 AI API（通过主进程）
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
        // 添加 AI 回复到历史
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
        setMessages(prevMessages);
      }
    } catch (error) {
      console.error('Generation error:', error);
      setErrorMsg('生成失败，请检查网络连接和 API 配置');
      setMessages(prevMessages);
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

  const handleClearChat = () => {
    if (window.confirm('确定要清空对话历史吗？')) {
      setMessages([]);
      setErrorMsg(null);
      setLastFailedText(null);
    }
  };

  const handleInsertToNote = () => {
    // 将整个对话历史转换为 HTML 插入到笔记
    const conversationHtml = messages
      .map((msg) => {
        const role = msg.role === 'user' ? '我' : 'AI';
        if (msg.type === 'image') {
          return `<p><strong>${role}：</strong></p><img src="${msg.content}" style="max-width:100%;" />`;
        }
        const escapedContent = (msg.displayContent ?? msg.content)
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
    // 将单条 AI 回复转换为 HTML 插入到笔记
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

  const handleSaveAsAttachment = (content, type) => {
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

  const handleDetach = () => {
    setShowDetachedDialog(true);
  };

  const handleDetachedClose = (updatedMessages, updatedReferenceImages) => {
    // 关闭脱离窗口时，同步对话内容和参考图
    if (updatedMessages && Array.isArray(updatedMessages)) {
      setMessages(updatedMessages);
    }
    if (updatedReferenceImages && Array.isArray(updatedReferenceImages)) {
      setReferenceImages(updatedReferenceImages);
    }
    setShowDetachedDialog(false);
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

  // 切换附件选中状态：图片模型+图片 → 参考图；其余 → 文本附件
  const handleSelectAttachmentImage = async (attachment) => {
    const isImage =
      attachment.file_type && attachment.file_type.startsWith('image/');
    const useAsReference = isImage && selectedModel?.model_type === 'image';

    if (useAsReference) {
      if (referenceImageIds.includes(attachment.id)) {
        // 取消选中：从参考图列表移除
        const idx = referenceImageIds.indexOf(attachment.id);
        setReferenceImages((prev) => prev.filter((_, i) => i !== idx));
        setReferenceImageIds((prev) =>
          prev.filter((id) => id !== attachment.id)
        );
      } else {
        // 选中：读取为 base64 加入参考图
        try {
          const result = await window.electronAPI.attachment.readFile({
            filePath: attachment.file_path,
            asBase64: true,
          });
          if (!result.success) throw new Error(result.error || '读取失败');
          setReferenceImages((prev) => [...prev, result.content]);
          setReferenceImageIds((prev) => [...prev, attachment.id]);
        } catch (error) {
          console.error('读取附件图片失败:', error);
          setErrorMsg('读取附件图片失败: ' + error.message);
        }
      }
    } else {
      // 非图片或非图片模型：切换文本附件
      setSelectedAttachments((prev) =>
        prev.includes(attachment.id)
          ? prev.filter((id) => id !== attachment.id)
          : [...prev, attachment.id]
      );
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

  if (!isVisible) return null;

  return (
    <>
      <div className="ai-panel" style={style}>
        <div className="ai-panel-header">
          <div className="header-left">
            <h3>AI 对话</h3>
            {/* 模型选择下拉框 */}
            <select
              className="model-select-compact"
              value={selectedModel?.id || ''}
              onChange={(e) => {
                const m = models.find((m) => m.id === parseInt(e.target.value));
                setSelectedModel(m);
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
            <button
              className="btn-icon"
              onClick={handleDetach}
              title="脱离主界面"
            >
              ⛶
            </button>
            <button
              className="btn-icon"
              onClick={handleClearChat}
              title="清空对话"
            >
              🗑️
            </button>
            <button className="btn-close" onClick={onClose} title="关闭">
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
                <div className="no-models">请先在设置中添加 AI 模型</div>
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

        <div className="ai-panel-content">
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
                  <div className="message-content">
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
                          handleSaveAsAttachment(msg.content, msg.type)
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
                  {lastFailedText && (
                    <button className="btn-retry" onClick={handleRetry}>
                      🔄 重试
                    </button>
                  )}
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
            {/* 工具栏 */}
            <div className="input-toolbar">
              {/* 图片模型：上传参考图 */}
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
                    className="btn-reference-image"
                    onClick={() => referenceImageInputRef.current?.click()}
                    title="上传参考图（可选）"
                  >
                    🖼 上传参考图
                  </button>
                </>
              )}

              {/* 统一附件按钮 */}
              {currentNoteId && attachments && attachments.length > 0 && (
                <button
                  className={`btn-toggle-attachments${showAttachmentImageList ? ' active' : ''}`}
                  onClick={() =>
                    setShowAttachmentImageList(!showAttachmentImageList)
                  }
                >
                  📎 附件 ({attachments.length})
                  {selectedAttachments.length + referenceImageIds.length > 0 &&
                    ` · 已选 ${selectedAttachments.length + referenceImageIds.length}`}
                  <span className="toggle-icon">
                    {showAttachmentImageList ? '▼' : '▶'}
                  </span>
                </button>
              )}
            </div>

            {/* 已选附件标签 */}
            {selectedAttachments.length > 0 && (
              <div className="selected-attachments">
                {attachments
                  .filter((att) => selectedAttachments.includes(att.id))
                  .map((att) => (
                    <span key={att.id} className="attachment-tag">
                      {att.file_name}
                      <button
                        className="remove-tag"
                        onClick={() => handleRemoveAttachment(att.id)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
              </div>
            )}

            {/* 附件选择弹层 */}
            {showAttachmentImageList &&
              attachments &&
              attachments.length > 0 && (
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
                        onClick={() => handleSelectAttachmentImage(att)}
                        role="checkbox"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectAttachmentImage(att);
                          }
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          readOnly
                          className="attachment-select-checkbox"
                          tabIndex={-1}
                        />
                        {isImage &&
                        isRefImage &&
                        selectedModel?.model_type === 'image' ? (
                          <img
                            src={`lemon://img/${encodeURIComponent(String(att.note_id || currentNoteId))}/${encodeURIComponent(actualFileName)}`}
                            alt={att.file_name}
                            className="attachment-select-thumb"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        ) : (
                          <span className="attachment-select-icon">
                            {fileIcon}
                          </span>
                        )}
                        <span
                          className="attachment-select-name"
                          title={att.file_name}
                        >
                          {att.file_name}
                        </span>
                        {isRefImage && (
                          <span className="attachment-select-badge">
                            参考图
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

            {/* 参考图预览 — 仅图片模型 */}
            {selectedModel?.model_type === 'image' &&
              referenceImages.length > 0 && (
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
                        onClick={() => {
                          setReferenceImages((prev) =>
                            prev.filter((_, i) => i !== index)
                          );
                          setReferenceImageIds((prev) =>
                            prev.filter((_, i) => i !== index)
                          );
                        }}
                        title="移除参考图"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
      </div>

      <AIDetachedDialog
        isOpen={showDetachedDialog}
        onClose={handleDetachedClose}
        initialMessages={messages}
        initialModel={selectedModel}
        initialReferenceImages={referenceImages}
        noteContent={noteContent}
        onInsert={onInsert}
        onSaveAsAttachment={onSaveAsAttachment}
        currentNoteId={currentNoteId}
        attachments={attachments}
        onAddAttachment={onAddAttachment}
        onDeleteAttachment={onDeleteAttachment}
        onPreviewAttachment={onPreviewAttachment}
        onDownloadAttachment={onDownloadAttachment}
        onRenameAttachment={onRenameAttachment}
        onInsertAttachment={onInsertAttachment}
      />
    </>
  );
}

export default AIPanel;
