export const LAYOUT_STORAGE_KEY = 'lemon:workspace-layout:v1';

const EDGE_GAP = 16;
const MIN_AI_WIDTH = 360;
const MIN_AI_HEIGHT = 320;
const MIN_SPLIT_WIDTH = 320;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function getDefaultLayout({ width, height }) {
  const aiWidth = Math.min(480, Math.max(MIN_AI_WIDTH, width * 0.36));
  const aiHeight = Math.min(620, Math.max(MIN_AI_HEIGHT, height * 0.62));

  return {
    focusMode: true,
    navigationOpen: false,
    attachmentDrawerOpen: false,
    viewer: { attachment: null, mode: 'overlay', splitWidth: 480 },
    ai: {
      open: false,
      x: Math.max(EDGE_GAP, width - aiWidth - EDGE_GAP),
      y: Math.max(EDGE_GAP, height - aiHeight - EDGE_GAP),
      width: aiWidth,
      height: aiHeight,
    },
  };
}

export function clampLayout(layout, viewport) {
  const fallback = getDefaultLayout(viewport);
  const sourceAI = { ...fallback.ai, ...(layout.ai || {}) };
  const width = clamp(
    sourceAI.width,
    Math.min(MIN_AI_WIDTH, viewport.width - EDGE_GAP * 2),
    Math.max(MIN_AI_WIDTH, viewport.width - EDGE_GAP * 2)
  );
  const height = clamp(
    sourceAI.height,
    Math.min(MIN_AI_HEIGHT, viewport.height - EDGE_GAP * 2),
    Math.max(MIN_AI_HEIGHT, viewport.height - EDGE_GAP * 2)
  );
  const sourceViewer = { ...fallback.viewer, ...(layout.viewer || {}) };

  return {
    ...fallback,
    ...layout,
    navigationOpen: Boolean(layout.navigationOpen),
    attachmentDrawerOpen: Boolean(layout.attachmentDrawerOpen) && !layout.navigationOpen,
    viewer: {
      ...sourceViewer,
      splitWidth: clamp(
        sourceViewer.splitWidth,
        Math.min(MIN_SPLIT_WIDTH, viewport.width),
        Math.max(MIN_SPLIT_WIDTH, viewport.width * 0.6)
      ),
    },
    ai: {
      ...sourceAI,
      width,
      height,
      x: clamp(sourceAI.x, EDGE_GAP, Math.max(EDGE_GAP, viewport.width - width - EDGE_GAP)),
      y: clamp(sourceAI.y, EDGE_GAP, Math.max(EDGE_GAP, viewport.height - height - EDGE_GAP)),
    },
  };
}

export function getEscapeAction(layout) {
  if (layout.viewer?.attachment && layout.viewer.mode === 'fullscreen') {
    return 'exit-viewer-fullscreen';
  }
  if (layout.ai?.open) return 'close-ai';
  if (layout.viewer?.attachment) return 'close-viewer';
  if (layout.attachmentDrawerOpen) return 'close-attachment-drawer';
  if (layout.navigationOpen) return 'close-navigation';
  return 'none';
}
