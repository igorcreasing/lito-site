import React, { useState, useRef, useEffect } from 'react';
import { Highlighter } from 'lucide-react';

export default function HighlightableText({ text, highlights = [], onHighlight }) {
  const containerRef = useRef(null);
  const [showBtn, setShowBtn] = useState(false);
  const [btnPos, setBtnPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    const handler = () => {
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 2 && containerRef.current?.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const containerRect = containerRef.current.getBoundingClientRect();
        setBtnPos({
          top: Math.max(0, rect.top - containerRect.top - 44),
          left: rect.left - containerRect.left + rect.width / 2,
        });
        setShowBtn(true);
      } else {
        setShowBtn(false);
      }
    };
    document.addEventListener('selectionchange', handler);
    return () => document.removeEventListener('selectionchange', handler);
  }, []);

  const handleHighlight = () => {
    const sel = window.getSelection();
    const t = sel.toString().trim();
    if (t) {
      onHighlight(t);
      sel.removeAllRanges();
      setShowBtn(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {showBtn && (
        <button
          onClick={handleHighlight}
          style={{ top: btnPos.top, left: btnPos.left }}
          className="absolute z-20 -translate-x-1/2 flex items-center gap-1.5 px-3 py-2 bg-yellow-400 text-yellow-950 font-bold text-xs rounded-xl shadow-lg hover:bg-yellow-300 active:translate-y-0.5 transition-all"
        >
          <Highlighter className="w-3.5 h-3.5" /> Grifar
        </button>
      )}
      <RenderBlocks text={text} highlights={highlights} />
    </div>
  );
}

function RenderBlocks({ text, highlights }) {
  const blocks = text.split(/\n\n+/).filter(b => b.trim());
  return (
    <div className="space-y-2.5">
      {blocks.map((block, i) => {
        const lines = block.split('\n');
        const isBullet = lines.every(l => l.startsWith('- ') || l.startsWith('• ') || !l.trim());
        if (isBullet && lines.some(l => l.startsWith('- ') || l.startsWith('• '))) {
          return (
            <ul key={i} className="space-y-1">
              {lines.filter(l => l.trim()).map((l, j) => (
                <li key={j} className="text-sm text-muted-foreground flex gap-2">
                  <span className="text-primary shrink-0">•</span>
                  <span><HighlightedSpan text={l.replace(/^[-•] /, '')} highlights={highlights} /></span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
            <HighlightedSpan text={block} highlights={highlights} />
          </p>
        );
      })}
    </div>
  );
}

function HighlightedSpan({ text, highlights }) {
  if (!highlights || highlights.length === 0) return <>{text}</>;
  const escaped = highlights.map(h => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean);
  if (escaped.length === 0) return <>{text}</>;
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((p, i) => highlights.includes(p)
        ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-500/30 text-foreground px-0.5 rounded">{p}</mark>
        : <span key={i}>{p}</span>
      )}
    </>
  );
}