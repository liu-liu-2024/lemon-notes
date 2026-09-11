import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NoteEditor from './NoteEditor';

const tiptap = vi.hoisted(() => {
  const editor = {
    isDestroyed: false,
    getHTML: vi.fn(),
    commands: {
      setContent: vi.fn(),
    },
    view: {
      dom: {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    },
    chain: vi.fn(() => ({
      focus: vi.fn().mockReturnThis(),
      insertContent: vi.fn().mockReturnThis(),
      setImage: vi.fn().mockReturnThis(),
      toggleBold: vi.fn().mockReturnThis(),
      toggleItalic: vi.fn().mockReturnThis(),
      toggleStrike: vi.fn().mockReturnThis(),
      toggleCode: vi.fn().mockReturnThis(),
      toggleHeading: vi.fn().mockReturnThis(),
      toggleHighlight: vi.fn().mockReturnThis(),
      unsetHighlight: vi.fn().mockReturnThis(),
      toggleBulletList: vi.fn().mockReturnThis(),
      toggleOrderedList: vi.fn().mockReturnThis(),
      toggleBlockquote: vi.fn().mockReturnThis(),
      toggleCodeBlock: vi.fn().mockReturnThis(),
      setTextAlign: vi.fn().mockReturnThis(),
      setFontFamily: vi.fn().mockReturnThis(),
      unsetFontFamily: vi.fn().mockReturnThis(),
      setFontSize: vi.fn().mockReturnThis(),
      unsetFontSize: vi.fn().mockReturnThis(),
      setLineHeight: vi.fn().mockReturnThis(),
      unsetLineHeight: vi.fn().mockReturnThis(),
      setHorizontalRule: vi.fn().mockReturnThis(),
      undo: vi.fn().mockReturnThis(),
      redo: vi.fn().mockReturnThis(),
      run: vi.fn(),
    })),
    can: vi.fn(() => ({
      undo: vi.fn(() => false),
      redo: vi.fn(() => false),
    })),
    isActive: vi.fn(() => false),
    state: {
      selection: { from: 0, to: 0 },
      doc: { textBetween: vi.fn(() => '') },
    },
  };

  return { editor };
});

const starterKit = vi.hoisted(() => ({
  configure: vi.fn(() => ({})),
}));

vi.mock('@tiptap/react', () => ({
  useEditor: vi.fn(() => tiptap.editor),
  EditorContent: () => <div data-testid="editor-content" />,
  ReactRenderer: vi.fn(),
}));

vi.mock('@tiptap/starter-kit', () => ({
  default: { configure: starterKit.configure },
}));

vi.mock('@tiptap/extension-text-align', () => ({
  default: { configure: vi.fn(() => ({})) },
}));

vi.mock('../utils/resizableImage', () => ({
  default: {},
}));

vi.mock('@tiptap/extension-placeholder', () => ({
  default: { configure: vi.fn(() => ({})) },
}));

vi.mock('@tiptap/extension-highlight', () => ({
  default: { configure: vi.fn(() => ({})) },
}));

vi.mock('@tiptap/extension-code-block', () => ({
  default: {},
}));

vi.mock('@tiptap/extension-link', () => ({
  default: {
    extend: vi.fn(() => ({
      configure: vi.fn(() => ({})),
    })),
  },
}));

vi.mock('tippy.js', () => ({
  default: vi.fn(),
}));

vi.mock('../utils/slashCommand', () => ({
  SlashCommand: { configure: vi.fn(() => ({})) },
  getSuggestionItems: vi.fn(),
}));

describe('NoteEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tiptap.editor.isDestroyed = false;
  });

  it('disables StarterKit link because the editor registers a custom attachment link', () => {
    render(
      <NoteEditor
        note={{ id: 1, title: 'PDF note', content: '<p>content</p>' }}
        onUpdate={vi.fn()}
      />
    );

    expect(starterKit.configure).toHaveBeenCalledWith(
      expect.objectContaining({
        codeBlock: false,
        link: false,
      })
    );
  });

  it('syncs editor content when async attachment loading changes the same note content', async () => {
    tiptap.editor.getHTML.mockReturnValue('<p>loading attachments</p>');

    const { rerender } = render(
      <NoteEditor
        note={{ id: 1, title: 'PDF note', content: '<p>loading attachments</p>' }}
        onUpdate={vi.fn()}
      />
    );

    rerender(
      <NoteEditor
        note={{ id: 1, title: 'PDF note', content: '<p><a>Runtime Paper Title</a></p>' }}
        onUpdate={vi.fn()}
      />
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(tiptap.editor.commands.setContent).toHaveBeenCalledWith(
      '<p><a>Runtime Paper Title</a></p>',
      { emitUpdate: false }
    );
  });

  it('toggles line guides for the editor and persists the preference', () => {
    const { container } = render(
      <NoteEditor
        note={{ id: 1, title: 'PDF note', content: '<p>content</p>' }}
        onUpdate={vi.fn()}
      />
    );

    const editor = container.querySelector('.note-editor');
    const toggle = screen.getByRole('button', { name: '显示编辑器行底线' });

    expect(editor).not.toHaveClass('editor-lines-visible');
    fireEvent.click(toggle);
    expect(editor).toHaveClass('editor-lines-visible');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('lemon:editor-lines')).toBe('true');

    fireEvent.click(toggle);
    expect(editor).not.toHaveClass('editor-lines-visible');
    expect(localStorage.getItem('lemon:editor-lines')).toBe('false');
  });

  it('applies font family, font size, and line height from the format toolbar', () => {
    render(
      <NoteEditor
        note={{ id: 1, title: 'PDF note', content: '<p>content</p>' }}
        onUpdate={vi.fn()}
      />
    );

    fireEvent.change(screen.getByRole('combobox', { name: '字体' }), {
      target: { value: 'Times New Roman' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: '字号' }), {
      target: { value: '18px' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: '行间距' }), {
      target: { value: '1.5' },
    });

    expect(screen.getByRole('option', { name: '0.5 倍' })).toHaveValue('0.5');

    const commandChains = tiptap.editor.chain.mock.results.map((result) => result.value);
    expect(commandChains.some((chain) =>
      chain.setFontFamily.mock.calls.some(([value]) => value === 'Times New Roman')
    )).toBe(true);
    expect(commandChains.some((chain) =>
      chain.setFontSize.mock.calls.some(([value]) => value === '18px')
    )).toBe(true);
    expect(commandChains.some((chain) =>
      chain.setLineHeight.mock.calls.some(([value]) => value === '1.5')
    )).toBe(true);
  });
});
