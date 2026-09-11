import { describe, expect, it } from 'vitest';
import {
  createBibtexEntry,
  extractDoi,
  formatCitation,
  formatCitationEntries,
  getTitleBasedAttachmentFileName,
  inferTitle,
  isDocumentAttachment,
  mergeBibtexEntries,
  parseBibtexEntry,
  findOrphanAttachments,
  filterAttachmentsForTheme,
} from './bibliographyService';

describe('bibliographyService', () => {
  it('finds only attachments whose note does not exist globally', () => {
    const attachments = [
      { id: 1, note_id: 11, file_name: 'valid.pdf' },
      { id: 2, note_id: '12', file_name: 'valid-string-id.pdf' },
      { id: 3, note_id: 99, file_name: 'orphan.pdf' },
    ];

    expect(findOrphanAttachments(attachments, [{ id: 11 }, { id: 12 }])).toEqual([attachments[2]]);
  });

  it('keeps only document attachments for notes in the selected theme', () => {
    const attachments = [
      { id: 1, note_id: 11, file_name: 'theme-paper.pdf', file_type: 'application/pdf' },
      { id: 2, note_id: 12, file_name: 'other-theme.pdf', file_type: 'application/pdf' },
      { id: 3, note_id: 11, file_name: 'figure.png', file_type: 'image/png' },
    ];

    expect(filterAttachmentsForTheme(attachments, [{ id: 11 }])).toEqual([attachments[0]]);
  });

  it('filters document attachments by mime or extension', () => {
    expect(isDocumentAttachment({ file_type: 'application/pdf', file_name: 'paper.bin' })).toBe(true);
    expect(isDocumentAttachment({ file_type: 'application/octet-stream', file_name: 'paper.docx' })).toBe(true);
    expect(isDocumentAttachment({ file_type: 'image/png', file_name: 'figure.png' })).toBe(false);
  });

  it('extracts DOI from links and labels', () => {
    expect(extractDoi('DOI: 10.1000/xyz.123.')).toBe('10.1000/xyz.123');
    expect(extractDoi('https://doi.org/10.5555/abc')).toBe('10.5555/abc');
  });

  it('infers a title from document text and then file name', () => {
    expect(inferTitle('paper.pdf', '# A useful paper title')).toBe('A useful paper title');
    expect(inferTitle('deep_learning-study.pdf', '')).toBe('deep learning study');
  });

  it('uses the bibliography title for the attachment display name while preserving its extension', () => {
    expect(getTitleBasedAttachmentFileName(
      { file_name: 'opaque-paper.pdf' },
      'A/Readable: Paper Title'
    )).toBe('A-Readable- Paper Title.pdf');
  });

  it('skips publication headers and joins a wrapped paper title', () => {
    const text = [
      'Findings of the Association for Computational Linguistics: ACL 2024, pages 3717-3726',
      'August 11-16, 2024 Association for Computational Linguistics',
      'Pinpointing Diffusion Grid Noise to Enhance Aspect Sentiment Quad',
      'Prediction',
      'Linan Zhu, Xiangfan Chen, Xiaolei Guo',
      'Abstract',
    ].join('\n');

    expect(inferTitle('paper.pdf', text)).toBe(
      'Pinpointing Diffusion Grid Noise to Enhance Aspect Sentiment Quad Prediction'
    );
  });

  it('creates escaped BibTeX and merges entries', () => {
    const entry = createBibtexEntry({ citeKey: 'smith2024', author: 'Smith & Co.', title: 'A {study}', year: 2024 });
    expect(entry).toContain('@article{smith2024');
    expect(entry).toContain('Smith \\& Co.');
    expect(entry).toContain('A \\{study\\}');
    expect(mergeBibtexEntries([entry, '@book{other}'])).toContain('\r\n\r\n@book{other}');
  });

  it('uses booktitle for conference proceedings BibTeX', () => {
    const entry = createBibtexEntry({
      type: 'inproceedings',
      citeKey: 'zhu2024',
      author: 'Linan Zhu',
      title: 'Pinpointing Diffusion Grid Noise',
      journal: 'Findings of ACL 2024',
      year: 2024,
      pages: '3717-3726',
    });

    expect(entry).toContain('booktitle = {Findings of ACL 2024}');
    expect(entry).not.toContain('journal = {Findings of ACL 2024}');
  });

  it('formats citation fields in a custom order with selected fields only', () => {
    const citation = formatCitation(
      {
        author: 'Smith J.',
        title: 'Readable AI Notes',
        year: '2025',
        journal: 'Journal of Note Systems',
        doi: '10.1000/notes',
      },
      {
        order: ['title', 'author', 'year', 'journal', 'doi'],
        enabledFields: ['title', 'year', 'doi'],
        separator: ' | ',
      }
    );

    expect(citation).toBe('Readable AI Notes | 2025 | DOI: 10.1000/notes');
  });

  it('formats multiple citation entries with a custom separator between entries', () => {
    const entries = formatCitationEntries(
      [
        { author: 'Smith J.', year: '2025', title: 'First Paper' },
        { author: 'Lee K.', year: '2024', title: 'Second Paper' },
      ],
      { order: ['author', 'year', 'title'], separator: '. ', entrySeparator: '\n' }
    );

    expect(entries).toBe('Smith J.. 2025. First Paper\nLee K.. 2024. Second Paper');
  });

  it('parses edited BibTeX into structured bibliography fields', async () => {
    const fields = await parseBibtexEntry(`@article{zhang2023,
      author = {Zhang, Haoyu and Wang, Yu},
      title = {Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis},
      journal = {Proceedings of EMNLP},
      year = {2023},
      volume = {12},
      number = {3},
      pages = {756--767},
      publisher = {Association for Computational Linguistics},
      doi = {10.1000/example},
      url = {https://example.org/paper}
    }`);

    expect(fields).toEqual(expect.objectContaining({
      citeKey: 'zhang2023',
      type: 'article',
      author: 'Haoyu Zhang and Yu Wang',
      title: 'Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis',
      journal: 'Proceedings of EMNLP',
      year: 2023,
      volume: '12',
      number: '3',
      pages: '756-767',
      publisher: 'Association for Computational Linguistics',
      doi: '10.1000/example',
      url: 'https://example.org/paper',
    }));
  });

  it('rejects malformed BibTeX instead of silently discarding edits', async () => {
    await expect(parseBibtexEntry('not a BibTeX entry')).rejects.toThrow('无法解析 BibTeX');
  });
});
