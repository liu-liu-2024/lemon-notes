const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function getPreviewKind(attachment) {
  const type = attachment.file_type || '';
  const extension = attachment.file_name?.split('.').pop()?.toLowerCase();
  if (type === 'application/pdf' || extension === 'pdf') return 'pdf';
  if (type.startsWith('image/')) return 'image';
  if (type === 'text/markdown' || ['md', 'markdown'].includes(extension)) {
    return 'markdown';
  }
  if (type === DOCX_MIME || extension === 'docx') return 'docx';
  return 'unsupported';
}

export function getAttachmentUrl({ note_id, file_name }) {
  return `lemon://attachment/${encodeURIComponent(String(note_id))}/${encodeURIComponent(file_name)}`;
}
