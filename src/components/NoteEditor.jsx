import React, {
  useEffect,
  useState,
  useRef,
  forwardRef,
  useImperativeHandle,
} from 'react';
import {
  Sparkles,
  Bold,
  Italic,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Palette,
  List,
  ListOrdered,
  Quote,
  CodeSquare,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Minus,
  Image as ImageIcon,
  Paperclip,
  Camera,
  Undo,
  Redo,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { useEditor, EditorContent } from '@tiptap/react';
import { ReactRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import ResizableImage from '../utils/resizableImage';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import CodeBlock from '@tiptap/extension-code-block';
import tippy from 'tippy.js';
import { SlashCommand, getSuggestionItems } from '../utils/slashCommand';
import CommandMenu from './CommandMenu';
import AttachmentPanel from './AttachmentPanel';
import './NoteEditor.css';

const NoteEditor = forwardRef(
  (
    {
      note,
      onUpdate,
      onToggleAIPanel,
      onAIGenerate,
      attachments,
      onAddAttachment,
      onAttachmentDelete,
      onAttachmentRename,
      onAttachmentInsert,
      onAttachmentPreview,
      onAttachmentDownload,
      onAttachmentAnalyze,
      onScreenshot,
    },
    ref
  ) => {
    const [localTitle, setLocalTitle] = useState(note?.title || '');
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [showHighlightPicker, setShowHighlightPicker] = useState(false);
    const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(() => {
      try {
        const saved = localStorage.getItem('柠檬_toolbarCollapsed');
        return saved ? JSON.parse(saved) : false;
      } catch {
        return false;
      }
    });
    const fileInputRef = React.useRef(null);
    const isComposingRef = useRef(false);

    // 使用 ref 保持最新的 note 和 onUpdate 引用，避免 useEditor 闭包中引用过时
    const noteRef = React.useRef(note);
    const onUpdateRef = React.useRef(onUpdate);
    useEffect(() => {
      noteRef.current = note;
      onUpdateRef.current = onUpdate;
    }, [note, onUpdate]);

    // 切换笔记时同步本地标题，输入时不干扰
    useEffect(() => {
      setLocalTitle(note?.title || '');
    }, [note?.id]);

    // 保存工具栏折叠状态
    useEffect(() => {
      localStorage.setItem(
        '柠檬_toolbarCollapsed',
        JSON.stringify(isToolbarCollapsed)
      );
    }, [isToolbarCollapsed]);

    const editor = useEditor({
      extensions: [
        StarterKit.configure({
          codeBlock: false, // 使用自定义 CodeBlock
        }),
        TextAlign.configure({
          types: ['heading', 'paragraph'],
        }),
        ResizableImage,
        Placeholder.configure({
          placeholder: '输入 / 开始编辑...',
        }),
        Highlight.configure({
          multicolor: true,
        }),
        CodeBlock,
        SlashCommand.configure({
          suggestion: {
            items: getSuggestionItems,
            render: () => {
              let component;
              let popup;

              return {
                onStart: (props) => {
                  component = new ReactRenderer(CommandMenu, {
                    props,
                    editor: props.editor,
                  });

                  if (!props.clientRect) {
                    return;
                  }

                  popup = tippy('body', {
                    getReferenceClientRect: props.clientRect,
                    appendTo: () => document.body,
                    content: component.element,
                    showOnCreate: true,
                    interactive: true,
                    trigger: 'manual',
                    placement: 'bottom-start',
                  });
                },

                onUpdate(props) {
                  component.updateProps(props);

                  if (!props.clientRect) {
                    return;
                  }

                  popup[0].setProps({
                    getReferenceClientRect: props.clientRect,
                  });
                },

                onKeyDown(props) {
                  if (props.event.key === 'Escape') {
                    popup[0].hide();
                    return true;
                  }

                  return component.ref?.onKeyDown(props);
                },

                onExit() {
                  popup[0].destroy();
                  component.destroy();
                },
              };
            },
          },
        }),
      ],
      content: note?.content || '',
      onUpdate: ({ editor }) => {
        const html = editor.getHTML();
        // 通过 ref 获取最新的 note 和 onUpdate，避免闭包引用过时
        const currentNote = noteRef.current;
        const currentOnUpdate = onUpdateRef.current;
        if (currentNote && currentOnUpdate) {
          currentOnUpdate(currentNote.id, { content: html });
        }
      },
    });

    useEffect(() => {
      if (editor && note) {
        const currentContent = editor.getHTML();
        if (currentContent !== note.content) {
          // Defer outside React's commit phase to avoid TipTap's internal
          // flushSync conflicting with an in-progress React render.
          window.queueMicrotask(() => {
            if (!editor.isDestroyed) {
              editor.commands.setContent(note.content || '');
            }
          });
        }
      }
    }, [note?.id, editor]);

    // 暴露方法给父组件
    useImperativeHandle(
      ref,
      () => ({
        insertContent: (content) => {
          if (editor) {
            editor.chain().focus().insertContent(content).run();
          }
        },
        insertImage: (src) => {
          if (editor) {
            editor.chain().focus().setImage({ src }).run();
          }
        },
      }),
      [editor]
    );

    const handleTitleChange = (e) => {
      setLocalTitle(e.target.value); // 始终立即更新显示
      if (!isComposingRef.current && note && onUpdate) {
        onUpdate(note.id, { title: e.target.value });
      }
    };

    const handleTitleCompositionEnd = (e) => {
      isComposingRef.current = false;
      setLocalTitle(e.target.value);
      if (note && onUpdate) {
        onUpdate(note.id, { title: e.target.value });
      }
    };

    const handleImageUpload = async (e) => {
      const file = e.target.files?.[0];
      // Reset input so the same file can be selected again
      e.target.value = '';
      if (!file || !file.type.startsWith('image/') || !note) return;

      const reader = new window.FileReader();
      reader.onload = async (event) => {
        const dataUrl = event.target?.result;
        if (!dataUrl || !editor) return;

        const ext = file.name.split('.').pop() || 'png';
        const fileName = `img-${Date.now()}.${ext}`;
        try {
          const result = await window.electronAPI.attachment.saveEmbedImage({
            noteId: note.id,
            fileName,
            content: dataUrl,
            isBase64: true,
          });
          editor
            .chain()
            .focus()
            .setImage({ src: result.success ? result.lemonUrl : dataUrl })
            .run();
        } catch {
          editor.chain().focus().setImage({ src: dataUrl }).run();
        }
      };
      reader.readAsDataURL(file);
    };

    const addImage = () => {
      fileInputRef.current?.click();
    };

    const handleAIGenerate = () => {
      if (editor) {
        const { from, to } = editor.state.selection;
        const text = editor.state.doc.textBetween(from, to, ' ');

        // 通知父组件打开 AI 面板并传递选中的文本
        if (onAIGenerate) {
          onAIGenerate(text);
        }

        // 打开 AI 面板
        if (onToggleAIPanel) {
          onToggleAIPanel(true);
        }
      }
    };

    if (!note) {
      return (
        <div className="note-editor empty">
          <div className="empty-editor-state">
            <h2>选择或创建一篇笔记</h2>
            <p>在左侧选择一个主题，然后创建或选择笔记开始编辑</p>
          </div>
        </div>
      );
    }

    return (
      <div className="note-editor">
        <div className="editor-header">
          <input
            type="text"
            className="note-title-input"
            value={localTitle}
            onChange={handleTitleChange}
            onCompositionStart={() => { isComposingRef.current = true; }}
            onCompositionEnd={handleTitleCompositionEnd}
            placeholder="无标题"
          />
          {onToggleAIPanel && (
            <button
              className="btn-ai-toggle"
              onClick={onToggleAIPanel}
              title="切换 AI 面板"
              aria-label="切换 AI 面板"
            >
              <Sparkles size={16} strokeWidth={2} />
              <span>AI</span>
            </button>
          )}
        </div>

        {editor && (
          <div className={`editor-toolbar ${isToolbarCollapsed ? 'collapsed' : ''}`}>
            <button
              className="toolbar-toggle"
              onClick={() => setIsToolbarCollapsed(!isToolbarCollapsed)}
              title={isToolbarCollapsed ? '展开工具栏' : '收起工具栏'}
              aria-label={isToolbarCollapsed ? '展开工具栏' : '收起工具栏'}
            >
              {isToolbarCollapsed ? (
                <ChevronDown size={16} strokeWidth={2} />
              ) : (
                <ChevronUp size={16} strokeWidth={2} />
              )}
            </button>

            {!isToolbarCollapsed && (
              <>
                <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={editor.isActive('bold') ? 'is-active' : ''}
              title="加粗 (Ctrl+B)"
              aria-label="加粗"
            >
              <Bold size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={editor.isActive('italic') ? 'is-active' : ''}
              title="斜体 (Ctrl+I)"
              aria-label="斜体"
            >
              <Italic size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={editor.isActive('strike') ? 'is-active' : ''}
              title="删除线"
              aria-label="删除线"
            >
              <Strikethrough size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleCode().run()}
              className={editor.isActive('code') ? 'is-active' : ''}
              title="行内代码"
              aria-label="行内代码"
            >
              <Code size={16} strokeWidth={2.5} />
            </button>

            <div className="toolbar-divider"></div>

            <button
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 1 }).run()
              }
              className={
                editor.isActive('heading', { level: 1 }) ? 'is-active' : ''
              }
              title="标题 1"
              aria-label="标题 1"
            >
              <Heading1 size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              className={
                editor.isActive('heading', { level: 2 }) ? 'is-active' : ''
              }
              title="标题 2"
              aria-label="标题 2"
            >
              <Heading2 size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 3 }).run()
              }
              className={
                editor.isActive('heading', { level: 3 }) ? 'is-active' : ''
              }
              title="标题 3"
              aria-label="标题 3"
            >
              <Heading3 size={16} strokeWidth={2.5} />
            </button>

            <div className="toolbar-divider"></div>

            <div className="color-picker-wrapper">
              <button
                onClick={() => setShowHighlightPicker(!showHighlightPicker)}
                className={editor.isActive('highlight') ? 'is-active' : ''}
                title="高亮背景色"
                aria-label="高亮背景色"
              >
                <Palette size={16} strokeWidth={2.5} />
              </button>
              {showHighlightPicker && (
                <div className="color-picker-dropdown">
                  <button
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .toggleHighlight({ color: '#fef08a' })
                        .run();
                      setShowHighlightPicker(false);
                    }}
                    style={{ backgroundColor: '#fef08a' }}
                  ></button>
                  <button
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .toggleHighlight({ color: '#bfdbfe' })
                        .run();
                      setShowHighlightPicker(false);
                    }}
                    style={{ backgroundColor: '#bfdbfe' }}
                  ></button>
                  <button
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .toggleHighlight({ color: '#fecaca' })
                        .run();
                      setShowHighlightPicker(false);
                    }}
                    style={{ backgroundColor: '#fecaca' }}
                  ></button>
                  <button
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .toggleHighlight({ color: '#bbf7d0' })
                        .run();
                      setShowHighlightPicker(false);
                    }}
                    style={{ backgroundColor: '#bbf7d0' }}
                  ></button>
                  <button
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .toggleHighlight({ color: '#e9d5ff' })
                        .run();
                      setShowHighlightPicker(false);
                    }}
                    style={{ backgroundColor: '#e9d5ff' }}
                  ></button>
                  <button
                    onClick={() => {
                      editor.chain().focus().unsetHighlight().run();
                      setShowHighlightPicker(false);
                    }}
                    className="clear-color"
                  >
                    清除
                  </button>
                </div>
              )}
            </div>

            <div className="toolbar-divider"></div>

            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={editor.isActive('bulletList') ? 'is-active' : ''}
              title="无序列表"
              aria-label="无序列表"
            >
              <List size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={editor.isActive('orderedList') ? 'is-active' : ''}
              title="有序列表"
              aria-label="有序列表"
            >
              <ListOrdered size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={editor.isActive('blockquote') ? 'is-active' : ''}
              title="引用"
              aria-label="引用"
            >
              <Quote size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              className={editor.isActive('codeBlock') ? 'is-active' : ''}
              title="代码块"
              aria-label="代码块"
            >
              <CodeSquare size={16} strokeWidth={2.5} />
            </button>

            <div className="toolbar-divider"></div>

            <button
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              className={
                editor.isActive({ textAlign: 'left' }) ? 'is-active' : ''
              }
              title="左对齐"
              aria-label="左对齐"
            >
              <AlignLeft size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() =>
                editor.chain().focus().setTextAlign('center').run()
              }
              className={
                editor.isActive({ textAlign: 'center' }) ? 'is-active' : ''
              }
              title="居中"
              aria-label="居中对齐"
            >
              <AlignCenter size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              className={
                editor.isActive({ textAlign: 'right' }) ? 'is-active' : ''
              }
              title="右对齐"
              aria-label="右对齐"
            >
              <AlignRight size={16} strokeWidth={2.5} />
            </button>

            <div className="toolbar-divider"></div>

            <button
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              title="分隔线"
              aria-label="插入分隔线"
            >
              <Minus size={16} strokeWidth={2.5} />
            </button>
            <button onClick={addImage} title="插入图片" aria-label="插入图片">
              <ImageIcon size={16} strokeWidth={2.5} />
            </button>
            {onAddAttachment && (
              <button onClick={onAddAttachment} title="添加附件" aria-label="添加附件">
                <Paperclip size={16} strokeWidth={2.5} />
              </button>
            )}
            {onScreenshot && (
              <button onClick={onScreenshot} title="截图" aria-label="截图">
                <Camera size={16} strokeWidth={2.5} />
              </button>
            )}
            <button
              onClick={handleAIGenerate}
              title="AI 生成 (Ctrl+G)"
              className="btn-ai-generate"
              aria-label="AI 生成"
            >
              <Sparkles size={16} strokeWidth={2.5} />
              <span>AI</span>
            </button>
            <button
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              title="撤销 (Ctrl+Z)"
              aria-label="撤销"
            >
              <Undo size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              title="重做 (Ctrl+Y)"
              aria-label="重做"
            >
              <Redo size={16} strokeWidth={2.5} />
            </button>
              </>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleImageUpload}
        />

        <div className="editor-content-wrapper">
          <EditorContent editor={editor} className="editor-content" />
          <AttachmentPanel
            attachments={attachments}
            onAdd={onAddAttachment}
            onDelete={onAttachmentDelete}
            onRename={onAttachmentRename}
            onInsertToNote={onAttachmentInsert}
            onPreview={onAttachmentPreview}
            onDownload={onAttachmentDownload}
            onAnalyze={onAttachmentAnalyze}
            onScreenshot={onScreenshot}
          />
        </div>
      </div>
    );
  }
);

NoteEditor.displayName = 'NoteEditor';

export default NoteEditor;
