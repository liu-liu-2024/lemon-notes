export const SNAP_DISTANCE = 48;

export function getDefaultAIWindow(frame) {
  const width = Math.min(480, Math.max(420, Math.round(frame.width * 0.35)));
  const height = Math.min(560, Math.max(360, Math.round(frame.height * 0.6)));

  return {
    open: false,
    mode: 'bottom',
    x: Math.max(16, frame.width - width - 16),
    y: Math.max(16, frame.height - height - 16),
    width,
    height,
    size: Math.round(frame.height * 0.42),
  };
}

export function getSnapTarget(rect, frame) {
  const distances = {
    left: rect.x,
    right: frame.width - (rect.x + rect.width),
    bottom: frame.height - (rect.y + rect.height),
  };

  const target = Object.entries(distances)
    .filter(([, distance]) => distance <= SNAP_DISTANCE)
    .sort(([, firstDistance], [, secondDistance]) => firstDistance - secondDistance)[0];

  return target ? target[0] : 'floating';
}

export function clampDockSize(mode, size, frame) {
  const min = mode === 'bottom' ? 260 : 320;
  const max = mode === 'bottom' ? frame.height - 96 : Math.round(frame.width * 0.5);

  return Math.min(Math.max(size, min), max);
}
