import { forwardRef, useImperativeHandle } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { attachmentService, noteService, themeService } from './services/dataService';

vi.mock('./services/dataService', () => ({
  themeService: {
    getAll: vi.fn().mockResolvedValue([{ id: 1, name: '深度学习主题' }]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  noteService: {
    getAll: vi.fn().mockResolvedValue([]),
    getByThemeId: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  attachmentService: {
    getAll: vi.fn().mockResolvedValue([]),
    getByNoteId: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteByNoteId: vi.fn(),
  },
}));

const noteEditorApi = vi.hoisted(() => ({
  insertContent: vi.fn(),
  insertImage: vi.fn(),
  getHTML: vi.fn(),
}));

vi.mock('./services/backupService', () => ({
  default: {
    startAutoBackup: vi.fn(),
    stopAutoBackup: vi.fn(),
  },
}));

vi.mock('./components/NoteEditor', () => ({
  default: forwardRef((props, ref) => {
    useImperativeHandle(ref, () => ({
      ...noteEditorApi,
      getHTML: noteEditorApi.getHTML,
    }));
    return (
      <main data-testid="note-editor" data-note-id={props.note?.id || ''}>
        {props.note?.content || ''}
      </main>
    );
  }),
}));

vi.mock('./components/AIPanel', () => ({
  default: () => <section data-testid="ai-panel" />,
}));

vi.mock('./components/AIModelManager', () => ({
  default: () => null,
}));

vi.mock('./components/AttachmentAnalyzeDialog', () => ({
  default: () => null,
}));

vi.mock('./components/ScreenshotDialog', () => ({
  default: () => null,
}));

vi.mock('./components/WebCrawlDialog', () => ({
  default: () => null,
}));

vi.mock('./components/AttachmentViewer', () => ({
  default: () => null,
}));

vi.mock('./components/DockableAIWindow', () => ({
  default: ({ children }) => <aside>{children}</aside>,
}));

vi.mock('./components/DockableAttachmentWindow', () => ({
  default: () => null,
}));

vi.mock('./components/BibliographyDialog', () => ({
  default: ({ isOpen, theme, attachments, noteTitles, onLookup, onExport }) => (
    isOpen ? (
      <section role="dialog" aria-label="参考文献引用导出">
        <h2 data-testid="bibliography-theme">{theme?.name}</h2>
        <button onClick={() => onExport('custom citation text', theme?.name, 'txt')}>导出自定义格式</button>
        {attachments.map((attachment) => (
          <div key={attachment.id}>
            <span>{attachment.file_name}</span>
            <button onClick={() => Promise.resolve(onLookup(attachment, noteTitles[attachment.note_id] || '')).catch(() => {})}>
              抓取 {attachment.file_name}
            </button>
            <button aria-label="更新引用" onClick={() => Promise.resolve(onLookup(attachment, noteTitles[attachment.note_id] || '', { title: 'Edited title', force: true })).catch(() => {})}>
              更新引用
            </button>
          </div>
        ))}
      </section>
    ) : null
  ),
}));

describe('App', () => {
  beforeEach(() => {
    delete window.electronAPI;
    localStorage.clear();
    vi.clearAllMocks();
    themeService.getAll.mockResolvedValue([{ id: 1, name: '深度学习主题' }]);
    noteService.getByThemeId.mockResolvedValue([]);
    noteService.getAll.mockResolvedValue([]);
    attachmentService.getAll.mockResolvedValue([]);
    attachmentService.getByNoteId.mockResolvedValue([]);
    attachmentService.create.mockReset();
    attachmentService.update.mockReset();
    attachmentService.delete.mockReset();
    noteEditorApi.insertContent.mockReset();
    noteEditorApi.insertImage.mockReset();
    noteEditorApi.getHTML.mockReset();
  });

  it('renders in a browser context when Electron APIs are unavailable', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('深度学习主题')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: '参考文献引用导出' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '导出"深度学习主题"参考文献引用' })).toBeEnabled();
    expect(screen.getByTestId('note-editor')).toBeInTheDocument();
  });

  it('opens bibliography export with only the clicked theme attachments', async () => {
    themeService.getAll.mockResolvedValue([
      { id: 1, name: '主题一' },
      { id: 2, name: '主题二' },
    ]);
    noteService.getByThemeId.mockImplementation(async (themeId) => (
      themeId === 2
        ? [{ id: 21, title: '主题二笔记' }]
        : [{ id: 11, title: '主题一笔记' }]
    ));
    attachmentService.getAll.mockResolvedValue([
      { id: 101, note_id: 11, file_name: 'theme-one.pdf', file_type: 'application/pdf', metadata: {} },
      { id: 102, note_id: 21, file_name: 'theme-two.pdf', file_type: 'application/pdf', metadata: {} },
      { id: 103, note_id: 21, file_name: 'theme-two-image.png', file_type: 'image/png', metadata: {} },
    ]);

    render(<App />);

    await screen.findByText('主题二');
    fireEvent.click(screen.getByRole('button', { name: '导出"主题二"参考文献引用' }));

    await waitFor(() => {
      expect(screen.getByTestId('bibliography-theme')).toHaveTextContent('主题二');
    });
    expect(screen.getByText('theme-two.pdf')).toBeInTheDocument();
    expect(screen.queryByText('theme-one.pdf')).not.toBeInTheDocument();
    expect(screen.queryByText('theme-two-image.png')).not.toBeInTheDocument();
  });

  it('removes globally orphaned attachment records while retaining valid theme records', async () => {
    themeService.getAll.mockResolvedValue([{ id: 1, name: '主题一' }, { id: 2, name: '主题二' }]);
    noteService.getAll.mockResolvedValue([{ id: 11, theme_id: 1, title: '有效笔记' }, { id: 21, theme_id: 2, title: '另一主题笔记' }]);
    noteService.getByThemeId.mockImplementation(async (themeId) => themeId === 1 ? [{ id: 11, title: '有效笔记' }] : [{ id: 21, title: '另一主题笔记' }]);
    attachmentService.getAll.mockResolvedValue([
      { id: 101, note_id: 11, file_name: 'valid.pdf', file_type: 'application/pdf' },
      { id: 102, note_id: 21, file_name: 'other-theme.pdf', file_type: 'application/pdf' },
      { id: 103, note_id: 999, file_name: 'orphan.pdf', file_type: 'application/pdf' },
    ]);
    attachmentService.delete.mockResolvedValue(undefined);

    render(<App />);
    await screen.findByText('主题一');
    fireEvent.click(screen.getByRole('button', { name: '导出"主题一"参考文献引用' }));

    await waitFor(() => expect(attachmentService.delete).toHaveBeenCalledWith(103));
    expect(attachmentService.delete).not.toHaveBeenCalledWith(101);
    expect(attachmentService.delete).not.toHaveBeenCalledWith(102);
    expect(screen.getByText('valid.pdf')).toBeInTheDocument();
    expect(screen.queryByText('orphan.pdf')).not.toBeInTheDocument();
  });

  it('uses an explicit edited title without extracting or reusing the old DOI', async () => {
    const lookup = vi.fn().mockResolvedValue({ success: false, error: 'No match' });
    const extractPdfText = vi.fn().mockResolvedValue({ pages: [{ text: 'PDF title must not win' }] });
    window.electronAPI = { bibliography: { lookup }, attachment: { extractPdfText } };
    themeService.getAll.mockResolvedValue([{ id: 1, name: '主题一' }]);
    noteService.getAll.mockResolvedValue([{ id: 11, title: '笔记' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: '笔记' }]);
    attachmentService.getAll.mockResolvedValue([{ id: 101, note_id: 11, file_name: 'paper.pdf', file_path: '/tmp/paper.pdf', file_type: 'application/pdf', metadata: { bibliography: { fields: { doi: '10.1000/old' } } } }]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);
    await screen.findByText('主题一');
    fireEvent.click(screen.getByRole('button', { name: '导出"主题一"参考文献引用' }));
    fireEvent.click(await screen.findByRole('button', { name: '更新引用' }));

    await waitFor(() => expect(lookup).toHaveBeenCalledWith({ doi: '', title: 'Edited title' }));
    expect(extractPdfText).not.toHaveBeenCalled();
  });

  it('maps complete online metadata into fields and generated BibTeX', async () => {
    const lookup = vi.fn().mockResolvedValue({
      success: true,
      source: 'Crossref',
      item: {
        type: 'journal-article',
        title: ['Efficient Multimodal Transformer With Dual-Level Feature Restoration for Robust Multimodal Sentiment Analysis'],
        author: [
          { given: 'Licai', family: 'Sun' },
          { given: 'Zheng', family: 'Lian' },
        ],
        published: { 'date-parts': [[2024]] },
        'container-title': ['IEEE Transactions on Affective Computing'],
        volume: '15',
        issue: '2',
        page: '123-130',
        publisher: 'IEEE',
        DOI: '10.1109/TAFFC.2023.3274829',
        URL: 'https://doi.org/10.1109/TAFFC.2023.3274829',
      },
    });
    window.electronAPI = { bibliography: { lookup }, attachment: { extractPdfText: vi.fn().mockResolvedValue({ title: 'Efficient Multimodal Transformer With Dual-Level Feature Restoration for Robust Multimodal Sentiment Analysis', pages: [{ text: 'Efficient Multimodal Transformer With Dual-Level Feature Restoration for Robust Multimodal Sentiment Analysis' }] }) } };
    themeService.getAll.mockResolvedValue([{ id: 1, name: '主题一' }]);
    noteService.getAll.mockResolvedValue([{ id: 11, title: '笔记' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: '笔记' }]);
    attachmentService.getAll.mockResolvedValue([{ id: 101, note_id: 11, file_name: 'paper.pdf', file_path: '/tmp/paper.pdf', file_type: 'application/pdf', metadata: {} }]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);
    await screen.findByText('主题一');
    fireEvent.click(screen.getByRole('button', { name: '导出"主题一"参考文献引用' }));
    fireEvent.click(await screen.findByRole('button', { name: '抓取 paper.pdf' }));

    await waitFor(() => expect(attachmentService.update).toHaveBeenCalledWith(
      101,
      expect.objectContaining({
        file_name: 'Efficient Multimodal Transformer With Dual-Level Feature Restoration for Robust Multimodal Sentiment Analysis.pdf',
        metadata: expect.objectContaining({
          bibliography: expect.objectContaining({
            status: 'ready',
            fields: expect.objectContaining({
              author: 'Licai Sun and Zheng Lian',
              title: 'Efficient Multimodal Transformer With Dual-Level Feature Restoration for Robust Multimodal Sentiment Analysis',
              journal: 'IEEE Transactions on Affective Computing',
              year: 2024,
              volume: '15',
              number: '2',
              pages: '123-130',
              publisher: 'IEEE',
              doi: '10.1109/TAFFC.2023.3274829',
              url: 'https://doi.org/10.1109/TAFFC.2023.3274829',
            }),
            bibtex: expect.stringContaining('10.1109/TAFFC.2023.3274829'),
          }),
        }),
      })
    ));
  });

  it('looks up bibliography with the title extracted from document text before note or file names', async () => {
    const lookup = vi.fn().mockResolvedValue({
      success: true,
      source: 'crossref',
      item: {
        title: 'Extracted Paper Title',
        author: [{ given: 'Ada', family: 'Lovelace' }],
        published: { 'date-parts': [[2024]] },
      },
    });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: {
        extractPdfText: vi.fn().mockResolvedValue({
          pages: [{ text: 'Extracted Paper Title\nAda Lovelace\nAbstract\nThis paper studies citations.' }],
        }),
      },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: '主题一' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: '笔记标题不应使用' }]);
    attachmentService.getAll.mockResolvedValue([
      { id: 101, note_id: 11, file_name: 'bad-file-name.pdf', file_path: '/tmp/bad-file-name.pdf', file_type: 'application/pdf', metadata: {} },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('主题一');
    fireEvent.click(screen.getByRole('button', { name: '导出"主题一"参考文献引用' }));
    await screen.findByText('bad-file-name.pdf');
    fireEvent.click(screen.getByRole('button', { name: '抓取 bad-file-name.pdf' }));

    await waitFor(() => {
      expect(lookup).toHaveBeenCalledWith({ doi: '', title: 'Extracted Paper Title' });
    });
  });

  it('extracts the PDF title before lookup even when online metadata is cached', async () => {
    const lookup = vi.fn().mockResolvedValue({
      success: true,
      source: 'Crossref',
      item: {
        title: ['Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis'],
        author: [{ given: 'Ada', family: 'Lovelace' }],
        published: { 'date-parts': [[2024]] },
      },
    });
    const extractPdfText = vi.fn().mockResolvedValue({
      title: 'Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis',
      pages: [{ text: 'Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis\nAbstract\nDocument body' }],
    });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: { extractPdfText },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'Note title' }]);
    attachmentService.getAll.mockResolvedValue([
      {
        id: 101,
        note_id: 11,
        file_name: 'opaque-name.pdf',
        file_path: '/tmp/opaque-name.pdf',
        file_type: 'application/pdf',
        metadata: {
          bibliography: {
            status: 'ready',
            source: 'OpenAlex',
            lookupTitle: 'Known title',
            fields: { doi: '10.1000/wrong-cache', title: 'Known title' },
          },
        },
      },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(extractPdfText).toHaveBeenCalledWith({ filePath: '/tmp/opaque-name.pdf' });
      expect(lookup).toHaveBeenCalledWith({
        doi: '',
        title: 'Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis',
      });
    });
    expect(extractPdfText.mock.invocationCallOrder[0]).toBeLessThan(lookup.mock.invocationCallOrder[0]);
  });

  it('keeps the PDF title when lookup fails despite existing cached metadata', async () => {
    const lookup = vi.fn().mockResolvedValue({ success: false, error: 'No matching publication' });
    const extractPdfText = vi.fn().mockResolvedValue({
      pages: [{ text: 'Title recovered after online lookup failed\nAbstract\nDocument body' }],
    });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: { extractPdfText },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'Note title' }]);
    attachmentService.getAll.mockResolvedValue([
      {
        id: 101,
        note_id: 11,
        file_name: 'opaque-name.pdf',
        file_path: '/tmp/opaque-name.pdf',
        file_type: 'application/pdf',
        metadata: { bibliography: { fields: { doi: '10.1000/existing', title: 'Known title' } } },
      },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(extractPdfText).toHaveBeenCalledWith({ filePath: '/tmp/opaque-name.pdf' });
      expect(attachmentService.update).toHaveBeenCalledWith(
        101,
        expect.objectContaining({
          metadata: expect.objectContaining({
            bibliography: expect.objectContaining({
              status: 'error',
              source: 'document-text',
              fields: expect.objectContaining({ title: 'Title recovered after online lookup failed' }),
            }),
          }),
        })
      );
    });
  });

  it('keeps lookup failures visible while retaining the title extracted from document text', async () => {
    const lookup = vi.fn().mockResolvedValue({
      success: false,
      error: 'No matching publication',
    });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: {
        extractPdfText: vi.fn().mockResolvedValue({
          pages: [{ text: 'Title recovered from the PDF\nAbstract\nDocument body' }],
        }),
      },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'Note title' }]);
    attachmentService.getAll.mockResolvedValue([
      {
        id: 101,
        note_id: 11,
        file_name: 'opaque-name.pdf',
        file_path: '/tmp/opaque-name.pdf',
        file_type: 'application/pdf',
        metadata: {},
      },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme.*参考文献引用/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(attachmentService.update).toHaveBeenCalledWith(
        101,
        expect.objectContaining({
          metadata: expect.objectContaining({
            bibliography: expect.objectContaining({
              status: 'error',
              source: 'document-text',
              fields: expect.objectContaining({ title: 'Title recovered from the PDF' }),
              bibtex: expect.stringContaining('Title recovered from the PDF'),
            }),
          }),
        })
      );
    });
    expect(lookup).toHaveBeenCalledWith({ doi: '', title: 'Title recovered from the PDF' });
  });

  it('uses the structured PDF title instead of the first plain-text line', async () => {
    const lookup = vi.fn().mockResolvedValue({ success: false, error: 'No matching publication' });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: {
        extractPdfText: vi.fn().mockResolvedValue({
          title: 'A Sample Article Using IEEEtran.cls for IEEE Journals and Transactions',
          pages: [{ text: 'JOURNAL OF LATEX CLASS FILES, VOL. 14, NO. 8\nA Sample Article Using IEEEtran.cls\nfor IEEE Journals and Transactions' }],
        }),
      },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'First note' }]);
    attachmentService.getAll.mockResolvedValue([
      { id: 101, note_id: 11, file_name: 'bare_jrnl_new_sample4.pdf', file_path: '/tmp/first.pdf', file_type: 'application/pdf', metadata: {} },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(lookup).toHaveBeenCalledWith({
        doi: '',
        title: 'A Sample Article Using IEEEtran.cls for IEEE Journals and Transactions',
      });
    });
  });

  it('rejects an unrelated online result and keeps the title extracted from the first note PDF', async () => {
    const extractedTitle = 'A Sample Article Using IEEEtran.cls for IEEE Journals and Transactions';
    const lookup = vi.fn().mockResolvedValue({
      success: true,
      source: 'OpenAlex',
      item: {
        title: 'rticles: Article Formats for R Markdown',
        authorships: [{ author: { display_name: 'JJ Allaire' } }],
        publication_year: 2016,
        doi: 'https://doi.org/10.32614/cran.package.rticles',
      },
    });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: {
        extractPdfText: vi.fn().mockResolvedValue({
          title: extractedTitle,
          pages: [{ text: `JOURNAL OF LATEX CLASS FILES, VOL. 14, NO. 8\n${extractedTitle}` }],
        }),
      },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'First note' }]);
    attachmentService.getAll.mockResolvedValue([
      {
        id: 101,
        note_id: 11,
        file_name: 'bare_jrnl_new_sample4 - 副本.pdf',
        file_path: '/tmp/first.pdf',
        file_type: 'application/pdf',
        metadata: {
          bibliography: {
            status: 'ready',
            source: 'OpenAlex',
            fields: {
              title: 'rticles: Article Formats for R Markdown',
              doi: '10.32614/cran.package.rticles',
            },
          },
        },
      },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(attachmentService.update).toHaveBeenCalledWith(
        101,
        expect.objectContaining({
          metadata: expect.objectContaining({
            bibliography: expect.objectContaining({
              status: 'error',
              source: 'document-text',
              fields: expect.objectContaining({ title: extractedTitle }),
              bibtex: expect.stringContaining(extractedTitle),
            }),
          }),
        })
      );
    });
  });

  it('keeps lookup failures visible while falling back to the file name without document text', async () => {
    const lookup = vi.fn().mockResolvedValue({
      success: false,
      error: 'No matching publication',
    });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: {
        extractPdfText: vi.fn().mockRejectedValue(new Error('PDF text extraction failed')),
      },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'Note title' }]);
    attachmentService.getAll.mockResolvedValue([
      {
        id: 101,
        note_id: 11,
        file_name: 'opaque-name.pdf',
        file_path: '/tmp/opaque-name.pdf',
        file_type: 'application/pdf',
        metadata: {},
      },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme.*参考文献引用/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(attachmentService.update).toHaveBeenCalledWith(
        101,
        expect.objectContaining({
          metadata: expect.objectContaining({
            bibliography: expect.objectContaining({
              status: 'error',
              source: 'file-name',
              fields: expect.objectContaining({ title: 'opaque name' }),
            }),
          }),
        })
      );
    });
    expect(lookup).toHaveBeenCalledWith({ doi: '', title: 'opaque name' });
  });

  it('replaces a previous file-name fallback when document text later yields a title', async () => {
    const lookup = vi.fn().mockResolvedValue({
      success: false,
      error: 'No matching publication',
    });
    window.electronAPI = {
      bibliography: { lookup },
      attachment: {
        extractPdfText: vi.fn().mockResolvedValue({
          pages: [{ text: 'Title recovered on retry\nAbstract\nDocument body' }],
        }),
      },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'Note title' }]);
    attachmentService.getAll.mockResolvedValue([
      {
        id: 101,
        note_id: 11,
        file_name: 'opaque-name.pdf',
        file_path: '/tmp/opaque-name.pdf',
        file_type: 'application/pdf',
        metadata: {
          bibliography: {
            status: 'error',
            source: 'file-name',
            fields: { title: 'opaque name' },
          },
        },
      },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(attachmentService.update).toHaveBeenCalledWith(
        101,
        expect.objectContaining({
          metadata: expect.objectContaining({
            bibliography: expect.objectContaining({
              source: 'document-text',
              fields: expect.objectContaining({ title: 'Title recovered on retry' }),
            }),
          }),
        })
      );
    });
  });

  it('saves fallback metadata when the bibliography service throws a network error', async () => {
    const lookup = vi.fn().mockRejectedValue(new Error('Network unavailable'));
    window.electronAPI = {
      bibliography: { lookup },
      attachment: {
        extractPdfText: vi.fn().mockResolvedValue({
          pages: [{ text: 'Recovered title from text' }],
        }),
      },
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: 'Note title' }]);
    attachmentService.getAll.mockResolvedValue([
      {
        id: 101,
        note_id: 11,
        file_name: 'opaque-name.pdf',
        file_path: '/tmp/opaque-name.pdf',
        file_type: 'application/pdf',
        metadata: {},
      },
    ]);
    attachmentService.update.mockResolvedValue({});

    render(<App />);

    await screen.findByText('Research theme');
    fireEvent.click(screen.getByRole('button', { name: /Research theme.*参考文献引用/ }));
    fireEvent.click(await screen.findByRole('button', { name: /抓取/ }));

    await waitFor(() => {
      expect(attachmentService.update).toHaveBeenCalledWith(
        101,
        expect.objectContaining({
          metadata: expect.objectContaining({
            bibliography: expect.objectContaining({
              status: 'error',
              fields: expect.objectContaining({ title: 'Recovered title from text' }),
            }),
          }),
        })
      );
    });
  });

  it('saves custom bibliography exports as text files', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    window.electronAPI = { bibliography: { save } };
    attachmentService.getAll.mockResolvedValue([
      { id: 101, note_id: 11, file_name: 'theme-paper.pdf', file_type: 'application/pdf', metadata: {} },
    ]);
    noteService.getByThemeId.mockResolvedValue([{ id: 11, title: '论文笔记' }]);

    render(<App />);

    await screen.findByText('深度学习主题');
    fireEvent.click(screen.getByRole('button', { name: '导出"深度学习主题"参考文献引用' }));
    fireEvent.click(await screen.findByRole('button', { name: '导出自定义格式' }));

    await waitFor(() => {
      expect(save).toHaveBeenCalledWith({
        content: 'custom citation text',
        defaultName: expect.stringMatching(/-references\.txt$/),
      });
    });
  });

  it('creates numbered attachment links instead of embedded images when files are dropped on a theme', async () => {
    const newNote = { id: 41, theme_id: 1, title: 'Dropped Files', content: '' };
    noteService.create.mockResolvedValue(newNote);
    noteService.update.mockResolvedValue({ ...newNote, content: '<p>updated</p>' });
    window.electronAPI = {
      attachment: {
        saveFile: vi
          .fn()
          .mockResolvedValueOnce({ success: true, filePath: 'D:/files/figure.png', fileSize: 100 })
          .mockResolvedValueOnce({ success: true, filePath: 'D:/files/paper.pdf', fileSize: 200 }),
      },
    };
    attachmentService.create
      .mockResolvedValueOnce({
        id: 501,
        note_id: 41,
        file_name: 'figure.png',
        file_path: 'D:/files/figure.png',
        file_type: 'image/png',
        file_size: 100,
      })
      .mockResolvedValueOnce({
        id: 502,
        note_id: 41,
        file_name: 'paper.pdf',
        file_path: 'D:/files/paper.pdf',
        file_type: 'application/pdf',
        file_size: 200,
      });

    render(<App />);

    const themeName = await screen.findByText('深度学习主题');
    const themeItem = themeName.closest('.theme-item');
    fireEvent.drop(themeItem, {
      dataTransfer: {
        types: ['Files'],
        files: [
          new File(['image-bytes'], 'figure.png', { type: 'image/png' }),
          new File(['pdf-bytes'], 'paper.pdf', { type: 'application/pdf' }),
        ],
      },
    });

    await waitFor(() => {
      expect(noteService.update).toHaveBeenCalledWith(
        41,
        expect.objectContaining({
          content: expect.stringContaining('[1] figure.png'),
        })
      );
    });
    const content = noteService.update.mock.calls[0][1].content;
    expect(content).toContain('[2] paper.pdf');
    expect(content).toContain('class="attachment-link"');
    expect(content).not.toContain('<img');
  });

  it('does not pass oversized legacy pdf content to the editor when selecting a note', async () => {
    const largePdfText = `PDF text ${'x'.repeat(160000)}`;
    themeService.getAll.mockResolvedValue([{ id: 1, name: '深度学习主题' }]);
    noteService.getByThemeId.mockResolvedValue([
      { id: 77, theme_id: 1, title: 'PDF note', content: `<p>${largePdfText}</p>`, updated_at: new Date().toISOString() },
      { id: 78, theme_id: 1, title: 'Other note', content: '<p>small</p>', updated_at: new Date().toISOString() },
    ]);
    attachmentService.getByNoteId.mockResolvedValue([
      {
        id: 701,
        note_id: 77,
        file_name: 'paper.pdf',
        file_path: 'D:/papers/paper.pdf',
        file_type: 'application/pdf',
        metadata: {
          bibliography: {
            fields: { title: 'Paper Title From Metadata' },
          },
        },
      },
    ]);

    render(<App />);

    fireEvent.click(await screen.findByText('深度学习主题'));
    fireEvent.click(await screen.findByText('PDF note'));

    await waitFor(() => {
      expect(screen.getByTestId('note-editor')).toHaveTextContent('Paper Title From Metadata');
    });
    expect(screen.getByTestId('note-editor')).not.toHaveTextContent(largePdfText);
  });

  it('renumbers note citation links when an attachment is moved', async () => {
    const firstAttachment = {
      id: 701,
      note_id: 77,
      file_name: 'first.pdf',
      file_path: 'D:/papers/first.pdf',
      file_type: 'application/pdf',
    };
    const secondAttachment = {
      id: 702,
      note_id: 77,
      file_name: 'second.pdf',
      file_path: 'D:/papers/second.pdf',
      file_type: 'application/pdf',
    };
    const note = {
      id: 77,
      theme_id: 1,
      title: 'Citation note',
      content:
        '<p><a class="attachment-link" data-attachment-id="701">[1] first.pdf</a></p>' +
        '<p><a class="attachment-link" data-attachment-id="702">[2] second.pdf</a></p>',
      updated_at: new Date().toISOString(),
    };
    themeService.getAll.mockResolvedValue([{ id: 1, name: 'Research theme' }]);
    noteService.getByThemeId.mockResolvedValue([note]);
    attachmentService.getByNoteId.mockResolvedValue([
      firstAttachment,
      secondAttachment,
    ]);
    noteService.update.mockImplementation(async (id, data) => ({
      ...note,
      ...data,
      id,
    }));
    noteEditorApi.getHTML.mockReturnValue(note.content);

    render(<App />);

    fireEvent.click(await screen.findByText('Research theme'));
    fireEvent.click(await screen.findByText('Citation note'));
    fireEvent.click(await screen.findByTitle('查看附件'));
    fireEvent.click(screen.getAllByRole('button', { name: '下移附件' })[0]);

    await waitFor(() => {
      expect(noteService.update).toHaveBeenCalledWith(
        77,
        expect.objectContaining({
          content: expect.stringContaining('[1] second.pdf'),
        })
      );
    });
    const savedContent = noteService.update.mock.calls.at(-1)[1].content;
    expect(savedContent).toContain('[1] second.pdf');
    expect(savedContent).toContain('[2] first.pdf');
    await waitFor(() => {
      expect(screen.getByTestId('note-editor')).toHaveTextContent('[1] second.pdf');
      expect(screen.getByTestId('note-editor')).toHaveTextContent('[2] first.pdf');
    });
  });
});
