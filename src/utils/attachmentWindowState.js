export function openAttachmentWindow(current = {}) {
  return { ...current, open: true, isDocked: false };
}

export function toggleAttachmentWindow(current = {}) {
  return current.open
    ? { ...current, open: false }
    : openAttachmentWindow(current);
}
