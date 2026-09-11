import { useEffect, useState } from 'react';
import DOMPurify from 'dompurify';
import mammoth from 'mammoth';
import { marked } from 'marked';
import { ExternalLink, Maximize2, Minimize2, X } from 'lucide-react';
import { getAttachmentUrl, getPreviewKind } from '../utils/attachmentPreview';
import './AttachmentViewer.css';

const dataUrlToBuffer = (value) => {
  const base64 = value.split(',')[1] || '';
  const binary = window.atob(base64);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0)).buffer;
};

function AttachmentViewer({ attachment, mode, onClose, onModeChange, onOpenExternal }) {
  const kind = getPreviewKind(attachment);
  const [content, setContent] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setContent(null);
    setError('');
    if (kind === 'pdf' || kind === 'unsupported') return undefined;

    const load = async () => {
      try {
        const asBase64 = kind === 'image' || kind === 'docx';
        const result = await window.electronAPI.attachment.readFile({ filePath: attachment.file_path, asBase64 });
        if (!result.success) throw new Error(result.error || '无法读取文件');
        if (!active) return;
        if (kind === 'markdown') setContent(DOMPurify.sanitize(marked.parse(result.content)));
        else if (kind === 'docx') {
          const converted = await mammoth.convertToHtml({ arrayBuffer: dataUrlToBuffer(result.content) });
          if (active) setContent(DOMPurify.sanitize(converted.value));
        } else setContent(result.content);
      } catch (loadError) {
        if (active) setError(loadError.message || '预览加载失败');
      }
    };
    load();
    return () => { active = false; };
  }, [attachment, kind]);

  const renderContent = () => {
    if (kind === 'pdf') return <iframe title={attachment.file_name} src={getAttachmentUrl(attachment)} />;
    if (kind === 'unsupported' || error) return <div className="attachment-viewer__empty"><p>{error || '该文件暂不支持应用内预览。'}</p><button type="button" onClick={() => onOpenExternal(attachment)}>使用系统应用打开</button></div>;
    if (!content) return <div className="attachment-viewer__loading">正在加载预览…</div>;
    if (kind === 'image') return <img src={content} alt={attachment.file_name} />;
    return <article className="attachment-viewer__document" dangerouslySetInnerHTML={{ __html: content }} />;
  };

  return <section className={`attachment-viewer attachment-viewer--${mode}`} aria-label="附件查看器">
    <header className="attachment-viewer__header"><span>{attachment.file_name}</span><div>
      <button type="button" aria-label="分栏预览" onClick={() => onModeChange('split')}>分栏</button>
      <button type="button" aria-label="全屏预览" onClick={() => onModeChange(mode === 'fullscreen' ? 'overlay' : 'fullscreen')}>{mode === 'fullscreen' ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
      <button type="button" aria-label="在系统中打开" onClick={() => onOpenExternal(attachment)}><ExternalLink size={16} /></button>
      <button type="button" aria-label="关闭预览" onClick={onClose}><X size={16} /></button>
    </div></header>
    <div className="attachment-viewer__body">{renderContent()}</div>
  </section>;
}

export default AttachmentViewer;
