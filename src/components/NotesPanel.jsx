import React, { useState, useRef, useEffect } from 'react';
import { StickyNote, Pencil, Eraser, Trash2, X, Type } from 'lucide-react';

export default function NotesPanel({ open, onClose, topicId }) {
  const [tab, setTab] = useState('text');
  const [text, setText] = useState('');
  const [drawing, setDrawing] = useState(false);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#1f2937');
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const lastPos = useRef(null);

  useEffect(() => {
    const t = localStorage.getItem(`aprender_note_${topicId}`);
    setText(t || '');
  }, [topicId]);

  useEffect(() => {
    if (open && tab === 'draw' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineWidth = tool === 'eraser' ? 25 : 3;
      ctxRef.current = ctx;
      const d = localStorage.getItem(`aprender_draw_${topicId}`);
      if (d) {
        const img = new Image();
        img.onload = () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0); };
        img.src = d;
      }
    }
  }, [open, tab, topicId]);

  useEffect(() => {
    if (ctxRef.current) {
      ctxRef.current.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctxRef.current.lineWidth = tool === 'eraser' ? 25 : 3;
    }
  }, [tool, color]);

  if (!open) return null;

  const saveText = (val) => {
    setText(val);
    localStorage.setItem(`aprender_note_${topicId}`, val);
  };

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  };

  const startDraw = (e) => { e.preventDefault(); setDrawing(true); lastPos.current = getPos(e); };
  const draw = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const pos = getPos(e);
    const ctx = ctxRef.current;
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    lastPos.current = pos;
  };
  const stopDraw = () => {
    if (drawing) {
      setDrawing(false);
      if (canvasRef.current) localStorage.setItem(`aprender_draw_${topicId}`, canvasRef.current.toDataURL());
    }
  };
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    ctxRef.current.fillStyle = '#ffffff';
    ctxRef.current.fillRect(0, 0, canvas.width, canvas.height);
    localStorage.removeItem(`aprender_draw_${topicId}`);
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} />
      <aside className="fixed right-0 top-0 bottom-0 z-50 w-full sm:w-[420px] bg-card border-l-2 border-border flex flex-col">
        <header className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <StickyNote className="w-5 h-5 text-primary" />
            <h3 className="font-bold">Minhas anotações</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted" aria-label="Fechar">
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex p-2 border-b border-border gap-1">
          <button onClick={() => setTab('text')} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-sm ${tab === 'text' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}>
            <Type className="w-4 h-4" /> Texto
          </button>
          <button onClick={() => setTab('draw')} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-sm ${tab === 'draw' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}>
            <Pencil className="w-4 h-4" /> Desenho
          </button>
        </div>

        {tab === 'text' ? (
          <textarea
            value={text}
            onChange={(e) => saveText(e.target.value)}
            placeholder="Escreva o que você entendeu, anote exemplos, fórmulas, dúvidas..."
            className="flex-1 p-4 outline-none resize-none bg-card text-sm leading-relaxed"
          />
        ) : (
          <div className="flex-1 flex flex-col">
            <div className="flex items-center gap-2 p-2 border-b border-border">
              <button onClick={() => setTool('pen')} className={`w-9 h-9 flex items-center justify-center rounded-lg ${tool === 'pen' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`} aria-label="Caneta">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => setTool('eraser')} className={`w-9 h-9 flex items-center justify-center rounded-lg ${tool === 'eraser' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`} aria-label="Borracha">
                <Eraser className="w-4 h-4" />
              </button>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-9 h-9 rounded-lg border-2 border-border cursor-pointer p-0.5 bg-muted" aria-label="Cor" />
              <button onClick={clearCanvas} className="ml-auto w-9 h-9 flex items-center justify-center rounded-lg bg-destructive/10 text-destructive" aria-label="Limpar">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 p-3 bg-muted/30 overflow-auto">
              <canvas
                ref={canvasRef}
                width={380}
                height={560}
                onMouseDown={startDraw}
                onMouseMove={draw}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
                onTouchStart={startDraw}
                onTouchMove={draw}
                onTouchEnd={stopDraw}
                className="bg-white rounded-xl border-2 border-border touch-none cursor-crosshair w-full"
                style={{ aspectRatio: '380/560' }}
              />
            </div>
          </div>
        )}
      </aside>
    </>
  );
}