import { describe, expect, it } from 'vitest';
import {
  openAttachmentWindow,
  toggleAttachmentWindow,
} from './attachmentWindowState';

describe('attachmentWindowState', () => {
  it('opens a previously docked attachment window as a visible floating window', () => {
    expect(openAttachmentWindow({ open: false, isDocked: true })).toEqual({
      open: true,
      isDocked: false,
    });
  });

  it('closes an open window and opens a closed window in floating mode', () => {
    expect(toggleAttachmentWindow({ open: true, isDocked: false })).toEqual({
      open: false,
      isDocked: false,
    });
    expect(toggleAttachmentWindow({ open: false, isDocked: true })).toEqual({
      open: true,
      isDocked: false,
    });
  });
});
