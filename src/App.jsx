/* eslint-env browser */
import { useState, useEffect, useRef } from 'react';
import { Globe, Settings } from 'lucide-react';
import Sidebar from './components/Sidebar';
import NoteEditor from './components/NoteEditor';
import AIPanel from './components/AIPanel';
import AIModelManager from './components/AIModelManager';
import AttachmentAnalyzeDialog from './components/AttachmentAnalyzeDialog';
import ScreenshotDialog from './components/ScreenshotDialog';
import WebCrawlDialog from './components/WebCrawlDialog';
import {
  themeService,
  noteService,
  attachmentService,
} from './services/dataService';
import backupService from './services/backupService';
import './App.css';

function App() {
  const [themes, setThemes] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState(null);
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [showAIPanel, setShowAIPanel] = useState(() => {
    try {
      const saved = localStorage.getItem('柠檬_showAIPanel');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });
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
  const [aiPanelWidth, setAiPanelWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('柠檬_aiPanelWidth');
      return saved ? parseInt(saved) : 350;
    } catch {
      return 350;
    }
  });

  const [showWebCrawlDialog, setShowWebCrawlDialog] = useState(false);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [isResizingAIPanel, setIsResizingAIPanel] = useState(false);
  const editorRef = useRef(null);

  // 保存面板宽度到 localStorage
  useEffect(() => {
    localStorage.setItem('柠檬_sidebarWidth', sidebarWidth.toString());
  }, [sidebarWidth]);

  useEffect(() => {
    localStorage.setItem('柠檬_aiPanelWidth', aiPanelWidth.toString());
  }, [aiPanelWidth]);

  // 状态监控和恢复机制：定期检查 localStorage 与内存状态是否一致
  useEffect(() => {
    const checkInterval = setInterval(() => {
      try {
        // 检查 AI 面板状态（确保只处理布尔值）
        const savedAIPanel = localStorage.getItem('柠檬_showAIPanel');
        const currentAIPanel = String(Boolean(showAIPanel));
        const expectedValue = JSON.stringify(Boolean(showAIPanel));

        if (savedAIPanel !== expectedValue) {
          console.warn('[状态监控] AI 面板状态不一致，尝试恢复:', {
            saved: savedAIPanel,
            expected: expectedValue,
            current: currentAIPanel,
            time: new Date().toISOString(),
          });
          // 重新写入当前状态
          localStorage.setItem('柠檬_showAIPanel', expectedValue);
        }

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
  }, [showAIPanel, showAnalyzeDialog]);

  // 侧边栏拖拽处理
  const handleSidebarMouseDown = () => {
    setIsResizingSidebar(true);
  };

  // AI面板拖拽处理
  const handleAIPanelMouseDown = () => {
    setIsResizingAIPanel(true);
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isResizingSidebar) {
        const newWidth = e.clientX;
        if (newWidth >= 200 && newWidth <= 500) {
          setSidebarWidth(newWidth);
        }
      }
      if (isResizingAIPanel) {
        const newWidth = window.innerWidth - e.clientX;
        if (newWidth >= 300 && newWidth <= 800) {
          setAiPanelWidth(newWidth);
        }
      }
    };

    const handleMouseUp = () => {
      setIsResizingSidebar(false);
      setIsResizingAIPanel(false);
    };

    if (isResizingSidebar || isResizingAIPanel) {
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
  }, [isResizingSidebar, isResizingAIPanel]);

  const loadAttachments = async (noteId) => {
    const noteAttachments = await attachmentService.getByNoteId(noteId);
    setAttachments(noteAttachments);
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

  // 持久化对话框状态（增强版：添加错误恢复）
  useEffect(() => {
    try {
      const value = JSON.stringify(showAIPanel);
      localStorage.setItem('柠檬_showAIPanel', value);
      // 验证写入是否成功
      const verified = localStorage.getItem('柠檬_showAIPanel');
      if (verified !== value) {
        console.error('AI 面板状态写入验证失败');
      }
    } catch (e) {
      console.error('保存 AI 面板状态失败:', e);
      // 尝试清理旧数据后重试
      try {
        localStorage.removeItem('柠檬_showAIPanel');
        localStorage.setItem('柠檬_showAIPanel', JSON.stringify(showAIPanel));
      } catch (retryError) {
        console.error('重试保存失败:', retryError);
      }
    }
  }, [showAIPanel]);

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
    setNotes(notes.map((n) => (n.id === id ? updatedNote : n)));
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

  const handleAttachmentPreview = async (attachment) => {
    try {
      const result = await window.electronAPI.attachment.openFile({
        filePath: attachment.file_path,
      });
      if (!result.success) {
        console.error('打开附件失败:', result.error);
      }
    } catch (error) {
      console.error('预览附件失败:', error);
    }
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

  const handleAttachmentInsert = async (attachment) => {
    if (!editorRef.current) return;
    try {
      const isImage =
        attachment.file_type && attachment.file_type.startsWith('image');
      if (isImage) {
        // 直接使用 lemon:// URL，避免读取 base64 嵌入内容
        const lemonUrl = `lemon://img/${encodeURIComponent(String(attachment.note_id))}/${encodeURIComponent(attachment.file_name)}`;
        editorRef.current.insertImage(lemonUrl);
      } else {
        const result = await window.electronAPI.attachment.readFile({
          filePath: attachment.file_path,
          asBase64: false,
        });
        if (result.success) {
          const escaped = result.content
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '<br>');
          editorRef.current.insertContent(`<p>${escaped}</p>`);
        }
      }
    } catch (error) {
      console.error('插入附件内容失败:', error);
    }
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
      <div className="app-header">
        <button
          className="btn-model-manager"
          onClick={() => setShowWebCrawlDialog(true)}
          title="从网页抓取内容并创建笔记"
          aria-label="网页抓取"
        >
          <Globe size={16} strokeWidth={2} />
          <span>网页抓取</span>
        </button>
        <button
          className="btn-model-manager"
          onClick={() => setShowModelManager(true)}
          title="AI 模型管理"
          aria-label="AI 模型管理"
        >
          <Settings size={16} strokeWidth={2} />
          <span>AI 模型</span>
        </button>
      </div>

      <div className="app-content">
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
        />
        <div
          className="resizer resizer-sidebar"
          onMouseDown={handleSidebarMouseDown}
        />
        <NoteEditor
          ref={editorRef}
          note={selectedNote}
          onUpdate={handleNoteUpdate}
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
        />
        {showAIPanel && (
          <>
            <div
              className="resizer resizer-ai-panel"
              onMouseDown={handleAIPanelMouseDown}
            />
            <AIPanel
              style={{ width: `${aiPanelWidth}px`, flexShrink: 0 }}
              isVisible={showAIPanel}
              onClose={() => {
                console.log('[对话框状态] 关闭 AI 面板');
                console.trace('[对话框状态追踪] setShowAIPanel(false)');
                setShowAIPanel(false);
              }}
              selectedText={selectedText}
              requestId={aiRequestId}
              modelsVersion={modelsVersion}
              noteContent={selectedNote ? selectedNote.content : ''}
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
          </>
        )}
      </div>

      <AIModelManager
        isOpen={showModelManager}
        onClose={() => {
          setShowModelManager(false);
          setModelsVersion((v) => v + 1);
        }}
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
    </div>
  );
}

export default App;
