import React, { useState, useEffect, useRef } from 'react';
import { aiModelService, apiKeyService } from '../services/dataService';
import './AIDetachedDialog.css';

function AIDetachedDialog({
  isOpen,
  onClose,
  initialMessages,
  initialModel,
  noteContent,
  onInsert,
  onSaveAsAttachment,
  currentNoteId,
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
  const [referenceImage, setReferenceImage] = useState(null);
  const messagesEndRef = useRef(null);
  const referenceImageInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      loadModels();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedModel?.model_type !== 'image') {
      setReferenceImage(null);
    }
  }, [selectedModel?.model_type]);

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
          selectedModel.model_type === 'image' ? referenceImage : null,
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
          selectedModel.model_type === 'image' ? referenceImage : null,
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

  if (!isOpen) return null;

  return (
    <div className="ai-detached-overlay" onClick={onClose}>
      <div
        className="ai-detached-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ai-detached-header">
          <h2>AI 对话 - 独立窗口</h2>
          <div className="header-actions">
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
            <button className="btn-close" onClick={onClose} title="关闭">
              ✕
            </button>
          </div>
        </div>

        <div className="ai-detached-content">
          <div className="form-group model-selector">
            <label>AI 模型</label>
            <select
              value={selectedModel?.id || ''}
              onChange={(e) => {
                const model = models.find(
                  (m) => m.id === parseInt(e.target.value)
                );
                setSelectedModel(model);
              }}
              disabled={isGenerating}
            >
              {models.length === 0 ? (
                <option value="">请先在设置中添加 AI 模型</option>
              ) : (
                models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name} ({model.provider})
                    {model.model_type === 'image' ? ' [图片]' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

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
            {selectedModel?.model_type === 'image' && (
              <div className="reference-image-row">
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
                    reader.onload = (ev) => setReferenceImage(ev.target.result);
                    reader.readAsDataURL(file);
                  }}
                />
                {referenceImage ? (
                  <div className="reference-image-preview">
                    <img
                      src={referenceImage}
                      alt="参考图"
                      className="reference-image-thumb"
                    />
                    <button
                      className="reference-image-remove"
                      onClick={() => setReferenceImage(null)}
                      title="移除参考图"
                    >
                      ×
                    </button>
                    <span className="reference-image-label">参考图已设置</span>
                  </div>
                ) : (
                  <button
                    className="btn-reference-image"
                    onClick={() => referenceImageInputRef.current?.click()}
                    title="上传参考图（可选）"
                  >
                    🖼 上传参考图
                  </button>
                )}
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
              rows={4}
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
                  isGenerating || models.length === 0 || !inputText.trim()
                }
              >
                {isGenerating ? '发送中...' : '发送'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AIDetachedDialog;
