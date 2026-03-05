import React, { useState, useEffect, useRef, useCallback } from 'react';
import { aiModelService, apiKeyService } from '../services/dataService';
import './AttachmentAnalyzeDialog.css';

function AttachmentAnalyzeDialog({
  isOpen,
  onClose,
  attachments,
  onInsert,
  onInsertImage,
  onSaveAsAttachment,
  currentNoteId,
  // 新增的 props
  onPreview,
  onDelete,
  onRename,
  onDownload,
  onInsertToNote,
  onRefresh,
}) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [prompt, setPrompt] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState('');
  const [resultType, setResultType] = useState('text'); // 'text' | 'image'
  const [errorMsg, setErrorMsg] = useState('');
  const resultRef = useRef(null);

  // 附件操作状态管理
  const [actionMenuOpen, setActionMenuOpen] = useState(null); // 当前打开的菜单（附件ID）
  const [renamingId, setRenamingId] = useState(null); // 正在重命名的附件ID
  const [renameValue, setRenameValue] = useState(''); // 重命名输入框的值

  // 对话框状态管理
  const [dialogState, setDialogState] = useState(() => {
    // 计算居中位置，确保不超出屏幕
    const width = 920;
    const height = 600;
    const x = Math.max(0, (window.innerWidth - width) / 2);
    const y = Math.max(0, (window.innerHeight - height) / 2);

    return {
      position: { x, y },
      size: { width, height },
      isDocked: false,
      dockedSide: null,
      isMinimized: false,
      isDragging: false,
      isResizing: false,
      dragOffset: { x: 0, y: 0 },
    };
  });

  const [showDockPreview, setShowDockPreview] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadModels();
      setSelectedIds(new Set());
      setPrompt('');
      setResult('');
      setResultType('text');
      setErrorMsg('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (resultRef.current) {
      resultRef.current.scrollTop = resultRef.current.scrollHeight;
    }
  }, [result]);

  // 辅助函数：计算对话框是否靠近边缘
  const checkDockZone = (x, y, width) => {
    const threshold = 50;
    if (x < threshold) return 'left';
    if (x + width > window.innerWidth - threshold) return 'right';
    return null;
  };

  // 辅助函数：限制尺寸范围
  const constrainSize = (width, height) => {
    const minWidth = 600;
    const minHeight = 400;
    const maxWidth = window.innerWidth * 0.9;
    const maxHeight = window.innerHeight * 0.9;

    return {
      width: Math.max(minWidth, Math.min(maxWidth, width)),
      height: Math.max(minHeight, Math.min(maxHeight, height)),
    };
  };

  const loadModels = async () => {
    const allModels = await aiModelService.getAll();
    const textModels = allModels.filter((m) => m.is_enabled);
    setModels(textModels);
    const defaultModel = textModels.find((m) => m.is_default) || textModels[0];
    setSelectedModel(defaultModel || null);
  };

  // 拖动事件处理
  const handleDragStart = (e) => {
    if (dialogState.isDocked) {
      // 从停靠状态开始拖动
      setDialogState((prev) => ({
        ...prev,
        isDocked: false,
        dockedSide: null,
        isDragging: true,
        dragOffset: {
          x: e.clientX - prev.position.x,
          y: e.clientY - prev.position.y,
        },
      }));
    } else {
      setDialogState((prev) => ({
        ...prev,
        isDragging: true,
        dragOffset: {
          x: e.clientX - prev.position.x,
          y: e.clientY - prev.position.y,
        },
      }));
    }
  };

  const handleDragMove = useCallback(
    (e) => {
      if (!dialogState.isDragging) return;

      const newX = e.clientX - dialogState.dragOffset.x;
      const newY = e.clientY - dialogState.dragOffset.y;

      setDialogState((prev) => ({
        ...prev,
        position: { x: newX, y: newY },
      }));

      // 检查停靠区域
      const dockZone = checkDockZone(newX, newY, dialogState.size.width);
      setShowDockPreview(dockZone);
    },
    [dialogState.isDragging, dialogState.dragOffset, dialogState.size.width]
  );

  const handleDragEnd = useCallback(() => {
    if (!dialogState.isDragging) return;

    const dockZone = showDockPreview;

    if (dockZone) {
      // 执行停靠
      const dockedPosition =
        dockZone === 'left'
          ? { x: 0, y: 0 }
          : { x: window.innerWidth - 480, y: 0 };

      setDialogState((prev) => ({
        ...prev,
        isDocked: true,
        dockedSide: dockZone,
        isDragging: false,
        position: dockedPosition,
        size: { width: 480, height: window.innerHeight },
      }));
    } else {
      setDialogState((prev) => ({
        ...prev,
        isDragging: false,
      }));
    }

    setShowDockPreview(null);
  }, [dialogState.isDragging, showDockPreview]);

  // 拖动事件监听
  useEffect(() => {
    if (dialogState.isDragging) {
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);

      return () => {
        window.removeEventListener('mousemove', handleDragMove);
        window.removeEventListener('mouseup', handleDragEnd);
      };
    }
  }, [dialogState.isDragging, handleDragMove, handleDragEnd]);

  // 调整大小功能
  const [resizeHandle, setResizeHandle] = useState(null);

  const handleResizeStart = (handle) => (e) => {
    e.stopPropagation();
    setResizeHandle(handle);
    setDialogState((prev) => ({
      ...prev,
      isResizing: true,
      dragOffset: {
        x: e.clientX,
        y: e.clientY,
      },
    }));
  };

  const handleResizeMove = useCallback(
    (e) => {
      if (!dialogState.isResizing || !resizeHandle) return;

      const deltaX = e.clientX - dialogState.dragOffset.x;
      const deltaY = e.clientY - dialogState.dragOffset.y;

      let newSize = { ...dialogState.size };
      let newPosition = { ...dialogState.position };

      // 根据手柄位置计算新尺寸
      if (resizeHandle.includes('e')) {
        newSize.width += deltaX;
      }
      if (resizeHandle.includes('w')) {
        newSize.width -= deltaX;
        newPosition.x += deltaX;
      }
      if (resizeHandle.includes('s')) {
        newSize.height += deltaY;
      }
      if (resizeHandle.includes('n')) {
        newSize.height -= deltaY;
        newPosition.y += deltaY;
      }

      // 限制尺寸
      const constrained = constrainSize(newSize.width, newSize.height);

      setDialogState((prev) => ({
        ...prev,
        size: constrained,
        position: newPosition,
        dragOffset: {
          x: e.clientX,
          y: e.clientY,
        },
      }));
    },
    [
      dialogState.isResizing,
      dialogState.dragOffset,
      dialogState.size,
      dialogState.position,
      resizeHandle,
    ]
  );

  const handleResizeEnd = useCallback(() => {
    setDialogState((prev) => ({
      ...prev,
      isResizing: false,
    }));
    setResizeHandle(null);
  }, []);

  // 调整大小事件监听
  useEffect(() => {
    if (dialogState.isResizing) {
      window.addEventListener('mousemove', handleResizeMove);
      window.addEventListener('mouseup', handleResizeEnd);

      return () => {
        window.removeEventListener('mousemove', handleResizeMove);
        window.removeEventListener('mouseup', handleResizeEnd);
      };
    }
  }, [dialogState.isResizing, handleResizeMove, handleResizeEnd]);

  // 最小化功能
  const handleMinimize = () => {
    setDialogState((prev) => ({
      ...prev,
      isMinimized: true,
    }));
  };

  const handleRestore = () => {
    setDialogState((prev) => ({
      ...prev,
      isMinimized: false,
    }));
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === attachments.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(attachments.map((a) => a.id)));
    }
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

  const handleAnalyze = async () => {
    if (selectedIds.size === 0) {
      setErrorMsg('请至少选择一个附件');
      return;
    }
    if (!selectedModel) {
      setErrorMsg('请选择一个 AI 模型');
      return;
    }

    setIsAnalyzing(true);
    setResult('');
    setResultType('text');
    setErrorMsg('');

    try {
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);
      if (!apiKey) {
        setErrorMsg(`请先配置 ${selectedModel.provider} 的 API Key`);
        setIsAnalyzing(false);
        return;
      }

      // Read selected file contents, truncate to fit context window
      const selected = attachments.filter((a) => selectedIds.has(a.id));
      const fileParts = [];
      const maxPerFile = Math.floor(50000 / selected.length);

      for (const att of selected) {
        const isImage = att.file_type && att.file_type.startsWith('image');
        const isPdf =
          att.file_type === 'application/pdf' ||
          (att.file_name && att.file_name.toLowerCase().endsWith('.pdf'));

        if (isPdf) {
          // PDF: use Python pypdf to extract text
          const pdfResult = await window.electronAPI.attachment.extractPdfText({
            filePath: att.file_path,
          });

          if (pdfResult.success && pdfResult.pages) {
            let content = pdfResult.pages
              .map((p) => `[第${p.page}页]\n${p.text}`)
              .join('\n\n');
            if (content.length > maxPerFile) {
              content =
                content.substring(0, maxPerFile) +
                `\n...(内容已截断，共 ${pdfResult.total_pages} 页)`;
            }
            fileParts.push(
              `--- PDF 文件: ${att.file_name} (共 ${pdfResult.total_pages} 页) ---\n${content}`
            );
          } else {
            fileParts.push(
              `--- PDF 文件: ${att.file_name} ---\n(PDF 文本提取失败: ${pdfResult.error || '未知错误'})`
            );
          }
        } else if (isImage) {
          fileParts.push(
            `[图片文件: ${att.file_name}]（图片内容无法以文本分析，请使用支持多模态的模型）`
          );
        } else {
          // Text files: read directly
          const readResult = await window.electronAPI.attachment.readFile({
            filePath: att.file_path,
            asBase64: false,
          });

          if (readResult.success) {
            let content = readResult.content;
            if (content.length > maxPerFile) {
              content =
                content.substring(0, maxPerFile) +
                `\n...(内容已截断，原始长度 ${readResult.content.length} 字符)`;
            }
            fileParts.push(`--- 文件: ${att.file_name} ---\n${content}`);
          } else {
            fileParts.push(
              `--- 文件: ${att.file_name} ---\n(读取失败: ${readResult.error})`
            );
          }
        }
      }

      const fileContext = fileParts.join('\n\n');
      const userPrompt =
        prompt.trim() || '请分析以下文件内容，给出总结和关键信息。';
      const userMessage = {
        role: 'user',
        content: `${userPrompt}\n\n${fileContext}`,
      };

      const aiResult = await window.electronAPI.ai.generateText({
        provider: selectedModel.provider,
        model: selectedModel.model_identifier,
        apiKey: apiKey,
        apiEndpoint: selectedModel.api_endpoint,
        modelType: selectedModel.model_type,
        messages: [userMessage],
        systemPrompt:
          '你是一个文件分析助手。用户会提供一个或多个文件的内容，请根据用户的要求进行分析。',
      });

      if (aiResult.success) {
        setResult(aiResult.content);
        setResultType(aiResult.type === 'image' ? 'image' : 'text');
      } else {
        const errText = aiResult.error || '未知错误';
        if (errText.includes('400')) {
          setErrorMsg(
            `分析失败: 请求被拒绝 (400)。可能原因：文件内容过长超过模型上下文限制，请尝试减少选中的文件数量。`
          );
        } else {
          setErrorMsg(`分析失败: ${errText}`);
        }
      }
    } catch (error) {
      console.error('Analyze error:', error);
      setErrorMsg('分析失败，请检查网络连接和 API 配置');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (!onSaveAsAttachment || !currentNoteId || !result) return;
    const timestamp = Date.now();
    if (resultType === 'image') {
      const match = result.match(/^data:image\/([^;]+);/);
      const ext = match ? match[1] : 'png';
      onSaveAsAttachment({
        noteId: currentNoteId,
        fileName: `AI生成图片_${timestamp}.${ext}`,
        content: result,
        isBase64: true,
        fileType: `image/${ext}`,
        source: 'ai',
      });
    } else {
      onSaveAsAttachment({
        noteId: currentNoteId,
        fileName: `AI分析结果_${timestamp}.md`,
        content: result,
        isBase64: false,
        fileType: 'text/markdown',
        source: 'ai',
      });
    }
  };

  // 附件操作处理函数
  const handleDelete = async (attachment) => {
    if (window.confirm(`确定要删除附件 "${attachment.file_name}" 吗？`)) {
      setActionMenuOpen(null);
      await onDelete(attachment.id, attachment.file_path);
      // 如果被删除的附件在选中列表中，移除它
      if (selectedIds.has(attachment.id)) {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(attachment.id);
          return next;
        });
      }
      if (onRefresh) {
        onRefresh();
      }
    }
  };

  const startRename = (attachment) => {
    setActionMenuOpen(null);
    setRenamingId(attachment.id);
    const nameWithoutExt = attachment.file_name.replace(/\.[^.]+$/, '');
    setRenameValue(nameWithoutExt);
  };

  const confirmRename = async (attachment) => {
    if (renameValue.trim()) {
      const ext = attachment.file_name.match(/\.[^.]+$/)?.[0] || '';
      await onRename(attachment.id, renameValue.trim() + ext);
      if (onRefresh) {
        onRefresh();
      }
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

  const handlePreview = (attachment) => {
    setActionMenuOpen(null);
    onPreview(attachment);
  };

  const handleDownload = (attachment) => {
    setActionMenuOpen(null);
    onDownload(attachment);
  };

  const handleInsertToNote = (attachment) => {
    setActionMenuOpen(null);
    onInsertToNote(attachment);
  };

  const toggleActionMenu = (attachmentId) => {
    setActionMenuOpen((prev) => (prev === attachmentId ? null : attachmentId));
  };

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionMenuOpen !== null) {
        // 检查点击是否在菜单或按钮外部
        const target = e.target;
        const isMenuClick = target.closest('.analyze-action-menu');
        const isButtonClick = target.closest('.analyze-action-btn');

        if (!isMenuClick && !isButtonClick) {
          setActionMenuOpen(null);
        }
      }
    };

    if (actionMenuOpen !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [actionMenuOpen]);

  if (!isOpen) return null;

  // 最小化图标
  if (dialogState.isMinimized) {
    return (
      <div className="analyze-minimized-icon" onClick={handleRestore}>
        <span className="icon">📎</span>
        <span className="label">附件分析</span>
      </div>
    );
  }

  // 计算对话框样式
  const dialogStyle = {
    position: 'fixed',
    left: dialogState.position.x,
    top: dialogState.position.y,
    width: dialogState.size.width,
    height: dialogState.size.height,
    transition:
      dialogState.isDragging || dialogState.isResizing
        ? 'none'
        : 'all 200ms ease-out',
  };

  return (
    <>
      {/* 停靠预览 */}
      {showDockPreview && (
        <div
          className={`analyze-dock-preview analyze-dock-preview-${showDockPreview}`}
        />
      )}

      <div
        className={`analyze-dialog ${dialogState.isDocked ? 'docked' : ''} ${dialogState.isDocked ? `docked-${dialogState.dockedSide}` : ''}`}
        style={dialogStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - 可拖动 */}
        <div
          className="analyze-header"
          onMouseDown={handleDragStart}
          style={{
            cursor: dialogState.isDragging ? 'grabbing' : 'grab',
          }}
        >
          <h2>附件分析</h2>
          <div className="analyze-header-actions">
            <button
              className="analyze-minimize"
              onClick={handleMinimize}
              title="最小化"
            >
              −
            </button>
            <button className="analyze-close" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="analyze-body">
          {/* Left: file selection */}
          <div className="analyze-left">
            <div className="analyze-section-title">
              <span>选择附件</span>
              <button className="analyze-select-all" onClick={toggleSelectAll}>
                {selectedIds.size === attachments.length ? '取消全选' : '全选'}
              </button>
            </div>
            <div className="analyze-file-list">
              {attachments.length === 0 ? (
                <div className="analyze-empty">暂无附件</div>
              ) : (
                attachments.map((att) => (
                  <div
                    key={att.id}
                    className={`analyze-file-item ${selectedIds.has(att.id) ? 'selected' : ''}`}
                  >
                    <label className="analyze-file-item-main">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(att.id)}
                        onChange={() => toggleSelect(att.id)}
                      />
                      <span className="analyze-file-icon">
                        {getFileIcon(att.file_type)}
                      </span>
                      <div className="analyze-file-info">
                        {renamingId === att.id ? (
                          <input
                            className="analyze-rename-input"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => confirmRename(att)}
                            onKeyDown={(e) => handleRenameKeyDown(e, att)}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <span className="analyze-file-name">
                            {att.file_name}
                          </span>
                        )}
                        <span className="analyze-file-size">
                          {formatFileSize(att.file_size)}
                        </span>
                      </div>
                    </label>

                    {/* 更多操作按钮 */}
                    <button
                      className="analyze-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleActionMenu(att.id);
                      }}
                      title="更多操作"
                    >
                      ⋯
                    </button>

                    {/* 下拉菜单 */}
                    {actionMenuOpen === att.id && (
                      <div className="analyze-action-menu">
                        <button
                          className="analyze-action-menu-item"
                          onClick={() => handlePreview(att)}
                        >
                          <span className="analyze-action-icon">👁️</span>
                          <span>预览</span>
                        </button>
                        <button
                          className="analyze-action-menu-item"
                          onClick={() => handleInsertToNote(att)}
                        >
                          <span className="analyze-action-icon">📥</span>
                          <span>插入到笔记</span>
                        </button>
                        <button
                          className="analyze-action-menu-item"
                          onClick={() => handleDownload(att)}
                        >
                          <span className="analyze-action-icon">⬇️</span>
                          <span>下载</span>
                        </button>
                        <button
                          className="analyze-action-menu-item"
                          onClick={() => startRename(att)}
                        >
                          <span className="analyze-action-icon">✏️</span>
                          <span>重命名</span>
                        </button>
                        <div className="analyze-action-menu-divider"></div>
                        <button
                          className="analyze-action-menu-item analyze-action-menu-item-danger"
                          onClick={() => handleDelete(att)}
                        >
                          <span className="analyze-action-icon">🗑️</span>
                          <span>删除</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="analyze-section-title">选择模型</div>
            <select
              className="analyze-model-select"
              value={selectedModel?.id || ''}
              onChange={(e) => {
                const m = models.find((m) => m.id === parseInt(e.target.value));
                setSelectedModel(m);
              }}
              disabled={isAnalyzing}
            >
              {models.length === 0 ? (
                <option value="">无可用文本模型</option>
              ) : (
                models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.provider})
                  </option>
                ))
              )}
            </select>

            <div className="analyze-section-title">分析指令（可选）</div>
            <textarea
              className="analyze-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="请分析以下文件内容，给出总结和关键信息。"
              rows={3}
              disabled={isAnalyzing}
            />

            <button
              className="analyze-btn"
              onClick={handleAnalyze}
              disabled={isAnalyzing || selectedIds.size === 0 || !selectedModel}
            >
              {isAnalyzing ? '分析中...' : `分析 (${selectedIds.size} 个文件)`}
            </button>
          </div>

          {/* Right: result */}
          <div className="analyze-right">
            <div className="analyze-result-header">
              <span className="analyze-section-title">分析结果</span>
              {result && (
                <div className="analyze-insert-actions">
                  {resultType === 'image' ? (
                    <>
                      {onInsertImage && (
                        <button
                          className="analyze-insert-btn analyze-insert-all"
                          onClick={() => onInsertImage(result)}
                        >
                          插入图片到笔记
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {onInsert && (
                        <button
                          className="analyze-insert-btn"
                          onClick={() => {
                            const sel = window.getSelection();
                            const text = sel && sel.toString().trim();
                            if (text) {
                              onInsert(text);
                            } else {
                              window.alert('请先在分析结果中选中要插入的文本');
                            }
                          }}
                        >
                          插入选中
                        </button>
                      )}
                      {onInsert && (
                        <button
                          className="analyze-insert-btn analyze-insert-all"
                          onClick={() => onInsert(result)}
                        >
                          插入全部
                        </button>
                      )}
                    </>
                  )}
                  {onSaveAsAttachment && currentNoteId && (
                    <button
                      className="analyze-insert-btn analyze-save-btn"
                      onClick={handleSave}
                    >
                      💾 保存为附件
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="analyze-result" ref={resultRef}>
              {errorMsg && <div className="analyze-error">{errorMsg}</div>}
              {isAnalyzing && !result && (
                <div className="analyze-loading">正在分析中，请稍候...</div>
              )}
              {result ? (
                resultType === 'image' ? (
                  <div className="analyze-result-image-wrap">
                    <img
                      src={result}
                      alt="AI 生成图片"
                      className="analyze-result-image"
                    />
                  </div>
                ) : (
                  <div className="analyze-result-content">{result}</div>
                )
              ) : (
                !isAnalyzing &&
                !errorMsg && (
                  <div className="analyze-placeholder">
                    选择附件并点击"分析"按钮查看结果
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* 调整大小手柄 */}
        {!dialogState.isDocked && (
          <>
            <div
              className="resize-handle resize-handle-n"
              onMouseDown={handleResizeStart('n')}
            />
            <div
              className="resize-handle resize-handle-s"
              onMouseDown={handleResizeStart('s')}
            />
            <div
              className="resize-handle resize-handle-w"
              onMouseDown={handleResizeStart('w')}
            />
            <div
              className="resize-handle resize-handle-e"
              onMouseDown={handleResizeStart('e')}
            />
            <div
              className="resize-handle resize-handle-nw"
              onMouseDown={handleResizeStart('nw')}
            />
            <div
              className="resize-handle resize-handle-ne"
              onMouseDown={handleResizeStart('ne')}
            />
            <div
              className="resize-handle resize-handle-sw"
              onMouseDown={handleResizeStart('sw')}
            />
            <div
              className="resize-handle resize-handle-se"
              onMouseDown={handleResizeStart('se')}
            />
          </>
        )}
      </div>
    </>
  );
}

export default AttachmentAnalyzeDialog;
