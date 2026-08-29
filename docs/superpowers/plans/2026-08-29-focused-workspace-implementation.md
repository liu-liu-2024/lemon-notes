# Focused Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a dark, focus-first Lemon workspace with hidden-on-demand navigation, an in-app attachment viewer, and a persistent floating AI conversation window.

**Architecture:** Keep notes, themes, attachments, and AI conversation ownership in `App`. Add small focused UI units for workspace state, attachment preview routing, the attachment viewer, and the floating AI window. The Electron main process remains the only authority that exposes attachment files; the renderer receives either controlled `lemon://` URLs or content through the existing preload bridge.

**Tech Stack:** Electron 28, React 18, Vite 5, Vitest, React RND, TipTap, lucide-react, `marked`, `DOMPurify`, and `mammoth`.

---

## File structure

- Create: `src/utils/workspaceLayout.js` — pure persisted-layout normalization and Escape-priority logic.
- Create: `src/utils/workspaceLayout.test.js` — unit tests for layout boundaries and close priority.
- Create: `src/utils/attachmentPreview.js` — pure attachment kind and safe protocol-URL helpers.
- Create: `src/utils/attachmentPreview.test.js` — attachment routing tests.
- Create: `src/components/WorkspaceToolbar.jsx` / `src/components/WorkspaceToolbar.css` — compact focus-mode controls.
- Create: `src/components/AttachmentViewer.jsx` / `src/components/AttachmentViewer.css` — file preview, split/fullscreen modes, fallback actions.
- Create: `src/components/FloatingAIWindow.jsx` / `src/components/FloatingAIWindow.css` — drag/resize AI shell that preserves the existing conversation component.
- Create: `src/test/setup.js` — DOM matcher setup for component tests.
- Modify: `package.json`, `vite.config.js`, `.gitignore` — preview and test dependencies/configuration, ignore visual-companion state.
- Modify: `main.js`, `preload.js` — narrowly validate and expose attachment-preview resources.
- Modify: `src/App.jsx`, `src/App.css`, `src/index.css` — workspace state orchestration and dark focus shell.
- Modify: `src/components/Sidebar.jsx`, `src/components/Sidebar.css`, `src/components/NoteEditor.jsx`, `src/components/NoteEditor.css`, `src/components/AttachmentPanel.jsx`, `src/components/AttachmentPanel.css`, `src/components/AIPanel.jsx` — controlled drawers, compact editor mode, and preview callbacks.
- Test: `src/components/AttachmentViewer.test.jsx`, `src/components/FloatingAIWindow.test.jsx`.

### Task 1: Establish isolated UI dependencies and test runtime

**Files:**

- Modify: `package.json`
- Modify: `vite.config.js`
- Create: `src/test/setup.js`
- Modify: `.gitignore`

- [ ] **Step 1: Add the failing test-environment configuration**

Add this import-only setup file before creating any component test:

```js
// src/test/setup.js
import '@testing-library/jest-dom/vitest';
```

Add the following Vite test block, preserving the existing build and dev-server settings:

```js
test: {
  environment: 'jsdom',
  setupFiles: ['./src/test/setup.js'],
  globals: true,
},
```

- [ ] **Step 2: Install the exact preview and test dependencies**

Run:

```bash
npm install marked dompurify mammoth
npm install -D jsdom @testing-library/react @testing-library/jest-dom
```

Expected: both commands exit with code `0`, and `package.json` records the three runtime and three development dependencies.

- [ ] **Step 3: Verify the test runtime before implementing UI**

Run:

```bash
npm test -- --passWithNoTests
```

Expected: Vitest starts with the `jsdom` environment and exits with code `0`; it may report no tests before Task 2, but must not report a missing environment or setup module.

- [ ] **Step 4: Ignore visual-companion artifacts**

Append this exact entry to `.gitignore`:

```gitignore
.superpowers/
```

Run:

```bash
git check-ignore .superpowers/brainstorm/visual-20260829/content/workspace-directions.html
```

Expected: Git prints the ignored path.

- [ ] **Step 5: Commit the tooling boundary**

```bash
git add package.json package-lock.json vite.config.js src/test/setup.js .gitignore
git commit -m "chore: add attachment preview test tooling"
```

### Task 2: Add deterministic workspace layout state

**Files:**

- Create: `src/utils/workspaceLayout.js`
- Create: `src/utils/workspaceLayout.test.js`

- [ ] **Step 1: Write failing boundary and Escape-priority tests**

```js
// src/utils/workspaceLayout.test.js
import { describe, expect, it } from 'vitest';
import {
  clampLayout,
  getDefaultLayout,
  getEscapeAction,
} from './workspaceLayout';

describe('workspace layout', () => {
  const viewport = { width: 1200, height: 800 };

  it('clamps stored panels and floating AI inside the viewport', () => {
    const layout = clampLayout(
      {
        focusMode: true,
        navigationOpen: true,
        attachmentDrawerOpen: false,
        viewer: { mode: 'split', splitWidth: 1200 },
        ai: { open: true, x: 1180, y: 790, width: 900, height: 700 },
      },
      viewport
    );

    expect(layout.viewer.splitWidth).toBe(720);
    expect(layout.ai.x + layout.ai.width).toBeLessThanOrEqual(viewport.width);
    expect(layout.ai.y + layout.ai.height).toBeLessThanOrEqual(viewport.height);
    expect(layout.navigationOpen).toBe(true);
    expect(layout.attachmentDrawerOpen).toBe(false);
  });

  it('closes the highest-priority transient layer first', () => {
    expect(
      getEscapeAction({
        ...getDefaultLayout({ width: 1200, height: 800 }),
        viewer: { attachment: { id: 1 }, mode: 'fullscreen', splitWidth: 480 },
        ai: { open: true },
      })
    ).toBe('exit-viewer-fullscreen');
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails for the missing module**

Run:

```bash
npm test -- src/utils/workspaceLayout.test.js
```

Expected: FAIL with `Failed to resolve import "./workspaceLayout"`.

- [ ] **Step 3: Implement the pure layout helpers**

```js
// src/utils/workspaceLayout.js
export const LAYOUT_STORAGE_KEY = 'lemon:workspace-layout:v1';

const MIN_DRAWER = 240;
const MAX_DRAWER = 420;
const MIN_SPLIT = 320;
const MIN_AI_WIDTH = 360;
const MIN_AI_HEIGHT = 320;
const EDGE_GAP = 16;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function getDefaultLayout({ width, height }) {
  const aiWidth = Math.min(480, Math.max(MIN_AI_WIDTH, width * 0.36));
  const aiHeight = Math.min(620, Math.max(MIN_AI_HEIGHT, height * 0.62));
  return {
    focusMode: true,
    navigationOpen: false,
    attachmentDrawerOpen: false,
    drawerWidth: 300,
    viewer: { attachment: null, mode: 'overlay', splitWidth: 480 },
    ai: {
      open: false,
      x: Math.max(EDGE_GAP, width - aiWidth - EDGE_GAP),
      y: Math.max(EDGE_GAP, height - aiHeight - EDGE_GAP),
      width: aiWidth,
      height: aiHeight,
    },
  };
}

export function clampLayout(layout, viewport) {
  const fallback = getDefaultLayout(viewport);
  const ai = { ...fallback.ai, ...(layout.ai || {}) };
  const width = clamp(
    ai.width,
    MIN_AI_WIDTH,
    Math.max(MIN_AI_WIDTH, viewport.width - EDGE_GAP * 2)
  );
  const height = clamp(
    ai.height,
    MIN_AI_HEIGHT,
    Math.max(MIN_AI_HEIGHT, viewport.height - EDGE_GAP * 2)
  );
  return {
    ...fallback,
    ...layout,
    navigationOpen: Boolean(layout.navigationOpen),
    attachmentDrawerOpen:
      Boolean(layout.attachmentDrawerOpen) && !layout.navigationOpen,
    drawerWidth: clamp(
      layout.drawerWidth || fallback.drawerWidth,
      MIN_DRAWER,
      MAX_DRAWER
    ),
    viewer: {
      ...fallback.viewer,
      ...(layout.viewer || {}),
      splitWidth: clamp(
        layout.viewer?.splitWidth || fallback.viewer.splitWidth,
        MIN_SPLIT,
        Math.max(MIN_SPLIT, viewport.width * 0.6)
      ),
    },
    ai: {
      ...ai,
      width,
      height,
      x: clamp(
        ai.x,
        EDGE_GAP,
        Math.max(EDGE_GAP, viewport.width - width - EDGE_GAP)
      ),
      y: clamp(
        ai.y,
        EDGE_GAP,
        Math.max(EDGE_GAP, viewport.height - height - EDGE_GAP)
      ),
    },
  };
}

export function getEscapeAction(layout) {
  if (layout.viewer?.attachment && layout.viewer.mode === 'fullscreen')
    return 'exit-viewer-fullscreen';
  if (layout.ai?.open) return 'close-ai';
  if (layout.viewer?.attachment) return 'close-viewer';
  if (layout.attachmentDrawerOpen) return 'close-attachment-drawer';
  if (layout.navigationOpen) return 'close-navigation';
  return 'none';
}
```

- [ ] **Step 4: Run the focused tests**

Run:

```bash
npm test -- src/utils/workspaceLayout.test.js
```

Expected: PASS with two tests.

- [ ] **Step 5: Commit the persisted-layout primitives**

```bash
git add src/utils/workspaceLayout.js src/utils/workspaceLayout.test.js
git commit -m "feat: add workspace layout state helpers"
```

### Task 3: Route attachments safely to in-app preview types

**Files:**

- Create: `src/utils/attachmentPreview.js`
- Create: `src/utils/attachmentPreview.test.js`
- Modify: `main.js`
- Modify: `preload.js`

- [ ] **Step 1: Write failing attachment-kind tests**

```js
// src/utils/attachmentPreview.test.js
import { describe, expect, it } from 'vitest';
import { getPreviewKind, getAttachmentUrl } from './attachmentPreview';

describe('attachment preview routing', () => {
  it('selects previewers from MIME type and extension', () => {
    expect(
      getPreviewKind({ file_type: 'application/pdf', file_name: 'brief.pdf' })
    ).toBe('pdf');
    expect(
      getPreviewKind({ file_type: 'image/png', file_name: 'cover.png' })
    ).toBe('image');
    expect(
      getPreviewKind({ file_type: 'text/markdown', file_name: 'notes.md' })
    ).toBe('markdown');
    expect(
      getPreviewKind({
        file_type:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        file_name: 'brief.docx',
      })
    ).toBe('docx');
    expect(
      getPreviewKind({
        file_type: 'application/msword',
        file_name: 'legacy.doc',
      })
    ).toBe('unsupported');
  });

  it('builds only an encoded attachment protocol URL', () => {
    expect(getAttachmentUrl({ note_id: 7, file_name: '一页 #1.pdf' })).toBe(
      'lemon://attachment/7/%E4%B8%80%E9%A1%B5%20%231.pdf'
    );
  });
});
```

- [ ] **Step 2: Run the test to confirm the helper is absent**

```bash
npm test -- src/utils/attachmentPreview.test.js
```

Expected: FAIL because `attachmentPreview.js` does not exist.

- [ ] **Step 3: Implement preview routing**

```js
// src/utils/attachmentPreview.js
const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function getPreviewKind(attachment) {
  const type = attachment.file_type || '';
  const extension = attachment.file_name?.split('.').pop()?.toLowerCase();
  if (type === 'application/pdf' || extension === 'pdf') return 'pdf';
  if (type.startsWith('image/')) return 'image';
  if (type === 'text/markdown' || ['md', 'markdown'].includes(extension))
    return 'markdown';
  if (type === DOCX_MIME || extension === 'docx') return 'docx';
  return 'unsupported';
}

export function getAttachmentUrl({ note_id, file_name }) {
  return `lemon://attachment/${encodeURIComponent(String(note_id))}/${encodeURIComponent(file_name)}`;
}
```

- [ ] **Step 4: Make the Electron protocol reject unsafe attachment URLs**

Replace the current `protocol.handle('lemon', ...)` callback with a handler that allows only `img` and `attachment` hosts, verifies a numeric `noteId`, rejects filenames whose basename differs from the decoded filename, and returns a 404 `Response` for invalid/missing files. The successful path must retain the existing `net.fetch(pathToFileURL(filePath).toString())` response.

Use this validation core:

```js
const host = url.hostname;
const noteId = parts[0] ? decodeURIComponent(parts[0]) : '';
const fileName = parts[1] ? decodeURIComponent(parts[1]) : '';
if (
  !['img', 'attachment'].includes(host) ||
  !/^\d+$/.test(noteId) ||
  !fileName ||
  path.basename(fileName) !== fileName
) {
  return new Response('Not found', { status: 404 });
}
const filePath = path.join(
  app.getPath('userData'),
  'attachments',
  noteId,
  fileName
);
if (!fs.existsSync(filePath)) return new Response('Not found', { status: 404 });
```

- [ ] **Step 5: Expose only the existing safe read/open APIs needed by the viewer**

Do not expose raw filesystem APIs. Keep `attachment.readFile({ filePath, asBase64 })` and `attachment.openFile({ filePath })` as the viewer's only preload calls; add no unrestricted bridge method.

- [ ] **Step 6: Run helper tests and lint the process boundary**

```bash
npm test -- src/utils/attachmentPreview.test.js
npm run lint
```

Expected: both commands pass.

- [ ] **Step 7: Commit safe preview routing**

```bash
git add main.js preload.js src/utils/attachmentPreview.js src/utils/attachmentPreview.test.js
git commit -m "feat: route attachments to safe app previews"
```

### Task 4: Build the focus-first attachment viewer

**Files:**

- Create: `src/components/AttachmentViewer.jsx`
- Create: `src/components/AttachmentViewer.css`
- Create: `src/components/AttachmentViewer.test.jsx`

- [ ] **Step 1: Write the failing viewer tests**

```jsx
// src/components/AttachmentViewer.test.jsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AttachmentViewer from './AttachmentViewer';

describe('AttachmentViewer', () => {
  const pdf = {
    id: 1,
    note_id: 9,
    file_name: 'brief.pdf',
    file_type: 'application/pdf',
    file_path: 'C:/safe/brief.pdf',
  };

  it('renders a controlled PDF frame and exposes full screen', () => {
    render(
      <AttachmentViewer
        attachment={pdf}
        mode="overlay"
        onClose={vi.fn()}
        onModeChange={vi.fn()}
        onOpenExternal={vi.fn()}
      />
    );
    expect(screen.getByTitle('brief.pdf')).toHaveAttribute(
      'src',
      'lemon://attachment/9/brief.pdf'
    );
    fireEvent.click(screen.getByRole('button', { name: '全屏预览' }));
    expect(
      screen.getByRole('button', { name: '关闭预览' })
    ).toBeInTheDocument();
  });

  it('offers external opening for unsupported files', () => {
    const open = vi.fn();
    render(
      <AttachmentViewer
        attachment={{
          ...pdf,
          file_name: 'legacy.doc',
          file_type: 'application/msword',
        }}
        mode="overlay"
        onClose={vi.fn()}
        onModeChange={vi.fn()}
        onOpenExternal={open}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: '使用系统应用打开' }));
    expect(open).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the component test to verify it fails**

```bash
npm test -- src/components/AttachmentViewer.test.jsx
```

Expected: FAIL because `AttachmentViewer` does not exist.

- [ ] **Step 3: Implement the controlled viewer**

Create `AttachmentViewer` with the props used by the test plus `splitWidth`. It must:

```jsx
const kind = getPreviewKind(attachment);
const close = () => onClose();
const openExternal = () => onOpenExternal(attachment);

<section
  className={`attachment-viewer attachment-viewer--${mode}`}
  aria-label="附件查看器"
>
  <header className="attachment-viewer__header">
    <span>{attachment.file_name}</span>
    <div>
      <button
        type="button"
        aria-label="分栏预览"
        onClick={() => onModeChange('split')}
      >
        分栏
      </button>
      <button
        type="button"
        aria-label="全屏预览"
        onClick={() => onModeChange('fullscreen')}
      >
        全屏
      </button>
      <button type="button" aria-label="关闭预览" onClick={close}>
        关闭
      </button>
    </div>
  </header>
  {kind === 'pdf' && (
    <iframe title={attachment.file_name} src={getAttachmentUrl(attachment)} />
  )}
</section>;
```

For images, request `window.electronAPI.attachment.readFile({ filePath, asBase64: true })` in an effect and render `<img alt={attachment.file_name}>`. For Markdown, request text with `asBase64: false`, parse with `marked.parse`, then sanitize with `DOMPurify.sanitize` before assigning `dangerouslySetInnerHTML`. For DOCX, request base64 data, convert it to `ArrayBuffer`, call `mammoth.convertToHtml({ arrayBuffer })`, and sanitize the resulting HTML. During a request show “正在加载预览…”. On any rejected result or conversion error, render the error panel with a retry button and the exact `使用系统应用打开` button used in the test.

- [ ] **Step 4: Add viewer layout styles**

`AttachmentViewer.css` must set the normal overlay to a fixed elevated layer, use `attachment-viewer--split` as a flex child with `width: var(--viewer-split-width)`, and use `attachment-viewer--fullscreen` as `position: fixed; inset: 0; z-index: 9000`. Give the document body `overflow: auto` inside the viewer, preserve keyboard focus outlines, and add a reduced-motion media query that removes mode-transition animation.

- [ ] **Step 5: Run viewer tests and formatting checks**

```bash
npm test -- src/components/AttachmentViewer.test.jsx
npm run format:check
```

Expected: both pass.

- [ ] **Step 6: Commit the viewer in isolation**

```bash
git add src/components/AttachmentViewer.jsx src/components/AttachmentViewer.css src/components/AttachmentViewer.test.jsx
git commit -m "feat: add in-app attachment viewer"
```

### Task 5: Convert the app shell to a dark focus workspace

**Files:**

- Create: `src/components/WorkspaceToolbar.jsx`
- Create: `src/components/WorkspaceToolbar.css`
- Modify: `src/App.jsx`
- Modify: `src/App.css`
- Modify: `src/index.css`
- Modify: `src/components/Sidebar.jsx`
- Modify: `src/components/Sidebar.css`
- Modify: `src/components/NoteEditor.jsx`
- Modify: `src/components/NoteEditor.css`
- Modify: `src/components/AttachmentPanel.jsx`
- Modify: `src/components/AttachmentPanel.css`

- [ ] **Step 1: Write the failing layout-behavior test**

Extend `workspaceLayout.test.js` with this case:

```js
it('reports viewer, AI, attachment drawer, then navigation as Escape priority', () => {
  const layout = getDefaultLayout({ width: 1200, height: 800 });
  expect(getEscapeAction({ ...layout, navigationOpen: true })).toBe(
    'close-navigation'
  );
  expect(
    getEscapeAction({
      ...layout,
      navigationOpen: true,
      attachmentDrawerOpen: true,
    })
  ).toBe('close-attachment-drawer');
  expect(getEscapeAction({ ...layout, ai: { ...layout.ai, open: true } })).toBe(
    'close-ai'
  );
});
```

- [ ] **Step 2: Wire persisted workspace state in `App.jsx`**

Initialize once from `localStorage`, normalize on window resize, and write only the layout object back to `LAYOUT_STORAGE_KEY`. Add state transitions that keep the two drawers mutually exclusive:

```js
const toggleNavigation = () =>
  setLayout((current) => ({
    ...current,
    navigationOpen: !current.navigationOpen,
    attachmentDrawerOpen: false,
  }));
const toggleAttachmentDrawer = () =>
  setLayout((current) => ({
    ...current,
    attachmentDrawerOpen: !current.attachmentDrawerOpen,
    navigationOpen: false,
  }));
const openViewer = (attachment) =>
  setLayout((current) => ({
    ...current,
    viewer: { ...current.viewer, attachment, mode: 'overlay' },
  }));
```

Replace `handleAttachmentPreview` with `openViewer`. Preserve `handleAttachmentDownload`, deletion, rename, insertion and analysis callbacks unchanged.

- [ ] **Step 3: Add `WorkspaceToolbar` and edge controls**

The toolbar receives `onToggleNavigation`, `onToggleAttachments`, `onToggleFocus`, `onToggleAI`, `onFullscreenViewer`, and `hasViewer`. Render icon-only buttons with explicit Chinese `aria-label` values: `打开导航`, `打开附件`, `切换专注模式`, `打开 AI 对话`, and `全屏附件`. Do not introduce a dashboard, cards, or marketing copy.

- [ ] **Step 4: Make existing panes controlled drawers**

Add `isOpen` and `onRequestClose` props to `Sidebar`; when closed, render it with `aria-hidden="true"` and the CSS transform that moves it off-canvas rather than unmounting selection state. Move `AttachmentPanel` into an `EdgeDrawer` region next to the editor and pass its existing CRUD callbacks unchanged. Keep the editor central and set its container `min-width: 0` so split previews cannot overflow.

- [ ] **Step 5: Replace the light token system with restrained dark tokens**

In `src/index.css`, define these semantic variables and consume them from `App.css` and edited component CSS:

```css
:root {
  color-scheme: dark;
  --surface-canvas: #121419;
  --surface-raised: #1a1d25;
  --surface-overlay: #222632;
  --ink-primary: #f0f1f5;
  --ink-secondary: #a8adbd;
  --line-subtle: rgba(235, 238, 255, 0.1);
  --accent: #858aff;
  --accent-soft: rgba(133, 138, 255, 0.18);
}
```

Remove the decorative page gradients and large glass effects from `.app`. Use one-pixel subtle separators, not card shadows, to distinguish drawers and the editor. Ensure text contrast remains readable and retain `:focus-visible` outlines.

- [ ] **Step 6: Implement keyboard behavior and verify it**

In a document `keydown` effect in `App.jsx`, map `Ctrl+Shift+F` to focus mode (after `preventDefault`) and call `getEscapeAction(layout)` for Escape. Apply exactly one corresponding state transition per press; never close the Electron window. Add test expectations for `getEscapeAction`, then run:

```bash
npm test -- src/utils/workspaceLayout.test.js
npm run lint
```

Expected: all workspace helper tests and lint pass.

- [ ] **Step 7: Commit the focus shell**

```bash
git add src/App.jsx src/App.css src/index.css src/components/WorkspaceToolbar.jsx src/components/WorkspaceToolbar.css src/components/Sidebar.jsx src/components/Sidebar.css src/components/NoteEditor.jsx src/components/NoteEditor.css src/components/AttachmentPanel.jsx src/components/AttachmentPanel.css src/utils/workspaceLayout.test.js
git commit -m "feat: add focused dark workspace shell"
```

### Task 6: Make AI a persistent floating workspace tool

**Files:**

- Create: `src/components/FloatingAIWindow.jsx`
- Create: `src/components/FloatingAIWindow.css`
- Create: `src/components/FloatingAIWindow.test.jsx`
- Modify: `src/App.jsx`
- Modify: `src/components/AIPanel.jsx`
- Modify: `src/components/AIPanel.css`

- [ ] **Step 1: Write a failing controlled-window test**

```jsx
// src/components/FloatingAIWindow.test.jsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FloatingAIWindow from './FloatingAIWindow';

describe('FloatingAIWindow', () => {
  it('closes without unmounting its supplied conversation child', () => {
    const close = vi.fn();
    render(
      <FloatingAIWindow
        layout={{ x: 16, y: 16, width: 420, height: 520 }}
        onLayoutChange={vi.fn()}
        onClose={close}
      >
        <p>conversation stays mounted</p>
      </FloatingAIWindow>
    );
    fireEvent.click(screen.getByRole('button', { name: '关闭 AI 对话' }));
    expect(close).toHaveBeenCalledTimes(1);
    expect(screen.getByText('conversation stays mounted')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails**

```bash
npm test -- src/components/FloatingAIWindow.test.jsx
```

Expected: FAIL because the component is absent.

- [ ] **Step 3: Implement the floating window wrapper**

Wrap `children` in `Rnd` with controlled `position={{ x: layout.x, y: layout.y }}` and `size={{ width: layout.width, height: layout.height }}`, `bounds="parent"`, `minWidth={360}`, and `minHeight={320}`. On drag/resize stop, call `onLayoutChange` with the numeric geometry. Include header controls labelled `复位 AI 位置` and `关闭 AI 对话`; reset uses the default geometry passed from `App` and close only calls the parent callback.

- [ ] **Step 4: Reuse the existing AI conversation, do not duplicate it**

Make `AIPanel` support `variant="floating"`. In that variant render the existing `AIConversationCore` inside `FloatingAIWindow`, passing the current conversation object once. Remove the old resizer-only app-shell behavior and continue to use `AIDetachedDialog` only for the existing separate-dialog button. The floating window must not recreate `useAIConversation` when hidden; hide it with CSS/conditional shell visibility while the hook remains in `AIPanel`.

- [ ] **Step 5: Add restrained dark floating styles**

Use `--surface-overlay`, `--line-subtle`, and `--accent-soft`; no opaque full-window overlay. Make the header the drag handle, keep resize handles visible on hover, and provide focus styles for close/reset controls.

- [ ] **Step 6: Run the floating-window test and full unit suite**

```bash
npm test -- src/components/FloatingAIWindow.test.jsx
npm test
```

Expected: both commands pass.

- [ ] **Step 7: Commit floating AI behavior**

```bash
git add src/components/FloatingAIWindow.jsx src/components/FloatingAIWindow.css src/components/FloatingAIWindow.test.jsx src/components/AIPanel.jsx src/components/AIPanel.css src/App.jsx
git commit -m "feat: make AI a persistent floating window"
```

### Task 7: Integrate, manually verify, and ship safely

**Files:**

- Modify: `docs/superpowers/specs/2026-08-29-focused-workspace-design.md` only if implementation requires an approved behavior clarification.

- [ ] **Step 1: Build the production renderer**

```bash
npm run build
```

Expected: Vite produces `dist/` without unresolved modules.

- [ ] **Step 2: Run the required automated verification**

```bash
npm run lint
npm test
npm run format:check
```

Expected: all commands exit with code `0`.

- [ ] **Step 3: Perform Electron smoke verification**

Run `npm run dev` and verify each case manually:

1. Open a note; its editor is the dominant visible surface in the dark workspace.
2. Open and close navigation and attachments; each restores the full editor width.
3. Preview one PDF, DOCX, Markdown, PNG/JPG, and legacy `.doc`; verify the first four use the appropriate in-app view and `.doc` presents external-open fallback.
4. Change a split-view width, enter and exit full screen, and press Esc repeatedly; the close order is full-screen viewer, AI, viewer, attachments, then navigation.
5. Open AI, drag and resize it, close it, reopen it, restart the app; geometry and active conversation remain available.
6. Resize the application window small enough to constrain the AI; ensure its saved geometry is clamped inside the window.

- [ ] **Step 4: Review the diff for scope and security**

```bash
git diff HEAD~6..HEAD -- main.js preload.js src/App.jsx src/components src/utils package.json
git status --short
```

Expected: no new arbitrary filesystem API, no attachment path outside the application attachment root, and no unrelated user files staged.

- [ ] **Step 5: Commit final integration only if Task 7 changed tracked source**

```bash
git add main.js preload.js src/App.jsx src/App.css src/index.css src/components src/utils package.json package-lock.json vite.config.js
git commit -m "feat: complete focused workspace experience"
```

If Task 7 made no tracked source change, do not create an empty commit.

## Plan self-review

- **Spec coverage:** Task 2 covers persistence, geometry clamping, and Escape order. Tasks 3–4 cover safe in-app PDF/DOCX/Markdown/image preview and unsupported-file fallback. Task 5 covers the dark focus layout, hideable navigation/attachments, split/fullscreen behavior, and accessibility. Task 6 covers movable persistent AI. Task 7 covers automated and Electron verification.
- **Placeholder scan:** This plan contains no deferred implementation markers; each error path, preview type, persistence boundary, test command, and commit scope is specified.
- **Type consistency:** `viewer.mode` is only `overlay`, `split`, or `fullscreen`; `ai` consistently holds `open`, `x`, `y`, `width`, and `height`; all preview routing uses `getPreviewKind` and `getAttachmentUrl`.
