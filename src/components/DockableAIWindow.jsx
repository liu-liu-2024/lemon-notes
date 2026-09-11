import { useEffect, useRef } from 'react';
import { GripVertical, Sparkles, X } from 'lucide-react';
import { Rnd } from 'react-rnd';
import { clampDockSize, getSnapTarget } from '../utils/aiWindowLayout';
import AttachmentDropdown from './AttachmentDropdown';
import './DockableAIWindow.css';

const FLOATING_GAP = 16;

function getFrame() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function clampFloatingRect(rect, frame) {
  return {
    ...rect,
    x: Math.min(Math.max(rect.x, FLOATING_GAP), Math.max(FLOATING_GAP, frame.width - rect.width - FLOATING_GAP)),
    y: Math.min(Math.max(rect.y, FLOATING_GAP), Math.max(FLOATING_GAP, frame.height - rect.height - FLOATING_GAP)),
  };
}

function getDockSize(mode, state, frame) {
  if (state.size) return state.size;
  return mode === 'bottom'
    ? Math.round(frame.height * 0.42)
    : Math.round(frame.width * 0.34);
}

function DockableAIWindow({
  state,
  onDockChange,
  isOpen = true,
  onClose,
  children,
  attachments,
  onSelectAttachment,
  onPreviewAttachment,
  onDownloadAttachment,
  onInsertAttachment,
  onReorderAttachment,
}) {
  const rndRef = useRef(null);
  const liveRect = useRef({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
  });
  const dockDragStart = useRef(null);
  const resizing = useRef(null);
  const mode = state.mode || 'floating';

  useEffect(() => {
    liveRect.current = {
      x: state.x,
      y: state.y,
      width: state.width,
      height: state.height,
    };
  }, [state.x, state.y, state.width, state.height]);

  useEffect(() => {
    if (mode === 'floating') {
      rndRef.current?.updateOffsetFromParent();
      rndRef.current?.updatePosition({ x: state.x, y: state.y });
    }
  }, [mode, state.x, state.y]);

  useEffect(() => {
    const onPointerMove = (event) => {
      if (!resizing.current) return;

      const { mode: resizeMode, startPosition, startSize } = resizing.current;
      const delta = resizeMode === 'bottom'
        ? startPosition.y - event.clientY
        : resizeMode === 'left'
          ? event.clientX - startPosition.x
          : startPosition.x - event.clientX;
      const nextSize = clampDockSize(resizeMode, startSize + delta, getFrame());

      onDockChange({ ...state, size: nextSize });
    };
    const onPointerUp = () => {
      resizing.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [onDockChange, state]);

  const finishFloatingDrag = (rect) => {
    const frame = getFrame();
    const nextRect = clampFloatingRect(rect, frame);
    const nextMode = getSnapTarget(nextRect, frame);
    onDockChange({
      ...state,
      ...nextRect,
      mode: nextMode,
      size: nextMode === 'floating'
        ? state.size
        : clampDockSize(nextMode, nextMode === 'bottom' ? nextRect.height : nextRect.width, frame),
    });
  };

  const handleFloatingPointerUp = () => {
    if (mode === 'floating') finishFloatingDrag(liveRect.current);
  };

  const handleDockedPointerDown = (event) => {
    if (mode === 'floating') return;
    dockDragStart.current = { pointerId: event.pointerId };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleDockedPointerUp = (event) => {
    if (mode === 'floating' || !dockDragStart.current) return;
    dockDragStart.current = null;

    const frame = getFrame();
    const nextRect = clampFloatingRect({
      ...liveRect.current,
      x: event.clientX - liveRect.current.width / 2,
      y: event.clientY - 20,
    }, frame);

    if (getSnapTarget(nextRect, frame) !== mode) {
      onDockChange({ ...state, ...nextRect, mode: 'floating' });
    }
  };

  const handleResizeStart = (event) => {
    event.preventDefault();
    const frame = getFrame();
    resizing.current = {
      mode,
      startPosition: { x: event.clientX, y: event.clientY },
      startSize: getDockSize(mode, state, frame),
    };
  };

  const floating = mode === 'floating';
  const className = [
    'dockable-ai-window',
    `dockable-ai-window--${mode}`,
    !isOpen && 'dockable-ai-window--hidden',
  ].filter(Boolean).join(' ');

  return (
    <Rnd
      ref={rndRef}
      className={className}
      position={{ x: state.x, y: state.y }}
      size={{ width: state.width, height: state.height }}
      bounds="window"
      minWidth={320}
      minHeight={260}
      disableDragging={!floating}
      dragHandleClassName="dockable-ai-window__titlebar"
      enableResizing={floating ? {
        top: true,
        right: true,
        bottom: true,
        left: true,
        topRight: true,
        bottomRight: true,
        bottomLeft: true,
        topLeft: true,
      } : false}
      onDrag={(_, data) => {
        liveRect.current = { ...liveRect.current, x: data.x, y: data.y };
      }}
      onDragStop={(_, data) => finishFloatingDrag({ ...liveRect.current, x: data.x, y: data.y })}
      onResizeStop={(_, __, element, ___, position) => {
        const rect = {
          x: position.x,
          y: position.y,
          width: element.offsetWidth,
          height: element.offsetHeight,
        };
        liveRect.current = rect;
        onDockChange({ ...state, ...rect, mode: 'floating' });
      }}
    >
      <aside className="dockable-ai-window__surface" aria-label="AI 对话窗口">
        {!floating && (
          <div
            className={`dockable-ai-window__resize dockable-ai-window__resize--${mode}`}
            aria-label="调整 AI 对话尺寸"
            onPointerDown={handleResizeStart}
          />
        )}
        <div
          className="dockable-ai-window__titlebar"
          aria-label="拖动 AI 对话"
          onPointerDown={handleDockedPointerDown}
          onPointerUp={floating ? handleFloatingPointerUp : handleDockedPointerUp}
        >
          <GripVertical size={15} aria-hidden="true" />
          <Sparkles size={14} aria-hidden="true" />
          <span className="dockable-ai-window__mode">{floating ? '悬浮' : '停靠'}</span>
          <AttachmentDropdown
            attachments={attachments}
            onSelectAttachment={onSelectAttachment}
            onPreviewAttachment={onPreviewAttachment}
            onDownloadAttachment={onDownloadAttachment}
            onInsertAttachment={onInsertAttachment}
            onReorderAttachment={onReorderAttachment}
          />
          {onClose && (
            <button
              type="button"
              className="dockable-ai-window__close"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={onClose}
              title="关闭"
              aria-label="关闭 AI 对话"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="dockable-ai-window__content">{children}</div>
      </aside>
    </Rnd>
  );
}

export default DockableAIWindow;
