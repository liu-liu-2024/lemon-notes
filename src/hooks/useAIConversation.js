import { useState, useEffect, useRef, useCallback } from 'react';
import { aiModelService, apiKeyService, aiConversationService } from '../services/dataService';

/**
 * 共享 AI 对话逻辑 Hook
 *
 * @param {object} options
 * @param {string}   options.noteContent           - 当前笔记内容（可选，用于上下文）
 * @param {number}   options.currentNoteId         - 当前笔记 ID，变化时清空附件选择
 * @param {number}   [options.modelsVersion]        - 模型版本号，变化时重新加载模型
 * @param {string}   [options.selectedText]         - 触发自动生成的选中文本
 * @param {number}   [options.requestId]            - 自动生成请求 ID（每次点击递增）
 * @param {boolean}  [options.isVisible]            - 面板是否可见
 * @param {Array}    [options.attachments]          - 附件列表
 * @param {Array}    [options.initialMessages]      - 初始消息（DetachedDialog 用）
 * @param {object}   [options.initialModel]         - 初始模型（DetachedDialog 用）
 * @param {Array}    [options.initialReferenceImages] - 初始参考图（DetachedDialog 用）
 */
export function useAIConversation({
  noteContent,
  currentNoteId,
  modelsVersion,
  selectedText,
  requestId,
  isVisible,
  attachments,
  initialMessages,
  initialModel,
  initialReferenceImages,
} = {}) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(initialModel || null);
  const [messages, setMessages] = useState(initialMessages || []);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [useNoteContext, setUseNoteContext] = useState(false);
  const [pendingText, setPendingText] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [lastFailedText, setLastFailedText] = useState(null);
  const [isTruncated, setIsTruncated] = useState(false);
  const [referenceImages, setReferenceImages] = useState(
    initialReferenceImages || []
  );
  const [referenceImageIds, setReferenceImageIds] = useState([]);
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const [showAttachmentImageList, setShowAttachmentImageList] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);

  const messagesEndRef = useRef(null);
  const selectedModelIdRef = useRef(initialModel?.id || null);
  const modelsRef = useRef([]);
  const referenceImageInputRef = useRef(null);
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

  // 切换笔记时：恢复该笔记的对话历史和上次使用的模型
  useEffect(() => {
    if (!currentNoteId) return;

    const restore = async () => {
      const saved = await aiConversationService.load(currentNoteId);

      setMessages(saved?.messages || []);
      setErrorMsg(null);
      setLastFailedText(null);
      setIsTruncated(false);
      setSelectedAttachments([]);
      setShowAttachmentImageList(false);
      setReferenceImages([]);
      setReferenceImageIds([]);

      if (saved?.modelId) {
        // 更新 ref，loadModels 竞态时也能使用正确的模型 ID
        selectedModelIdRef.current = saved.modelId;
        // 若模型列表已加载，直接切换；否则 loadModels 会通过 ref 选中
        if (modelsRef.current.length > 0) {
          const model = modelsRef.current.find((m) => m.id === saved.modelId);
          if (model) setSelectedModel(model);
        }
      }
    };

    restore();
  }, [currentNoteId]);

  // isVisible 或 modelsVersion 变化时重新加载模型
  useEffect(() => {
    if (isVisible !== undefined) {
      if (isVisible) loadModels();
    } else {
      // DetachedDialog 模式：直接加载（由调用方控制 effect 触发）
      loadModels();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, modelsVersion]);

  // 选中文本变化时设置待处理文本（AIPanel 自动生成模式）
  useEffect(() => {
    if (isVisible && selectedText && requestId > 0) {
      setMessages([]);
      setErrorMsg(null);
      setLastFailedText(null);
      setPendingText(selectedText);
    }
  }, [isVisible, selectedText, requestId]);

  // 模型加载完成且有待处理文本时，自动发送
  useEffect(() => {
    if (selectedModel && pendingText) {
      handleAutoGenerate(pendingText);
      setPendingText(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedModel, pendingText]);

  // 消息变化时滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── 模型加载 ──────────────────────────────────────────────
  const loadModels = async () => {
    // 记住当前选中的模型 ID，防止竞态
    selectedModelIdRef.current =
      selectedModel?.id || selectedModelIdRef.current;
    setSelectedModel(null);

    const allModels = await aiModelService.getAll();
    const enabledModels = allModels.filter((m) => m.is_enabled);
    setModels(enabledModels);
    modelsRef.current = enabledModels;

    if (enabledModels.length === 0) return;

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

  // ── 附件内容读取 ───────────────────────────────────────────
  const readAttachmentContent = async (attachment) => {
    const isImage =
      attachment.file_type && attachment.file_type.startsWith('image');
    const isPdf =
      attachment.file_type === 'application/pdf' ||
      (attachment.file_name &&
        attachment.file_name.toLowerCase().endsWith('.pdf'));

    if (isPdf) {
      const pdfResult = await window.electronAPI.attachment.extractPdfText({
        filePath: attachment.file_path,
      });

      if (pdfResult.success && pdfResult.pages) {
        let content = pdfResult.pages
          .map((p) => `[第${p.page}页]\n${p.text}`)
          .join('\n\n');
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
      return `[图片文件: ${attachment.file_name}]（图片内容无法以文本分析，请使用支持多模态的模型）`;
    } else {
      const readResult = await window.electronAPI.attachment.readFile({
        filePath: attachment.file_path,
        asBase64: false,
      });

      if (readResult.success) {
        let content = readResult.content;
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

  // ── 构建 AI 请求参数 ────────────────────────────────────────
  const buildGenerateParams = (msgHistory, systemPrompt) => ({
    provider: selectedModel.provider,
    model: selectedModel.model_identifier,
    apiKey: null, // 调用时填充
    apiEndpoint: selectedModel.api_endpoint,
    modelType: selectedModel.model_type,
    maxTokens: selectedModel.max_tokens || 8192,
    messages: msgHistory,
    systemPrompt,
    referenceImage: referenceImages.length > 0 ? referenceImages[0] : undefined,
    referenceImages: referenceImages.length > 1 ? referenceImages : undefined,
  });

  const buildSystemPrompt = () => {
    if (useNoteContext && noteContent) {
      return `当前笔记内容：\n${noteContent}\n\n请基于以上笔记内容回答用户的问题。`;
    }
    return '';
  };

  // ── 持久化对话状态 ───────────────────────────────────────────
  // sentImages 是显示用的 base64 快照，体积较大且重新加载后无法还原附件对应关系，不持久化
  const saveConversation = useCallback(
    (msgs, modelId) => {
      if (!currentNoteId) return;
      const stripped = msgs.map(({ sentImages: _si, ...msg }) => msg);
      aiConversationService.save(currentNoteId, {
        modelId: modelId ?? selectedModelIdRef.current,
        messages: stripped,
      });
    },
    [currentNoteId]
  );

  // ── 自动生成（由选中文本触发）──────────────────────────────
  const handleAutoGenerate = async (text) => {
    if (!text.trim()) return;

    setIsGenerating(true);
    setErrorMsg(null);
    setLastFailedText(null);
    setIsTruncated(false);

    try {
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);
      if (!apiKey) {
        setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
        setLastFailedText(text);
        setIsGenerating(false);
        return;
      }

      const sentImagesSnapshot =
        referenceImages.length > 0 ? [...referenceImages] : undefined;
      let userMessage = {
        role: 'user',
        content: text.trim(),
        ...(sentImagesSnapshot && { sentImages: sentImagesSnapshot }),
      };
      if (selectedAttachments.length > 0) {
        setIsLoadingAttachments(true);
        try {
          // 图片附件已通过 referenceImages 发送，这里只处理非图片附件
          const selected = (attachments || []).filter(
            (a) =>
              selectedAttachments.includes(a.id) &&
              !referenceImageIds.includes(a.id)
          );
          if (selected.length > 0) {
            const contents = await Promise.all(
              selected.map((att) => readAttachmentContent(att))
            );
            userMessage = {
              role: 'user',
              content: `=== 附件内容 ===\n${contents.join('\n\n')}\n\n${text.trim()}`,
              displayContent: text.trim(),
              attachmentNames: selected.map((a) => a.file_name),
              ...(sentImagesSnapshot && { sentImages: sentImagesSnapshot }),
            };
          }
        } catch (err) {
          console.error('读取附件失败:', err);
          setErrorMsg('读取附件内容失败，请重试');
          setIsGenerating(false);
          setIsLoadingAttachments(false);
          return;
        } finally {
          setIsLoadingAttachments(false);
        }
      }

      setMessages([userMessage]);

      const params = buildGenerateParams([userMessage], buildSystemPrompt());
      params.apiKey = apiKey;

      const result = await window.electronAPI.ai.generateText(params);

      if (result.success) {
        const assistantMessage = {
          role: 'assistant',
          content: result.content,
          type: result.type === 'image' ? 'image' : 'text',
        };
        const finalMsgs = [userMessage, assistantMessage];
        setMessages(finalMsgs);
        saveConversation(finalMsgs);
        if (result.finishReason === 'length') setIsTruncated(true);
      } else {
        setErrorMsg(`生成失败: ${result.error}`);
        setLastFailedText(text);
        const failMsgs = [userMessage];
        setMessages(failMsgs);
        saveConversation(failMsgs);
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

  // ── 发送消息 ────────────────────────────────────────────────
  const handleSend = async () => {
    if (!selectedModel) {
      setErrorMsg('请先选择一个 AI 模型');
      return;
    }
    if (!inputText.trim()) return;

    const inputContent = inputText.trim();
    const prevMessages = messages;

    const sentImagesSnapshot =
      referenceImages.length > 0 ? [...referenceImages] : undefined;
    const cleanUserMessage = {
      role: 'user',
      content: inputContent,
      ...(sentImagesSnapshot && { sentImages: sentImagesSnapshot }),
    };
    setMessages([...prevMessages, cleanUserMessage]);
    setInputText('');
    setIsGenerating(true);
    setErrorMsg(null);
    setIsTruncated(false);

    try {
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);
      if (!apiKey) {
        setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
        setIsGenerating(false);
        setMessages(prevMessages);
        return;
      }

      let userMessage = cleanUserMessage;
      if (selectedAttachments.length > 0) {
        setIsLoadingAttachments(true);
        try {
          // 图片附件已通过 referenceImages 发送，这里只处理非图片附件
          const selected = (attachments || []).filter(
            (a) =>
              selectedAttachments.includes(a.id) &&
              !referenceImageIds.includes(a.id)
          );
          if (selected.length > 0) {
            const contents = await Promise.all(
              selected.map((att) => readAttachmentContent(att))
            );
            userMessage = {
              role: 'user',
              content: `=== 附件内容 ===\n${contents.join('\n\n')}\n\n${inputContent}`,
              displayContent: inputContent,
              attachmentNames: selected.map((a) => a.file_name),
              ...(sentImagesSnapshot && { sentImages: sentImagesSnapshot }),
            };
            setMessages([...prevMessages, userMessage]);
          }
        } catch (err) {
          console.error('读取附件失败:', err);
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
      const params = buildGenerateParams(newMessages, buildSystemPrompt());
      params.apiKey = apiKey;

      const result = await window.electronAPI.ai.generateText(params);

      if (result.success) {
        const assistantMessage = {
          role: 'assistant',
          content: result.content,
          type: result.type === 'image' ? 'image' : 'text',
        };
        const finalMsgs = [...newMessages, assistantMessage];
        setMessages(finalMsgs);
        saveConversation(finalMsgs);
        if (result.finishReason === 'length') setIsTruncated(true);
      } else {
        setErrorMsg(`生成失败: ${result.error}`);
        setMessages(prevMessages);
        saveConversation(prevMessages);
      }
    } catch (error) {
      console.error('Generation error:', error);
      setErrorMsg('生成失败，请检查网络连接和 API 配置');
      setMessages(prevMessages);
    } finally {
      setIsGenerating(false);
    }
  };

  // ── 续写生成 ────────────────────────────────────────────────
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

      const params = buildGenerateParams(newMessages, buildSystemPrompt());
      params.apiKey = apiKey;

      const result = await window.electronAPI.ai.generateText(params);

      if (result.success) {
        const assistantMessage = {
          role: 'assistant',
          content: result.content,
          type: result.type === 'image' ? 'image' : 'text',
        };
        const finalMsgs = [...newMessages, assistantMessage];
        setMessages(finalMsgs);
        saveConversation(finalMsgs);
        if (result.finishReason === 'length') setIsTruncated(true);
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

  // ── 重试 ────────────────────────────────────────────────────
  const handleRetry = () => {
    if (lastFailedText) {
      setErrorMsg(null);
      handleAutoGenerate(lastFailedText);
    }
  };

  // ── 清空对话 ─────────────────────────────────────────────────
  const handleClearChat = () => {
    if (window.confirm('确定要清空对话历史吗？')) {
      setMessages([]);
      setErrorMsg(null);
      setLastFailedText(null);
      saveConversation([]);
    }
  };

  // ── 模型切换 ─────────────────────────────────────────────────
  const handleModelChange = (model) => {
    setSelectedModel(model);
    selectedModelIdRef.current = model?.id || null;
    setShowModelSelector(false);
    saveConversation(messages, model?.id);
  };

  // ── 附件选中切换 ──────────────────────────────────────────────
  // 接受完整 attachment 对象；图片文件 → 参考图（所有模型），其余 → 文本附件上下文
  const handleAttachmentToggle = async (attachment) => {
    const isImage =
      attachment.file_type && attachment.file_type.startsWith('image/');
    const useAsReference = isImage;

    if (useAsReference) {
      if (referenceImageIds.includes(attachment.id)) {
        const idx = referenceImageIds.indexOf(attachment.id);
        setReferenceImages((prev) => prev.filter((_, i) => i !== idx));
        setReferenceImageIds((prev) =>
          prev.filter((id) => id !== attachment.id)
        );
        setSelectedAttachments((prev) =>
          prev.filter((id) => id !== attachment.id)
        );
      } else {
        try {
          const result = await window.electronAPI.attachment.readFile({
            filePath: attachment.file_path,
            asBase64: true,
          });
          if (!result.success) throw new Error(result.error || '读取失败');
          setReferenceImages((prev) => [...prev, result.content]);
          setReferenceImageIds((prev) => [...prev, attachment.id]);
          setSelectedAttachments((prev) => [...prev, attachment.id]);
        } catch (error) {
          console.error('读取附件图片失败:', error);
          setErrorMsg('读取附件图片失败: ' + error.message);
        }
      }
    } else {
      setSelectedAttachments((prev) =>
        prev.includes(attachment.id)
          ? prev.filter((id) => id !== attachment.id)
          : [...prev, attachment.id]
      );
    }
  };

  // ── 移除已选附件标签 ──────────────────────────────────────────
  const handleAttachmentRemove = (attachmentId) => {
    setSelectedAttachments((prev) => prev.filter((id) => id !== attachmentId));
  };

  // ── 参考图管理（从文件输入上传）──────────────────────────────
  const handleReferenceImageAdd = (file) => {
    if (!file) return;
    const reader = new window.FileReader();
    reader.onload = (ev) =>
      setReferenceImages((prev) => [...prev, ev.target.result]);
    reader.readAsDataURL(file);
  };

  const handleReferenceImageRemove = (index) => {
    setReferenceImages((prev) => prev.filter((_, i) => i !== index));
    const removedId = referenceImageIds[index];
    setReferenceImageIds((prev) => prev.filter((_, i) => i !== index));
    if (removedId) {
      setSelectedAttachments((prev) => prev.filter((id) => id !== removedId));
    }
  };

  return {
    // 状态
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
    setReferenceImages,
    setReferenceImageIds,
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
  };
}

export default useAIConversation;
