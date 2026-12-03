import React, { useState } from 'react';
import { HelpCircle, Check, X, RotateCcw } from 'lucide-react';
import Md from '@/components/lesson/Md';
import { parseCheck } from '@/lib/lessonParser';

const L = ['a', 'b', 'c', 'd', 'e'];

export default function LessonCheck({ title, body }) {
  const q = parseCheck(body);
  const [sel, setSel] = useState(null);
  const [done, setDone] = useState(false);
  const right = sel === q.answer;

  return (
    <div data-hl-skip className="my-6 bg-primary/5 border-2 border-primary/30 rounded-2xl p-4 md:p-5" role="group" aria-label={title}>
      <h3 className="flex items-center gap-2 text-primary font-bold text-sm mb-3"><HelpCircle className="w-4 h-4" /> {title}</h3>
      <div className="font-medium mb-3"><Md>{q.question}</Md></div>
      <div className="space-y-2 mb-3" role="radiogroup">
        {q.options.map((opt, i) => {
          let cls = sel === i ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40';
          if (done) cls = i === q.answer ? 'border-green-500 bg-green-500/10' : i === sel ? 'border-red-500 bg-red-500/10' : 'border-border bg-card opacity-60';
          return (
            <button key={i} role="radio" aria-checked={sel === i} disabled={done} onClick={() => setSel(i)}
              className={`w-full text-left p-3 min-h-[48px] rounded-xl border-2 flex items-center gap-3 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${cls}`}>
              <span className="font-bold text-muted-foreground w-5 shrink-0">{L[i]})</span>
              <span className="flex-1"><Md inline>{opt}</Md></span>
              {done && i === q.answer && <span className="flex items-center gap-1 text-green-600 text-xs font-bold shrink-0"><Check className="w-4 h-4" /> Correta</span>}
              {done && i === sel && i !== q.answer && <span className="flex items-center gap-1 text-red-600 text-xs font-bold shrink-0"><X className="w-4 h-4" /> Sua resposta</span>}
            </button>
          );
        })}
      </div>
      {!done ? (
        <button onClick={() => setDone(true)} disabled={sel === null} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold disabled:opacity-40">Confirmar resposta</button>
      ) : (
        <div aria-live="polite">
          <div className={`p-3 rounded-xl text-sm ${right ? 'bg-green-500/10' : 'bg-orange-500/10'}`}>
            <p className="font-bold mb-1">{right ? '✓ Isso mesmo!' : `Quase! A resposta é a letra ${L[q.answer]}. Veja por quê:`}</p>
            <Md>{q.explanation}</Md>
          </div>
          <button onClick={() => { setSel(null); setDone(false); }} className="mt-2 flex items-center gap-1.5 text-sm font-bold text-primary"><RotateCcw className="w-4 h-4" /> Tentar de novo</button>
        </div>
      )}
    </div>
  );
}