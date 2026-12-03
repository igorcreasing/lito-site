import React from 'react';
import { Link } from 'react-router-dom';
import ProgressBar from '@/components/ds/ProgressBar';
import SectionHeader from '@/components/ds/SectionHeader';
import { Compass } from 'lucide-react';
import SubjectIcon from '@/components/SubjectIcon';

// Cada matéria ganha a própria cor (vinda do cadastro), dentro do mesmo sistema de card.
export default function SubjectTiles({ subjects, topics, startedTopicIds }) {
  const rows = subjects.map(s => {
    const ts = topics.filter(t => t.subject_id === s.id);
    const started = ts.filter(t => startedTopicIds.has(t.id)).length;
    return { s, total: ts.length, started };
  }).filter(r => r.total > 0);

  return (
    <section>
      <SectionHeader title="Suas trilhas" icon={Compass} to="/aprender" linkLabel="Ver todas" />
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {rows.map(({ s, total, started }) => {
          const color = s.color || 'hsl(var(--primary))';
          const pct = total ? Math.round((started / total) * 100) : 0;
          return (
            <Link key={s.id} to={`/trilhas/${s.id}`} className="lito-card lito-card-hover p-4 relative overflow-hidden">
              <div className="absolute -right-6 -top-6 w-20 h-20 rotate-45 rounded-2xl opacity-15" style={{ backgroundColor: color }} />
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl mb-3 text-white" style={{ backgroundColor: color }}><SubjectIcon icon={s.icon} /></div>
              <p className="font-bold truncate">{s.name}</p>
              <p className="text-xs text-muted-foreground mb-2">{started}/{total} conteúdos iniciados</p>
              <ProgressBar value={pct} className="h-1.5" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}