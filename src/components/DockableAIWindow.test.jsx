import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import DockableAIWindow from './DockableAIWindow';

it('reports a left docking drop from its title bar', () => {
  const onDockChange = vi.fn();

  render(
    <DockableAIWindow
      state={{ mode: 'floating', x: 20, y: 200, width: 420, height: 360 }}
      onDockChange={onDockChange}
    >
      <p>AI 对话内容</p>
    </DockableAIWindow>
  );

  fireEvent.pointerUp(screen.getByLabelText('拖动 AI 对话'), {
    clientX: 20,
    clientY: 220,
  });

  expect(onDockChange).toHaveBeenCalledWith(
    expect.objectContaining({ mode: 'left' })
  );
});
