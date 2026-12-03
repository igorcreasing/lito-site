import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { GraduationCap, ChevronDown, X, Compass } from 'lucide-react';
import CircularProgressGauge from '@/components/CircularProgressGauge';
import TrailPath from '@/components/trail/TrailPath';
import TopicDetailPanel from '@/components/TopicDetailPanel';
import SubjectIcon from '@/components/SubjectIcon';
import Breadcrumbs from '@/components/Breadcrumbs';
import { buildTopicStats, resolveStatus } from '@/lib/learningEngine';

const LEGEND = [
  { status: 'nao_iniciado', label: 'Não iniciado', color: 'bg-slate-300' },
  { status: 'em_aprendizado', label: 'Em aprendizado', color: 'bg-amber-400' },
  { status: 'consistente', label: 'Consistente', color: 'bg-sky-500' },
  { status: 'dominio', label: 'Domínio', color: 'bg-emerald-500' },
  { status: 'revisao', label: 'Revisão recomendada', color: 'bg-violet-500' },
];

export default function Aprender() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [reviewFlags, setReviewFlags] = useState({});
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [selectedTopicId, setSelectedTopicId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const u = await base44.auth.me();
      const [subs, allTopics, allQuestions, allAttempts, flags] = await Promise.all([
        base44.entities.Subject.list('order', 50),
        base44.entities.Topic.list('order', 200),
        base44.entities.Question.list('-created_date', 500),
        base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
        base44.entities.TopicReviewFlag.filter({ created_by_id: u.id }),
      ]);
      setSubjects(subs);
      setTopics(allTopics);
      setQuestions(allQuestions);
      setAttempts(allAttempts);
      const fm = {};
      flags.forEach(f => { if (f.topic_id) fm[f.topic_id] = !!f.manual_review; });
      setReviewFlags(fm);
      setSelectedSubjectId(prev => prev || (subs[0]?.id ?? null));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const topicStats = useMemo(() => buildTopicStats({ questions, attempts }), [questions, attempts]);

  const topicTotalQuestions = useMemo(() => {
    const c = {};
    questions.forEach(q => { if (q.topic_id) c[q.topic_id] = (c[q.topic_id] || 0) + 1; });
    return c;
  }, [questions]);

  // Final per-topic status: manual review flag overrides automatic performance status.
  const finalStatMap = useMemo(() => {
    const m = {};
    Object.keys(topicStats).forEach(tid => {
      const s = topicStats[tid];
      m[tid] = { ...s, status: resolveStatus(s, reviewFlags[tid]), manualReview: !!reviewFlags[tid] };
    });
    return m;
  }, [topicStats, reviewFlags]);

  const subject = subjects.find(s => s.id === selectedSubjectId);
  const subjectTopics = topics.filter(t => t.subject_id === selectedSubjectId);

  const groupedTopics = useMemo(() => {
    const groups = {};
    subjectTopics.forEach(t => {
      const g = t.group || 'Conteúdo';
      if (!groups[g]) groups[g] = [];
      groups[g].push(t);
    });
    Object.keys(groups).forEach(g => groups[g].sort((a, b) => (a.order || 0) - (b.order || 0)));
    return Object.entries(groups);
  }, [subjectTopics]);

  const generalProgress = useMemo(() => {
    if (subjectTopics.length === 0) return 0;
    const sum = subjectTopics.reduce((acc, t) => {
      const s = finalStatMap[t.id];
      if (!s) return acc;
      const a = s.total > 0 ? s.correct / s.total : 0;
      if (s.status === 'dominio') return acc + 100;
      if (s.status === 'consistente') return acc + 80;
      if (s.status === 'revisao') return acc + 70;
      if (s.status === 'em_aprendizado') return acc + a * 50;
      return acc;
    }, 0);
    return Math.round(sum / subjectTopics.length);
  }, [subjectTopics, finalStatMap]);

  const selectedTopic = topics.find(t => t.id === selectedTopicId);
  const selectedStat = selectedTopic ? finalStatMap[selectedTopic.id] || null : null;
  const selectedGroupEntry = selectedTopic ? groupedTopics.find(([_, ts]) => ts.some(t => t.id === selectedTopic.id)) : null;
  const selectedNeighbors = (() => {
    if (!selectedTopic || !selectedGroupEntry) return { groupName: '', next: null };
    const ts = selectedGroupEntry[1];
    const idx = ts.findIndex(t => t.id === selectedTopic.id);
    return { groupName: selectedGroupEntry[0], next: idx >= 0 && idx < ts.length - 1 ? ts[idx + 1] : null };
  })();

  const selectedTopicQuestions = useMemo(
    () => questions.filter(q => q.topic_id === selectedTopicId),
    [questions, selectedTopicId]
  );

  const toggleReview = useCallback(async (topicId, value) => {
    // Optimistic update so the dot/status changes instantly.
    setReviewFlags(prev => ({ ...prev, [topicId]: value }));
    try {
      const u = await base44.auth.me();
      const existing = await base44.entities.TopicReviewFlag.filter({ topic_id: topicId, created_by_id: u.id });
      if (existing.length > 0) {
        await base44.entities.TopicReviewFlag.update(existing[0].id, { manual_review: value });
      } else {
        await base44.entities.TopicReviewFlag.create({ topic_id: topicId, manual_review: value });
      }
    } catch (e) {
      console.error(e);
      // Revert on failure.
      setReviewFlags(prev => ({ ...prev, [topicId]: !value }));
    }
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Trilhas', to: '/aprender' }]} />

      <div className="flex items-center gap-2 mb-1">
        <GraduationCap className="w-7 h-7 text-primary" />
        <h1 className="font-heading text-2xl md:text-3xl font-extrabold">Trilhas</h1>
      </div>
      <p className="text-muted-foreground mb-6">Veja seu caminho de aprendizado em cada área. Selecione um tópico para ver detalhes e continuar de onde parou.</p>

      {/* Mobile subject selector */}
      <div className="lg:hidden flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-3">
        {subjects.map(s => (
          <button key={s.id} onClick={() => { setSelectedSubjectId(s.id); setSelectedTopicId(null); }}
            className={`px-3 py-2 rounded-xl font-bold text-sm whitespace-nowrap flex items-center gap-2 shrink-0 transition-colors ${selectedSubjectId === s.id ? 'bg-primary text-primary-foreground' : 'bg-card border-2 border-border text-muted-foreground hover:border-primary/30'}`}>
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.name}
          </button>
        ))}
      </div>

      <div className="flex gap-4">
        {/* Left sidebar - desktop */}
        <aside className="hidden lg:flex flex-col gap-3 w-56 shrink-0 sticky top-24 self-start">
          <div className="lito-card p-3">
            <p className="text-[11px] font-extrabold uppercase text-muted-foreground mb-2 px-1">Matérias</p>
            <nav className="space-y-0.5">
              {subjects.map(s => (
                <button key={s.id} onClick={() => { setSelectedSubjectId(s.id); setSelectedTopicId(null); }}
                  className={`w-full text-left px-3 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${selectedSubjectId === s.id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}>
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="truncate">{s.name}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="lito-card p-4">
            <p className="text-[11px] font-extrabold uppercase text-muted-foreground mb-3">Legenda</p>
            <ul className="space-y-2">
              {LEGEND.map(l => (
                <li key={l.status} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={`w-3 h-3 rounded-full ${l.color}`} />
                  <span>{l.label}</span>
                </li>
              ))}
              <li className="text-[10px] text-muted-foreground/70 pt-1">Marque um tópico como "Revisão recomendada" nos detalhes — é uma anotação pessoal sua.</li>
            </ul>
          </div>

          <div className="lito-card p-4 flex flex-col items-center">
            <p className="text-[11px] font-extrabold uppercase text-muted-foreground mb-3 self-start">Seu progresso geral</p>
            <CircularProgressGauge value={generalProgress} size={120} stroke={10} />
            <p className="text-xs text-center text-muted-foreground mt-2 px-2">{generalProgress}% do conhecimento conquistado</p>
            <p className="text-xs text-center font-bold text-primary mt-1">{generalProgress > 50 ? 'Continue assim! 💪' : 'Bora subir de nível! 🚀'}</p>
          </div>
        </aside>

        {/* Center */}
        <main className="flex-1 min-w-0">
          {subject && (
            <>
              <div className="lito-card p-5 mb-4 flex items-center gap-4 relative overflow-hidden">
                <div className="absolute -right-8 -top-8 w-28 h-28 rotate-45 rounded-3xl opacity-15" style={{ backgroundColor: subject.color }} />
                <span className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: subject.color }}><SubjectIcon icon={subject.icon} className="w-7 h-7" /></span>
                <div className="flex-1 min-w-0">
                  <h2 className="lito-title text-2xl">{subject.name}</h2>
                  <p className="text-sm text-muted-foreground">{subjectTopics.length} conteúdos · {generalProgress}% conquistado</p>
                </div>
              </div>
            </>
          )}
          {groupedTopics.length === 0 ? (
            <div className="bg-card border-2 border-dashed border-border rounded-2xl p-10 text-center">
              <p className="text-muted-foreground">Nenhum conteúdo disponível para esta matéria ainda.</p>
            </div>
          ) : (
            <div className="lito-card lito-dots p-6 md:p-10">
              <TrailPath groups={groupedTopics} statMap={finalStatMap} totals={topicTotalQuestions} selectedId={selectedTopicId} onSelect={setSelectedTopicId} color={subject?.color || 'hsl(var(--primary))'} />
            </div>
          )}
          <p className="text-center text-xs text-muted-foreground mt-4 flex items-center justify-center gap-1.5">
            <Compass className="w-3.5 h-3.5" /> Toque em um tópico da trilha para ver detalhes e a recomendação da IA.
          </p>
        </main>

        {/* Right sidebar - desktop */}
        <aside className="hidden xl:block w-80 shrink-0 sticky top-24 self-start">
          {selectedTopic ? (
            <TopicDetailPanel
              topic={selectedTopic}
              subject={subject}
              stat={selectedStat}
              totalQuestions={topicTotalQuestions[selectedTopic.id] || 0}
              groupName={selectedNeighbors.groupName}
              neighbors={{ next: selectedNeighbors.next }}
              questions={selectedTopicQuestions}
              manualReview={!!reviewFlags[selectedTopic.id]}
              onToggleReview={toggleReview}
            />
          ) : (
            <div className="lito-card p-6 text-center">
              <Compass className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Selecione um tópico na trilha para ver seu progresso, a recomendação da IA e os próximos passos.</p>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile bottom sheet */}
      {selectedTopic && (
        <div className="xl:hidden fixed inset-0 z-50 flex items-end" onClick={() => setSelectedTopicId(null)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative w-full bg-card rounded-t-3xl p-4 pb-8 max-h-[88vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1.5 bg-muted rounded-full mx-auto mb-3" />
            <button onClick={() => setSelectedTopicId(null)} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted" aria-label="Fechar">
              <X className="w-4 h-4" />
            </button>
            <TopicDetailPanel
              topic={selectedTopic}
              subject={subject}
              stat={selectedStat}
              totalQuestions={topicTotalQuestions[selectedTopic.id] || 0}
              groupName={selectedNeighbors.groupName}
              neighbors={{ next: selectedNeighbors.next }}
              questions={selectedTopicQuestions}
              manualReview={!!reviewFlags[selectedTopic.id]}
              onToggleReview={toggleReview}
            />
          </div>
        </div>
      )}
    </div>
  );
}