export const MIN_DOCK_HEIGHT = 260;
export const TOP_CLEARANCE = 96;

export function clampDockHeight(height, viewportHeight) {
  return Math.min(
    Math.max(height, MIN_DOCK_HEIGHT),
    Math.max(MIN_DOCK_HEIGHT, viewportHeight - TOP_CLEARANCE)
  );
}

export function getDockEscapeAction(dock) {
  return dock.expanded ? 'collapse' : 'none';
}
