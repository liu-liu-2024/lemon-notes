import { describe, expect, it } from 'vitest';
import { clampDockHeight, getDockEscapeAction } from './aiDockLayout';

describe('AI dock layout', () => {
  it('keeps dock height between editor-safe boundaries', () => {
    expect(clampDockHeight(80, 800)).toBe(260);
    expect(clampDockHeight(1000, 800)).toBe(704);
  });

  it('collapses an expanded dock on Escape', () => {
    expect(getDockEscapeAction({ expanded: true })).toBe('collapse');
  });
});
