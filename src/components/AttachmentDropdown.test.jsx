import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AttachmentDropdown from './AttachmentDropdown';

describe('AttachmentDropdown', () => {
  const mockAttachments = [
    {
      id: 1,
      file_name: 'test.pdf',
      file_type: 'application/pdf',
      file_size: 1024000,
    },
    {
      id: 2,
      file_name: 'image.png',
      file_type: 'image/png',
      file_size: 512000,
    },
  ];

  it('renders nothing when no attachments', () => {
    const { container } = render(<AttachmentDropdown attachments={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders attachment count', () => {
    render(<AttachmentDropdown attachments={mockAttachments} />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('opens dropdown on click', () => {
    render(<AttachmentDropdown attachments={mockAttachments} />);
    const trigger = screen.getByRole('button', { name: '附件菜单' });
    fireEvent.click(trigger);
    expect(screen.getByText('附件顺序 (2)')).toBeInTheDocument();
  });

  it('calls onSelectAttachment when attachment clicked', () => {
    const onSelect = vi.fn();
    render(
      <AttachmentDropdown
        attachments={mockAttachments}
        onSelectAttachment={onSelect}
      />
    );

    const trigger = screen.getByRole('button', { name: '附件菜单' });
    fireEvent.click(trigger);

    const attachment = screen.getByText('test.pdf');
    fireEvent.click(attachment);

    expect(onSelect).toHaveBeenCalledWith(mockAttachments[0]);
  });

  it('calls onPreviewAttachment when preview button clicked', () => {
    const onPreview = vi.fn();
    render(
      <AttachmentDropdown
        attachments={mockAttachments}
        onPreviewAttachment={onPreview}
      />
    );

    const trigger = screen.getByRole('button', { name: '附件菜单' });
    fireEvent.click(trigger);

    const previewButtons = screen.getAllByTitle('预览');
    fireEvent.click(previewButtons[0]);

    expect(onPreview).toHaveBeenCalledWith(mockAttachments[0]);
  });

  it('displays correct file icons', () => {
    render(<AttachmentDropdown attachments={mockAttachments} />);
    const trigger = screen.getByRole('button', { name: '附件菜单' });
    fireEvent.click(trigger);

    expect(screen.getByText('📕')).toBeInTheDocument(); // PDF icon
    expect(screen.getByText('🖼️')).toBeInTheDocument(); // Image icon
  });

  it('formats file sizes correctly', () => {
    render(<AttachmentDropdown attachments={mockAttachments} />);
    const trigger = screen.getByRole('button', { name: '附件菜单' });
    fireEvent.click(trigger);

    expect(screen.getByText('1000.0 KB')).toBeInTheDocument();
    expect(screen.getByText('500.0 KB')).toBeInTheDocument();
  });

  it('keeps attachment ordering controls visible in the menu', () => {
    const onReorderAttachment = vi.fn();
    render(
      <AttachmentDropdown
        attachments={mockAttachments}
        onReorderAttachment={onReorderAttachment}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: '附件菜单' }));
    const moveUpButtons = screen.getAllByRole('button', { name: '上移附件' });
    const moveDownButtons = screen.getAllByRole('button', { name: '下移附件' });

    expect(moveUpButtons[0]).toBeDisabled();
    expect(moveDownButtons[1]).toBeDisabled();
    fireEvent.click(moveDownButtons[0]);
    expect(onReorderAttachment).toHaveBeenCalledWith(1, 1);
  });
});
