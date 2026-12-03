import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ChevronLeft, CheckCircle2, XCircle, Clock, Zap, TrendingUp, AlertTriangle, Sparkles, Video, ChevronsUpDown, Target, ArrowRight, BarChart3, History } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { buildAttemptReport } from '@/lib/learningEngine';
import { attemptHistory, skillPerformance, SKILL_LABELS } from '@/lib/sessionEngine';
import { isLogV2 } from '@/lib/logV2';
import LogResult from '@/components/logv2/LogResult';

const ICONS = { clock: Clock, check: CheckCircle2, alert: AlertTriangle, trending: TrendingUp, sparkles: Sparkles };

export default function TopicReport() {
  const { subjectId, topicId } = useParams();
  const [params] = useSearchParams();
  const attemptId = params.get('a');
  if (isLogV2(topicId) && attemptId) return <LogResult key={attemptId} subjectId={subjectId} topicId={topicId} attemptId={attemptId} />;
  return <LegacyTopicReport />;
}

function LegacyTopicReport() {
  const { subjectId, topicId } = useParams();
  const [params] = useSearchParams();
  const sessionId = params.get('s');
  const level = parseInt(params.get('level') || '1', 10);
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [report, setReport] = useState(null);
  const [allTopics, setAllTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [skillStats, setSkillStats] = useState({});
  const [currentWrongSkills, setCurrentWrongSkills] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        const [s, t, allQ, allA, allT] = await Promise.all([
          base44.entities.Subject.get(subjectId),
          base44.entities.Topic.get(topicId),
          base44.entities.Question.filter({ topic_id: topicId }, { limit: 300 }),
          base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
          base44.entities.Topic.list('order', 100),
        ]);
        setSubject(s);
        setTopic(t);
        const qList = allQ.items || allQ;
        const topicQs = qList.filter(q => q.topic_id === topicId);
        setQuestions(topicQs);
        const topicQIds = new Set(topicQs.map(q => q.id));
        let sessionAttempts = allA.filter(a => topicQIds.has(a.question_id));

        // Show ONLY the just-finished attempt. If we have a session_id (normal flow),
        // use it; otherwise fall back to the most recent session for resilience.
        if (sessionId) {
          const bySid = sessionAttempts.filter(a => a.session_id === sessionId);
          if (bySid.length > 0) sessionAttempts = bySid;
        } else if (sessionAttempts.length > 0) {
          const sorted = [...sessionAttempts].sort((a, b) => (b.created_date || '').localeCompare(a.created_date || ''));
          const latestSid = sorted[0].session_id;
          if (latestSid) sessionAttempts = sessionAttempts.filter(a => a.session_id === latestSid);
        }
        sessionAttempts.sort((a, b) => (a.created_date || '').localeCompare(b.created_date || ''));

        const rpt = buildAttemptReport({ attempts: sessionAttempts, questions: topicQs });
        setReport(rpt);
        // History + skill analysis for THIS level (current attempt isolated from past).
        const topicAttempts = allA.filter(a => topicQIds.has(a.question_id) && (a.level || 1) === level);
        setHistory(attemptHistory({ attempts: topicAttempts, questions: topicQs }));
        setSkillStats(skillPerformance({ attempts: topicAttempts, questions: topicQs }));
        const qMapLocal = Object.fromEntries(topicQs.map(q => [q.id, q]));
        setCurrentWrongSkills([...new Set(rpt.wrongAttempts.map(a => qMapLocal[a.question_id]?.skill).filter(Boolean))]);
        setAllTopics(allT.filter(tt => tt.subject_id === subjectId && tt.id !== topicId));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [subjectId, topicId, sessionId]);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (!topic) return <div className="text-center py-20 text-muted-foreground">Assunto não encontrado</div>;
  if (!report) return <div className="text-center py-20 text-muted-foreground">Nenhuma tentativa encontrada.</div>;

  const { total, correct, wrong, accuracy, avgTime, wrongAttempts, insights } = report;
  const qMap = Object.fromEntries(questions.map(q => [q.id, q]));
  const nextTopic = allTopics[0];

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[
        { label: 'Aprender', to: '/trilhas' },
        { label: subject.name, to: `/trilhas/${subjectId}` },
        { label: topic.title, to: `/trilhas/${subjectId}/${topicId}` },
        { label: 'Relatório' }
      ]} />

      <button onClick={() => navigate(`/trilhas/${subjectId}/${topicId}`)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3">
        <ChevronLeft className="w-4 h-4" /> Voltar para o assunto
      </button>

      {/* Hero score */}
      <div className="bg-card border-2 border-border rounded-3xl p-6 mb-4 text-center">
        <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-3 ${accuracy >= 70 ? 'bg-green-500/15' : accuracy >= 40 ? 'bg-yellow-500/15' : 'bg-red-500/15'}`}>
          <Target className={`w-10 h-10 ${accuracy >= 70 ? 'text-green-500' : accuracy >= 40 ? 'text-yellow-500' : 'text-red-500'}`} />
        </div>
        <h1 className="font-heading text-2xl font-extrabold mb-1">Relatório da tentativa</h1>
        <p className="text-muted-foreground text-sm mb-1">{topic.title}</p>
        <p className="text-[11px] text-muted-foreground mb-4">Esta tela mostra apenas o resultado da tentativa que você acabou de concluir. Seu histórico e desempenho acumulado continuam salvos.</p>
        <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
          <Stat n={`${correct}`} label="Acertos" color="text-green-500" />
          <Stat n={`${wrong}`} label="Erros" color="text-red-500" />
          <Stat n={`${accuracy}%`} label="Aproveitamento" color="text-primary" />
          <Stat n={`${avgTime}s`} label="Tempo médio" color="text-blue-500" />
        </div>
      </div>

      {/* Unlock banner */}
      {(() => {
        const passed = accuracy >= 75;
        const isLast = level >= 3;
        return (
          <div className={`mb-4 p-4 rounded-2xl border-2 ${passed ? 'border-green-500/40 bg-green-500/10' : 'border-orange-500/40 bg-orange-500/10'}`}>
            <div className="flex items-center gap-2">
              {passed ? <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" /> : <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0" />}
              <p className="font-bold text-sm">
                {passed
                  ? (isLast ? `Nível ${level} concluído! Conteúdo dominado 🎉` : `Nível ${level} concluído! Nível ${level + 1} desbloqueado 🔓`)
                  : `Você acertou ${accuracy}%. O mínimo para avançar é 75%. Continue praticando este nível!`}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Análise dos erros (tentativa atual) */}
      {currentWrongSkills.length > 0 && (
        <section className="mb-4">
          <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-orange-500" /> Você apresentou maior dificuldade em</h2>
          <div className="flex flex-wrap gap-2">
            {currentWrongSkills.map(s => (
              <span key={s} className="px-3 py-1.5 rounded-xl bg-orange-500/10 text-orange-600 text-sm font-bold">{SKILL_LABELS[s] || s}</span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">Na próxima tentativa, o Lito prioriza questões dessas habilidades — com <b>perguntas diferentes</b> das que você já viu, para você realmente aprender em vez de decorar.</p>
        </section>
      )}

      {/* Desempenho por habilidade (histórico) */}
      {Object.keys(skillStats).length > 0 && (
        <section className="mb-4">
          <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" /> Desempenho por habilidade (histórico)</h2>
          <div className="space-y-2">
            {Object.entries(skillStats).sort((a, b) => a[1].accuracy - b[1].accuracy).map(([s, p]) => {
              const pct = Math.round(p.accuracy * 100);
              const tone = p.total >= 2 && p.accuracy >= 0.8 ? 'green' : p.total >= 1 && p.accuracy < 0.6 ? 'orange' : 'primary';
              const barColor = tone === 'green' ? 'bg-green-500' : tone === 'orange' ? 'bg-orange-500' : 'bg-primary';
              return (
                <div key={s} className="p-3 rounded-2xl border-2 border-border bg-card">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-bold">{SKILL_LABELS[s] || s}</span>
                    <span className="text-muted-foreground">{p.correct}/{p.total} · {pct}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden"><div className={`h-full ${barColor} rounded-full`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Insights */}
      <section className="mb-4">
        <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary" /> O que aprendemos com você nesta tentativa</h2>
        <div className="space-y-2">
          {insights.map((ins, i) => {
            const Icon = ICONS[ins.icon] || Sparkles;
            const colorMap = { green: 'text-green-500', orange: 'text-orange-500', blue: 'text-blue-500', red: 'text-red-500', primary: 'text-primary' };
            const bgMap = { green: 'bg-green-500/5 border-green-500/30', orange: 'bg-orange-500/5 border-orange-500/30', blue: 'bg-blue-500/5 border-blue-500/30', red: 'bg-red-500/5 border-red-500/30', primary: 'bg-primary/5 border-primary/30' };
            return (
              <div key={i} className={`flex items-start gap-3 p-4 rounded-2xl border-2 ${bgMap[ins.color] || ''}`}>
                <Icon className={`w-5 h-5 shrink-0 ${colorMap[ins.color]}`} />
                <p className="text-sm">{ins.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weak questions from THIS attempt only */}
      {wrongAttempts.length > 0 && (
        <section className="mb-4">
          <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2"><XCircle className="w-5 h-5 text-red-500" /> Questões para revisar desta tentativa</h2>
          <div className="space-y-2">
            {wrongAttempts.map(a => {
              const q = qMap[a.question_id];
              if (!q) return null;
              return (
                <div key={a.id} className="p-3 rounded-2xl border-2 border-border bg-card">
                  <p className="text-sm font-medium line-clamp-2 mb-1">{q.statement}</p>
                  <p className="text-xs text-muted-foreground">Resposta correta: {['A', 'B', 'C', 'D', 'E'][q.correct_index]} · {Math.round(a.time_spent || 0)}s</p>
                  {q.explanation && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{q.explanation}</p>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Histórico de tentativas */}
      {history.length > 0 && (
        <section className="mb-4">
          <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2"><History className="w-5 h-5 text-primary" /> Histórico de tentativas deste nível</h2>
          <div className="flex flex-wrap gap-2">
            {history.map((h, i) => {
              const pct = Math.round(h.accuracy * 100);
              const isLast = i === 0;
              const isBest = pct === Math.round(Math.max(...history.map(x => x.accuracy)) * 100);
              return (
                <div key={h.sessionId} className={`px-3 py-2 rounded-xl border-2 text-sm ${isLast ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}>
                  <span className="font-bold">{pct}%</span>
                  <span className="text-xs text-muted-foreground ml-1">· {h.correct}/{h.total}</span>
                  {isBest && <span className="ml-1 text-[10px] font-bold text-green-500">★ Melhor</span>}
                  {isLast && <span className="ml-1 text-[10px] font-bold text-primary">· Última</span>}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-2">Cada tentativa é calculada separadamente. O histórico serve para acompanhar sua evolução — ele não é somado à próxima tentativa.</p>
        </section>
      )}

      {/* Recommendations */}
      <section className="mb-6">
        <h2 className="font-heading font-extrabold text-lg mb-3 flex items-center gap-2"><ArrowRight className="w-5 h-5 text-primary" /> Próximos passos</h2>
        <div className="space-y-2">
          {nextTopic && (
            <Link to={`/trilhas/${subjectId}/${nextTopic.id}`} className="flex items-center gap-3 p-4 rounded-2xl border-2 border-primary/40 bg-primary/5 hover:bg-primary/10 transition-all">
              <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0"><ChevronsUpDown className="w-5 h-5" /></div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">Próximo assunto: {nextTopic.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">{nextTopic.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-primary shrink-0" />
            </Link>
          )}
          {topic.video_url && (
            <a href={topic.video_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0"><Video className="w-5 h-5" /></div>
              <div className="flex-1">
                <p className="font-bold text-sm">Assistir vídeo recomendado</p>
                <p className="text-xs text-muted-foreground">Reforce o conteúdo aprendido</p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </a>
          )}
          <Link to="/desempenho" className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:border-primary/40 transition-all">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0"><BarChart3 className="w-5 h-5" /></div>
            <div className="flex-1">
              <p className="font-bold text-sm">Ver desempenho geral</p>
              <p className="text-xs text-muted-foreground">Acompanhe sua evolução e todo o histórico</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </Link>
        </div>
      </section>

      <div className="flex flex-col sm:flex-row gap-3">
        {accuracy >= 75 ? (
          level < 3 ? (
            <Link to={`/trilhas/${subjectId}/${topicId}/questoes?level=${level + 1}`} className="flex-1 bg-primary text-primary-foreground font-bold py-3.5 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all text-center">
              Avançar para o Nível {level + 1}
            </Link>
          ) : (
            <Link to={`/trilhas/${subjectId}`} className="flex-1 bg-primary text-primary-foreground font-bold py-3.5 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all text-center">
              Continuar trilha
            </Link>
          )
        ) : (
          <>
            <Link to={`/trilhas/${subjectId}/${topicId}`} className="flex-1 border-2 border-border font-bold py-3.5 rounded-2xl hover:bg-muted transition-all text-center">
              Revisar conteúdo
            </Link>
            <button onClick={() => navigate(`/trilhas/${subjectId}/${topicId}/questoes?level=${level}`)} className="flex-1 bg-primary text-primary-foreground font-bold py-3.5 rounded-2xl shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all">
              Tentar novamente
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ n, label, color }) {
  return (
    <div>
      <p className={`text-xl font-extrabold ${color}`}>{n}</p>
      <p className="text-[10px] text-muted-foreground uppercase">{label}</p>
    </div>
  );
}