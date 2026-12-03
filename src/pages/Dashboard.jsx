import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { BarChart3 } from 'lucide-react';
import PageHeader from '@/components/ds/PageHeader';
import Loader from '@/components/ds/Loader';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { Flame, Gem, Target, BookOpen, Award, FileText, Layers, TrendingDown } from 'lucide-react';
import { useStats } from '@/components/StatsProvider';
import { localDateString } from '@/lib/dateUtils';
import { buildTopicStats } from '@/lib/learningEngine';

function StatCard({ icon: Icon, value, label, color, bg }) {
  return (
    <div className="lito-card p-4">
      <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-2`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const { stats, loading: statsLoading } = useStats();
  const [attempts, setAttempts] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const user = await base44.auth.me();
        const [att, q, s, t, p] = await Promise.all([
          base44.entities.QuestionAttempt.filter({ created_by_id: user.id }),
          base44.entities.Question.list('-created_date', 500),
          base44.entities.Subject.list('order', 50),
          base44.entities.Topic.list('order', 200),
          base44.entities.UserProgress.filter({ created_by_id: user.id }),
        ]);
        setAttempts(att);
        setQuestions(q);
        setSubjects(s);
        setTopics(t);
        setProgress(p);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading || statsLoading) return <Loader label="Carregando seu desempenho..." />;

  // Mapa question_id -> subject_id (para tentativas que não trazem subject_id)
  const qSubject = {};
  questions.forEach(q => { if (q.subject_id) qSubject[q.id] = q.subject_id; });
  const subjectById = Object.fromEntries(subjects.map(s => [s.id, s]));

  // Métricas reais por matéria
  const subjectMetrics = subjects.map(s => {
    const sAtt = attempts.filter(a => a.subject_id === s.id || qSubject[a.question_id] === s.id);
    const answered = sAtt.length;
    const correct = sAtt.filter(a => a.correct).length;
    const wrong = answered - correct;
    const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const completedLessons = progress.filter(p => p.subject_id === s.id && p.status === 'completed').length;
    const activities = answered + completedLessons;
    return { id: s.id, name: s.name, color: s.color, answered, correct, wrong, acc, completedLessons, activities };
  }).filter(m => m.activities > 0);

  // Evolução: semana atual (Seg-Dom) baseada em tentativas reais
  const now = new Date();
  const daysSinceMon = (now.getDay() + 6) % 7;
  const monday = new Date(now); monday.setDate(now.getDate() - daysSinceMon);
  const weeklyData = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const dStr = localDateString(d);
    const dayAtt = attempts.filter(a => a.attempt_date === dStr);
    weeklyData.push({
      day: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][d.getDay()],
      correct: dayAtt.filter(a => a.correct).length,
      total: dayAtt.length,
    });
  }

  // Conteúdos com maior dificuldade (menor acerto, com pelo menos 3 tentativas)
  const topicStats = buildTopicStats({ questions, attempts });
  const difficultyTopics = topics
    .map(t => {
      const st = topicStats[t.id];
      if (!st || st.total < 3) return null;
      return { topic: t, subject: subjectById[t.subject_id], total: st.total, correct: st.correct, acc: Math.round((st.correct / st.total) * 100) };
    })
    .filter(Boolean)
    .sort((a, b) => a.acc - b.acc || b.total - a.total)
    .slice(0, 5);

  const totalAnswered = subjectMetrics.reduce((s, m) => s + m.answered, 0);
  const totalCorrect = subjectMetrics.reduce((s, m) => s + m.correct, 0);
  const overallAcc = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  const completedLessonsTotal = progress.filter(p => p.status === 'completed').length;
  const examsCompleted = stats?.exams_completed ?? 0;
  const totalActivities = totalAnswered + completedLessonsTotal + examsCompleted;

  const xpInLevel = (stats?.total_xp ?? 0) % 100;

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <PageHeader icon={BarChart3} eyebrow="Meu progresso" title="Seu desempenho" subtitle="Acompanhe sua evolução nos estudos com base nas suas respostas reais." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard icon={Flame} value={stats?.streak_days ?? 0} label="Dia(s) seguido(s)" color="text-orange-500" bg="bg-orange-500/10" />
        <StatCard icon={Gem} value={stats?.total_xp ?? 0} label="XP Total" color="text-yellow-500" bg="bg-yellow-400/10" />
        <StatCard icon={Target} value={`${overallAcc}%`} label="Taxa de Acerto" color="text-green-500" bg="bg-green-500/10" />
        <StatCard icon={Layers} value={totalActivities} label="Atividades realizadas" color="text-primary" bg="bg-primary/10" />
      </div>

      <div className="lito-card p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-extrabold text-lg">
              {stats?.level ?? 1}
            </div>
            <div>
              <p className="font-bold">Nível {stats?.level ?? 1}</p>
              <p className="text-xs text-muted-foreground">{stats?.total_xp ?? 0} XP acumulado</p>
            </div>
          </div>
          <Award className="w-6 h-6 text-yellow-500" />
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${xpInLevel}%` }} />
        </div>
        <p className="text-xs text-muted-foreground mt-1 text-right">{100 - xpInLevel} XP para o nível {(stats?.level ?? 1) + 1}</p>
      </div>

      <div className="lito-card p-5 mb-6">
        <h3 className="font-bold mb-4">Acertos e questões da semana</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={weeklyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '12px',
                color: 'hsl(var(--foreground))'
              }}
            />
            <Bar dataKey="total" fill="hsl(var(--muted-foreground))" radius={[8, 8, 0, 0]} name="Respondidas" opacity={0.3} />
            <Bar dataKey="correct" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} name="Acertos" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Desempenho por matéria — dados reais */}
      <h2 className="font-heading font-extrabold text-lg mb-3">Desempenho por matéria</h2>
      {subjectMetrics.length === 0 ? (
        <div className="bg-card border-2 border-dashed border-border rounded-2xl p-8 text-center mb-6">
          <BookOpen className="w-10 h-10 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm font-bold mb-1">Sem dados ainda</p>
          <p className="text-xs text-muted-foreground">Responda questões nas trilhas para ver seu desempenho por matéria aqui.</p>
        </div>
      ) : (
        <div className="space-y-3 mb-6">
          {subjectMetrics.map(m => (
            <div key={m.id} className="lito-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                <h3 className="font-bold text-sm flex-1">{m.name}</h3>
                <span className="text-xs font-bold text-muted-foreground">{m.activities} {m.activities === 1 ? 'atividade' : 'atividades'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                <MiniMetric label="Questões" value={m.answered} color="text-blue-500" />
                <MiniMetric label="Acertos" value={m.correct} color="text-green-500" />
                <MiniMetric label="Erros" value={m.wrong} color="text-red-500" />
                <MiniMetric label="Aproveitamento" value={`${m.acc}%`} color="text-primary" />
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${m.acc}%`, backgroundColor: m.color }} />
              </div>
              {m.completedLessons > 0 && (
                <p className="text-[11px] text-muted-foreground mt-2">{m.completedLessons} {m.completedLessons === 1 ? 'lição concluída' : 'lições concluídas'} nesta matéria</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Conteúdos com maior dificuldade — dados reais */}
      {difficultyTopics.length > 0 && (
        <div className="lito-card p-5 mb-6">
          <h3 className="font-bold mb-3 flex items-center gap-2"><TrendingDown className="w-4 h-4 text-red-500" /> Conteúdos com maior dificuldade</h3>
          <div className="space-y-2.5">
            {difficultyTopics.map(({ topic, subject, total, correct, acc }) => (
              <div key={topic.id} className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: subject?.color }} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{topic.title}</p>
                  <p className="text-xs text-muted-foreground">{subject?.name} · {correct}/{total} acertos · {acc}%</p>
                </div>
                <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden shrink-0">
                  <div className="h-full bg-red-500 rounded-full" style={{ width: `${acc}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="lito-card p-4 text-center">
          <FileText className="w-5 h-5 text-teal-500 mx-auto mb-1" />
          <p className="text-2xl font-extrabold text-teal-500">{examsCompleted}</p>
          <p className="text-xs text-muted-foreground">Simulados feitos</p>
        </div>
        <div className="lito-card p-4 text-center">
          <p className="text-2xl font-extrabold text-green-500">{completedLessonsTotal}</p>
          <p className="text-xs text-muted-foreground">Lições concluídas</p>
        </div>
        <div className="lito-card p-4 text-center">
          <BookOpen className="w-5 h-5 text-blue-500 mx-auto mb-1" />
          <p className="text-2xl font-extrabold text-blue-500">{totalAnswered}</p>
          <p className="text-xs text-muted-foreground">Questões respondidas</p>
        </div>
      </div>
    </div>
  );
}

function MiniMetric({ label, value, color }) {
  return (
    <div className="bg-muted/50 rounded-xl px-3 py-2">
      <p className={`text-lg font-extrabold ${color}`}>{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}