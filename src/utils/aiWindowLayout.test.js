import { describe, expect, it } from 'vitest';
import {
  clampDockSize,
  getDefaultAIWindow,
  getSnapTarget,
} from './aiWindowLayout';

describe('AI window docking', () => {
  const frame = { width: 1200, height: 800 };

  it('snaps to the nearest workspace edge inside 48px', () => {
    expect(getSnapTarget({ x: 30, y: 200, width: 420, height: 360 }, frame)).toBe('left');
    expect(getSnapTarget({ x: 780, y: 300, width: 390, height: 360 }, frame)).toBe('right');
    expect(getSnapTarget({ x: 400, y: 430, width: 420, height: 330 }, frame)).toBe('bottom');
  });

  it('keeps bottom height adjustable in both directions', () => {
    expect(clampDockSize('bottom', 120, frame)).toBe(260);
    expect(clampDockSize('bottom', 900, frame)).toBe(704);
  });

  it('opens in a bottom dock while retaining a practical floating size', () => {
    expect(getDefaultAIWindow(frame)).toEqual({
      open: false,
      mode: 'bottom',
      x: 764,
      y: 304,
      width: 420,
      height: 480,
      size: 336,
    });
  });
});
