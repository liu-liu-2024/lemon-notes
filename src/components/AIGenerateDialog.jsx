import React, { useState, useEffect, useRef } from 'react';
import { aiModelService, apiKeyService } from '../services/dataService';
import './AIGenerateDialog.css';

function AIGenerateDialog({
  isOpen,
  onClose,
  selectedText,
  onGenerate,
  noteContent,
}) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [useNoteContext, setUseNoteContext] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      loadModels();
      // 如果有选中的文本，作为第一条用户消息
      if (selectedText) {
        setMessages([{ role: 'user', content: selectedText }]);
      } else {
        setMessages([]);
      }
    }
  }, [isOpen, selectedText]);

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

    // 选择默认模型
    const defaultModel =
      enabledModels.find((m) => m.is_default) || enabledModels[0];
    setSelectedModel(defaultModel);
  };

  const handleSend = async () => {
    if (!selectedModel) {
      window.alert('请先选择一个 AI 模型');
      return;
    }

    if (!inputText.trim()) {
      window.alert('请输入消息');
      return;
    }

    // 添加用户消息到历史
    const userMessage = { role: 'user', content: inputText.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputText('');
    setIsGenerating(true);

    try {
      // 获取 API Key
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);

      if (!apiKey) {
        window.alert(`请先配置 ${selectedModel.provider} 的 API Key`);
        setIsGenerating(false);
        return;
      }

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
        messages: newMessages,
        systemPrompt: systemPrompt,
      });

      if (result.success) {
        // 添加 AI 回复到历史
        const assistantMessage = { role: 'assistant', content: result.content };
        setMessages([...newMessages, assistantMessage]);
      } else {
        window.alert(`生成失败: ${result.error}`);
        // 移除失败的用户消息
        setMessages(messages);
      }
    } catch (error) {
      console.error('Generation error:', error);
      window.alert('生成失败，请检查网络连接和 API 配置');
      // 移除失败的用户消息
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

  const handleClearChat = () => {
    if (window.confirm('确定要清空对话历史吗？')) {
      setMessages([]);
    }
  };

  const handleInsertToNote = () => {
    // 将整个对话历史插入到笔记
    const conversationText = messages
      .map((msg) => `**${msg.role === 'user' ? '我' : 'AI'}**: ${msg.content}`)
      .join('\n\n');

    onGenerate({
      type: 'text',
      content: conversationText,
      model: selectedModel.name,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content ai-chat-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>AI 对话</h2>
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
            <button className="btn-close" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="modal-body">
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
              {models.length === 0 && (
                <option value="">请先添加 AI 模型</option>
              )}
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider})
                  {model.model_type === 'image' ? ' [图片]' : ''}
                </option>
              ))}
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
                <div className="message-content">{msg.content}</div>
              </div>
            ))}
            {isGenerating && (
              <div className="message assistant">
                <div className="message-role">AI</div>
                <div className="message-content typing">正在思考...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-area">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="输入消息... (Enter 发送, Shift+Enter 换行)"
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

export default AIGenerateDialog;
