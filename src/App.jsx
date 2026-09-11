/* eslint-env browser */
import { useState, useEffect, useMemo, useRef } from 'react';
import Sidebar from './components/Sidebar';
import NoteEditor from './components/NoteEditor';
import AIPanel from './components/AIPanel';
import AIModelManager from './components/AIModelManager';
import AttachmentAnalyzeDialog from './components/AttachmentAnalyzeDialog';
import ScreenshotDialog from './components/ScreenshotDialog';
import WebCrawlDialog from './components/WebCrawlDialog';
import AttachmentViewer from './components/AttachmentViewer';
import DockableAIWindow from './components/DockableAIWindow';
import DockableAttachmentWindow from './components/DockableAttachmentWindow';
import BibliographyDialog from './components/BibliographyDialog';
import {
  themeService,
  noteService,
  attachmentService,
} from './services/dataService';
import backupService from './services/backupService';
import {
  clampLayout,
  getDefaultLayout,
  getEscapeAction,
  LAYOUT_STORAGE_KEY,
} from './utils/workspaceLayout';
import { getDefaultAIWindow } from './utils/aiWindowLayout';
import { createAttachmentReferenceLink } from './utils/attachmentReferences';
import { createEditorContentForNote } from './utils/noteDisplayContent';
import { moveAttachment } from './utils/attachmentOrdering';
import {
  openAttachmentWindow,
  toggleAttachmentWindow,
} from './utils/attachmentWindowState';
import './App.css';
import { bibliographyForAttachment, bibliographyResultMatchesTitle, createBibtexEntry, extractDoi, filterAttachmentsForTheme, findOrphanAttachments, getTitleBasedAttachmentFileName, inferTitle } from './services/bibliographyService';

function App() {
  const [workspaceLayout, setWorkspaceLayout] = useState(() => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    try {
      return clampLayout(
        JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY)) ||
          getDefaultLayout(viewport),
        viewport
      );
    } catch {
      return getDefaultLayout(viewport);
    }
  });
  const [themes, setThemes] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState(null);
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [aiWindow, setAiWindow] = useState(() => {
    const fallback = getDefaultAIWindow({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    try {
      return {
        ...fallback,
        ...(JSON.parse(localStorage.getItem('柠檬_aiWindow')) || {}),
      };
    } catch {
      return fallback;
    }
  });
  const [attachmentWindow, setAttachmentWindow] = useState(() => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const defaultState = {
      open: false,
      isDocked: true,
      x: viewport.width * 0.3,
      y: viewport.height * 0.3,
      width: 400,
      height: 500,
    };
    try {
      return {
        ...defaultState,
        ...(JSON.parse(localStorage.getItem('柠檬_attachmentWindow')) || {}),
      };
    } catch {
      return defaultState;
    }
  });
  const showAIPanel = aiWindow.open;
  const setShowAIPanel = (open) => {
    setAiWindow((current) => ({
      ...current,
      open: typeof open === 'function' ? open(current.open) : open,
    }));
  };
  const [selectedText, setSelectedText] = useState('');
  const [aiRequestId, setAiRequestId] = useState(0);
  const [showModelManager, setShowModelManager] = useState(false);
  const [modelsVersion, setModelsVersion] = useState(0);
  const [attachments, setAttachments] = useState([]);
  const [showAnalyzeDialog, setShowAnalyzeDialog] = useState(() => {
    try {
      const saved = localStorage.getItem('柠檬_showAnalyzeDialog');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });
  const [showScreenshotDialog, setShowScreenshotDialog] = useState(() => {
    try {
      const saved = localStorage.getItem('柠檬_showScreenshotDialog');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  // 面板宽度状态
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('柠檬_sidebarWidth');
      return saved ? parseInt(saved) : 280;
    } catch {
      return 280;
    }
  });
  const [showWebCrawlDialog, setShowWebCrawlDialog] = useState(false);
  const [bibliographyTheme, setBibliographyTheme] = useState(null);
  const [bibliographyAttachments, setBibliographyAttachments] = useState([]);
  const [bibliographyNoteTitles, setBibliographyNoteTitles] = useState({});
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => localStorage.getItem('柠檬_sidebarCollapsed') === 'true'
  );
  const editorRef = useRef(null);
  const headerStatus = selectedTheme
    ? `${selectedTheme.name} / ${notes.length} notes`
    : `${themes.length} themes`;
  const editorNote = useMemo(
    () =>
      selectedNote
        ? {
            ...selectedNote,
            content: createEditorContentForNote(selectedNote, attachments),
          }
        : null,
    [selectedNote, attachments]
  );

  useEffect(() => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(workspaceLayout));
  }, [workspaceLayout]);

  useEffect(() => {
    localStorage.setItem(
      '柠檬_aiWindow',
      JSON.stringify(aiWindow)
    );
  }, [aiWindow]);

  useEffect(() => {
    localStorage.setItem(
      '柠檬_attachmentWindow',
      JSON.stringify(attachmentWindow)
    );
  }, [attachmentWindow]);

  useEffect(() => {
    const unsubscribe = window.electronAPI?.menu?.onAction?.((action) => {
      if (action === 'open-ai') setShowAIPanel(true);
      if (action === 'open-web-crawl') setShowWebCrawlDialog(true);
      if (action === 'open-model-manager') setShowModelManager(true);
    }) || (() => {});
    return unsubscribe;
  }, []);

  useEffect(() => {
    window.electronAPI?.menu?.updateStatus?.(headerStatus);
  }, [headerStatus]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (showAIPanel) {
        setShowAIPanel(false);
        return;
      }
      const action = getEscapeAction(workspaceLayout);
      if (action === 'exit-viewer-fullscreen') {
        setWorkspaceLayout((current) => ({
          ...current,
          viewer: { ...current.viewer, mode: 'overlay' },
        }));
      } else if (action === 'close-viewer') {
        setWorkspaceLayout((current) => ({
          ...current,
          viewer: { ...current.viewer, attachment: null },
        }));
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [workspaceLayout, showAIPanel]);

  // 保存面板宽度到 localStorage
  useEffect(() => {
    localStorage.setItem('柠檬_sidebarWidth', sidebarWidth.toString());
  }, [sidebarWidth]);

  // 状态监控和恢复机制：定期检查 localStorage 与内存状态是否一致
  useEffect(() => {
    const checkInterval = setInterval(() => {
      try {
        // 检查附件分析对话框状态（确保只处理布尔值）
        const savedAnalyze = localStorage.getItem('柠檬_showAnalyzeDialog');
        const currentAnalyze = String(Boolean(showAnalyzeDialog));
        const expectedAnalyze = JSON.stringify(Boolean(showAnalyzeDialog));

        if (savedAnalyze !== expectedAnalyze) {
          console.warn('[状态监控] 附件分析对话框状态不一致，尝试恢复:', {
            saved: savedAnalyze,
            expected: expectedAnalyze,
            current: currentAnalyze,
            time: new Date().toISOString(),
          });
          // 重新写入当前状态
          localStorage.setItem('柠檬_showAnalyzeDialog', expectedAnalyze);
        }
      } catch (e) {
        console.error('[状态监控] 检查失败:', e);
      }
    }, 10000); // 每 10 秒检查一次

    return () => clearInterval(checkInterval);
  }, [showAnalyzeDialog]);

  // 侧边栏拖拽处理
  const handleSidebarMouseDown = () => {
    setIsResizingSidebar(true);
  };

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('柠檬_sidebarCollapsed', String(next));
      return next;
    });
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isResizingSidebar) {
        const newWidth = e.clientX;
        if (newWidth >= 200 && newWidth <= 500) {
          setSidebarWidth(newWidth);
        }
      }
    };

    const handleMouseUp = () => {
      setIsResizingSidebar(false);
    };

    if (isResizingSidebar) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizingSidebar]);

  const normalizeAttachmentDisplayName = async (attachment) => {
    const title = bibliographyForAttachment(attachment).fields?.title;
    const fileName = getTitleBasedAttachmentFileName(attachment, title);
    if (!title || !fileName || fileName === attachment.file_name) return attachment;

    const updated = await attachmentService.update(attachment.id, { file_name: fileName });
    return { ...attachment, ...(updated || {}), file_name: fileName };
  };

  const loadAttachments = async (noteId) => {
    const noteAttachments = await attachmentService.getByNoteId(noteId);
    const normalizedAttachments = await Promise.all(noteAttachments.map(normalizeAttachmentDisplayName));
    setAttachments(normalizedAttachments);
  };

  const loadThemes = async () => {
    const allThemes = await themeService.getAll();
    setThemes(allThemes);
  };

  const loadNotes = async (themeId) => {
    console.log('App: 加载主题笔记', themeId);
    const themeNotes = await noteService.getByThemeId(themeId);
    console.log('App: 笔记已加载', themeNotes.length, '条');
    setNotes(themeNotes);
  };

  // 加载主题
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadThemes();

    // 启动自动备份服务
    backupService.startAutoBackup();

    // 组件卸载时停止自动备份
    return () => {
      backupService.stopAutoBackup();
    };
  }, []);

  // 当选择主题时加载笔记
  useEffect(() => {
    if (selectedTheme) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadNotes(selectedTheme.id);
    } else {
      setNotes([]);

      console.log('[对话框状态] 未选择主题，清空笔记选择');
      console.trace('[对话框状态追踪] setSelectedNote(null)');
      setSelectedNote(null);
    }
  }, [selectedTheme]);

  // 当选择笔记时加载附件
  useEffect(() => {
    if (selectedNote) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadAttachments(selectedNote.id);
    } else {
      setAttachments([]);
    }
  }, [selectedNote?.id]);

  useEffect(() => {
    try {
      const value = JSON.stringify(showAnalyzeDialog);
      localStorage.setItem('柠檬_showAnalyzeDialog', value);
      // 验证写入是否成功
      const verified = localStorage.getItem('柠檬_showAnalyzeDialog');
      if (verified !== value) {
        console.error('附件分析对话框状态写入验证失败');
      }
    } catch (e) {
      console.error('保存附件分析对话框状态失败:', e);
      // 尝试清理旧数据后重试
      try {
        localStorage.removeItem('柠檬_showAnalyzeDialog');
        localStorage.setItem(
          '柠檬_showAnalyzeDialog',
          JSON.stringify(showAnalyzeDialog)
        );
      } catch (retryError) {
        console.error('重试保存失败:', retryError);
      }
    }
  }, [showAnalyzeDialog]);

  useEffect(() => {
    try {
      localStorage.setItem(
        '柠檬_showScreenshotDialog',
        JSON.stringify(showScreenshotDialog)
      );
    } catch (e) {
      console.error('保存截图对话框状态失败:', e);
    }
  }, [showScreenshotDialog]);

  const handleThemeCreate = async (name) => {
    console.log('App: 创建主题', name);
    const newTheme = await themeService.create(name);
    console.log('App: 主题已创建', newTheme);
    setThemes([newTheme, ...themes]);
    setSelectedTheme(newTheme);
  };

  const handleThemeUpdate = async (id, name) => {
    console.log('App: 更新主题', id, name);
    const updatedTheme = await themeService.update(id, name);
    console.log('App: 主题已更新', updatedTheme);
    setThemes(themes.map((t) => (t.id === id ? updatedTheme : t)));
    if (selectedTheme?.id === id) {
      setSelectedTheme(updatedTheme);
    }
  };

  const handleThemeDelete = async (id) => {
    console.log('App: 删除主题', id);
    await themeService.delete(id);
    console.log('App: 主题已删除');
    setThemes(themes.filter((t) => t.id !== id));
    if (selectedTheme?.id === id) {
      setSelectedTheme(null);
    }
  };

  const handleThemeSelect = (theme) => {
    console.log('App: 选择主题', theme);
    setSelectedTheme(theme);
    console.log('[对话框状态] 切换主题，清空选中笔记');
    console.trace('[对话框状态追踪] setSelectedNote(null)');
    setSelectedNote(null);
  };

  const handleOpenBibliography = async (theme) => {
    const themeNotes = await noteService.getByThemeId(theme.id);
    const allNotes = await noteService.getAll();
    const allAttachments = await attachmentService.getAll();
    const knownNotes = [...allNotes, ...themeNotes].filter((note, index, notes) => notes.findIndex((candidate) => String(candidate?.id) === String(note?.id)) === index);
    const orphanAttachments = findOrphanAttachments(allAttachments, knownNotes);
    for (const attachment of orphanAttachments) {
      await attachmentService.delete(attachment.id);
    }
    const orphanIds = new Set(orphanAttachments.map((attachment) => String(attachment.id)));
    const themeAttachments = filterAttachmentsForTheme(
      allAttachments.filter((attachment) => !orphanIds.has(String(attachment.id))),
      themeNotes
    );
    const normalizedAttachments = await Promise.all(themeAttachments.map(normalizeAttachmentDisplayName));
    setBibliographyTheme(theme);
    setBibliographyAttachments(normalizedAttachments);
    setBibliographyNoteTitles(Object.fromEntries(themeNotes.map((note) => [note.id, note.title || '无标题'])));
  };

  const handleBibliographySave = async (attachment, bibliography) => {
    const metadata = typeof attachment.metadata === 'string' ? (() => { try { return JSON.parse(attachment.metadata); } catch { return {}; } })() : (attachment.metadata || {});
    const title = bibliography?.fields?.title;
    const fileName = getTitleBasedAttachmentFileName(attachment, title);
    const updates = {
      metadata: { ...metadata, bibliography },
      ...(fileName && fileName !== attachment.file_name ? { file_name: fileName } : {}),
    };
    const updated = await attachmentService.update(attachment.id, updates);
    const nextAttachment = { ...attachment, ...(updated || {}), ...updates };
    setAttachments((items) => items.map((item) => item.id === attachment.id ? { ...item, ...nextAttachment } : item));
    setBibliographyAttachments((items) => items.map((item) => item.id === attachment.id ? { ...item, ...nextAttachment } : item));
  };

  const handleBibliographyLookup = async (attachment, _noteTitle = '', options = {}) => {
    const existing = typeof attachment.metadata === 'string' ? (() => { try { return JSON.parse(attachment.metadata); } catch { return {}; } })() : (attachment.metadata || {});
    const existingBib = existing.bibliography || {};
    const isPdf = attachment.file_type === 'application/pdf' || /\.pdf$/i.test(attachment.file_name || '');
    const isManual = existingBib.source === 'manual';
    const trustedExistingFields = isPdf && !isManual ? {} : (existingBib.fields || {});
    const explicitTitle = String(options.title || '').trim();
    let text = '';
    let firstPageText = '';
    let structuredTitle = '';
    if (!explicitTitle && isPdf && window.electronAPI?.attachment?.extractPdfText) {
      try {
        const extracted = await window.electronAPI.attachment.extractPdfText({ filePath: attachment.file_path });
        firstPageText = extracted?.pages?.[0]?.text || extracted?.text || '';
        text = extracted?.pages?.map((page) => page.text).join('\n') || extracted?.text || '';
        structuredTitle = String(extracted?.title || '').trim();
      } catch (error) {
        console.warn('提取文档题目失败，将回退到文件名:', error);
      }
    }
    const extractedTitle = structuredTitle || inferTitle('', text);
    const title = explicitTitle || extractedTitle || trustedExistingFields.title || inferTitle(attachment.file_name);
    const extractedDoi = explicitTitle ? '' : extractDoi(`${attachment.file_name}\n${firstPageText}`);
    const doi = options.doi !== undefined ? extractDoi(options.doi) : (explicitTitle ? '' : (extractedDoi || trustedExistingFields.doi || ''));
    const titleSource = extractedTitle ? 'document-text' : (isManual ? 'manual' : 'file-name');
    const fallbackFields = { ...trustedExistingFields, doi, title };
    let result;
    try {
      result = await window.electronAPI.bibliography.lookup({ doi, title });
    } catch (error) {
      result = {
        success: false,
        error: error?.message || '查询失败',
      };
    }
    if (result?.success && title && !bibliographyResultMatchesTitle(title, result.item)) {
      result = { success: false, error: '未找到与 PDF 题目匹配的文献' };
    }
    if (!result?.success) {
      await handleBibliographySave(attachment, {
        status: 'error',
        source: titleSource,
        fields: fallbackFields,
        bibtex: createBibtexEntry(fallbackFields),
        error: result?.error || '查询失败',
        updatedAt: new Date().toISOString(),
      });
      throw new Error(result?.error || '查询失败');
    }
    const item = result.item || {};
    const authors = item.author?.map((author) => [author.given, author.family].filter(Boolean).join(' ')).join(' and ') || item.authorships?.map((author) => author.author?.display_name).filter(Boolean).join(' and ');
    const onlineTitle = Array.isArray(item.title) ? item.title[0] : (item.title || item.display_name);
    const onlineDoi = extractDoi(item.DOI || item.doi || '') || doi;
    const itemType = item.type === 'proceedings-article' ? 'inproceedings' : 'article';
    const fields = { type: itemType, citeKey: `${(authors || 'ref').split(/\s+/).pop()?.toLowerCase() || 'ref'}${item.published?.['date-parts']?.[0]?.[0] || item.publication_year || new Date().getFullYear()}`, author: authors, title: onlineTitle || title, journal: item['container-title']?.[0] || item.primary_location?.source?.display_name, year: item.published?.['date-parts']?.[0]?.[0] || item.publication_year, volume: item.volume, number: item.issue, pages: item.page, publisher: item.publisher, doi: onlineDoi, url: item.URL || item.doi_url };
    await handleBibliographySave(attachment, { status: 'ready', source: result.source, lookupTitle: title, fields, bibtex: createBibtexEntry(fields), updatedAt: new Date().toISOString() });
  };

  const handleBibliographyExport = async (content, themeName, extension = 'bib') => {
    if (!content || !window.electronAPI?.bibliography?.save) return;
    const safeExtension = String(extension || 'bib').replace(/^\.+/, '').replace(/[^\w-]/g, '') || 'bib';
    await window.electronAPI.bibliography.save({ content, defaultName: `${themeName || 'theme'}-references.${safeExtension}` });
  };

  const handleNoteCreate = async () => {
    if (selectedTheme) {
      const newNote = await noteService.create(selectedTheme.id, '无标题', '');
      setNotes([newNote, ...notes]);
      setSelectedNote(newNote);
    }
  };

  const handleNoteSelect = (note) => {
    setSelectedNote(note);
  };

  const handleNoteUpdate = async (id, data) => {
    const updatedNote = await noteService.update(id, data);
    setNotes((current) => current.map((n) => (n.id === id ? updatedNote : n)));
    if (selectedNote?.id === id) {
      setSelectedNote(updatedNote);
    }
  };

  const handleNoteDelete = async (id) => {
    // 先清理附件文件和元数据
    try {
      await window.electronAPI.attachment.deleteByNoteId({ noteId: id });
    } catch (e) {
      // 静默处理，文件可能不存在
    }
    await attachmentService.deleteByNoteId(id);

    await noteService.delete(id);
    setNotes(notes.filter((n) => n.id !== id));
    if (selectedNote?.id === id) {
      console.log('[对话框状态] 删除当前笔记，清空选中状态');
      console.trace('[对话框状态追踪] setSelectedNote(null)');
      setSelectedNote(null);
    }
  };

  // AI 面板相关处理
  const handleAIGenerate = (text) => {
    setSelectedText(text);
    setAiRequestId((prev) => prev + 1);
    console.log('[对话框状态] 打开 AI 面板');
    console.trace('[对话框状态追踪] setShowAIPanel(true)');
    setShowAIPanel(true);
  };

  const handleInsertContent = (content) => {
    if (editorRef.current) {
      // 通过编辑器引用插入内容
      editorRef.current.insertContent(content);
    }
  };

  // 附件相关处理
  const handleSaveAsAttachment = async ({
    noteId,
    fileName,
    content,
    isBase64,
    fileType,
    source,
  }) => {
    try {
      const result = await window.electronAPI.attachment.saveFile({
        noteId,
        fileName,
        content,
        isBase64,
      });

      if (result.success) {
        await attachmentService.create({
          note_id: noteId,
          file_name: fileName,
          file_path: result.filePath,
          file_type: fileType,
          file_size: result.fileSize,
          source: source || 'ai',
        });
        if (selectedNote?.id === noteId) {
          await loadAttachments(noteId);
        }
      } else {
        console.error('保存附件文件失败:', result.error);
      }
    } catch (error) {
      console.error('保存附件失败:', error);
    }
  };

  const handleAddAttachment = async () => {
    if (!selectedNote) return;
    setAttachmentWindow(openAttachmentWindow);
  };

  const handleAddAttachmentFile = async () => {
    if (!selectedNote) return;
    try {
      const result = await window.electronAPI.attachment.pickAndSave({
        noteId: selectedNote.id,
      });
      if (!result.success) return;

      for (const file of result.files) {
        await attachmentService.create({
          note_id: selectedNote.id,
          file_name: file.fileName,
          file_path: file.filePath,
          file_type: file.fileType,
          file_size: file.fileSize,
          source: 'manual',
        });
      }
      await loadAttachments(selectedNote.id);
    } catch (error) {
      console.error('添加附件失败:', error);
    }
  };

  const handleAttachmentDelete = async (attachmentId, filePath) => {
    try {
      if (filePath) {
        await window.electronAPI.attachment.deleteFile({ filePath });
      }
      await attachmentService.delete(attachmentId);
      if (selectedNote) {
        await loadAttachments(selectedNote.id);
      }
    } catch (error) {
      console.error('删除附件失败:', error);
    }
  };

  const handleAttachmentRename = async (attachmentId, newFileName) => {
    try {
      await attachmentService.update(attachmentId, { file_name: newFileName });
      if (selectedNote) {
        await loadAttachments(selectedNote.id);
      }
    } catch (error) {
      console.error('重命名附件失败:', error);
    }
  };

  const handleAttachmentReorder = async (attachmentId, direction) => {
    const reordered = moveAttachment(attachments, attachmentId, direction);
    if (reordered === attachments || !selectedNote) return;

    try {
      // Read the editor directly so a pending editor update cannot restore old labels.
      const currentContent = editorRef.current?.getHTML?.() || selectedNote.content || '';
      const nextContent = createEditorContentForNote(
        { ...selectedNote, content: currentContent },
        reordered
      );
      const noteUpdate = nextContent !== currentContent
        ? noteService.update(selectedNote.id, { content: nextContent })
        : Promise.resolve(null);

      const [updatedNote] = await Promise.all([
        noteUpdate,
        ...reordered.map((attachment) =>
          attachmentService.update(attachment.id, {
            sort_order: attachment.sort_order,
          })
        ),
      ]);

      setAttachments(reordered);
      if (nextContent !== currentContent) {
        const nextNote = updatedNote || { ...selectedNote, content: nextContent };
        setSelectedNote(nextNote);
        setNotes((current) =>
          current.map((note) => (note.id === nextNote.id ? nextNote : note))
        );
      }
    } catch (error) {
      console.error('调整附件顺序失败:', error);
      await loadAttachments(selectedNote.id);
    }
  };

  const handleAttachmentPreview = (attachment) => {
    setWorkspaceLayout((current) => ({
      ...current,
      viewer: { ...current.viewer, attachment, mode: 'overlay' },
    }));
  };

  const handleAttachmentDownload = async (attachment) => {
    try {
      await window.electronAPI.attachment.saveToDownloads({
        filePath: attachment.file_path,
        defaultName: attachment.file_name,
      });
    } catch (error) {
      console.error('下载附件失败:', error);
    }
  };

  const getAttachmentScope = (attachment, scope = attachments) => {
    const list = scope || [];
    return list.some((item) => String(item.id) === String(attachment.id))
      ? list
      : [...list, attachment];
  };

  const handleAttachmentInsert = async (attachment, attachmentScope = attachments) => {
    if (!editorRef.current) return;
    try {
      const attachmentLink = createAttachmentReferenceLink(
        getAttachmentScope(attachment, attachmentScope),
        attachment
      );
      editorRef.current.insertContent(attachmentLink);
    } catch (error) {
      console.error('插入附件内容失败:', error);
    }
  };

  // 拖拽添加附件相关处理
  const IMAGE_EXT_MIME = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    bmp: 'image/bmp',
  };

  const inferFileType = (file) => {
    if (file.type) return file.type;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (IMAGE_EXT_MIME[ext]) return IMAGE_EXT_MIME[ext];
    if (ext === 'md') return 'text/markdown';
    if (ext === 'txt') return 'text/plain';
    if (ext === 'pdf') return 'application/pdf';
    return 'application/octet-stream';
  };

  const readFileAsDataURL = (file) =>
    new Promise((resolve, reject) => {
      const reader = new window.FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const saveDroppedFileAsAttachment = async (noteId, file) => {
    try {
      const dataUrl = await readFileAsDataURL(file);
      const result = await window.electronAPI.attachment.saveFile({
        noteId,
        fileName: file.name,
        content: dataUrl,
        isBase64: true,
      });
      if (!result.success) return null;
      return await attachmentService.create({
        note_id: noteId,
        file_name: file.name,
        file_path: result.filePath,
        file_type: inferFileType(file),
        file_size: result.fileSize,
        source: 'manual',
      });
    } catch (error) {
      console.error('保存拖入文件失败:', error);
      return null;
    }
  };

  const handleEditorDropFiles = async (files) => {
    console.log('[App] handleEditorDropFiles 被调用', { filesCount: files.length, hasSelectedNote: !!selectedNote });
    if (!selectedNote || !files.length) return;
    const insertedAttachments = [...attachments];
    for (const file of files) {
      console.log('[App] 处理文件:', file.name);
      const attachment = await saveDroppedFileAsAttachment(selectedNote.id, file);
      console.log('[App] 附件创建结果:', attachment);
      if (attachment) {
        insertedAttachments.push(attachment);
        await handleAttachmentInsert(attachment, insertedAttachments);
      }
    }
    await loadAttachments(selectedNote.id);
  };

  const handleThemeDropFiles = async (theme, files) => {
    console.log('[App] handleThemeDropFiles 被调用', { themeId: theme.id, themeName: theme.name, filesCount: files.length });
    if (!files.length) return;
    const hasOpenNoteForTheme = selectedTheme?.id === theme.id && selectedNote;
    console.log('[App] hasOpenNoteForTheme:', hasOpenNoteForTheme);
    if (hasOpenNoteForTheme) {
      await handleEditorDropFiles(files);
      return;
    }

    const title =
      files.length === 1
        ? files[0].name.replace(/\.[^.]+$/, '')
        : `拖入的文件 (${files.length})`;
    console.log('[App] 创建新笔记:', title);
    const newNote = await noteService.create(theme.id, title, '');
    console.log('[App] 新笔记创建成功:', newNote);

    let html = '';
    const newNoteAttachments = [];
    for (const file of files) {
      console.log('[App] 保存文件为附件:', file.name);
      const attachment = await saveDroppedFileAsAttachment(newNote.id, file);
      console.log('[App] 附件保存结果:', attachment);
      if (!attachment) continue;
      newNoteAttachments.push(attachment);
      html += `<p>${createAttachmentReferenceLink(newNoteAttachments, attachment)}</p>`;
    }

    console.log('[App] 更新笔记内容');
    await noteService.update(newNote.id, { content: html });
    setSelectedTheme(theme);
    setSelectedNote({ ...newNote, content: html });
    await loadAttachments(newNote.id);
    console.log('[App] handleThemeDropFiles 完成');
  };

  // 截图相关处理
  const handleOpenScreenshot = () => {
    if (selectedNote) {
      console.log('[对话框状态] 打开截图对话框');
      console.trace('[对话框状态追踪] setShowScreenshotDialog(true)');
      setShowScreenshotDialog(true);
    }
  };

  const handleScreenshotInsert = async (dataUrl) => {
    if (!editorRef.current || !selectedNote) return;
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .substring(0, 19);
    const fileName = `screenshot-${timestamp}.png`;
    try {
      const result = await window.electronAPI.attachment.saveEmbedImage({
        noteId: selectedNote.id,
        fileName,
        content: dataUrl,
        isBase64: true,
      });
      editorRef.current.insertImage(result.success ? result.lemonUrl : dataUrl);
    } catch (error) {
      console.error('保存截图失败:', error);
      editorRef.current.insertImage(dataUrl);
    }
  };

  const handleScreenshotSave = async (dataUrl) => {
    if (!selectedNote) return;
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .substring(0, 19);
    const fileName = `screenshot-${timestamp}.png`;
    await handleSaveAsAttachment({
      noteId: selectedNote.id,
      fileName,
      content: dataUrl,
      isBase64: true,
      fileType: 'image/png',
      source: 'manual',
    });
  };

  const handleCreateNoteFromWeb = async (title, content) => {
    if (!selectedTheme) return;
    const newNote = await noteService.create(selectedTheme.id, title, content);
    setNotes([newNote, ...notes]);
    setSelectedNote(newNote);
    setShowWebCrawlDialog(false);
  };

  const handleSaveRawWebContent = async (title, url, rawText) => {
    if (!selectedTheme) return;
    const newNote = await noteService.create(
      selectedTheme.id,
      title + ' [原文]',
      `<p><em>来源：<a href="${url}">${url}</a></em></p>`
    );
    setNotes([newNote, ...notes]);
    setSelectedNote(newNote);

    const fileName = `raw-${newNote.id}.txt`;
    const result = await window.electronAPI.attachment.saveFile({
      noteId: newNote.id,
      fileName,
      content: rawText,
      isBase64: false,
    });
    if (result.success) {
      await attachmentService.create({
        note_id: newNote.id,
        file_name: fileName,
        file_path: result.filePath,
        file_type: 'text/plain',
        file_size: result.fileSize,
        source: 'web',
      });
      await loadAttachments(newNote.id);
    }
    setShowWebCrawlDialog(false);
  };

  return (
    <div className="app">
      <div
        className={`app-content app-content--ai-${showAIPanel ? aiWindow.mode : 'floating'}${isSidebarCollapsed ? ' app-content--sidebar-collapsed' : ''}`}
        style={{
          '--ai-dock-size': `${aiWindow.size}px`,
          '--sidebar-width': `${sidebarWidth}px`,
        }}
      >
        {!isSidebarCollapsed && (
          <>
            <Sidebar
              style={{ width: `${sidebarWidth}px`, flexShrink: 0 }}
              themes={themes}
              selectedTheme={selectedTheme}
              onThemeSelect={handleThemeSelect}
              onThemeCreate={handleThemeCreate}
              onThemeUpdate={handleThemeUpdate}
              onThemeDelete={handleThemeDelete}
              notes={notes}
              selectedNote={selectedNote}
              onNoteSelect={handleNoteSelect}
              onNoteCreate={handleNoteCreate}
              onNoteDelete={handleNoteDelete}
              onThemeDropFiles={handleThemeDropFiles}
              onThemeBibliography={handleOpenBibliography}
              onReorderAttachment={handleAttachmentReorder}
              attachments={attachments}
            />
            <div
              className="resizer resizer-sidebar"
              onMouseDown={handleSidebarMouseDown}
            />
          </>
        )}
        <NoteEditor
          key={selectedNote?.id || 'empty-note'}
          ref={editorRef}
          note={editorNote}
          onUpdate={handleNoteUpdate}
          onToggleSidebar={handleToggleSidebar}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleAIPanel={(show) => {
            const newState = show !== undefined ? show : !showAIPanel;
            console.log('[对话框状态] 切换 AI 面板状态:', newState);
            console.trace('[对话框状态追踪] setShowAIPanel');
            setShowAIPanel(newState);
          }}
          onAIGenerate={handleAIGenerate}
          attachments={attachments}
          onAddAttachment={handleAddAttachment}
          onAttachmentDelete={handleAttachmentDelete}
          onAttachmentRename={handleAttachmentRename}
          onAttachmentInsert={handleAttachmentInsert}
          onAttachmentPreview={handleAttachmentPreview}
          onAttachmentDownload={handleAttachmentDownload}
          onAttachmentAnalyze={() => {
            console.log('[对话框状态] 打开附件分析对话框');
            console.trace('[对话框状态追踪] setShowAnalyzeDialog(true)');
            setShowAnalyzeDialog(true);
          }}
          onScreenshot={handleOpenScreenshot}
          onDropFiles={handleEditorDropFiles}
          onToggleAttachmentWindow={() => {
            setAttachmentWindow(toggleAttachmentWindow);
          }}
        />

        <DockableAIWindow
          state={aiWindow}
          isOpen={showAIPanel}
          onDockChange={(nextWindow) => setAiWindow(nextWindow)}
          onClose={() => {
            console.log('[对话框状态] 关闭 AI 面板');
            console.trace('[对话框状态追踪] setShowAIPanel(false)');
            setShowAIPanel(false);
          }}
          attachments={attachments}
          onSelectAttachment={(attachment) => {
            // 选择附件后的操作，可以是预览或其他
            handleAttachmentPreview(attachment);
          }}
          onPreviewAttachment={handleAttachmentPreview}
          onDownloadAttachment={handleAttachmentDownload}
          onInsertAttachment={handleAttachmentInsert}
          onReorderAttachment={handleAttachmentReorder}
        >
            <AIPanel
              isVisible={showAIPanel}
              selectedText={selectedText}
              requestId={aiRequestId}
              modelsVersion={modelsVersion}
              noteContent={editorNote ? editorNote.content : ''}
              onInsert={handleInsertContent}
              onSaveAsAttachment={handleSaveAsAttachment}
              currentNoteId={selectedNote?.id}
              attachments={attachments}
              onAddAttachment={handleAddAttachment}
              onDeleteAttachment={handleAttachmentDelete}
              onPreviewAttachment={handleAttachmentPreview}
              onDownloadAttachment={handleAttachmentDownload}
              onRenameAttachment={handleAttachmentRename}
              onInsertAttachment={handleAttachmentInsert}
            />
        </DockableAIWindow>
      </div>

      {workspaceLayout.viewer.attachment && (
        <AttachmentViewer
          attachment={workspaceLayout.viewer.attachment}
          mode={workspaceLayout.viewer.mode}
          onModeChange={(mode) =>
            setWorkspaceLayout((current) => ({
              ...current,
              viewer: { ...current.viewer, mode },
            }))
          }
          onClose={() =>
            setWorkspaceLayout((current) => ({
              ...current,
              viewer: { ...current.viewer, attachment: null, mode: 'overlay' },
            }))
          }
          onOpenExternal={(attachment) =>
            window.electronAPI.attachment.openFile({ filePath: attachment.file_path })
          }
        />
      )}

      <AIModelManager
        isOpen={showModelManager}
        onClose={() => {
          setShowModelManager(false);
          setModelsVersion((v) => v + 1);
        }}
      />

      <BibliographyDialog
        isOpen={Boolean(bibliographyTheme)}
        theme={bibliographyTheme}
        attachments={bibliographyAttachments}
        noteTitles={bibliographyNoteTitles}
        onClose={() => setBibliographyTheme(null)}
        onLookup={handleBibliographyLookup}
        onSaveAttachment={handleBibliographySave}
        onExport={handleBibliographyExport}
      />

      <AttachmentAnalyzeDialog
        isOpen={showAnalyzeDialog}
        onClose={() => {
          console.log('[对话框状态] 关闭附件分析对话框');
          console.trace('[对话框状态追踪] setShowAnalyzeDialog(false)');
          setShowAnalyzeDialog(false);
        }}
        attachments={attachments}
        currentNoteId={selectedNote?.id}
        onInsert={(text) => {
          if (editorRef.current) {
            const html = text
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/\n/g, '<br>');
            editorRef.current.insertContent(`<p>${html}</p>`);
          }
        }}
        onInsertImage={handleScreenshotInsert}
        onSaveAsAttachment={handleSaveAsAttachment}
        onPreview={handleAttachmentPreview}
        onDelete={handleAttachmentDelete}
        onRename={handleAttachmentRename}
        onDownload={handleAttachmentDownload}
        onInsertToNote={handleAttachmentInsert}
        onRefresh={() => selectedNote && loadAttachments(selectedNote.id)}
      />

      <ScreenshotDialog
        isOpen={showScreenshotDialog}
        onClose={() => {
          console.log('[对话框状态] 关闭截图对话框');
          console.trace('[对话框状态追踪] setShowScreenshotDialog(false)');
          setShowScreenshotDialog(false);
        }}
        onInsertToNote={handleScreenshotInsert}
        onSaveAsAttachment={handleScreenshotSave}
      />

      <WebCrawlDialog
        isOpen={showWebCrawlDialog}
        onClose={() => setShowWebCrawlDialog(false)}
        onNoteCreate={handleCreateNoteFromWeb}
        onSaveRaw={handleSaveRawWebContent}
        selectedTheme={selectedTheme}
      />

      {attachmentWindow.open && !attachmentWindow.isDocked && (
        <DockableAttachmentWindow
          windowState={attachmentWindow}
          onUpdateWindow={(updates) =>
            setAttachmentWindow((current) => ({ ...current, ...updates }))
          }
          onClose={() =>
            setAttachmentWindow((current) => ({ ...current, open: false }))
          }
          attachments={attachments}
          onPreview={handleAttachmentPreview}
          onDownload={handleAttachmentDownload}
          onInsertToNote={handleAttachmentInsert}
          onRename={handleAttachmentRename}
          onDelete={handleAttachmentDelete}
          onAdd={handleAddAttachmentFile}
          onReorder={handleAttachmentReorder}
        />
      )}
    </div>
  );
}

export default App;
