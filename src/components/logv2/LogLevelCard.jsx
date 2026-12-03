import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Unlock, CheckCircle2, ChevronRight, PlayCircle } from 'lucide-react';
import { LEVEL_NAMES } from '@/lib/logV2';

export default function LogLevelCard({ lv, subjectId, topicId }) {
  const { level, unlocked, passed, attempts, in_progress, question_count } = lv;
  const last = attempts[attempts.length - 1];
  const best = attempts.length ? Math.max(...attempts.map(a => a.percent)) : null;
  const evolution = attempts.slice(-5).map(a => `${a.percent}%`).join(' → ');
  const to = `/trilhas/${subjectId}/${topicId}/questoes?level=${level}`;
  const status = passed ? { icon: CheckCircle2, text: '✅ Aprovado', cls: 'bg-green-500/15 text-green-600' }
    : unlocked ? { icon: Unlock, text: '🔓 Desbloqueado', cls: 'bg-primary/15 text-primary' }
    : { icon: Lock, text: '🔒 Bloqueado', cls: 'bg-muted text-muted-foreground' };
  const Icon = status.icon;

  return (
    <div className={`lito-card p-5 ${unlocked ? 'lito-card-hover' : 'bg-muted/40'}`}>
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rotate-45 rounded-2xl flex items-center justify-center shrink-0 mx-1 mt-1 ${passed ? 'bg-success text-white' : unlocked ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`} aria-hidden="true"><Icon className="w-5 h-5 -rotate-45" /></div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold">Nível {level} · {lv.name || LEVEL_NAMES[level]}</h3>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${status.cls}`}>{status.text}</span>
          </div>
          {!unlocked && <p className="text-xs text-muted-foreground mt-0.5">Requer 75% ou mais no Nível {level - 1}</p>}
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-muted-foreground">
            <span>{question_count} questões no banco</span>
            <span>Tentativas: <b className="text-foreground">{attempts.length}</b></span>
            {last && <span>Última: <b className="text-foreground">{last.percent}%</b></span>}
            {best !== null && <span>Melhor: <b className="text-foreground">{best}%</b></span>}
          </div>
          {attempts.length > 1 && <p className="text-xs text-muted-foreground mt-1">Evolução: <span className="font-bold text-foreground">{evolution}</span></p>}
        </div>
      </div>
      {unlocked && (
        <Link to={to} className="mt-4 w-full lito-btn-primary">
          {in_progress
            ? <><PlayCircle className="w-5 h-5" /> Continuar tentativa ({in_progress.answered} de {in_progress.total} respondidas)</>
            : <>{attempts.length ? 'Nova tentativa' : 'Iniciar'} <ChevronRight className="w-5 h-5" /></>}
        </Link>
      )}
    </div>
  );
}