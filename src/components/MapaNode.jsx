import React from 'react';
import { Check, Star } from 'lucide-react';

const STATUS_STYLES = {
  nao_iniciado: 'border-slate-200 bg-slate-50/50 dark:border-border dark:bg-muted/40',
  em_aprendizado: 'border-amber-400 bg-amber-50 dark:bg-amber-500/10',
  consistente: 'border-sky-500 bg-sky-50 dark:bg-sky-500/10',
  dominio: 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10',
  revisao: 'border-violet-500 bg-violet-50 dark:bg-violet-500/10',
};

const DOT_STYLES = {
  nao_iniciado: 'bg-slate-300',
  em_aprendizado: 'bg-amber-400',
  consistente: 'bg-sky-500',
  dominio: 'bg-emerald-500',
  revisao: 'bg-violet-500',
};

export default function MapaNode({ topic, stat, totalQuestions = 0, isSelected, onClick }) {
  const status = stat?.status || 'nao_iniciado';
  const accuracy = stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 rounded-xl border-2 transition-all ${STATUS_STYLES[status]} ${isSelected ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'hover:shadow-sm hover:translate-x-0.5'}`}
    >
      <div className="flex items-center gap-2.5">
        <StatusBadge status={status} dot={DOT_STYLES[status]} />
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm text-foreground leading-tight truncate">{topic.title}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {totalQuestions} {totalQuestions === 1 ? 'questão' : 'questões'}{stat && stat.total > 0 ? ` · ${accuracy}% acerto` : ''}
          </p>
        </div>
      </div>
    </button>
  );
}

function StatusBadge({ status, dot }) {
  if (status === 'dominio') return (
    <div className="w-6 h-6 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0">
      <Check className="w-4 h-4" strokeWidth={3} />
    </div>
  );
  if (status === 'revisao') return (
    <div className="w-6 h-6 rounded-lg bg-violet-500 text-white flex items-center justify-center shrink-0">
      <Star className="w-3.5 h-3.5 fill-white" />
    </div>
  );
  return <span className={`w-3 h-3 rounded-full shrink-0 ${dot}`} />;
}