import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BibliographyDialog from './BibliographyDialog';

describe('BibliographyDialog', () => {
  it('shows only document attachments and enables export after saved bibtex', async () => {
    const onSaveAttachment = vi.fn().mockResolvedValue(undefined);
    const onExport = vi.fn();
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    render(
      <BibliographyDialog
        isOpen
        theme={{ name: 'AI 研究' }}
        noteTitles={{ 1: '论文笔记' }}
        attachments={[
          { id: 1, note_id: 1, file_name: 'paper.pdf', file_type: 'application/pdf', metadata: {} },
          { id: 2, note_id: 1, file_name: 'figure.png', file_type: 'image/png', metadata: {} },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={onSaveAttachment}
        onExport={onExport}
      />
    );

    expect(screen.getAllByText('paper.pdf').length).toBeGreaterThan(0);
    expect(screen.queryByText('figure.png')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /paper\.pdf/ }));
    fireEvent.change(screen.getByLabelText('BibTeX'), {
      target: { value: '@article{paper, title = {A Paper}}' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /保存当前条目/ }));
    });
    await waitFor(() => expect(onSaveAttachment).toHaveBeenCalled());
  });

  it('updates structured fields from edited BibTeX when saving the entry', async () => {
    const onSaveAttachment = vi.fn().mockResolvedValue(undefined);
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    render(
      <BibliographyDialog
        isOpen
        theme={{ name: 'AI 研究' }}
        noteTitles={{ 1: '论文笔记' }}
        attachments={[
          { id: 1, note_id: 1, file_name: 'paper.pdf', file_type: 'application/pdf', metadata: {} },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={onSaveAttachment}
        onExport={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('BibTeX'), {
      target: {
        value: `@article{zhang2023,
          author = {Zhang, Haoyu and Wang, Yu},
          title = {Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis},
          journal = {Proceedings of EMNLP},
          year = {2023},
          doi = {10.1000/example}
        }`,
      },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /保存当前条目/ }));
    });

    await waitFor(() => {
      expect(onSaveAttachment).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1 }),
        expect.objectContaining({
          status: 'ready',
          source: 'manual',
          fields: expect.objectContaining({
            citeKey: 'zhang2023',
            author: 'Haoyu Zhang and Yu Wang',
            title: 'Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis',
            journal: 'Proceedings of EMNLP',
            year: 2023,
            doi: '10.1000/example',
          }),
        })
      );
    });
    expect(screen.getByLabelText('标题')).toHaveValue(
      'Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis'
    );
  });

  it('shows an error and does not save malformed BibTeX', async () => {
    const onSaveAttachment = vi.fn();
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    render(
      <BibliographyDialog
        isOpen
        theme={{ name: 'AI 研究' }}
        noteTitles={{ 1: '论文笔记' }}
        attachments={[
          { id: 1, note_id: 1, file_name: 'paper.pdf', file_type: 'application/pdf', metadata: {} },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={onSaveAttachment}
        onExport={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('BibTeX'), { target: { value: 'not a BibTeX entry' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /保存当前条目/ }));
    });

    expect(await screen.findByText(/无法解析 BibTeX/)).toBeInTheDocument();
    expect(onSaveAttachment).not.toHaveBeenCalled();
  });

  it('automatically looks up missing bibliography when opened', async () => {
    const onLookup = vi.fn().mockResolvedValue(undefined);
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };

    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI 研究' }}
        noteTitles={{ 1: '论文笔记' }}
        attachments={[
          { id: 1, note_id: 1, file_name: 'missing.pdf', file_type: 'application/pdf', metadata: {} },
          {
            id: 2,
            note_id: 1,
            file_name: 'ready.pdf',
            file_type: 'application/pdf',
            metadata: { bibliography: { status: 'ready', bibtex: '@article{ready}' } },
          },
        ]}
        onClose={vi.fn()}
        onLookup={onLookup}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    await waitFor(() => expect(onLookup).toHaveBeenCalledTimes(1));
    expect(onLookup).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, file_name: 'missing.pdf' }),
      '论文笔记'
    );
  });

  it('automatically revalidates a legacy online result that has no lookup title', async () => {
    const onLookup = vi.fn().mockResolvedValue(undefined);
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };

    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI 研究' }}
        noteTitles={{ 1: '第一个笔记' }}
        attachments={[
          {
            id: 1,
            note_id: 1,
            file_name: 'bare_jrnl_new_sample4 - 副本.pdf',
            file_type: 'application/pdf',
            metadata: {
              bibliography: {
                status: 'ready',
                source: 'OpenAlex',
                fields: { title: 'rticles: Article Formats for R Markdown' },
                bibtex: '@article{wrong}',
              },
            },
          },
        ]}
        onClose={vi.fn()}
        onLookup={onLookup}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    await waitFor(() => expect(onLookup).toHaveBeenCalledTimes(1));
    expect(onLookup).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, file_name: 'bare_jrnl_new_sample4 - 副本.pdf' }),
      '第一个笔记'
    );
  });

  it('summarizes bibliography readiness and labels the lookup action clearly', () => {
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };

    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI 研究' }}
        noteTitles={{ 1: '论文笔记' }}
        attachments={[
          { id: 1, note_id: 1, file_name: 'missing.pdf', file_type: 'application/pdf', metadata: {} },
          {
            id: 2,
            note_id: 1,
            file_name: 'ready.pdf',
            file_type: 'application/pdf',
            metadata: { bibliography: { status: 'ready', bibtex: '@article{ready}' } },
          },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    expect(screen.getByText('已就绪 1 / 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /抓取缺失信息/ })).toBeInTheDocument();
  });

  it('exports custom citations using the user-defined field order', () => {
    const onExport = vi.fn();
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };

    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI 研究' }}
        noteTitles={{ 1: '论文笔记' }}
        attachments={[
          {
            id: 1,
            note_id: 1,
            file_name: 'paper.pdf',
            file_type: 'application/pdf',
            metadata: {
              bibliography: {
                status: 'ready',
                fields: {
                  author: 'Smith J.',
                  year: '2025',
                  title: 'Readable AI Notes',
                  journal: 'Journal of Note Systems',
                },
                bibtex: '@article{paper}',
              },
            },
          },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={vi.fn()}
        onExport={onExport}
      />
    );

    fireEvent.click(screen.getByRole('checkbox', { name: /paper\.pdf/ }));
    fireEvent.click(document.querySelector('.bibliography-format-toggle'));
    fireEvent.change(screen.getByLabelText('字段分隔符'), { target: { value: ' | ' } });
    fireEvent.click(screen.getByRole('button', { name: '上移 题目' }));
    fireEvent.click(screen.getByRole('button', { name: '上移 题目' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '包含 期刊/会议' }));

    expect(screen.getByText('Readable AI Notes | Smith J. | 2025')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /导出自定义格式/ }));

    expect(onExport).toHaveBeenCalledWith('Readable AI Notes | Smith J. | 2025', 'AI 研究', 'txt');
  });

  it('keeps custom export formatting collapsed until the user expands it', () => {
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    const { container } = render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI Research' }}
        noteTitles={{ 1: 'Paper note' }}
        attachments={[
          {
            id: 1,
            note_id: 1,
            file_name: 'paper.pdf',
            file_type: 'application/pdf',
            metadata: {
              bibliography: {
                status: 'ready',
                fields: { author: 'Smith J.', year: '2025', title: 'Readable AI Notes' },
                bibtex: '@article{paper}',
              },
            },
          },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    const panel = container.querySelector('.bibliography-format-panel');
    const toggle = container.querySelector('.bibliography-format-toggle');

    expect(panel).toHaveClass('is-collapsed');
    expect(container.querySelector('.bibliography-format-list')).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(panel).toHaveClass('is-expanded');
    expect(container.querySelector('.bibliography-format-list')).toBeInTheDocument();
  });

  it('places custom export formatting outside the per-document editor', () => {
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    const { container } = render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI Research' }}
        noteTitles={{ 1: 'Paper note' }}
        attachments={[
          {
            id: 1,
            note_id: 1,
            file_name: 'paper.pdf',
            file_type: 'application/pdf',
            metadata: {
              bibliography: {
                status: 'ready',
                fields: { author: 'Smith J.', year: '2025', title: 'Readable AI Notes' },
                bibtex: '@article{paper}',
              },
            },
          },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    const editor = container.querySelector('.bibliography-editor');
    const formatPanel = container.querySelector('.bibliography-format-panel');

    expect(formatPanel).toBeInTheDocument();
    expect(container.querySelectorAll('.bibliography-format-panel')).toHaveLength(1);
    expect(editor).toBeInTheDocument();
    expect(editor.contains(formatPanel)).toBe(false);
  });

  it('parses changed BibTeX locally when updating the current citation', async () => {
    const onLookup = vi.fn();
    const onSaveAttachment = vi.fn().mockResolvedValue(undefined);
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI Research' }}
        noteTitles={{ 1: 'Paper note' }}
        attachments={[{
          id: 1,
          note_id: 1,
          file_name: 'paper.pdf',
          file_type: 'application/pdf',
          metadata: { bibliography: { status: 'ready', fields: { title: 'Old title' }, bibtex: '@article{old, title = {Old title}}' } },
        }]}
        onClose={vi.fn()}
        onLookup={onLookup}
        onSaveAttachment={onSaveAttachment}
        onExport={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('BibTeX'), { target: { value: '@article{new2024, author = {Doe, Jane}, title = {New title}, year = {2024}, journal = {New Journal}}' } });
    fireEvent.click(screen.getByRole('button', { name: '更新引用' }));

    await waitFor(() => expect(onSaveAttachment).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 }),
      expect.objectContaining({ source: 'manual', fields: expect.objectContaining({ citeKey: 'new2024', author: 'Jane Doe', title: 'New title', year: 2024, journal: 'New Journal' }) })
    ));
    expect(onLookup).not.toHaveBeenCalled();
  });

  it('looks up an edited title when BibTeX is unchanged', async () => {
    const onLookup = vi.fn().mockResolvedValue(undefined);
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI Research' }}
        noteTitles={{ 1: 'Paper note' }}
        attachments={[{
          id: 1,
          note_id: 1,
          file_name: 'paper.pdf',
          file_type: 'application/pdf',
          metadata: { bibliography: { status: 'ready', fields: { title: 'Old title' }, bibtex: '@article{old, title = {Old title}}' } },
        }]}
        onClose={vi.fn()}
        onLookup={onLookup}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('标题'), { target: { value: 'Corrected title' } });
    fireEvent.click(screen.getByRole('button', { name: '更新引用' }));

    await waitFor(() => expect(onLookup).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 }),
      'Paper note',
      expect.objectContaining({ title: 'Corrected title', force: true })
    ));
  });

  it('updates the newly selected citation even when clicked immediately', async () => {
    const onLookup = vi.fn().mockResolvedValue(undefined);
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI Research' }}
        noteTitles={{ 1: 'First note', 2: 'Second note' }}
        attachments={[
          { id: 1, note_id: 1, file_name: 'first.pdf', file_type: 'application/pdf', metadata: { bibliography: { status: 'ready', fields: { title: 'First paper' }, bibtex: '@article{first, title = {First paper}}' } } },
          { id: 2, note_id: 2, file_name: 'second.pdf', file_type: 'application/pdf', metadata: { bibliography: { status: 'ready', fields: { title: 'Second paper' }, bibtex: '@article{second, title = {Second paper}}' } } },
        ]}
        onClose={vi.fn()}
        onLookup={onLookup}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    screen.getByText('second.pdf').closest('.bibliography-item').click();
    document.querySelector('.bibliography-refresh-btn').click();

    await waitFor(() => expect(onLookup).toHaveBeenCalledWith(
      expect.objectContaining({ id: 2 }),
      'Second note',
      expect.objectContaining({ title: 'Second paper', force: true })
    ));
  });

  it('shows document ordering controls on the left of the export list', () => {
    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 1, name: 'Research' }}
        noteTitles={{ 11: 'First note' }}
        attachments={[
          { id: 101, note_id: 11, file_name: 'first.pdf', file_type: 'application/pdf', metadata: {} },
          { id: 102, note_id: 11, file_name: 'second.pdf', file_type: 'application/pdf', metadata: {} },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    const upButtons = screen.getAllByRole('button', { name: '上移文献' });
    const downButtons = screen.getAllByRole('button', { name: '下移文献' });

    expect(upButtons[0]).toBeDisabled();
    expect(downButtons[1]).toBeDisabled();
    fireEvent.click(downButtons[0]);
    expect(screen.getAllByText('second.pdf')[0]).toBeInTheDocument();
  });

  it('uses the adjusted document order when exporting custom citations', () => {
    const onExport = vi.fn();
    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 1, name: 'Research' }}
        noteTitles={{ 11: 'First note' }}
        attachments={[
          { id: 101, note_id: 11, file_name: 'first.pdf', file_type: 'application/pdf', metadata: { bibliography: { status: 'ready', fields: { title: 'First title' }, bibtex: '@article{first}' } } },
          { id: 102, note_id: 11, file_name: 'second.pdf', file_type: 'application/pdf', metadata: { bibliography: { status: 'ready', fields: { title: 'Second title' }, bibtex: '@article{second}' } } },
        ]}
        onClose={vi.fn()}
        onLookup={undefined}
        onSaveAttachment={vi.fn()}
        onExport={onExport}
      />
    );

    fireEvent.click(screen.getByRole('checkbox', { name: '选择 first.pdf' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '选择 second.pdf' }));
    fireEvent.click(screen.getAllByRole('button', { name: '下移文献' })[0]);
    fireEvent.click(screen.getByRole('button', { name: '导出 BibTeX' }));

    expect(onExport).toHaveBeenCalledWith(expect.any(String), 'Research');
    const exportedContent = onExport.mock.calls[0][0];
    expect(exportedContent.indexOf('@article{second}')).toBeLessThan(exportedContent.indexOf('@article{first}'));
  });

  it('disables the update action while the current citation is refreshing', async () => {
    let resolveLookup;
    const onLookup = vi.fn().mockImplementation(() => new Promise((resolve) => { resolveLookup = resolve; }));
    window.electronAPI = { bibliography: { openScholar: vi.fn() } };
    render(
      <BibliographyDialog
        isOpen
        theme={{ id: 7, name: 'AI Research' }}
        noteTitles={{ 1: 'Paper note' }}
        attachments={[{ id: 1, note_id: 1, file_name: 'paper.pdf', file_type: 'application/pdf', metadata: { bibliography: { status: 'ready', fields: { title: 'Paper' }, bibtex: '@article{paper, title = {Paper}}' } } }]}
        onClose={vi.fn()}
        onLookup={onLookup}
        onSaveAttachment={vi.fn()}
        onExport={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: '更新引用' }));
    expect(screen.getByRole('button', { name: /更新引用/ })).toBeDisabled();
    resolveLookup();
    await waitFor(() => expect(screen.getByRole('button', { name: '更新引用' })).toBeEnabled());
  });
});
