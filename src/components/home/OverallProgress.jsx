import React from 'react';
import { Link } from 'react-router-dom';
import { Target, CheckCircle2, Flame } from 'lucide-react';
import ProgressRing from '@/components/ds/ProgressRing';

export default function OverallProgress({ stats, topicsStarted, topicsTotal }) {
  const total = stats?.total_questions || 0;
  const acc = total > 0 ? Math.round((stats.total_correct / total) * 100) : 0;
  return (
    <Link to="/desempenho" className="lito-card lito-card-hover p-5 flex flex-col items-center text-center h-full">
      <p className="lito-eyebrow text-muted-foreground self-start mb-3">Seu progresso geral</p>
      {total > 0 ? <ProgressRing value={acc} sub="de acerto" /> : (
        <div className="py-6"><p className="font-bold">Ainda sem questões</p><p className="text-sm text-muted-foreground">Responda um nível para ver seu desempenho.</p></div>
      )}
      <div className="grid grid-cols-3 gap-2 w-full mt-4">
        <Mini icon={Target} value={total} label="questões" cls="text-accent" />
        <Mini icon={CheckCircle2} value={`${topicsStarted}/${topicsTotal}`} label="conteúdos" cls="text-success" />
        <Mini icon={Flame} value={stats?.streak_days ?? 0} label="dias" cls="text-warning" />
      </div>
    </Link>
  );
}

function Mini({ icon: Icon, value, label, cls }) {
  return (
    <div className="rounded-2xl bg-muted/60 py-2">
      <Icon className={`w-4 h-4 mx-auto mb-0.5 ${cls}`} />
      <p className="font-heading font-extrabold leading-none">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}