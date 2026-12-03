import React from 'react';
import { ExternalLink, CalendarPlus, CalendarCheck, Target, MapPin, Coins } from 'lucide-react';
import { EVENT_TYPES, STATUS_INFO, vestStatus, formatDateBR, daysUntil, calendarEventTitle } from '@/lib/vestibularUtils';

export default function VestibularCard({ v, addedKeys, onToggle, onSetGoal, isGoal }) {
  const status = vestStatus(v);
  const info = STATUS_INFO[status];

  return (
    <div className="lito-card lito-card-hover rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h3 className="font-bold text-base leading-tight">{v.exam_name}</h3>
          <p className="text-sm text-muted-foreground truncate">{v.institution}</p>
        </div>
        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${info.cls}`}>{info.label}</span>
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-3">
        {v.state && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{v.state}</span>}
        {typeof v.fee === 'number' && v.fee > 0 && <span className="flex items-center gap-1"><Coins className="w-3.5 h-3.5" />R$ {v.fee.toFixed(2).replace('.', ',')}</span>}
      </div>

      <div className="space-y-1.5 border-t border-border pt-3 mb-3">
        {EVENT_TYPES.map(({ key, label }) => {
          const date = v[key];
          if (!date) return null;
          const title = calendarEventTitle(label, v.exam_name);
          const added = addedKeys.has(`${title}|${date}`);
          const dUntil = daysUntil(date);
          const relative = dUntil == null ? '' : dUntil === 0 ? 'hoje' : dUntil > 0 ? `em ${dUntil} ${dUntil === 1 ? 'dia' : 'dias'}` : `há ${Math.abs(dUntil)} ${Math.abs(dUntil) === 1 ? 'dia' : 'dias'}`;
          return (
            <div key={key} className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-muted-foreground">{label}</p>
                <p className="text-sm font-bold">{formatDateBR(date)} {relative && <span className="text-xs font-medium text-muted-foreground">· {relative}</span>}</p>
              </div>
              <button
                onClick={() => onToggle({ vestibularId: v.id, date, title })}
                className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${added ? 'bg-primary/10 text-primary border-2 border-primary/30' : 'border-2 border-border hover:border-primary/40'}`}
              >
                {added ? <><CalendarCheck className="w-3.5 h-3.5" /> No calendário</> : <><CalendarPlus className="w-3.5 h-3.5" /> Adicionar</>}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {v.official_url && (
          <a href={v.official_url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
            <ExternalLink className="w-3.5 h-3.5" /> Site oficial
          </a>
        )}
        <button onClick={() => onSetGoal(v)} className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg ml-auto transition-colors ${isGoal ? 'bg-primary text-primary-foreground' : 'border-2 border-border hover:border-primary/40'}`}>
          <Target className="w-3.5 h-3.5" /> {isGoal ? 'Meta atual' : 'Definir como meta'}
        </button>
      </div>

      {v.source && (
        <p className="text-[11px] text-muted-foreground mt-3 pt-3 border-t border-border">
          Fonte: {v.source}{v.last_updated ? ` · atualizado em ${formatDateBR(v.last_updated)}` : ''}
        </p>
      )}
    </div>
  );
}