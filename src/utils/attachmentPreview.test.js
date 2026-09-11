import { describe, expect, it } from 'vitest';
import { getAttachmentUrl, getPreviewKind } from './attachmentPreview';

describe('attachment preview routing', () => {
  it('routes supported attachment types to in-app viewers', () => {
    expect(getPreviewKind({ file_type: 'application/pdf', file_name: 'brief.pdf' })).toBe('pdf');
    expect(getPreviewKind({ file_type: 'image/png', file_name: 'cover.png' })).toBe('image');
    expect(getPreviewKind({ file_type: 'text/markdown', file_name: 'notes.md' })).toBe('markdown');
    expect(getPreviewKind({ file_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', file_name: 'brief.docx' })).toBe('docx');
    expect(getPreviewKind({ file_type: 'application/msword', file_name: 'legacy.doc' })).toBe('unsupported');
  });

  it('creates an encoded attachment protocol URL', () => {
    expect(getAttachmentUrl({ note_id: 7, file_name: '一页 #1.pdf' })).toBe('lemon://attachment/7/%E4%B8%80%E9%A1%B5%20%231.pdf');
  });
});
