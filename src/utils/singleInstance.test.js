import { describe, expect, it, vi } from 'vitest';
import { acquireSingleInstanceLock } from './singleInstance.cjs';

describe('acquireSingleInstanceLock', () => {
  it('quits immediately when another application instance owns the profile', () => {
    const app = {
      requestSingleInstanceLock: vi.fn().mockReturnValue(false),
      quit: vi.fn(),
      on: vi.fn(),
    };

    expect(acquireSingleInstanceLock(app, vi.fn())).toBe(false);
    expect(app.quit).toHaveBeenCalledTimes(1);
    expect(app.on).not.toHaveBeenCalled();
  });

  it('restores and focuses the existing window when a second instance starts', () => {
    let secondInstanceHandler;
    const app = {
      requestSingleInstanceLock: vi.fn().mockReturnValue(true),
      quit: vi.fn(),
      on: vi.fn((event, handler) => {
        if (event === 'second-instance') secondInstanceHandler = handler;
      }),
    };
    const window = {
      isDestroyed: vi.fn().mockReturnValue(false),
      isMinimized: vi.fn().mockReturnValue(true),
      restore: vi.fn(),
      show: vi.fn(),
      focus: vi.fn(),
    };

    expect(acquireSingleInstanceLock(app, () => window)).toBe(true);
    secondInstanceHandler();

    expect(window.restore).toHaveBeenCalledTimes(1);
    expect(window.show).toHaveBeenCalledTimes(1);
    expect(window.focus).toHaveBeenCalledTimes(1);
  });
});
