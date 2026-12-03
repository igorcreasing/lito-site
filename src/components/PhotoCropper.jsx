import React, { useState, useRef, useEffect } from 'react';
import { Check, ZoomIn, RotateCcw } from 'lucide-react';

const SIZE = 280;
const OUT = 512;

export default function PhotoCropper({ file, onConfirm, onClose }) {
  const [img, setImg] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const dragging = useRef({ active: false, x: 0, y: 0, ox: 0, oy: 0 });

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => setImg(im);
    im.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const baseScale = img ? SIZE / Math.min(img.naturalWidth, img.naturalHeight) : 1;
  const scale = baseScale * zoom;
  const dispW = img ? img.naturalWidth * scale : 0;
  const dispH = img ? img.naturalHeight * scale : 0;
  const maxX = Math.max(0, (dispW - SIZE) / 2);
  const maxY = Math.max(0, (dispH - SIZE) / 2);
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

  const onDown = (e) => {
    dragging.current = { active: true, x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };
  const onMove = (e) => {
    if (!dragging.current.active) return;
    const dx = e.clientX - dragging.current.x;
    const dy = e.clientY - dragging.current.y;
    setOffset({ x: clamp(dragging.current.ox + dx, -maxX, maxX), y: clamp(dragging.current.oy + dy, -maxY, maxY) });
  };
  const onUp = () => { dragging.current.active = false; };

  const changeZoom = (z) => {
    setZoom(z);
    if (!img) return;
    const nScale = baseScale * z;
    const nMaxX = Math.max(0, (img.naturalWidth * nScale - SIZE) / 2);
    const nMaxY = Math.max(0, (img.naturalHeight * nScale - SIZE) / 2);
    setOffset(o => ({ x: clamp(o.x, -nMaxX, nMaxX), y: clamp(o.y, -nMaxY, nMaxY) }));
  };

  const reset = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };

  const confirm = () => {
    if (!img) return;
    setBusy(true);
    const canvas = document.createElement('canvas');
    canvas.width = OUT; canvas.height = OUT;
    const ctx = canvas.getContext('2d');
    const imageLeft = SIZE / 2 - dispW / 2 + offset.x;
    const imageTop = SIZE / 2 - dispH / 2 + offset.y;
    const sx = -imageLeft / scale;
    const sy = -imageTop / scale;
    const sW = SIZE / scale;
    const sH = SIZE / scale;
    ctx.drawImage(img, sx, sy, sW, sH, 0, 0, OUT, OUT);
    canvas.toBlob((blob) => {
      const f = new File([blob], 'foto.jpg', { type: 'image/jpeg' });
      onConfirm(f);
      setBusy(false);
    }, 'image/jpeg', 0.92);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-card border-2 border-border rounded-2xl p-5 w-full max-w-sm shadow-xl">
        <h3 className="font-heading font-extrabold text-lg mb-1">Ajustar foto</h3>
        <p className="text-xs text-muted-foreground mb-4">Arraste para posicionar e use o zoom para destacar o rosto. A foto é cortada em formato quadrado.</p>
        <div
          className="relative mx-auto rounded-2xl overflow-hidden bg-muted touch-none select-none cursor-move border border-border"
          style={{ width: SIZE, height: SIZE }}
          onMouseDown={onDown}
          onMouseMove={onMove}
          onMouseUp={onUp}
          onMouseLeave={onUp}
        >
          {img && (
            <img
              src={img.src}
              alt="Prévia"
              draggable={false}
              className="absolute will-change-transform pointer-events-none"
              style={{
                width: dispW, height: dispH,
                left: SIZE / 2 - dispW / 2 + offset.x,
                top: SIZE / 2 - dispH / 2 + offset.y,
                maxWidth: 'none',
              }}
            />
          )}
        </div>
        <div className="flex items-center gap-2 mt-4">
          <ZoomIn className="w-4 h-4 text-muted-foreground shrink-0" />
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={e => changeZoom(Number(e.target.value))} className="flex-1 accent-primary" />
          <button onClick={reset} className="text-xs font-bold text-muted-foreground hover:text-primary flex items-center gap-1 shrink-0"><RotateCcw className="w-3.5 h-3.5" /> Resetar</button>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onClose} disabled={busy} className="flex-1 py-3 rounded-xl border-2 border-border font-bold text-sm hover:bg-muted">Cancelar</button>
          <button onClick={confirm} disabled={busy || !img} className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
            {busy ? 'Salvando...' : <><Check className="w-4 h-4" /> Confirmar</>}
          </button>
        </div>
      </div>
    </div>
  );
}