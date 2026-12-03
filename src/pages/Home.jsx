import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/ds/PageHeader';
import Loader from '@/components/ds/Loader';
import { Link } from 'react-router-dom';
import { Compass, ArrowRight, ChevronRight, BookOpen, Clock, BarChart3 } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { useStats } from '@/components/StatsProvider';

export default function Home() {
  const { stats } = useStats();
  const [subjects, setSubjects] = useState([]);
  const [topicCounts, setTopicCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [subs, topics] = await Promise.all([
          base44.entities.Subject.list('order', 50),
          base44.entities.Topic.list('order', 100),
        ]);
        setSubjects(subs);
        const counts = {};
        topics.forEach(t => counts[t.subject_id] = (counts[t.subject_id] || 0) + 1);
        setTopicCounts(counts);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Loader label="Carregando trilhas..." />;

  const totalTopics = Object.values(topicCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Trilhas', to: '/trilhas' }]} />
      <PageHeader icon={Compass} eyebrow="Trilhas" title="Escolha sua trilha" subtitle={`${totalTopics} assuntos organizados do básico à proficiência ENEM.`} />

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <div className="bg-card border-2 border-border rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-primary">{subjects.length}</p>
          <p className="text-xs text-muted-foreground">Áreas do conhecimento</p>
        </div>
        <div className="bg-card border-2 border-border rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-green-500">{totalTopics}</p>
          <p className="text-xs text-muted-foreground">Assuntos</p>
        </div>
        <div className="bg-card border-2 border-border rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-orange-500">{stats?.streak_days ?? 0}</p>
          <p className="text-xs text-muted-foreground">Dias de sequência</p>
        </div>
      </div>

      {/* Subjects grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {subjects.map(s => {
          const count = topicCounts[s.id] || 0;
          return (
            <Link key={s.id} to={`/trilhas/${s.id}`}
              className="group p-5 rounded-2xl border-2 border-border bg-card hover:border-primary/40 hover:shadow-lg transition-all">
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-extrabold text-2xl shrink-0 shadow-sm" style={{ backgroundColor: s.color }}>
                  {s.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-lg mb-0.5">{s.name}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{s.description}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> {count} {count === 1 ? 'assunto' : 'assuntos'}</span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-2" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}