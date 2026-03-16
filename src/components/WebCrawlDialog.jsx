import React, { useState, useEffect } from 'react';
import { aiModelService, apiKeyService } from '../services/dataService';
import './WebCrawlDialog.css';

const DEFAULT_PROMPT =
  '请分析以下网页内容，提取关键信息，生成一份结构清晰的笔记。包括：主要观点、重要数据、核心结论。请用中文回复。';

function WebCrawlDialog({
  isOpen,
  onClose,
  onNoteCreate,
  onSaveRaw,
  selectedTheme,
}) {
  const [url, setUrl] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [fetchedContent, setFetchedContent] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [customPrompt, setCustomPrompt] = useState(DEFAULT_PROMPT);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadModels();
      setUrl('');
      setFetchedContent('');
      setPageTitle('');
      setCustomPrompt(DEFAULT_PROMPT);
      setAnalysisResult('');
      setError('');
    }
  }, [isOpen]);

  const loadModels = async () => {
    const all = await aiModelService.getAll();
    const enabled = all.filter((m) => m.is_enabled);
    setModels(enabled);
    const def = enabled.find((m) => m.is_default) || enabled[0] || null;
    setSelectedModel(def);
  };

  const handleFetch = async () => {
    if (!url.trim()) return;
    setIsFetching(true);
    setError('');
    setFetchedContent('');
    setPageTitle('');
    setAnalysisResult('');

    try {
      const result = await window.electronAPI.web.fetchUrl({ url: url.trim() });
      if (!result.success) {
        setError(result.error || '抓取失败');
      } else {
        setFetchedContent(result.content);
        setPageTitle(result.title);
      }
    } catch (err) {
      setError('抓取失败: ' + err.message);
    } finally {
      setIsFetching(false);
    }
  };

  const handleAnalyze = async () => {
    if (!fetchedContent || !selectedModel) return;
    setIsAnalyzing(true);
    setError('');
    setAnalysisResult('');

    try {
      const apiKey = await apiKeyService.getByProvider(selectedModel.provider);
      if (!apiKey) {
        setError(`请先配置 ${selectedModel.provider} 的 API Key`);
        setIsAnalyzing(false);
        return;
      }

      const result = await window.electronAPI.ai.generateText({
        provider: selectedModel.provider,
        model: selectedModel.model_identifier,
        apiKey,
        apiEndpoint: selectedModel.api_endpoint,
        messages: [
          {
            role: 'user',
            content: `${customPrompt}\n\n${fetchedContent}`,
          },
        ],
      });

      if (!result.success) {
        setError(result.error || 'AI 分析失败');
      } else {
        setAnalysisResult(result.text || result.content || '');
      }
    } catch (err) {
      setError('AI 分析失败: ' + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCreateNote = () => {
    if (!analysisResult) return;
    if (!selectedTheme) {
      setError('请先在侧边栏选择一个主题，再保存笔记');
      return;
    }
    const htmlContent = analysisResult
      .split('\n\n')
      .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');
    onNoteCreate(pageTitle || '网页笔记', htmlContent);
  };

  const handleSaveRaw = () => {
    if (!fetchedContent) return;
    if (!selectedTheme) {
      setError('请先在侧边栏选择一个主题，再保存笔记');
      return;
    }
    onSaveRaw(pageTitle || '网页原始内容', url, fetchedContent);
  };

  const handleClose = () => {
    setUrl('');
    setFetchedContent('');
    setPageTitle('');
    setAnalysisResult('');
    setError('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="webcrawl-overlay" onClick={handleClose}>
      <div className="webcrawl-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="webcrawl-header">
          <span className="webcrawl-title">🌐 网页抓取与笔记创建</span>
          <button
            className="webcrawl-close-btn"
            onClick={handleClose}
            title="关闭"
          >
            ✕
          </button>
        </div>

        <div className="webcrawl-body">
          {/* Step 1: URL 输入 */}
          <div className="webcrawl-section">
            <div className="webcrawl-section-label">① 输入网址</div>
            <div className="webcrawl-url-row">
              <input
                className="webcrawl-url-input"
                type="url"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
                disabled={isFetching}
              />
              <button
                className="webcrawl-btn primary"
                onClick={handleFetch}
                disabled={isFetching || !url.trim()}
              >
                {isFetching ? (
                  <span className="webcrawl-spinner-inline" />
                ) : (
                  '获取'
                )}
              </button>
            </div>
            {fetchedContent && (
              <div className="webcrawl-fetch-info">
                <span>
                  已获取：<strong>{pageTitle}</strong>（{fetchedContent.length}{' '}
                  字符）
                </span>
                <button
                  className="webcrawl-btn secondary small"
                  onClick={handleSaveRaw}
                  title="保存原始抓取内容为笔记"
                >
                  📄 保存原始内容
                </button>
              </div>
            )}
          </div>

          {/* Step 2: AI 分析（获取后显示） */}
          {fetchedContent && (
            <div className="webcrawl-section">
              <div className="webcrawl-section-label">② AI 分析</div>
              <div className="webcrawl-field">
                <label className="webcrawl-label">选择模型</label>
                <select
                  className="webcrawl-select"
                  value={selectedModel?.id || ''}
                  onChange={(e) => {
                    const m = models.find(
                      (m) => m.id === parseInt(e.target.value)
                    );
                    setSelectedModel(m || null);
                  }}
                  disabled={isAnalyzing}
                >
                  {models.length === 0 ? (
                    <option value="">暂无可用模型</option>
                  ) : (
                    models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.provider})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="webcrawl-field">
                <label className="webcrawl-label">分析指令</label>
                <textarea
                  className="webcrawl-textarea"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  rows={3}
                  disabled={isAnalyzing}
                />
              </div>
              <button
                className="webcrawl-btn primary"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !selectedModel || !fetchedContent}
              >
                {isAnalyzing ? (
                  <>
                    <span className="webcrawl-spinner-inline" /> 分析中…
                  </>
                ) : (
                  '🤖 分析内容'
                )}
              </button>
            </div>
          )}

          {/* 错误提示 */}
          {error && <div className="webcrawl-error">{error}</div>}

          {/* Step 3: 分析结果（分析后显示） */}
          {analysisResult && (
            <div className="webcrawl-section">
              <div className="webcrawl-section-label">③ 分析结果预览</div>
              <div className="webcrawl-result">{analysisResult}</div>
            </div>
          )}
        </div>

        <div className="webcrawl-footer">
          <button className="webcrawl-btn ghost" onClick={handleClose}>
            关闭
          </button>
          <button
            className="webcrawl-btn primary"
            onClick={handleCreateNote}
            disabled={!analysisResult}
          >
            📝 创建为笔记
          </button>
        </div>
      </div>
    </div>
  );
}

export default WebCrawlDialog;
