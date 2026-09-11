function hasSortOrder(attachment) {
  return (
    attachment?.sort_order !== null &&
    attachment?.sort_order !== undefined &&
    attachment?.sort_order !== '' &&
    Number.isFinite(Number(attachment.sort_order))
  );
}

export function sortAttachmentsByOrder(attachments = []) {
  const items = [...attachments];
  const hasExplicitOrder = items.some(hasSortOrder);

  return items
    .map((attachment, index) => ({ attachment, index }))
    .sort((left, right) => {
      if (hasExplicitOrder) {
        const leftOrder = hasSortOrder(left.attachment)
          ? Number(left.attachment.sort_order)
          : Number.MAX_SAFE_INTEGER;
        const rightOrder = hasSortOrder(right.attachment)
          ? Number(right.attachment.sort_order)
          : Number.MAX_SAFE_INTEGER;
        if (leftOrder !== rightOrder) return leftOrder - rightOrder;
        return left.index - right.index;
      }

      const leftDate = new Date(left.attachment.created_at || 0).getTime();
      const rightDate = new Date(right.attachment.created_at || 0).getTime();
      return rightDate - leftDate || left.index - right.index;
    })
    .map(({ attachment }) => attachment);
}

export function getNextAttachmentSortOrder(attachments = []) {
  const explicitOrders = attachments
    .filter(hasSortOrder)
    .map((attachment) => Number(attachment.sort_order));

  return explicitOrders.length
    ? Math.max(...explicitOrders) + 1
    : attachments.length;
}

export function moveAttachment(attachments = [], attachmentId, direction) {
  const currentIndex = attachments.findIndex(
    (attachment) => String(attachment.id) === String(attachmentId)
  );
  const targetIndex = currentIndex + direction;

  if (
    currentIndex < 0 ||
    ![-1, 1].includes(direction) ||
    targetIndex < 0 ||
    targetIndex >= attachments.length
  ) {
    return attachments;
  }

  const reordered = [...attachments];
  [reordered[currentIndex], reordered[targetIndex]] = [
    reordered[targetIndex],
    reordered[currentIndex],
  ];

  return reordered.map((attachment, index) => ({
    ...attachment,
    sort_order: index,
  }));
}
