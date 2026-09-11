import { useEffect, useRef } from 'react';
import { ChevronUp, Sparkles, X } from 'lucide-react';
import { clampDockHeight } from '../utils/aiDockLayout';
import './BottomAIDock.css';

function BottomAIDock({ expanded, height, onToggle, onHeightChange, children }) {
  const resizing = useRef(false);

  useEffect(() => {
    const onPointerMove = (event) => {
      if (!resizing.current) return;
      onHeightChange(clampDockHeight(window.innerHeight - event.clientY, window.innerHeight));
    };
    const onPointerUp = () => { resizing.current = false; };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [onHeightChange]);

  if (!expanded) {
    return <aside className="ai-dock ai-dock--collapsed" aria-label="AI 对话停靠栏">
      <button type="button" onClick={() => onToggle(true)} aria-label="展开 AI 对话">
        <Sparkles size={16} /> <span>AI 对话</span><ChevronUp size={16} />
      </button>
      <div className="ai-dock__hidden-content" aria-hidden="true">{children}</div>
    </aside>;
  }

  return <aside className="ai-dock ai-dock--expanded" style={{ height: `${height}px` }} aria-label="AI 对话停靠栏">
    <div className="ai-dock__resize" onPointerDown={() => { resizing.current = true; }} aria-label="调整 AI 对话高度" />
    <div className="ai-dock__header">
      <span><Sparkles size={15} /> AI 对话</span>
      <button type="button" onClick={() => onToggle(false)} aria-label="收起 AI 对话"><X size={16} /></button>
    </div>
    <div className="ai-dock__content">{children}</div>
  </aside>;
}

export default BottomAIDock;
