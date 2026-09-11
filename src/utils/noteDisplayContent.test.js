import { describe, expect, it } from 'vitest';
import {
  LARGE_NOTE_CONTENT_THRESHOLD,
  createEditorContentForNote,
} from './noteDisplayContent';

describe('noteDisplayContent', () => {
  it('keeps normal note content unchanged', () => {
    const note = { id: 1, content: '<p>normal note</p>' };

    expect(createEditorContentForNote(note, [])).toBe('<p>normal note</p>');
  });

  it('folds oversized legacy attachment content into numbered links', () => {
    const note = {
      id: 7,
      content: `<p>${'PDF text '.repeat(LARGE_NOTE_CONTENT_THRESHOLD / 4)}</p>`,
    };
    const attachments = [
      {
        id: 70,
        note_id: 7,
        file_name: 'paper.pdf',
        file_path: 'D:/papers/paper.pdf',
        file_type: 'application/pdf',
        metadata: {
          bibliography: {
            fields: {
              title: 'Paper Title From Metadata',
            },
          },
        },
      },
    ];

    const content = createEditorContentForNote(note, attachments);

    expect(content.length).toBeLessThan(1000);
    expect(content).toContain('[1] Paper Title From Metadata');
    expect(content).toContain('class="attachment-link"');
    expect(content).toContain('class="attachment-reference"');
    expect(content).not.toContain('PDF text PDF text PDF text');
  });

  it('replaces legacy embedded attachment images with numbered links', () => {
    const note = {
      id: 8,
      content: '<p><img src="lemon://img/8/figure.png"></p>',
    };
    const attachments = [
      {
        id: 80,
        note_id: 8,
        file_name: 'figure.png',
        file_path: 'D:/papers/figure.png',
        file_type: 'image/png',
        metadata: {
          bibliography: {
            fields: {
              title: 'Figure Article Title',
            },
          },
        },
      },
    ];

    const content = createEditorContentForNote(note, attachments);

    expect(content).toContain('[1] Figure Article Title');
    expect(content).toContain('class="attachment-link"');
    expect(content).not.toContain('<img');
    expect(content).not.toContain('lemon://img');
  });

  it('replaces legacy pdf book markers with numbered links', () => {
    const note = {
      id: 9,
      content: '<p>Before attachment</p><p>📕 old-paper.pdf</p>',
    };
    const attachments = [
      {
        id: 90,
        note_id: 9,
        file_name: 'old-paper.pdf',
        file_path: 'D:/papers/old-paper.pdf',
        file_type: 'application/pdf',
        metadata: {
          bibliography: {
            fields: {
              title: 'Old Paper Article Title',
            },
          },
        },
      },
    ];

    const content = createEditorContentForNote(note, attachments);

    expect(content).toContain('Before attachment');
    expect(content).toContain('[1] Old Paper Article Title');
    expect(content).toContain('class="attachment-link"');
    expect(content).not.toContain('📕');
    expect(content).not.toContain('old-paper.pdf</p>');
  });

  it('rewrites legacy attachment link labels with the reference number and article title', () => {
    const note = {
      id: 10,
      content:
        '<p><a href="#" class="attachment-link" data-attachment-id="100" ' +
        'data-file-path="D:/papers/legacy.pdf" style="color: #4a9eff;">' +
        '\u{1F4D5} legacy.pdf</a></p>',
    };
    const attachments = [
      {
        id: 100,
        note_id: 10,
        file_name: 'legacy.pdf',
        file_path: 'D:/papers/legacy.pdf',
        file_type: 'application/pdf',
        metadata: {
          bibliography: {
            fields: {
              title: 'Article Title From Bibliography',
            },
          },
        },
      },
    ];

    const content = createEditorContentForNote(note, attachments);

    expect(content).toContain('[1] Article Title From Bibliography');
    expect(content).toContain('class="attachment-link"');
    expect(content).toContain('data-attachment-id="100"');
    expect(content).not.toContain('\u{1F4D5}');
    expect(content).not.toContain('>legacy.pdf</a>');
  });

  it('reorders citation links in the note when attachment order changes', () => {
    const note = {
      id: 11,
      content:
        '<p>References: ' +
        '<a class="attachment-link" data-attachment-id="110">[1] first.pdf</a> and ' +
        '<a class="attachment-link" data-attachment-id="111">[2] second.pdf</a></p>',
    };
    const attachments = [
      { id: 111, note_id: 11, file_name: 'second.pdf' },
      { id: 110, note_id: 11, file_name: 'first.pdf' },
    ];

    const content = createEditorContentForNote(note, attachments);
    const document = new DOMParser().parseFromString(content, 'text/html');
    const links = [...document.querySelectorAll('a.attachment-link')];

    expect(links.map((link) => link.dataset.attachmentId)).toEqual(['111', '110']);
    expect(links.map((link) => link.textContent)).toEqual([
      '[1] second.pdf',
      '[2] first.pdf',
    ]);
  });

  it('splits adjacent attachment links into evenly spaced reference paragraphs', () => {
    const note = {
      id: 12,
      content:
        '<p><a class="attachment-link" data-attachment-id="120">[1] third.pdf</a>' +
        '<br><a class="attachment-link" data-attachment-id="121">[2] fourth.pdf</a></p>',
    };
    const attachments = [
      { id: 120, note_id: 12, file_name: 'third.pdf' },
      { id: 121, note_id: 12, file_name: 'fourth.pdf' },
    ];

    const content = createEditorContentForNote(note, attachments);
    const document = new DOMParser().parseFromString(content, 'text/html');
    const paragraphs = [...document.querySelectorAll('p')].filter((paragraph) =>
      paragraph.querySelector('a.attachment-link')
    );

    expect(paragraphs).toHaveLength(2);
    expect(paragraphs.every((paragraph) =>
      paragraph.classList.contains('attachment-reference')
    )).toBe(true);
    expect(paragraphs.map((paragraph) => paragraph.textContent)).toEqual([
      '[1] third.pdf',
      '[2] fourth.pdf',
    ]);
  });
});
