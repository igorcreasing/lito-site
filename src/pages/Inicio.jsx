import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, ArrowRight, CheckCircle2, Circle, Clock, Layers, Calendar, Pen, RefreshCw, Check, BookX, AlertTriangle, FileText, Sparkles, GraduationCap } from 'lucide-react';
import { useStats } from '@/components/StatsProvider';
import { todayLocal, localDateString, WEEKDAY_LABELS } from '@/lib/dateUtils';
import { buildRecommendedSession, computeReviewsDue, buildErrorProfile } from '@/lib/learningEngine';
import { vestStatus, daysUntil } from '@/lib/vestibularUtils';
import { getContinueStudying } from '@/lib/continueStudying';
import ContinueHero from '@/components/home/ContinueHero';
import OverallProgress from '@/components/home/OverallProgress';
import SubjectTiles from '@/components/home/SubjectTiles';
import RecentAchievements from '@/components/home/RecentAchievements';
import SectionHeader from '@/components/ds/SectionHeader';
import ProgressBar from '@/components/ds/ProgressBar';

const DAILY_GOAL_XP = 80;

export default function Inicio() {
  const { stats } = useStats();
  const [user, setUser] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [progress, setProgress] = useState([]);
  const [profile, setProfile] = useState(null);
  const [vestibulares, setVestibulares] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        setUser(u);
        const [subs, allTopics, allProgress, profiles, allQuestions, allAttempts, allVest] = await Promise.all([
          base44.entities.Subject.list('order', 50),
          base44.entities.Topic.list('order', 200),
          base44.entities.UserProgress.filter({ created_by_id: u.id }),
          base44.entities.StudentProfile.filter({ created_by_id: u.id }),
          base44.entities.Question.list('-created_date', 500),
          base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
          base44.entities.Vestibular.list('-registration_end', 50).catch(() => []),
        ]);
        setSubjects(subs); setTopics(allTopics); setProgress(allProgress);
        setProfile(profiles[0] || null); setQuestions(allQuestions); setAttempts(allAttempts); setVestibulares(allVest);
        setNext(await getContinueStudying(u, subs, allTopics).catch(() => null));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const todayStr = todayLocal();
  const recSession = useMemo(() => buildRecommendedSession({ topics, subjects, attempts, questions, profile }), [topics, subjects, attempts, questions, profile]);
  const reviewsDue = useMemo(() => computeReviewsDue({ topics, attempts, questions, todayStr }), [topics, attempts, questions, todayStr]);
  const errorProfile = useMemo(() => buildErrorProfile({ attempts }), [attempts]);
  const startedTopicIds = useMemo(() => {
    const s = new Set(attempts.map(a => a.topic_id).filter(Boolean));
    if (next?.topic) s.add(next.topic.id);
    return s;
  }, [attempts, next]);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const xpToday = progress.filter(p => p.last_studied_date === todayStr).reduce((s, p) => s + (p.xp_earned || 0), 0);
  const goalProgress = Math.min(100, Math.round((xpToday / DAILY_GOAL_XP) * 100));
  const subjectById = Object.fromEntries(subjects.map(s => [s.id, s]));

  const studiedDays = {};
  progress.forEach(p => { if (p.last_studied_date) studiedDays[p.last_studied_date] = true; });
  attempts.forEach(a => { if (a.attempt_date) studiedDays[a.attempt_date] = true; });
  const now = new Date();
  const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weekData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const dStr = localDateString(d);
    return { day: WEEKDAY_LABELS[d.getDay()], studied: !!studiedDays[dStr], isToday: dStr === todayStr };
  });

  const firstName = profile?.nickname || user?.full_name?.split(' ')[0] || 'Estudante';
  const h = new Date().getHours();
  const greeting = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const topError = errorProfile.items[0];
  const upcomingDeadline = vestibulares
    .map(v => ({ v, status: vestStatus(v), days: daysUntil(v.registration_end) }))
    .filter(x => x.status === 'aberta' && x.days != null && x.days >= 0 && x.days <= 7)
    .sort((a, b) => a.days - b.days)[0];
  const errorsToReview = attempts.filter(a => a.correct === false && !a.reviewed).length;

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 md:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="lito-title text-2xl md:text-3xl">{greeting}, {firstName}! 👋</h1>
          <p className="text-muted-foreground">Cada sessão de hoje é mais uma peça da sua base.</p>
        </div>
        <div className="flex items-center gap-3 lito-card px-4 py-2.5">
          <div className="text-right">
            <p className="text-xs text-muted-foreground font-semibold">Meta do dia</p>
            <p className="text-sm font-bold">{xpToday}/{DAILY_GOAL_XP} XP</p>
          </div>
          <div className="w-24"><ProgressBar value={goalProgress} tone={goalProgress >= 100 ? 'success' : 'primary'} /></div>
        </div>
      </div>

      {upcomingDeadline && (
        <Link to="/vestibulares" className="flex items-center gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 hover:bg-warning/15 transition-colors">
          <AlertTriangle className="w-5 h-5 text-warning shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm">Inscrição próxima do fim</p>
            <p className="text-xs text-muted-foreground">{upcomingDeadline.v.exam_name} — {upcomingDeadline.days === 0 ? 'encerra hoje' : `encerra em ${upcomingDeadline.days} ${upcomingDeadline.days === 1 ? 'dia' : 'dias'}`}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-warning shrink-0" />
        </Link>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2"><ContinueHero next={next} /></div>
        <OverallProgress stats={stats} topicsStarted={startedTopicIds.size} topicsTotal={topics.length} />
      </div>

      <SubjectTiles subjects={subjects} topics={topics} startedTopicIds={startedTopicIds} />

      <div className="grid lg:grid-cols-3 gap-4">
        <section className="lito-card p-5 lg:col-span-2">
          <SectionHeader title="O que estudar agora" icon={Sparkles} />
          <p className="text-sm text-muted-foreground -mt-2 mb-3 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Sessão recomendada · ~{recSession.totalMinutes} min</p>
          <div className="space-y-2 mb-4">
            {recSession.items.map((it, i) => (
              <button key={i} onClick={() => navigate(it.to)} className="w-full flex items-center gap-3 p-3 rounded-2xl bg-muted/50 hover:bg-secondary transition-colors text-left group">
                <span className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0" style={{ backgroundColor: it.color }}>{it.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{it.label}</p>
                  <p className="text-xs text-muted-foreground truncate">{it.detail || 'Recomendado'} · {it.minutes} min</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition shrink-0" />
              </button>
            ))}
            {recSession.items.length === 0 && <p className="text-sm text-muted-foreground py-2">Responda algumas questões e o Lito monta uma sessão personalizada para você.</p>}
          </div>
          <button onClick={() => navigate(recSession.items[0]?.to || '/aprender')} className="lito-btn-primary w-full">Começar sessão <ArrowRight className="w-4 h-4" /></button>
        </section>

        <section className="lito-card p-5">
          <SectionHeader title="Sequência" icon={Flame} />
          <p className="lito-title text-4xl text-warning">{stats?.streak_days ?? 0}<span className="text-base text-muted-foreground font-semibold ml-1">dias seguidos</span></p>
          <div className="grid grid-cols-7 gap-1.5 mt-4">
            {weekData.map(({ day, studied, isToday }) => (
              <div key={day} className="flex flex-col items-center gap-1">
                <span className={`text-[10px] font-bold ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>{day}</span>
                <div className={`w-full aspect-square max-w-9 rounded-xl flex items-center justify-center ${studied ? 'bg-warning text-white' : 'bg-muted'} ${isToday ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''}`}>
                  {studied ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4 text-muted-foreground/40" />}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <section className="lito-card p-5 lg:col-span-2">
          <SectionHeader title="Precisa revisar" icon={RefreshCw} to={reviewsDue.length ? '/caderno-de-erros' : undefined} linkLabel="Caderno de erros" />
          {reviewsDue.length === 0 ? (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-success/10">
              <Check className="w-6 h-6 text-success" />
              <div><p className="font-bold text-sm">Tudo em dia!</p><p className="text-xs text-muted-foreground">Nenhuma revisão pendente. Continue avançando na trilha.</p></div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-2">
              {reviewsDue.slice(0, 4).map(({ topic, stat }) => {
                const sub = subjectById[topic.subject_id];
                const pct = Math.round(stat.accuracy * 100);
                return (
                  <Link key={topic.id} to={sub ? `/trilhas/${sub.id}/${topic.id}` : '/aprender'} className="p-3 rounded-2xl border border-border hover:border-destructive/40 transition-colors">
                    <p className="font-bold text-sm truncate">{topic.title}</p>
                    <p className="text-xs text-muted-foreground mb-2">{sub?.name} · {stat.total} tentativa(s)</p>
                    <ProgressBar value={pct} tone={pct < 60 ? 'danger' : 'warning'} className="h-1.5" />
                    <p className="text-[11px] font-bold text-muted-foreground mt-1">{pct}% de acerto</p>
                  </Link>
                );
              })}
            </div>
          )}
          {errorProfile.items.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm font-bold mb-2">Por que você erra</p>
              <div className="space-y-2">
                {errorProfile.items.slice(0, 3).map(it => (
                  <div key={it.id} className="flex items-center gap-3 text-sm">
                    <span>{it.emoji}</span><span className="flex-1 truncate">{it.label}</span>
                    <div className="w-28"><ProgressBar value={it.pct} tone="danger" className="h-1.5" /></div>
                    <span className="text-xs font-bold text-muted-foreground w-9 text-right">{it.pct}%</span>
                  </div>
                ))}
              </div>
              {topError && <p className="text-xs text-muted-foreground mt-3 leading-relaxed">{recForError(topError.id)}</p>}
            </div>
          )}
        </section>
        {user && <RecentAchievements userId={user.id} />}
      </div>

      <section>
        <SectionHeader title="Outros recursos" />
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          <Resource to="/redacao" icon={Pen} label="Redações" cls="bg-primary/10 text-primary" />
          <Resource to="/simulados" icon={FileText} label="Simulados" cls="bg-accent/10 text-accent" />
          <Resource to="/caderno-de-erros" icon={BookX} label={`Erros (${errorsToReview})`} cls="bg-destructive/10 text-destructive" />
          <Resource to="/calendario" icon={Calendar} label="Calendário" cls="bg-warning/10 text-warning" />
          <Resource to="/vestibulares" icon={GraduationCap} label="Vestibulares" cls="bg-secondary text-secondary-foreground" />
        </div>
      </section>
    </div>
  );
}

function recForError(errorId) {
  switch (errorId) {
    case 'interpretei_errado': return 'Você parece dominar os cálculos, mas perde pontos principalmente na interpretação dos enunciados. Que tal treinar questões contextualizadas?';
    case 'nao_conhecia': return 'Você tem lacunas conceituais. Vale revisar a teoria dos assuntos antes de avançar.';
    case 'nao_apliquei': return 'Você conhece a teoria, mas trava na aplicação. Foque em exercícios guiados com explicações.';
    case 'errei_calculo': return 'Atenção aos cálculos! Treine problemas com contas e confira cada etapa antes de confirmar.';
    case 'rapido_demais': return 'Você está lendo rápido demais. Reserve alguns segundos a mais por questão para conferir.';
    case 'chutei': return 'Você está chutando com frequência. Tente reduzir o chute marcando as questões em que tem dúvida.';
    default: return 'Continue categorizando seus erros — isso afina sua recomendação de estudo.';
  }
}

function Resource({ to, icon: Icon, label, cls }) {
  return (
    <Link to={to} className="lito-card lito-card-hover p-4 flex items-center gap-3">
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cls}`}><Icon className="w-5 h-5" /></span>
      <span className="font-bold text-sm">{label}</span>
    </Link>
  );
}