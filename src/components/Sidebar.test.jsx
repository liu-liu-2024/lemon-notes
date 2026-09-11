import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Sidebar from './Sidebar';

describe('Sidebar', () => {
  it('shows bibliography export per theme and passes the clicked theme', () => {
    const firstTheme = { id: 1, name: '深度学习主题' };
    const secondTheme = { id: 2, name: '视觉验收主题' };
    const onThemeBibliography = vi.fn();

    render(
      <Sidebar
        themes={[firstTheme, secondTheme]}
        selectedTheme={firstTheme}
        onThemeSelect={vi.fn()}
        onThemeCreate={vi.fn()}
        onThemeUpdate={vi.fn()}
        onThemeDelete={vi.fn()}
        notes={[]}
        selectedNote={null}
        onNoteSelect={vi.fn()}
        onNoteCreate={vi.fn()}
        onNoteDelete={vi.fn()}
        onThemeBibliography={onThemeBibliography}
      />
    );

    expect(screen.queryByRole('button', { name: '参考文献引用导出' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '导出"视觉验收主题"参考文献引用' }));
    expect(onThemeBibliography).toHaveBeenCalledWith(secondTheme);
  });

  it('keeps each theme bibliography export available without relying on selected theme', () => {
    const onThemeBibliography = vi.fn();

    render(
      <Sidebar
        themes={[{ id: 1, name: '深度学习主题' }]}
        selectedTheme={null}
        onThemeSelect={vi.fn()}
        onThemeCreate={vi.fn()}
        onThemeUpdate={vi.fn()}
        onThemeDelete={vi.fn()}
        notes={[]}
        selectedNote={null}
        onNoteSelect={vi.fn()}
        onNoteCreate={vi.fn()}
        onNoteDelete={vi.fn()}
        onThemeBibliography={onThemeBibliography}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: '导出"深度学习主题"参考文献引用' }));
    expect(onThemeBibliography).toHaveBeenCalledWith({ id: 1, name: '深度学习主题' });
  });
  it('shows numbered article-title labels for expanded note attachments', () => {
    const theme = { id: 1, name: 'Research' };
    const note = {
      id: 11,
      theme_id: 1,
      title: 'First note',
      updated_at: new Date().toISOString(),
    };

    render(
      <Sidebar
        themes={[theme]}
        selectedTheme={theme}
        onThemeSelect={vi.fn()}
        onThemeCreate={vi.fn()}
        onThemeUpdate={vi.fn()}
        onThemeDelete={vi.fn()}
        notes={[note]}
        selectedNote={note}
        onNoteSelect={vi.fn()}
        onNoteCreate={vi.fn()}
        onNoteDelete={vi.fn()}
        onThemeBibliography={vi.fn()}
        attachments={[
          {
            id: 101,
            note_id: 11,
            file_name: 'file-name.pdf',
            file_type: 'application/pdf',
            metadata: {
              bibliography: {
                fields: { title: 'Article Title From PDF' },
              },
            },
          },
        ]}
      />
    );

    fireEvent.click(screen.getByTitle('查看附件'));

    expect(screen.getByText('Article Title From PDF')).toBeInTheDocument();
    expect(screen.queryByText('[1] Article Title From PDF')).not.toBeInTheDocument();
    expect(screen.queryByText('file-name.pdf')).not.toBeInTheDocument();
  });

  it('shows attachment ordering controls on the left of each note attachment', () => {
    const onReorderAttachment = vi.fn();
    const theme = { id: 1, name: 'Research' };
    const note = { id: 11, theme_id: 1, title: 'First note', updated_at: new Date().toISOString() };

    render(
      <Sidebar
        themes={[theme]}
        selectedTheme={theme}
        onThemeSelect={vi.fn()}
        onThemeCreate={vi.fn()}
        onThemeUpdate={vi.fn()}
        onThemeDelete={vi.fn()}
        notes={[note]}
        selectedNote={note}
        onNoteSelect={vi.fn()}
        onNoteCreate={vi.fn()}
        onNoteDelete={vi.fn()}
        onThemeBibliography={vi.fn()}
        onReorderAttachment={onReorderAttachment}
        attachments={[
          { id: 101, note_id: 11, file_name: 'first.pdf', file_type: 'application/pdf' },
          { id: 102, note_id: 11, file_name: 'second.pdf', file_type: 'application/pdf' },
        ]}
      />
    );

    fireEvent.click(screen.getByTitle('查看附件'));
    const upButtons = screen.getAllByRole('button', { name: '上移附件' });
    const downButtons = screen.getAllByRole('button', { name: '下移附件' });

    expect(upButtons[0]).toBeDisabled();
    expect(downButtons[1]).toBeDisabled();
    fireEvent.click(downButtons[0]);
    expect(onReorderAttachment).toHaveBeenCalledWith(101, 1);
  });
});
