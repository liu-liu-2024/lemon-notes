import { Image } from '@tiptap/extension-image';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import React, { useRef, useState, useEffect, useCallback } from 'react';

// ── ResizableImageView ────────────────────────────────────────────────────────

function ResizableImageView({ node, updateAttributes, selected }) {
  const imgRef = useRef(null);
  const [resizing, setResizing] = useState(false);
  const startX = useRef(0);
  const startWidth = useRef(0);

  const align = node.attrs.align || 'left';
  const width = node.attrs.width;

  // ── Resize drag ──────────────────────────────────────────────
  const handleResizeStart = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      startX.current = e.clientX;
      startWidth.current = imgRef.current
        ? imgRef.current.offsetWidth
        : (width ?? 400);
      setResizing(true);
    },
    [width]
  );

  useEffect(() => {
    if (!resizing) return;

    const onMove = (e) => {
      const newWidth = Math.max(
        80,
        Math.round(startWidth.current + e.clientX - startX.current)
      );
      updateAttributes({ width: newWidth });
    };
    const onUp = () => setResizing(false);

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }, [resizing, updateAttributes]);

  // ── Alignment helpers ─────────────────────────────────────────
  const setAlign = useCallback(
    (a) => {
      updateAttributes({ align: a });
    },
    [updateAttributes]
  );

  // ── Render ───────────────────────────────────────────────────
  // Outer wrapper controls alignment via text-align (works for inline-block child).
  // Inner wrapper is inline-block + position:relative so the resize handle and
  // floating toolbar always stick to the image regardless of alignment.
  const outerStyle = {
    textAlign: align,
    margin: '1em 0',
    lineHeight: 0,
    display: 'block',
  };

  const imgStyle = {
    width: width ? `${width}px` : undefined,
    maxWidth: '100%',
    display: 'block',
  };

  return (
    <NodeViewWrapper
      as="div"
      style={outerStyle}
      className="resizable-image-outer"
    >
      <div
        className={[
          'resizable-image-inner',
          selected ? 'img-selected' : '',
          resizing ? 'img-resizing' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* ── Floating alignment toolbar ── */}
        {selected && !resizing && (
          <div className="img-toolbar" contentEditable={false}>
            <button
              className={align === 'left' ? 'active' : ''}
              onClick={() => setAlign('left')}
              title="左对齐"
            >
              <AlignLeftIcon />
            </button>
            <button
              className={align === 'center' ? 'active' : ''}
              onClick={() => setAlign('center')}
              title="居中"
            >
              <AlignCenterIcon />
            </button>
            <button
              className={align === 'right' ? 'active' : ''}
              onClick={() => setAlign('right')}
              title="右对齐"
            >
              <AlignRightIcon />
            </button>
          </div>
        )}

        <img
          ref={imgRef}
          src={node.attrs.src}
          alt={node.attrs.alt || ''}
          title={node.attrs.title || undefined}
          style={imgStyle}
          draggable={false}
        />

        {/* Width label while dragging */}
        {resizing && width && (
          <span className="img-width-label">{width}px</span>
        )}

        {/* SE-corner resize handle */}
        {(selected || resizing) && (
          <span
            className="img-resize-handle"
            onMouseDown={handleResizeStart}
            title="拖动调整图片宽度"
          />
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ── Inline SVG icons ──────────────────────────────────────────────────────────

const AlignLeftIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
    <rect x="1" y="2" width="14" height="2" rx="1" />
    <rect x="1" y="7" width="9" height="2" rx="1" />
    <rect x="1" y="12" width="12" height="2" rx="1" />
  </svg>
);

const AlignCenterIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
    <rect x="1" y="2" width="14" height="2" rx="1" />
    <rect x="3.5" y="7" width="9" height="2" rx="1" />
    <rect x="2" y="12" width="12" height="2" rx="1" />
  </svg>
);

const AlignRightIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
    <rect x="1" y="2" width="14" height="2" rx="1" />
    <rect x="6" y="7" width="9" height="2" rx="1" />
    <rect x="3" y="12" width="12" height="2" rx="1" />
  </svg>
);

// ── ResizableImage TipTap extension ──────────────────────────────────────────

const ResizableImage = Image.extend({
  inline: false,
  group: 'block',
  draggable: true,

  addAttributes() {
    return {
      ...this.parent?.(),

      width: {
        default: null,
        parseHTML: (el) =>
          el.getAttribute('width')
            ? parseInt(el.getAttribute('width'), 10)
            : null,
        renderHTML: (attrs) => (attrs.width ? { width: attrs.width } : {}),
      },

      align: {
        default: 'left',
        parseHTML: (el) => el.getAttribute('data-align') || 'left',
        renderHTML: (attrs) => ({ 'data-align': attrs.align || 'left' }),
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});

export default ResizableImage;
