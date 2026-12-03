import React, { Suspense, lazy, useState } from 'react';
import { Target, BookMarked, CheckSquare, FileText, ChevronDown, AlertTriangle, Info, Lightbulb, ListChecks, Sparkles, Star, Copy, Printer } from 'lucide-react';
import Md from '@/components/lesson/Md';
import LessonCheck from '@/components/lesson/LessonCheck';
import AnnotatedText from '@/components/lesson/AnnotatedText';
import NewtonGraph from '@/components/lesson/NewtonGraph';
import { Quote, Table2, History } from 'lucide-react';

const LessonGraph = lazy(() => import('@/components/lesson/LessonGraph'));

const STYLES = {
  objetivos: { icon: Target, label: 'Objetivos', cls: 'border-2 border-primary/40 bg-primary/5', ic: 'text-primary' },
  definicao: { icon: BookMarked, label: 'Definição', cls: 'border border-border border-l-[6px] border-l-indigo-500 bg-indigo-500/5', ic: 'text-indigo-500' },
  propriedade: { icon: CheckSquare, label: 'Propriedade', cls: 'border border-border border-l-[6px] border-l-teal-500 bg-teal-500/5', ic: 'text-teal-600 dark:text-teal-400' },
  exemplo: { icon: FileText, label: 'Exemplo', cls: 'border-2 border-border bg-card lesson-example', ic: 'text-muted-foreground' },
  atencao: { icon: AlertTriangle, label: 'Atenção', cls: 'border-2 border-amber-500/40 bg-amber-500/10', ic: 'text-amber-600 dark:text-amber-400' },
  dica: { icon: Lightbulb, label: 'Dica', cls: 'border-2 border-sky-500/30 bg-sky-500/10', ic: 'text-sky-600 dark:text-sky-400' },
  observacao: { icon: Info, label: 'Observação', cls: 'border-2 border-sky-500/30 bg-sky-500/10', ic: 'text-sky-600 dark:text-sky-400' },
  erros: { icon: AlertTriangle, label: 'Erros mais comuns', cls: 'border-2 border-orange-500/30 bg-orange-500/5', ic: 'text-orange-500' },
  formulas: { icon: ListChecks, label: 'Formulário', cls: 'border-2 border-border bg-card', ic: 'text-primary' },
  curiosidade: { icon: Sparkles, label: 'Curiosidades', cls: 'border-2 border-purple-500/30 bg-purple-500/5', ic: 'text-purple-500' },
  resumo: { icon: Star, label: 'Mini revisão', cls: 'border-2 border-primary/30 bg-primary/5', ic: 'text-primary' },
  fonte: { icon: Quote, label: 'Fonte', cls: 'border border-border border-l-[6px] border-l-amber-600 bg-amber-500/5 italic-first', ic: 'text-amber-700 dark:text-amber-400' },
  quadro: { icon: Table2, label: 'Quadro', cls: 'border-2 border-border bg-card overflow-x-auto', ic: 'text-primary' },
  linha_do_tempo: { icon: History, label: 'Linha do tempo', cls: 'border-2 border-primary/30 bg-primary/5 lesson-timeline', ic: 'text-primary' },
};

export default function LessonBlock({ block }) {
  if (block.kind === 'md') return <Md>{block.text}</Md>;
  if (block.kind === 'checagem') return <LessonCheck title={block.title} body={block.body} />;
  if (block.kind === 'texto_anotado') return <AnnotatedText title={block.title} body={block.body} />;
  if (block.kind === 'grafico' && /F\s*\/\s*m|for[çc]a/i.test(block.body)) return <NewtonGraph title={block.title} />;
  if (block.kind === 'grafico') return <Suspense fallback={<div className="my-6 h-[560px] rounded-2xl bg-muted animate-pulse" />}><LessonGraph title={block.title} /></Suspense>;
  if (block.kind === 'demonstracao') return <Demo block={block} />;
  const st = STYLES[block.kind] || STYLES.observacao;
  const Icon = st.icon;
  return (
    <div className={`my-5 rounded-2xl p-4 md:p-5 ${st.cls}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="font-bold flex items-center gap-2"><Icon className={`w-5 h-5 ${st.ic}`} /> {block.title || st.label}</h3>
        {block.kind === 'formulas' && <FormulaTools text={block.body} />}
      </div>
      <Md>{block.body}</Md>
    </div>
  );
}

function Demo({ block }) {
  const [open] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);
  return (
    <details open={open} className="my-5 rounded-2xl border-2 border-dashed border-border bg-muted/30 group">
      <summary className="cursor-pointer list-none flex items-center justify-between gap-2 p-4 font-bold rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40">
        <span>Demonstração: {block.title}</span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">Ver demonstração <ChevronDown className="w-4 h-4 transition group-open:rotate-180" /></span>
      </summary>
      <div className="px-4 pb-4"><Md>{block.body}</Md></div>
    </details>
  );
}

function FormulaTools({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <div data-hl-skip data-no-print className="flex gap-1">
      <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="p-2 rounded-lg hover:bg-muted text-xs font-bold flex items-center gap-1" aria-label="Copiar formulário"><Copy className="w-4 h-4" />{copied ? 'Copiado' : ''}</button>
      <button onClick={() => window.print()} className="p-2 rounded-lg hover:bg-muted" aria-label="Imprimir aula"><Printer className="w-4 h-4" /></button>
    </div>
  );
}