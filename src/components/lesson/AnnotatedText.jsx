import React from 'react';
import { Highlighter } from 'lucide-react';
import Md from '@/components/lesson/Md';

// Bloco "texto_anotado": [[rótulo::trecho]] destaca o trecho com o rótulo indicado.
export default function AnnotatedText({ title, body }) {
  const parts = body.split(/(\[\[[^\]]+?::[^\]]+?\]\])/g);
  return (
    <div className="my-5 rounded-2xl p-4 md:p-5 border-2 border-border bg-card">
      <h3 className="font-bold flex items-center gap-2 mb-3"><Highlighter className="w-5 h-5 text-primary" /> {title || 'Texto anotado'}</h3>
      <p className="lesson-prose leading-[2.1]">
        {parts.map((p, i) => {
          const m = p.match(/^\[\[([^\]]+?)::([^\]]+?)\]\]$/);
          if (!m) return <span key={i} className="lesson-inline"><Md>{p}</Md></span>;
          return (
            <span key={i} className="relative inline">
              <mark className="bg-warning/25 text-foreground rounded px-1 border-b-2 border-warning">{m[2]}</mark>
              <span className="ml-1 align-middle lito-chip bg-primary/10 text-primary text-[11px]">{m[1]}</span>
            </span>
          );
        })}
      </p>
    </div>
  );
}