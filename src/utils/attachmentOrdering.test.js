import { describe, expect, it } from 'vitest';
import {
  getNextAttachmentSortOrder,
  moveAttachment,
  sortAttachmentsByOrder,
} from './attachmentOrdering';

describe('attachmentOrdering', () => {
  it('moves an attachment up or down without changing the other items', () => {
    const attachments = [
      { id: 1, sort_order: 0 },
      { id: 2, sort_order: 1 },
      { id: 3, sort_order: 2 },
    ];

    expect(moveAttachment(attachments, 2, -1).map(({ id }) => id)).toEqual([2, 1, 3]);
    expect(moveAttachment(attachments, 2, 1).map(({ id }) => id)).toEqual([1, 3, 2]);
    expect(moveAttachment(attachments, 1, -1)).toBe(attachments);
  });

  it('sorts explicit attachment order before falling back to creation time', () => {
    const attachments = [
      { id: 1, sort_order: 2, created_at: '2026-01-01T00:00:00.000Z' },
      { id: 2, sort_order: 0, created_at: '2026-01-03T00:00:00.000Z' },
      { id: 3, sort_order: 1, created_at: '2026-01-02T00:00:00.000Z' },
    ];

    expect(sortAttachmentsByOrder(attachments).map(({ id }) => id)).toEqual([2, 3, 1]);
    expect(
      sortAttachmentsByOrder([
        { id: 1, created_at: '2026-01-01T00:00:00.000Z' },
        { id: 2, created_at: '2026-01-03T00:00:00.000Z' },
      ]).map(({ id }) => id)
    ).toEqual([2, 1]);
  });

  it('allocates a valid next order when legacy and ordered attachments are mixed', () => {
    expect(
      getNextAttachmentSortOrder([
        { id: 1, sort_order: 3 },
        { id: 2 },
        { id: 3, sort_order: null },
      ])
    ).toBe(4);
    expect(getNextAttachmentSortOrder([{ id: 1 }, { id: 2 }])).toBe(2);
  });
});
