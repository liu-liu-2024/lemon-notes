import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import BottomAIDock from './BottomAIDock';

it('expands from the bottom strip', () => {
  const onToggle = vi.fn();
  render(
    <BottomAIDock expanded={false} height={340} onToggle={onToggle}>
      <p>AI 对话</p>
    </BottomAIDock>
  );

  fireEvent.click(screen.getByRole('button', { name: '展开 AI 对话' }));
  expect(onToggle).toHaveBeenCalledWith(true);
});
