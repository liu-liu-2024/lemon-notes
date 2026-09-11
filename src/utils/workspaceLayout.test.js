import { describe, expect, it } from 'vitest';
import {
  clampLayout,
  getDefaultLayout,
  getEscapeAction,
} from './workspaceLayout';

describe('workspace layout', () => {
  const viewport = { width: 1200, height: 800 };

  it('keeps floating AI and split viewer within the viewport', () => {
    const layout = clampLayout(
      {
        navigationOpen: true,
        attachmentDrawerOpen: true,
        viewer: { mode: 'split', splitWidth: 1200 },
        ai: { open: true, x: 1180, y: 790, width: 900, height: 700 },
      },
      viewport
    );

    expect(layout.viewer.splitWidth).toBe(720);
    expect(layout.ai.x + layout.ai.width).toBeLessThanOrEqual(viewport.width);
    expect(layout.ai.y + layout.ai.height).toBeLessThanOrEqual(viewport.height);
    expect(layout.navigationOpen).toBe(true);
    expect(layout.attachmentDrawerOpen).toBe(false);
  });

  it('closes full-screen viewer before other workspace layers', () => {
    const layout = getDefaultLayout(viewport);
    expect(
      getEscapeAction({
        ...layout,
        viewer: { ...layout.viewer, attachment: { id: 1 }, mode: 'fullscreen' },
        ai: { ...layout.ai, open: true },
      })
    ).toBe('exit-viewer-fullscreen');
  });
});
