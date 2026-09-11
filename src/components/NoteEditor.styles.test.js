import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(
  resolve(process.cwd(), 'src/components/NoteEditor.css'),
  'utf8'
);

describe('NoteEditor text styles', () => {
  it('uses a dark text color on the light editing surface', () => {
    expect(styles).toMatch(
      /\.ProseMirror\s*\{[^}]*color:\s*#202124;/s
    );
    expect(styles).toMatch(/\.ProseMirror p\s*\{[^}]*color:\s*inherit;/s);
    expect(styles).toMatch(/\.ProseMirror li\s*\{[^}]*color:\s*inherit;/s);
  });

  it('applies saved line-height marks to their containing text blocks', () => {
    for (const value of ['0.5', '1.35', '1.5', '1.8', '2']) {
      expect(styles).toMatch(
        new RegExp(
          `:is\\(p, h1, h2, h3, li, blockquote\\):has\\(\\s*span\\[style\\*=['"]line-height: ${value}`
        )
      );
    }
  });
});
