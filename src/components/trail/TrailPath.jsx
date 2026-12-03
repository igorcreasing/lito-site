import React from 'react';
import { Check, Star, Lock } from 'lucide-react';

const NODE = {
  nao_iniciado: 'bg-card border-border text-muted-foreground',
  em_aprendizado: 'bg-warning text-white border-warning',
  consistente: 'bg-accent text-accent-foreground border-accent',
  dominio: 'bg-success text-white border-success',
  revisao: 'bg-primary text-primary-foreground border-primary',
};
const LABEL = { nao_iniciado: 'Não iniciado', em_aprendizado: 'Em aprendizado', consistente: 'Consistente', dominio: 'Domínio', revisao: 'Revisão recomendada' };
const OFFSETS = ['md:translate-x-0', 'md:translate-x-24', 'md:translate-x-32', 'md:translate-x-24', 'md:translate-x-0', 'md:-translate-x-24', 'md:-translate-x-32', 'md:-translate-x-24'];

// Trilha em formato de caminho: cada conteúdo é um cristal ao longo de uma linha em zigue-zague.
export default function TrailPath({ groups, statMap, totals, selectedId, onSelect, color }) {
  let idx = 0;
  return (
    <div className="space-y-8">
      {groups.map(([groupName, ts]) => (
        <section key={groupName}>
          <div className="flex items-center gap-3 mb-5">
            <span className="h-px flex-1 bg-border" />
            <span className="lito-chip text-white" style={{ backgroundColor: color }}>{groupName}</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="relative flex flex-col items-center gap-6">
            <div className="absolute top-6 bottom-6 left-1/2 -translate-x-1/2 w-1 rounded-full bg-border" />
            {ts.map(t => {
              const stat = statMap[t.id];
              const status = stat?.status || 'nao_iniciado';
              const acc = stat?.total ? Math.round((stat.correct / stat.total) * 100) : null;
              const off = OFFSETS[idx++ % OFFSETS.length];
              const sel = t.id === selectedId;
              return (
                <button key={t.id} onClick={() => onSelect(t.id)} className={`relative flex flex-col items-center group transition-transform ${off}`}>
                  <span className={`w-16 h-16 rotate-45 rounded-2xl border-4 flex items-center justify-center shadow-md transition-all group-hover:scale-110 ${NODE[status]} ${sel ? 'ring-4 ring-primary/40 scale-110' : ''}`}>
                    <span className="-rotate-45">
                      {status === 'dominio' ? <Check className="w-6 h-6" strokeWidth={3} /> : status === 'revisao' ? <Star className="w-6 h-6 fill-current" /> : status === 'nao_iniciado' && !totals[t.id] ? <Lock className="w-5 h-5" /> : <span className="font-heading font-extrabold">{acc ?? '•'}{acc != null && <span className="text-[10px]">%</span>}</span>}
                    </span>
                  </span>
                  <span className={`mt-3 lito-card px-3 py-1.5 max-w-[220px] text-center ${sel ? 'border-primary' : ''}`}>
                    <span className="block font-bold text-sm leading-tight">{t.title}</span>
                    <span className="block text-[11px] text-muted-foreground">{LABEL[status]} · {totals[t.id] || 0} questões</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}