import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DockableAttachmentWindow from './DockableAttachmentWindow';

describe('DockableAttachmentWindow', () => {
  it('offers bounded up and down controls for attachment ordering', () => {
    const onReorder = vi.fn();
    render(
      <DockableAttachmentWindow
        windowState={{ x: 0, y: 0, width: 400, height: 300, isDocked: false }}
        onUpdateWindow={vi.fn()}
        onClose={vi.fn()}
        onReorder={onReorder}
        attachments={[
          { id: 1, file_name: 'first.pdf', file_type: 'application/pdf' },
          { id: 2, file_name: 'second.pdf', file_type: 'application/pdf' },
        ]}
      />
    );

    const moveUpButtons = screen.getAllByRole('button', { name: '上移附件' });
    const moveDownButtons = screen.getAllByRole('button', { name: '下移附件' });
    const orderControls = document.querySelectorAll('.dockable-attachment-order');

    expect(orderControls).toHaveLength(2);
    expect(orderControls[0]).not.toHaveTextContent('1');
    expect(orderControls[1]).not.toHaveTextContent('2');
    expect(orderControls[0].compareDocumentPosition(screen.getByText('first.pdf')))
      .toBe(window.Node.DOCUMENT_POSITION_FOLLOWING);
    expect(moveUpButtons[0]).toBeDisabled();
    expect(moveDownButtons[1]).toBeDisabled();
    fireEvent.click(moveDownButtons[0]);
    fireEvent.click(moveUpButtons[1]);

    expect(onReorder).toHaveBeenNthCalledWith(1, 1, 1);
    expect(onReorder).toHaveBeenNthCalledWith(2, 2, -1);
  });
});
