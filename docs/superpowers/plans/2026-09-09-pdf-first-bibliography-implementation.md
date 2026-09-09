# PDF-First Bibliography Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract every PDF's article title before online lookup, preserve that title on lookup failure, and synchronize edited BibTeX back into structured citation fields.

**Architecture:** Restrict the existing pypdf title candidate set to text fragments before the first abstract marker so figure labels cannot win by font size. Keep orchestration in `App.jsx`, but make PDF lookup always begin with local extraction. Add Citation.js parsing as a pure service function consumed by the bibliography editor on save.

**Tech Stack:** Electron IPC, Python pypdf, React 18, Vitest, Citation.js 0.8.2

---

### Task 1: Correct PDF title-region selection

**Files:**

- Modify: `main.js:424-490`
- Test: real PDF under `%APPDATA%/lemon-app/attachments/1788312458376`

- [ ] Record the current failing extraction, which returns `Positive Model Negative Model...`.
- [ ] In the embedded pypdf visitor, find the first span matching `Abstract`, `Abstract—`, or `摘要` and restrict title candidates to earlier spans.
- [ ] Select the largest-font fragments from that pre-abstract range and preserve their reading order.
- [ ] Run the extraction against both the second-note PDF and the existing IEEE sample PDF; expect their full article titles.

### Task 2: Make PDF extraction precede lookup

**Files:**

- Modify: `src/App.jsx:413-485`
- Test: `src/App.test.jsx`

- [ ] Add a failing test with cached online fields and assert `extractPdfText` is called before `bibliography.lookup`.
- [ ] Add a failing test that rejects the network result and expects the extracted title in stored fields and generated BibTeX.
- [ ] Refactor `handleBibliographyLookup` so every PDF first obtains `title`, first-page text, and DOI; do one network lookup afterward.
- [ ] Do not reuse an automatic network cache's DOI during re-extraction; preserve manually saved fields as fallback values.
- [ ] Run `npx vitest run src/App.test.jsx` and expect all App tests to pass.

### Task 3: Parse BibTeX into editable fields

**Files:**

- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `src/services/bibliographyService.js`
- Test: `src/services/bibliographyService.test.js`

- [ ] Install `@citation-js/core@0.8.2` and `@citation-js/plugin-bibtex@0.8.2`.
- [ ] Add failing tests for parsing an article entry and rejecting malformed BibTeX.
- [ ] Implement `parseBibtexEntry` to map Citation.js CSL data to the existing field names: `citeKey`, `type`, `author`, `title`, `journal`, `year`, `volume`, `number`, `pages`, `publisher`, `doi`, and `url`.
- [ ] Run `npx vitest run src/services/bibliographyService.test.js` and expect all service tests to pass.

### Task 4: Synchronize BibTeX on save

**Files:**

- Modify: `src/components/BibliographyDialog.jsx:95-110`
- Test: `src/components/BibliographyDialog.test.jsx`

- [ ] Add a failing UI test that edits BibTeX, saves, and expects parsed title, author, year, journal, and DOI in `onSaveAttachment`.
- [ ] Add a failing UI test that malformed BibTeX displays an error and does not save.
- [ ] On save, parse non-empty BibTeX, merge parsed values over current fields, update the visible draft, and mark the source `manual`.
- [ ] Run `npx vitest run src/components/BibliographyDialog.test.jsx` and expect all dialog tests to pass.

### Task 5: Full verification and runtime restart

**Files:**

- Verify: `main.js`, `src/App.jsx`, `src/components/BibliographyDialog.jsx`, `src/services/bibliographyService.js`

- [ ] Run `npm run test`; expect zero failed tests.
- [ ] Run `npm run build`; expect a successful Vite production build.
- [ ] Run `node --check main.js` and `git diff --check`; expect exit code 0.
- [ ] Re-run real PDF title extraction and record both expected titles.
- [ ] Restart the project Electron process so the new main-process extraction code is loaded.
