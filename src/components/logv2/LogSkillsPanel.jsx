import React from 'react';
import { SKILL_STATE } from '@/lib/logV2';

export default function LogSkillsPanel({ skills }) {
  const strong = skills.filter(s => s.state === 'dominada');
  const review = skills.filter(s => s.state === 'precisa_revisao');
  return (
    <section className="mb-6">
      <h2 className="font-heading font-extrabold text-lg mb-3">Domínio por habilidade</h2>
      <div className="grid sm:grid-cols-2 gap-3 mb-4">
        <Summary title="Habilidades com maior domínio" items={strong} empty="Ainda nenhuma — continue praticando!" tone="green" />
        <Summary title="Habilidades que precisam de revisão" items={review} empty="Nenhuma no momento." tone="orange" />
      </div>
      {[1, 2, 3].map(lv => (
        <div key={lv} className="mb-3">
          <p className="text-xs font-bold text-muted-foreground uppercase mb-1.5">Nível {lv}</p>
          <ul className="space-y-1.5">
            {skills.filter(s => s.level === lv).map(s => {
              const st = SKILL_STATE[s.state];
              return (
                <li key={s.skill_id} className="p-2.5 rounded-xl border border-border bg-card">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">{s.name}</span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${st.cls}`}><span aria-hidden="true">{st.icon} </span>{st.label}{s.rate !== null ? ` · ${s.rate}%` : ''}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-1.5" role="progressbar" aria-valuenow={s.rate || 0} aria-valuemin={0} aria-valuemax={100} aria-label={`Domínio em ${s.name}`}>
                    <div className={`h-full ${st.bar}`} style={{ width: `${s.rate || 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Summary({ title, items, empty, tone }) {
  const cls = tone === 'green' ? 'border-green-500/30 bg-green-500/5' : 'border-orange-500/30 bg-orange-500/5';
  return (
    <div className={`p-3 rounded-2xl border-2 ${cls}`}>
      <p className="font-bold text-sm mb-1.5">{title}</p>
      {items.length ? <p className="text-sm text-muted-foreground">{items.map(s => s.name).join(', ')}</p> : <p className="text-sm text-muted-foreground">{empty}</p>}
    </div>
  );
}