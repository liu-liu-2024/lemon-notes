import { useState, useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp, Citrus, Folder, FolderOpen, Edit3, Trash2, Plus, Check, X, ChevronRight, ChevronDown, Paperclip, BookOpen } from 'lucide-react';
import { getAttachmentDisplayName } from '../utils/attachmentReferences';
import './Sidebar.css';

function Sidebar({
  themes,
  selectedTheme,
  onThemeSelect,
  onThemeCreate,
  onThemeUpdate,
  onThemeDelete,
  notes,
  selectedNote,
  onNoteSelect,
  onNoteCreate,
  onNoteDelete,
  onThemeDropFiles,
  onThemeBibliography,
  onReorderAttachment,
  attachments = [],
  style,
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [newThemeName, setNewThemeName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [expandedThemeId, setExpandedThemeId] = useState(null);
  const [dragOverThemeId, setDragOverThemeId] = useState(null);
  const [expandedNoteId, setExpandedNoteId] = useState(null);
  const isComposingNewRef = useRef(false);
  const isComposingEditRef = useRef(false);

  // 当选中主题变化时，自动展开对应主题
  useEffect(() => {
    if (selectedTheme) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExpandedThemeId(selectedTheme.id);
    }
  }, [selectedTheme?.id]);

  const handleCreate = async () => {
    if (newThemeName.trim()) {
      console.log('创建主题:', newThemeName.trim());
      await onThemeCreate(newThemeName.trim());
      setNewThemeName('');
      setIsCreating(false);
    }
  };

  const handleUpdate = async (id) => {
    console.log('handleUpdate 被调用:', id, editingName);
    if (editingName.trim()) {
      console.log('更新主题:', id, editingName.trim());
      await onThemeUpdate(id, editingName.trim());
      setEditingId(null);
      setEditingName('');
      console.log('更新完成');
    } else {
      console.log('主题名称为空，取消更新');
    }
  };

  const startEdit = (theme) => {
    console.log('开始编辑主题:', theme);
    setEditingId(theme.id);
    setEditingName(theme.name);
  };

  const handleToggleExpand = (theme) => {
    console.log('切换展开状态:', theme);
    if (expandedThemeId === theme.id) {
      setExpandedThemeId(null);
    } else {
      setExpandedThemeId(theme.id);
      onThemeSelect(theme);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString('zh-CN');
  };

  const isExpanded = (themeId) => expandedThemeId === themeId;

  return (
    <div className="sidebar" style={style}>
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <Citrus className="brand-icon" size={24} strokeWidth={2.5} />
          <h2>柠檬</h2>
        </div>
      </div>

      <div className="sidebar-actions">
        <button
          className="btn-new"
          onClick={() => {
            console.log('点击了新建主题按钮');
            setIsCreating(true);
          }}
          aria-label="新建主题"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>新建主题</span>
        </button>
      </div>

      {isCreating && (
        <div className="theme-input-container">
          <input
            type="text"
            className="theme-input"
            placeholder="主题名称"
            value={newThemeName}
            onChange={(e) => {
              if (!isComposingNewRef.current) setNewThemeName(e.target.value);
            }}
            onCompositionStart={() => { isComposingNewRef.current = true; }}
            onCompositionEnd={(e) => {
              isComposingNewRef.current = false;
              setNewThemeName(e.target.value);
            }}
            onKeyPress={(e) => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
          <div className="theme-input-actions">
            <button onClick={handleCreate} aria-label="确认创建">
              <Check size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => {
                setIsCreating(false);
                setNewThemeName('');
              }}
              aria-label="取消"
            >
              <X size={16} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      )}

      <div className="themes-list">
        <div className="themes-section">
          <h3>主题</h3>
          {themes.map((theme) => (
            <div key={theme.id} className="theme-group">
              <div
                className={`theme-item ${selectedTheme?.id === theme.id ? 'active' : ''}${dragOverThemeId === theme.id ? ' drag-over' : ''}`}
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes('Files')) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'copy';
                  setDragOverThemeId(theme.id);
                }}
                onDragLeave={(e) => {
                  if (e.currentTarget.contains(e.relatedTarget)) return;
                  setDragOverThemeId((id) => (id === theme.id ? null : id));
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverThemeId(null);
                  const files = Array.from(e.dataTransfer.files || []);
                  console.log('[Sidebar] onDrop 触发', { themeId: theme.id, filesCount: files.length, hasOnThemeDropFiles: !!onThemeDropFiles });
                  if (files.length && onThemeDropFiles) {
                    console.log('[Sidebar] 调用 onThemeDropFiles', files.map(f => f.name));
                    onThemeDropFiles(theme, files);
                  }
                }}
              >
                {editingId === theme.id ? (
                  <div className="theme-edit-container">
                    <input
                      type="text"
                      className="theme-input"
                      value={editingName}
                      onChange={(e) => {
                        if (!isComposingEditRef.current) setEditingName(e.target.value);
                      }}
                      onCompositionStart={() => { isComposingEditRef.current = true; }}
                      onCompositionEnd={(e) => {
                        isComposingEditRef.current = false;
                        setEditingName(e.target.value);
                      }}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleUpdate(theme.id);
                        }
                      }}
                      autoFocus
                      placeholder="输入主题名称"
                    />
                    <div className="theme-input-actions">
                      <button
                        onClick={() => {
                          console.log('点击确认按钮');
                          handleUpdate(theme.id);
                        }}
                        aria-label="确认修改"
                      >
                        <Check size={16} strokeWidth={2.5} />
                      </button>
                      <button
                        onClick={() => {
                          console.log('点击取消按钮');
                          setEditingId(null);
                          setEditingName('');
                        }}
                        aria-label="取消修改"
                      >
                        <X size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      className="btn-expand"
                      onClick={() => handleToggleExpand(theme)}
                      title={isExpanded(theme.id) ? '收起' : '展开'}
                      aria-label={isExpanded(theme.id) ? '收起主题' : '展开主题'}
                      aria-expanded={isExpanded(theme.id)}
                    >
                      {isExpanded(theme.id) ? (
                        <ChevronDown size={16} strokeWidth={2.5} />
                      ) : (
                        <ChevronRight size={16} strokeWidth={2.5} />
                      )}
                    </button>
                    <div
                      className="theme-content"
                      onClick={() => handleToggleExpand(theme)}
                    >
                      {isExpanded(theme.id) ? (
                        <FolderOpen className="theme-icon" size={18} strokeWidth={2} />
                      ) : (
                        <Folder className="theme-icon" size={18} strokeWidth={2} />
                      )}
                      <span className="theme-name">{theme.name}</span>
                    </div>
                    <div className="theme-actions">
                      <button
                        className="btn-icon btn-icon-reference"
                        onClick={(e) => {
                          e.stopPropagation();
                          onThemeBibliography?.(theme);
                        }}
                        title={`导出"${theme.name}"的参考文献`}
                        aria-label={`导出"${theme.name}"参考文献引用`}
                      >
                        <BookOpen size={14} strokeWidth={2} />
                      </button>
                      <button
                        className="btn-icon"
                        onClick={(e) => {
                          console.log('🔴 点击了编辑按钮', theme);
                          e.stopPropagation();
                          startEdit(theme);
                        }}
                        title="编辑主题"
                        aria-label="编辑主题"
                      >
                        <Edit3 size={14} strokeWidth={2} />
                      </button>
                      <button
                        className="btn-icon btn-icon-danger"
                        onClick={(e) => {
                          console.log('🔴 点击了删除按钮', theme);
                          e.stopPropagation();
                          if (
                            window.confirm(`确定删除主题"${theme.name}"吗？`)
                          ) {
                            onThemeDelete(theme.id);
                          }
                        }}
                        title="删除主题"
                        aria-label="删除主题"
                      >
                        <Trash2 size={14} strokeWidth={2} />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* 展开后显示笔记列表 */}
              {isExpanded(theme.id) && selectedTheme?.id === theme.id && (
                <div className="theme-notes">
                  <div className="theme-notes-track">
                    {notes.length === 0 ? (
                      <div className="theme-notes-empty">暂无笔记</div>
                    ) : (
                      notes.map((note, index) => {
                        const noteAttachments = attachments.filter(att => att.note_id === note.id);
                        return (
                        <div
                          key={note.id}
                          className={`sidebar-note-item ${selectedNote?.id === note.id ? 'active' : ''}`}
                          style={{ animationDelay: `${index * 40}ms` }}
                          onClick={() => onNoteSelect(note)}
                        >
                          <span className="sidebar-note-dot" />
                          <div className="sidebar-note-body">
                            <div className="sidebar-note-header">
                              <span className="sidebar-note-title">
                                {note.title || '无标题'}
                              </span>
                              <button
                                className="sidebar-note-delete"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (window.confirm('确定删除这篇笔记吗？')) {
                                    onNoteDelete(note.id);
                                  }
                                }}
                                title="删除笔记"
                                aria-label="删除笔记"
                              >
                                <Trash2 size={14} strokeWidth={2} />
                              </button>
                            </div>
                            <div className="sidebar-note-meta">
                              {formatDate(note.updated_at)}
                              {noteAttachments.length > 0 && (
                                <button
                                  className="sidebar-note-attachment-dropdown"
                                  aria-label="查看附件"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedNoteId(expandedNoteId === note.id ? null : note.id);
                                  }}
                                  title="查看附件"
                                >
                                  <Paperclip size={12} strokeWidth={2} />
                                  <span>{noteAttachments.length}</span>
                                  <ChevronRight
                                    size={10}
                                    strokeWidth={2.5}
                                    style={{
                                      transform: expandedNoteId === note.id ? 'rotate(90deg)' : 'rotate(0deg)',
                                      transition: 'transform 0.2s ease'
                                    }}
                                  />
                                </button>
                              )}
                            </div>
                            {expandedNoteId === note.id && noteAttachments.length > 0 && (
                              <div className="sidebar-note-attachments">
                                {noteAttachments.map((att, attachmentIndex) => {
                                  const label = getAttachmentDisplayName(att);
                                  return (
                                    <div key={att.id} className="sidebar-attachment-item">
                                      {onReorderAttachment && (
                                        <div className="sidebar-attachment-order" aria-label={`附件 ${attachmentIndex + 1} 排序`}>
                                          <button
                                            type="button"
                                            className="sidebar-attachment-order-btn"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              onReorderAttachment(att.id, -1);
                                            }}
                                            title="上移附件"
                                            aria-label="上移附件"
                                            disabled={attachmentIndex === 0}
                                          >
                                            <ArrowUp size={12} strokeWidth={2.5} />
                                          </button>
                                          <button
                                            type="button"
                                            className="sidebar-attachment-order-btn"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              onReorderAttachment(att.id, 1);
                                            }}
                                            title="下移附件"
                                            aria-label="下移附件"
                                            disabled={attachmentIndex === noteAttachments.length - 1}
                                          >
                                            <ArrowDown size={12} strokeWidth={2.5} />
                                          </button>
                                        </div>
                                      )}
                                      <span className="sidebar-attachment-name" title={label}>
                                        {label}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                        );
                      })
                    )}
                    <div className="theme-notes-footer">
                      <button
                        className="btn-new-note"
                        onClick={onNoteCreate}
                        title="新建笔记"
                        aria-label="新建笔记"
                      >
                        <Plus size={14} strokeWidth={2.5} />
                        <span>新建笔记</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
