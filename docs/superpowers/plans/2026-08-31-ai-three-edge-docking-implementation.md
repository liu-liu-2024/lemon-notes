# AI Three-Edge Docking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow the AI conversation to float freely or dock to the left, right, and bottom workspace edges, resizing the editor only while docked.

**Architecture:** A pure geometry helper determines snap targets and clamps dimensions. `DockableAIWindow` wraps the single existing `AIPanel` instance; `App` persists its mode and geometry, and applies grid/flex layout variables to the content workspace only for docked modes.

**Tech Stack:** React 18, react-rnd, existing AIPanel, Vitest, CSS custom properties.

---

### Task 1: Test snap target and geometry rules

**Files:**

- Create: `src/utils/aiWindowLayout.js`
- Create: `src/utils/aiWindowLayout.test.js`

- [ ] **Step 1: Write failing tests**

```js
import { describe, expect, it } from 'vitest';
import { getSnapTarget, clampDockSize } from './aiWindowLayout';

describe('AI window docking', () => {
  const frame = { width: 1200, height: 800 };
  it('snaps to the nearest workspace edge inside 48px', () => {
    expect(
      getSnapTarget({ x: 30, y: 200, width: 420, height: 360 }, frame)
    ).toBe('left');
    expect(
      getSnapTarget({ x: 780, y: 300, width: 390, height: 360 }, frame)
    ).toBe('right');
    expect(
      getSnapTarget({ x: 400, y: 430, width: 420, height: 330 }, frame)
    ).toBe('bottom');
  });
  it('keeps bottom height adjustable in both directions', () => {
    expect(clampDockSize('bottom', 120, frame)).toBe(260);
    expect(clampDockSize('bottom', 900, frame)).toBe(704);
  });
});
```

- [ ] **Step 2: Run the failing test**

```bash
npx vitest run src/utils/aiWindowLayout.test.js
```

Expected: FAIL because `aiWindowLayout.js` is absent.

- [ ] **Step 3: Implement the pure helper**

```js
export const SNAP_DISTANCE = 48;
export function getSnapTarget(rect, frame) {
  const distances = {
    left: rect.x,
    right: frame.width - (rect.x + rect.width),
    bottom: frame.height - (rect.y + rect.height),
  };
  const target = Object.entries(distances)
    .filter(([, distance]) => distance <= SNAP_DISTANCE)
    .sort((a, b) => a[1] - b[1])[0];
  return target ? target[0] : 'floating';
}
export function clampDockSize(mode, size, frame) {
  const max =
    mode === 'bottom' ? frame.height - 96 : Math.round(frame.width * 0.5);
  return Math.min(Math.max(size, mode === 'bottom' ? 260 : 320), max);
}
```

- [ ] **Step 4: Verify tests**

```bash
npx vitest run src/utils/aiWindowLayout.test.js
```

Expected: 2 tests pass.

### Task 2: Implement dockable AI shell

**Files:**

- Create: `src/components/DockableAIWindow.jsx`
- Create: `src/components/DockableAIWindow.css`
- Create: `src/components/DockableAIWindow.test.jsx`
- Modify: `src/App.jsx`
- Modify: `src/App.css`
- Modify: `src/components/BottomAIDock.jsx`

- [ ] **Step 1: Write the failing component test**

```jsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import DockableAIWindow from './DockableAIWindow';

it('reports a left docking drop from its title bar', () => {
  const onDockChange = vi.fn();
  render(
    <DockableAIWindow
      state={{ mode: 'floating', x: 20, y: 200, width: 420, height: 360 }}
      onDockChange={onDockChange}
    >
      <p>AI</p>
    </DockableAIWindow>
  );
  fireEvent.pointerUp(screen.getByLabelText('拖动 AI 对话'), {
    clientX: 20,
    clientY: 220,
  });
  expect(onDockChange).toHaveBeenCalledWith(
    expect.objectContaining({ mode: 'left' })
  );
});
```

- [ ] **Step 2: Run the failing test**

```bash
npx vitest run src/components/DockableAIWindow.test.jsx
```

Expected: FAIL because `DockableAIWindow` is absent.

- [ ] **Step 3: Implement `DockableAIWindow`**

Use `Rnd` only for `mode === 'floating'`; on drag stop call `getSnapTarget` and pass `{ mode, x, y, width, height }` to `onDockChange`. For `left`, `right`, and `bottom`, render the same child inside a docked `aside` with a title bar labelled `拖动 AI 对话`; pointer release on that bar uses its current rect to choose `floating` when outside all snap regions. Add a resize divider for each docked side and call `onDockChange` with `size: clampDockSize(mode, requestedSize, frame)`.

- [ ] **Step 4: Replace `BottomAIDock` usage in `App.jsx`**

Persist `{ open, mode, x, y, width, height, size }` in `柠檬_aiWindow`. Default to `mode: 'bottom'`, `size: Math.round(window.innerHeight * 0.42)`, and `open: false`. Render `DockableAIWindow` after `.app-content`; pass the existing `AIPanel` callbacks unchanged. Remove the old bottom-only height state and its resizer.

- [ ] **Step 5: Apply workspace reflow CSS**

Set `.app-content` CSS variables for docked modes: left/right reserve `--ai-dock-size` width; bottom reserves `--ai-dock-size` height. Use `grid-template-columns` for left/right and `grid-template-rows` for bottom. Floating mode uses `position: fixed` with high z-index and leaves `.app-content` unchanged.

- [ ] **Step 6: Verify all behavior**

```bash
npx vitest run src/utils/aiWindowLayout.test.js src/components/DockableAIWindow.test.jsx
npm run lint
npm run build
```

Expected: docking tests pass, lint reports zero errors, and production build exits with code 0.

## Plan self-review

- Task 1 covers 48px snap zones plus bottom height increase/decrease bounds.
- Task 2 covers floating movement, three dock positions, layout reflow, drag-away behavior, persistence, and reuse of the existing conversation state.
- The shared state uses `mode`, `x`, `y`, `width`, `height`, and `size` consistently.
