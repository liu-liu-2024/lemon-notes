import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Check, ChevronDown, ChevronUp, ExternalLink, LoaderCircle, RefreshCw, Save, Search, X } from 'lucide-react';
import {
  bibliographyForAttachment,
  CITATION_FIELD_LABELS,
  createBibtexEntry,
  DEFAULT_CITATION_FIELD_ORDER,
  extractDoi,
  formatCitation,
  formatCitationEntries,
  inferTitle,
  isDocumentAttachment,
  mergeBibtexEntries,
  normalizeBibliography,
  parseBibtexEntry,
} from '../services/bibliographyService';
import { moveAttachment } from '../utils/attachmentOrdering';
import './BibliographyDialog.css';

function BibliographyDialog({ isOpen, theme, attachments = [], noteTitles = {}, onClose, onLookup, onSaveAttachment, onExport }) {
  const documents = useMemo(() => attachments.filter(isDocumentAttachment), [attachments]);
  const [documentOrderIds, setDocumentOrderIds] = useState([]);
  const orderedDocuments = useMemo(() => {
    if (!documentOrderIds.length) return documents;
    const byId = new Map(documents.map((item) => [String(item.id), item]));
    const ordered = documentOrderIds.map((id) => byId.get(String(id))).filter(Boolean);
    const orderedIds = new Set(ordered.map((item) => String(item.id)));
    return [...ordered, ...documents.filter((item) => !orderedIds.has(String(item.id)))];
  }, [documents, documentOrderIds]);
  const readyCount = useMemo(() => documents.filter((item) => bibliographyForAttachment(item).status === 'ready').length, [documents]);
  const pendingCount = Math.max(documents.length - readyCount, 0);
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState({});
  const [busyIds, setBusyIds] = useState([]);
  const [error, setError] = useState('');
  const [citationOrder, setCitationOrder] = useState(DEFAULT_CITATION_FIELD_ORDER);
  const [enabledCitationFields, setEnabledCitationFields] = useState(() => Object.fromEntries(DEFAULT_CITATION_FIELD_ORDER.map((key) => [key, true])));
  const [citationSeparator, setCitationSeparator] = useState('，');
  const [isFormatExpanded, setIsFormatExpanded] = useState(false);
  const autoLookupRunKeyRef = useRef('');
  const initialDraftRef = useRef({});
  const activeIdRef = useRef(null);

  const lookupAttachments = useCallback(async (ids) => {
    const lookupIds = ids.filter(Boolean);
    if (!lookupIds.length || !onLookup) return;

    setError('');
    setBusyIds((current) => Array.from(new Set([...current, ...lookupIds])));

    let lastError = '';
    for (const id of lookupIds) {
      const attachment = documents.find((item) => item.id === id);
      if (!attachment) continue;
      try {
        await onLookup(attachment, noteTitles[attachment.note_id] || '');
      } catch (lookupError) {
        lastError = lookupError.message || '查询失败';
      }
    }

    if (lastError) setError(lastError);
    setBusyIds((current) => current.filter((id) => !lookupIds.includes(id)));
  }, [documents, noteTitles, onLookup]);

  useEffect(() => {
    if (!isOpen) return;
    // Reset the dialog when a different theme is opened.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIds([]);
    const nextActiveId = documents[0]?.id || null;
    setActiveId(nextActiveId);
    activeIdRef.current = nextActiveId;
    setDocumentOrderIds(documents.map((item) => item.id));
    setError('');
    autoLookupRunKeyRef.current = '';
  }, [isOpen, theme?.id]);

  useEffect(() => {
    if (!isOpen || !documents.length || !onLookup) return;
    const runKey = `${theme?.id || 'theme'}:${documents.map((item) => item.id).join(',')}`;
    if (autoLookupRunKeyRef.current === runKey) return;

    const pendingIds = documents
      .filter((item) => {
        const bibliography = bibliographyForAttachment(item);
        const isLegacyOnlineResult = bibliography.status === 'ready' &&
          bibliography.source &&
          bibliography.source !== 'manual' &&
          !bibliography.lookupTitle;
        return bibliography.status !== 'ready' || isLegacyOnlineResult;
      })
      .map((item) => item.id);

    if (!pendingIds.length) return;
    autoLookupRunKeyRef.current = runKey;
    lookupAttachments(pendingIds);
  }, [documents, isOpen, lookupAttachments, onLookup, theme?.id]);

  useEffect(() => {
    const attachment = documents.find((item) => item.id === activeId);
    if (!attachment) return;
    activeIdRef.current = activeId;
    const bibliography = bibliographyForAttachment(attachment);
    const fields = bibliography.fields || {};
    // Keep the editor synchronized with the selected attachment metadata.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    const nextDraft = { ...fields, bibtex: bibliography.bibtex || createBibtexEntry(fields), doi: fields.doi || extractDoi(attachment.file_name), title: fields.title || inferTitle(attachment.file_name) };
    setDraft(nextDraft);
    initialDraftRef.current = nextDraft;
  }, [activeId, documents]);

  if (!isOpen) return null;

  const active = documents.find((item) => item.id === activeId);
  const toggle = (id) => setSelectedIds((ids) => (ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]));
  const selectAll = () => setSelectedIds(selectedIds.length === documents.length ? [] : documents.map((item) => item.id));
  const updateDraft = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  const moveDocument = (attachmentId, direction) => {
    setDocumentOrderIds((current) => {
      const source = current.length ? current : documents.map((item) => item.id);
      return moveAttachment(source.map((id) => ({ id })), attachmentId, direction).map((item) => item.id);
    });
  };

  const saveDraft = async () => {
    if (!active) return;
    setError('');

    try {
      const { bibtex: draftBibtex, ...draftFields } = draft;
      const bibtex = draftBibtex?.trim() || createBibtexEntry(draftFields);
      const parsedFields = draftBibtex?.trim() ? await parseBibtexEntry(bibtex) : {};
      const fields = { ...draftFields, ...parsedFields };

      await onSaveAttachment(active, {
        status: bibtex ? 'ready' : 'idle',
        fields,
        bibtex,
        source: 'manual',
        updatedAt: new Date().toISOString(),
      });
      setDraft({ ...fields, bibtex });
    } catch (saveError) {
      setError(saveError.message || '保存文献信息失败');
    }
  };

  const lookupSelected = async () => {
    await lookupAttachments(selectedIds);
  };

  const updateCurrentCitation = async () => {
    const currentActiveId = activeIdRef.current ?? activeId;
    const currentActive = documents.find((item) => item.id === currentActiveId);
    if (!currentActive) return;
    setError('');
    const currentBibliography = bibliographyForAttachment(currentActive);
    const persistedDraft = {
      ...(currentBibliography.fields || {}),
      bibtex: currentBibliography.bibtex || createBibtexEntry(currentBibliography.fields || {}),
      doi: currentBibliography.fields?.doi || extractDoi(currentActive.file_name),
      title: currentBibliography.fields?.title || inferTitle(currentActive.file_name),
    };
    const currentDraft = currentActiveId === activeId ? draft : persistedDraft;
    const bibtex = String(currentDraft.bibtex || '').trim();
    const initialBibtex = String(
      currentActiveId === activeId ? initialDraftRef.current.bibtex : persistedDraft.bibtex || ''
    ).trim();
    const bibtexChanged = bibtex !== initialBibtex;

    if (bibtexChanged) {
      try {
        const fields = await parseBibtexEntry(bibtex);
        await onSaveAttachment(currentActive, {
          status: 'ready',
          source: 'manual',
          fields,
          bibtex,
          updatedAt: new Date().toISOString(),
        });
        setDraft({ ...fields, bibtex });
        initialDraftRef.current = { ...fields, bibtex };
      } catch (updateError) {
        setError(updateError.message || '无法解析 BibTeX');
      }
      return;
    }

    const title = String(currentDraft.title || '').trim();
    setBusyIds((current) => Array.from(new Set([...current, currentActiveId])));
    try {
      await onLookup(currentActive, noteTitles[currentActive.note_id] || '', { title, force: true });
    } catch (updateError) {
      setError(updateError.message || '查询失败');
    } finally {
      setBusyIds((current) => current.filter((id) => id !== currentActiveId));
    }
  };

  const exportEntries = orderedDocuments.filter((item) => selectedIds.includes(item.id)).map((item) => bibliographyForAttachment(item).bibtex).filter(Boolean);
  const citationOptions = { order: citationOrder, enabledFields: enabledCitationFields, separator: citationSeparator };
  const citationEntries = orderedDocuments
    .filter((item) => selectedIds.includes(item.id))
    .map((item) => (item.id === activeId ? draft : bibliographyForAttachment(item).fields))
    .filter((fields) => fields && Object.keys(fields).length);
  const customCitationExport = formatCitationEntries(citationEntries, citationOptions);
  const previewFields = citationEntries[0] || (active ? draft : {});
  const customCitationPreview = formatCitation(previewFields, citationOptions);

  const moveCitationField = (key, direction) => {
    setCitationOrder((current) => {
      const index = current.indexOf(key);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const toggleCitationField = (key) => {
    setEnabledCitationFields((current) => ({ ...current, [key]: !current[key] }));
  };

  return (
    <div className="bibliography-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="bibliography-dialog" role="dialog" aria-modal="true" aria-labelledby="bibliography-title">
        <header className="bibliography-header">
          <div className="bibliography-title-group">
            <div className="bibliography-header-icon"><BookOpen size={20} /></div>
            <div>
              <h2 id="bibliography-title">参考文献引用导出</h2>
              <p>{theme?.name || '主题'} · {documents.length} 个文档附件</p>
            </div>
          </div>
          <div className="bibliography-summary" aria-label="参考文献状态摘要">
            <span>已就绪 {readyCount} / {documents.length}</span>
            <span>待抓取 {pendingCount}</span>
          </div>
          <button className="bibliography-icon-btn" onClick={onClose} aria-label="关闭"><X size={18} /></button>
        </header>

        <div className="bibliography-toolbar">
          <button className="bibliography-text-btn" onClick={selectAll}>{selectedIds.length === documents.length && documents.length ? '清除选择' : '全选文档'}</button>
          <button className="bibliography-primary-btn" onClick={lookupSelected} disabled={!selectedIds.length || busyIds.length} aria-label="抓取缺失信息"><Search size={15} />{busyIds.length ? `抓取中 ${busyIds.length}` : '抓取缺失信息'}</button>
          <button className="bibliography-primary-btn" onClick={() => onExport(mergeBibtexEntries(exportEntries), theme?.name)} disabled={!exportEntries.length}><Save size={15} />导出 BibTeX</button>
          <button className="bibliography-primary-btn bibliography-custom-export-btn" onClick={() => onExport(customCitationExport, theme?.name, 'txt')} disabled={!customCitationExport}><Save size={15} />导出自定义格式</button>
        </div>

        {error && <div className="bibliography-error">{error}</div>}

        <section className={`bibliography-format-panel bibliography-format-panel--export ${isFormatExpanded ? 'is-expanded' : 'is-collapsed'}`} aria-label="自定义导出格式">
          <button
            type="button"
            className="bibliography-format-toggle"
            onClick={() => setIsFormatExpanded((value) => !value)}
            aria-expanded={isFormatExpanded}
          >
            <span>
              <span className="eyebrow">批量导出格式</span>
              <strong>自定义字段顺序和分隔符</strong>
            </span>
            {isFormatExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {isFormatExpanded && <div className="bibliography-format-content">
            <div className="bibliography-format-heading">
              <h3>引用字段顺序</h3>
              <label className="bibliography-separator-field">
                <span>字段分隔符</span>
                <input value={citationSeparator} onChange={(event) => setCitationSeparator(event.target.value)} />
              </label>
            </div>
            <div className="bibliography-format-list">
            {citationOrder.map((key, index) => {
              const label = CITATION_FIELD_LABELS[key] || key;
              return (
                <div className="bibliography-format-row" key={key}>
                  <label className="bibliography-field-toggle">
                    <input type="checkbox" checked={Boolean(enabledCitationFields[key])} onChange={() => toggleCitationField(key)} aria-label={`包含 ${label}`} />
                    <span>{label}</span>
                  </label>
                  <div className="bibliography-format-actions">
                    <button type="button" className="bibliography-order-btn" onClick={() => moveCitationField(key, -1)} disabled={index === 0} aria-label={`上移 ${label}`} title={`上移 ${label}`}><ChevronUp size={15} /></button>
                    <button type="button" className="bibliography-order-btn" onClick={() => moveCitationField(key, 1)} disabled={index === citationOrder.length - 1} aria-label={`下移 ${label}`} title={`下移 ${label}`}><ChevronDown size={15} /></button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="bibliography-preview" aria-label="自定义格式预览">
            <span>预览</span>
            <p>{customCitationPreview || '选择文献后显示引用预览'}</p>
          </div>
          </div>}
        </section>

        <div className="bibliography-body">
          <div className="bibliography-list">
            {!documents.length && <div className="bibliography-empty">当前主题没有可作为文献的文档附件</div>}
            {orderedDocuments.map((attachment, documentIndex) => {
              const bibliography = normalizeBibliography(bibliographyForAttachment(attachment));
              return (
                <div
                  key={attachment.id}
                  className={`bibliography-item ${activeId === attachment.id ? 'active' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => { activeIdRef.current = attachment.id; setActiveId(attachment.id); }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      activeIdRef.current = attachment.id;
                      setActiveId(attachment.id);
                    }
                  }}
                >
                  <div className="bibliography-order" aria-label={`文献 ${documentIndex + 1} 排序`}>
                    <span className="bibliography-order-number">{documentIndex + 1}</span>
                    <button
                      type="button"
                      className="bibliography-order-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        moveDocument(attachment.id, -1);
                      }}
                      title="上移文献"
                      aria-label="上移文献"
                      disabled={documentIndex === 0}
                    >
                      <ArrowUp size={13} strokeWidth={2.5} />
                    </button>
                    <button
                      type="button"
                      className="bibliography-order-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        moveDocument(attachment.id, 1);
                      }}
                      title="下移文献"
                      aria-label="下移文献"
                      disabled={documentIndex === orderedDocuments.length - 1}
                    >
                      <ArrowDown size={13} strokeWidth={2.5} />
                    </button>
                  </div>
                  <input type="checkbox" checked={selectedIds.includes(attachment.id)} onChange={() => toggle(attachment.id)} onClick={(event) => event.stopPropagation()} aria-label={`选择 ${attachment.file_name}`} />
                  <span className="bibliography-item-copy"><strong title={attachment.file_name}>{attachment.file_name}</strong><small>{noteTitles[attachment.note_id] || '未命名笔记'}</small></span>
                  <span className={`bibliography-status bibliography-status--${bibliography.status}`}>{busyIds.includes(attachment.id) ? <LoaderCircle size={13} className="spin" /> : bibliography.status === 'ready' ? <Check size={13} /> : bibliography.status === 'error' ? '失败' : '待补全'}</span>
                </div>
              );
            })}
          </div>

          <div className="bibliography-editor">
            {active ? (
              <>
                <div className="bibliography-editor-heading">
                  <div>
                    <span className="eyebrow">当前文献</span>
                    <h3>{active.file_name}</h3>
                  </div>
                  <div className="bibliography-editor-actions">
                    <button className="bibliography-refresh-btn" aria-label="更新引用" onClick={updateCurrentCitation} disabled={busyIds.includes(active.id)}><RefreshCw size={14} className={busyIds.includes(active.id) ? 'spin' : ''} />{busyIds.includes(active.id) ? '更新中' : '更新引用'}</button>
                    <button className="bibliography-scholar-btn" onClick={() => window.electronAPI?.bibliography?.openScholar?.({ query: draft.title || active.file_name })}><ExternalLink size={14} />Google Scholar</button>
                  </div>
                </div>
                <div className="bibliography-fields">
                  {[
                    ['citeKey', '引用键'],
                    ['author', '作者'],
                    ['title', '标题'],
                    ['journal', '期刊/会议'],
                    ['year', '年份'],
                    ['doi', 'DOI'],
                    ['url', 'URL'],
                  ].map(([key, label]) => <label key={key}><span>{label}</span><input value={draft[key] || ''} onChange={(event) => updateDraft(key, event.target.value)} /></label>)}
                </div>
                <label className="bibliography-textarea-label"><span>BibTeX</span><textarea value={draft.bibtex || ''} onChange={(event) => updateDraft('bibtex', event.target.value)} placeholder="粘贴或编辑 BibTeX" /></label>
                <button className="bibliography-save-btn" onClick={saveDraft}><Save size={15} />保存当前条目</button>
              </>
            ) : <div className="bibliography-empty">选择一篇文档查看或编辑引用信息</div>}
          </div>
        </div>
      </section>
    </div>
  );
}

export default BibliographyDialog;
