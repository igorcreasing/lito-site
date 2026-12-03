import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ArrowRight, ChevronRight, CheckCircle2, Circle, Clock, BookOpen, Zap, Star } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { useStats } from '@/components/StatsProvider';

const difficultyLabel = { facil: 'Básico', medio: 'Intermediário', dificil: 'Avançado' };

export default function SubjectPage() {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        const [s, t, q, a] = await Promise.all([
          base44.entities.Subject.get(subjectId),
          base44.entities.Topic.list('order', 100),
          base44.entities.Question.list(100),
          base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
        ]);
        setSubject(s);
        setTopics(t.filter(topic => topic.subject_id === subjectId).sort((x, y) => (x.order || 0) - (y.order || 0)));
        setQuestions(q);
        setAttempts(a);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [subjectId]);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (!subject) return <div className="text-center py-20 text-muted-foreground">Área não encontrada</div>;

  // Group topics by 'group' field
  const groups = {};
  topics.forEach(t => {
    const g = t.group || 'Geral';
    if (!groups[g]) groups[g] = [];
    groups[g].push(t);
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Aprender', to: '/trilhas' }, { label: subject.name }]} />

      <button onClick={() => navigate('/trilhas')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3">
        <ChevronLeft className="w-4 h-4" /> Voltar para áreas
      </button>

      <div className="flex items-center gap-4 mb-2">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-extrabold text-3xl shadow-sm" style={{ backgroundColor: subject.color }}>
          {subject.name.charAt(0)}
        </div>
        <div>
          <h1 className="font-heading text-2xl md:text-3xl font-extrabold">{subject.name}</h1>
          <p className="text-sm text-muted-foreground">{subject.description}</p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground mb-8">{topics.length} {topics.length === 1 ? 'assunto disponível' : 'assuntos disponíveis'} nesta área.</p>

      {topics.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Nenhum assunto nesta área ainda. Em breve novos conteúdos serão adicionados.</p>
        </div>
      )}

      {Object.entries(groups).map(([groupName, groupTopics]) => (
        <div key={groupName} className="mb-8">
          <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2">
            <span className="w-1.5 h-6 rounded-full" style={{ backgroundColor: subject.color }} />
            {groupName}
          </h2>
          <div className="space-y-2">
            {groupTopics.map((topic, i) => {
              const priorCompleted = i === 0 || attempts.filter(a => a.subject_id === subjectId && a.correct).length >= 5;
              const topicQs = questions.filter(q => q.topic_id === topic.id);
              const completed = topicQs.length > 0 && topicQs.every(q => attempts.some(a => a.question_id === q.id));
              const inProgress = topicQs.length > 0 && topicQs.some(q => attempts.some(a => a.question_id === q.id));
              const status = completed ? 'completed' : inProgress ? 'in_progress' : 'not_started';
              return (
                <TopicRow key={topic.id} topic={topic} status={status} questionCount={topicQs.length} subject={subject} />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function TopicRow({ topic, status, questionCount, subject }) {
  const statusIcon = status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-green-500" />
    : status === 'in_progress' ? <Circle className="w-5 h-5 text-orange-500 fill-orange-500/30" />
    : <Circle className="w-5 h-5 text-muted-foreground/40" />;

  return (
    <Link to={`/trilhas/${subject.id}/${topic.id}`}
      className="block p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 hover:shadow-md transition-all">
      <div className="flex items-center gap-3">
        <div className="shrink-0">{statusIcon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h3 className="font-bold">{topic.title}</h3>
            <span className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-bold">{difficultyLabel[topic.difficulty] || topic.difficulty}</span>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-1">{topic.description}</p>
          <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
            {topic.average_time && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{topic.average_time}</span>}
            <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5" />{questionCount} questões</span>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
      </div>
    </Link>
  );
}