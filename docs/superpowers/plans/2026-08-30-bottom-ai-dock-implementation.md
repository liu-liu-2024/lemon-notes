# Bottom AI Dock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the right-side AI pane with a persistent bottom AI dock that expands without narrowing the editor.

**Architecture:** `App` owns dock visibility and persisted height. A small `BottomAIDock` component owns presentation and height drag behavior, while the existing `AIPanel` continues to own the conversation hook and callbacks.

**Tech Stack:** React 18, existing `AIPanel`/`AIConversationCore`, Vitest, CSS custom properties.

---

### Task 1: Define dock geometry and close behavior

**Files:**

- Create: `src/utils/aiDockLayout.js`
- Create: `src/utils/aiDockLayout.test.js`

- [ ] **Step 1: Write the failing test**

```js
import { describe, expect, it } from 'vitest';
import { clampDockHeight, getDockEscapeAction } from './aiDockLayout';

describe('AI dock layout', () => {
  it('keeps dock height between the editor-safe boundaries', () => {
    expect(clampDockHeight(80, 800)).toBe(260);
    expect(clampDockHeight(1000, 800)).toBe(704);
  });

  it('collapses an expanded dock on Escape', () => {
    expect(getDockEscapeAction({ expanded: true })).toBe('collapse');
  });
});
```

- [ ] **Step 2: Run the failing test**

```bash
npx vitest run src/utils/aiDockLayout.test.js
```

Expected: FAIL because `aiDockLayout.js` does not exist.

- [ ] **Step 3: Implement the helper**

```js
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
```

- [ ] **Step 4: Verify the helper**

```bash
npx vitest run src/utils/aiDockLayout.test.js
```

Expected: 2 tests pass.

### Task 2: Render the bottom dock and connect existing conversation

**Files:**

- Create: `src/components/BottomAIDock.jsx`
- Create: `src/components/BottomAIDock.css`
- Create: `src/components/BottomAIDock.test.jsx`
- Modify: `src/App.jsx`
- Modify: `src/App.css`
- Modify: `src/components/AIPanel.jsx`

- [ ] **Step 1: Write the failing component test**

```jsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import BottomAIDock from './BottomAIDock';

it('expands from the bottom strip and collapses without unmounting children', () => {
  const toggle = vi.fn();
  render(
    <BottomAIDock expanded={false} height={340} onToggle={toggle}>
      <p>AI 对话</p>
    </BottomAIDock>
  );
  fireEvent.click(screen.getByRole('button', { name: '展开 AI 对话' }));
  expect(toggle).toHaveBeenCalledWith(true);
});
```

- [ ] **Step 2: Run the failing component test**

```bash
npx vitest run src/components/BottomAIDock.test.jsx
```

Expected: FAIL because `BottomAIDock` does not exist.

- [ ] **Step 3: Implement the dock**

Render a bottom-fixed section within `.app` with `aria-label="AI 对话停靠栏"`. In collapsed state render only a button labelled `展开 AI 对话`; in expanded state render a drag handle, a button labelled `收起 AI 对话`, and `children`. Apply `height: ${height}px` only in expanded state. Pointer movement on the drag handle calls `onHeightChange(clampDockHeight(window.innerHeight - event.clientY, window.innerHeight))`.

- [ ] **Step 4: Replace the right-pane render in `App.jsx`**

Replace the `resizer-ai-panel` and `AIPanel` sibling block with `BottomAIDock`. Persist `{ expanded, height }` under `柠檬_aiDock`; default to `{ expanded: false, height: Math.round(window.innerHeight * 0.42) }`. The global header button sets `expanded: true`; the dock's close action sets `expanded: false`. Pass the current `AIPanel` props unchanged and remove only its right-pane `style` prop.

- [ ] **Step 5: Apply dock styling**

Use `position: absolute; inset: auto 16px 16px 16px; z-index: 30;` for the expanded dock and a compact 42px strip for collapsed state. The dock uses `--surface-overlay`, `--border-default`, and `--ai-600`; it must not change `.app-content` width.

- [ ] **Step 6: Verify interaction and regression checks**

```bash
npx vitest run src/utils/aiDockLayout.test.js src/components/BottomAIDock.test.jsx
npm run lint
npm run build
```

Expected: dock tests pass, lint has zero errors, and Vite build exits with code 0.

## Plan self-review

- Task 1 covers height limits and Escape behavior.
- Task 2 covers the global entry point, bottom collapsed state, expansion, height control, persistence, and reuse of conversation state.
- `expanded` and `height` are consistently named across the helper, component, and app state.
