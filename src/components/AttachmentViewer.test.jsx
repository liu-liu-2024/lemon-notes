import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AttachmentViewer from './AttachmentViewer';

describe('AttachmentViewer', () => {
  const pdf = {
    id: 1,
    note_id: 9,
    file_name: 'brief.pdf',
    file_type: 'application/pdf',
    file_path: 'C:/safe/brief.pdf',
  };

  it('renders a controlled PDF frame and exposes full screen', () => {
    const onModeChange = vi.fn();
    render(<AttachmentViewer attachment={pdf} mode="overlay" onClose={vi.fn()} onModeChange={onModeChange} onOpenExternal={vi.fn()} />);
    expect(screen.getByTitle('brief.pdf')).toHaveAttribute('src', 'lemon://attachment/9/brief.pdf');
    fireEvent.click(screen.getByRole('button', { name: '全屏预览' }));
    expect(onModeChange).toHaveBeenCalledWith('fullscreen');
  });

  it('offers external opening for unsupported files', () => {
    const onOpenExternal = vi.fn();
    render(<AttachmentViewer attachment={{ ...pdf, file_name: 'legacy.doc', file_type: 'application/msword' }} mode="overlay" onClose={vi.fn()} onModeChange={vi.fn()} onOpenExternal={onOpenExternal} />);
    fireEvent.click(screen.getByRole('button', { name: '使用系统应用打开' }));
    expect(onOpenExternal).toHaveBeenCalled();
  });
});
