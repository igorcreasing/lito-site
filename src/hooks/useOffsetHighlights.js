import { useEffect, useState, useCallback } from 'react';

// Marca-texto que nao altera o DOM: guarda posicoes de texto e pinta com a CSS Custom Highlight API.
// Assim fórmulas KaTeX nunca quebram. Areas com [data-hl-skip] (checagens, gráfico) ficam de fora.
function textNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement?.closest('[data-hl-skip]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const out = []; let n;
  while ((n = walker.nextNode())) out.push(n);
  return out;
}

export default function useOffsetHighlights(ref, storageKey, ready) {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch { return []; } });

  const save = (list) => { setItems(list); localStorage.setItem(storageKey, JSON.stringify(list)); };

  useEffect(() => {
    if (!ready || !ref.current || !window.CSS?.highlights) return;
    const nodes = textNodes(ref.current);
    let pos = 0; const map = nodes.map(n => { const s = pos; pos += n.length; return { n, s, e: pos }; });
    const locate = (off) => { const m = map.find(x => off >= x.s && off <= x.e); return m ? [m.n, off - m.s] : null; };
    const ranges = items.map(h => {
      const a = locate(h.start), b = locate(h.end);
      if (!a || !b) return null;
      const r = new Range(); r.setStart(...a); r.setEnd(...b); return r;
    }).filter(Boolean);
    CSS.highlights.set('lito-hl', new Highlight(...ranges));
    return () => CSS.highlights.delete('lito-hl');
  }, [items, ready]);

  const addFromSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !ref.current) return false;
    const range = sel.getRangeAt(0);
    const nodes = textNodes(ref.current);
    let pos = 0, start = null, end = null;
    for (const n of nodes) {
      if (start === null && range.intersectsNode(n)) start = pos + (n === range.startContainer ? range.startOffset : 0);
      if (range.intersectsNode(n)) end = pos + (n === range.endContainer ? range.endOffset : n.length);
      pos += n.length;
    }
    const text = sel.toString().trim();
    if (start === null || end <= start || text.length < 2) return false;
    save([...items, { start, end, text: text.slice(0, 160) }]);
    sel.removeAllRanges();
    return true;
  }, [items]);

  const remove = (i) => save(items.filter((_, j) => j !== i));
  return { items, addFromSelection, remove };
}