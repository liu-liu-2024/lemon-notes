# Bibliography Refresh and Orphan Cleanup Design

## Goal

Allow a user to update one bibliography entry from either an edited title or edited BibTeX, complete old online metadata, and remove attachment records whose notes no longer exist.

## Update behavior

- The per-document action is named `更新引用`.
- When BibTeX changed, parse it locally and fill the structured fields. Explicit BibTeX data takes precedence and no online request is made.
- When BibTeX did not change and the title changed, query online services with the edited title. PDF extraction must not replace that title.
- When neither value changed, query online services with the current title so incomplete legacy records can be repaired.
- Automatic missing-data lookup keeps the existing PDF-first extraction behavior.
- A successful online result replaces old automatically acquired fields and regenerates BibTeX with author, title, venue, year, volume, issue, pages, publisher, DOI, and URL when available.
- A failed online update preserves the requested title and minimum usable BibTeX while showing the error.

## Orphan cleanup

- Before opening a theme bibliography, load all notes and all attachments.
- An attachment is orphaned only when its `note_id` does not match any existing note ID globally.
- Delete only the orphan's IndexedDB record. Keep its physical file on disk.
- Show only document attachments belonging to existing notes in the selected theme.

## UI

- Place `更新引用` beside `Google Scholar` in the current-document heading.
- Show a refresh icon and loading state; prevent duplicate actions while the current item is updating.
- Keep the existing batch lookup, manual fields, and export controls.

## Verification

- Component tests cover the title-edit, BibTeX-edit, unchanged forced refresh, and loading paths.
- App tests cover edited-title lookup, full Crossref field mapping, and global orphan cleanup without deleting another theme's valid attachment.
- Service tests cover stable note-ID matching across numeric and string IDs.
