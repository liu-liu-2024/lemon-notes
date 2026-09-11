import { describe, expect, it } from 'vitest';
import {
  createAttachmentReferenceLink,
  formatAttachmentReferenceLabel,
  getAttachmentReferenceNumber,
} from './attachmentReferences';

describe('attachmentReferences', () => {
  const attachments = [
    { id: 10, file_name: 'first.pdf', file_path: 'D:/docs/first.pdf' },
    { id: 20, file_name: 'paper & notes.pdf', file_path: 'D:/docs/paper & notes.pdf' },
  ];

  it('numbers attachments by their order in the current note', () => {
    expect(getAttachmentReferenceNumber(attachments, attachments[0])).toBe(1);
    expect(getAttachmentReferenceNumber(attachments, attachments[1])).toBe(2);
  });

  it('formats the link text with the attachment number and name', () => {
    expect(formatAttachmentReferenceLabel(attachments, attachments[1])).toBe('[2] paper & notes.pdf');
  });

  it('uses the bibliography article title before attachment or file names', () => {
    const attachment = {
      id: 20,
      content_name: 'Content Name',
      title: 'Attachment Title',
      file_name: 'paper.pdf',
      file_path: 'D:/docs/paper.pdf',
      metadata: {
        bibliography: {
          fields: {
            title: 'Article Title From Bibliography',
          },
        },
      },
    };

    expect(formatAttachmentReferenceLabel(attachments, attachment)).toBe(
      '[2] Article Title From Bibliography'
    );
  });

  it('creates an escaped clickable attachment reference link', () => {
    const html = createAttachmentReferenceLink(attachments, {
      id: 30,
      file_name: 'A <quoted> & final.pdf',
      file_path: 'D:/docs/A "quoted" & final.pdf',
    });

    expect(html).toContain('class="attachment-link"');
    expect(html).toContain('data-attachment-id="30"');
    expect(html).toContain('data-file-path="D:/docs/A &quot;quoted&quot; &amp; final.pdf"');
    expect(html).toContain('[3] A &lt;quoted&gt; &amp; final.pdf');
  });
});
