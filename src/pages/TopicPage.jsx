import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Zap, Clock, Star, AlertTriangle, Lightbulb, BookOpen, Play, Video, Sparkles, ChevronRight, Lock, Trophy, CheckCircle2 } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import CalendarScheduleButton from '@/components/CalendarScheduleButton';
import { getLevelProgress, PASS_THRESHOLD } from '@/lib/learningEngine';
import { attemptHistory, skillPerformance, SKILL_LABELS } from '@/lib/sessionEngine';
import { isLogV2 } from '@/lib/logV2';
import LogTrail from '@/components/logv2/LogTrail';

const LEVEL_META = {
  1: { label: 'Nível 1', subtitle: 'Fundamentos', desc: 'Identificação e aplicação direta dos conceitos.', diff: 'facil' },
  2: { label: 'Nível 2', subtitle: 'Aplicação e Propriedades', desc: 'Interpretação, contextualização e raciocínio.', diff: 'medio' },
  3: { label: 'Nível 3', subtitle: 'Avançado e Interpretação', desc: 'Questões no estilo ENEM/vestibular, mais exigentes.', diff: 'dificil' },
};

export default function TopicPage() {
  const { subjectId, topicId } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [progress, setProgress] = useState({});
  const [levelStats, setLevelStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const t = await base44.entities.Topic.get(topicId);
        if (t.subject_id !== subjectId) {
          navigate(`/trilhas/${t.subject_id}/${topicId}`, { replace: true });
          return;
        }
        const [s, q, a] = await Promise.all([
          base44.entities.Subject.get(t.subject_id),
          base44.entities.Question.filter({ topic_id: topicId }, { limit: 300 }),
          base44.entities.QuestionAttempt.filter({ topic_id: topicId }),
        ]);
        setSubject(s);
        setTopic(t);
        const qList = q.items || q;
        setQuestions(qList);
        setProgress(await getLevelProgress(base44, topicId));
        const atts = a.items || a;
        const stats = {};
        [1, 2, 3].forEach(lv => {
          const lvQs = qList.filter(qx => (qx.level || 1) === lv);
          const lvAtts = atts.filter(at => (at.level || 1) === lv);
          const hist = attemptHistory({ attempts: lvAtts, questions: lvQs });
          stats[lv] = {
            attempts: hist.length,
            last: hist.length ? hist[0].accuracy : 0,
            skills: skillPerformance({ attempts: lvAtts, questions: lvQs }),
          };
        });
        setLevelStats(stats);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [subjectId, topicId]);

  const logV2 = isLogV2(topicId);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;
  if (!topic) return <div className="text-center py-20 text-muted-foreground">Assunto não encontrado</div>;

  const countForLevel = (lvl) => questions.filter(qx => (qx.level || 1) === lvl).length;
  const totalQs = questions.length;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[
        { label: 'Aprender', to: '/trilhas' },
        { label: subject.name, to: `/trilhas/${subjectId}` },
        { label: topic.title }
      ]} />

      <button onClick={() => navigate(`/trilhas/${subjectId}`)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3">
        <ChevronLeft className="w-4 h-4" /> Voltar para {subject.name}
      </button>

      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl lito-hero text-white p-6 md:p-8 mb-5">
        <div className="absolute -right-10 -top-10 w-40 h-40 rotate-45 rounded-3xl bg-white/10" />
        <div className="absolute right-16 bottom-[-3rem] w-24 h-24 rotate-45 rounded-2xl bg-white/10" />
        <p className="relative font-semibold text-white/80 text-sm">{subject.name}</p>
        {topic.group && <span className="relative lito-chip bg-white/20 mb-2 mt-1">{topic.group}</span>}
        <h1 className="relative lito-title text-3xl md:text-4xl mb-2">{topic.title}</h1>
        {topic.description && <p className="relative text-white/85 mb-4 max-w-xl">{topic.description}</p>}
        <div className="relative flex flex-wrap items-center gap-2 text-xs">
          {!logV2 && <span className="lito-chip bg-white/20"><Zap className="w-3.5 h-3.5" /> {totalQs} questões</span>}
          {topic.average_time && <span className="lito-chip bg-white/20"><Clock className="w-3.5 h-3.5" /> {topic.average_time}</span>}
        </div>
      </div>

      {/* Levels */}
      {logV2 ? <LogTrail subjectId={subjectId} topicId={topicId} /> : (
      <section className="mb-6">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-heading font-extrabold text-lg">Progressão por níveis</h2>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">Mínimo {Math.round(PASS_THRESHOLD * 100)}% para avançar</span>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Cada nível é avaliado separadamente. Acerte {Math.round(PASS_THRESHOLD * 100)}% no nível atual para desbloquear o próximo. Seu progresso fica salvo mesmo se sair da conta.</p>
        <div className="space-y-3">
          {[1, 2, 3].map(lvl => {
            const meta = LEVEL_META[lvl];
            const p = progress[lvl];
            const unlocked = lvl === 1 || p?.unlocked;
            const qCount = countForLevel(lvl);
            const best = p?.best_accuracy || 0;
            const bestPct = Math.round(best * 100);
            const completed = p?.completed;
            return (
              <div key={lvl} className={`lito-card p-5 transition-all ${unlocked ? 'lito-card-hover' : 'bg-muted/40 opacity-80'}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rotate-45 rounded-2xl flex items-center justify-center shrink-0 mx-1 ${completed ? 'bg-success text-white' : unlocked ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    <span className="-rotate-45">{completed ? <Trophy className="w-5 h-5" /> : unlocked ? <span className="font-extrabold text-lg">{lvl}</span> : <Lock className="w-5 h-5" />}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold">{meta.label} · {lvl === 1 ? `Fundamentos de ${topic.title}` : meta.subtitle}</h3>
                      {completed && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-green-500/15 text-green-500 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Concluído</span>}
                      {!unlocked && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground flex items-center gap-1"><Lock className="w-3 h-3" /> Bloqueado</span>}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">{meta.desc}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5" /> {qCount} questões</span>
                      {unlocked && best > 0 && <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5" /> Melhor: {bestPct}%</span>}
                      {unlocked && levelStats[lvl]?.attempts > 0 && <span>Tentativas: {levelStats[lvl].attempts}</span>}
                      {unlocked && levelStats[lvl]?.attempts > 0 && <span>Última: {Math.round(levelStats[lvl].last * 100)}%</span>}
                    </div>
                  </div>
                  {unlocked ? (
                    <button onClick={() => navigate(`/trilhas/${subjectId}/${topicId}/questoes?level=${lvl}`)} disabled={qCount === 0}
                      className="shrink-0 flex items-center gap-1 bg-primary text-primary-foreground font-bold text-sm px-4 py-2.5 rounded-xl disabled:opacity-50 hover:brightness-95 transition">
                      {qCount > 0 ? 'Iniciar' : 'Em breve'} <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="text-[11px] text-muted-foreground text-right max-w-[45%] shrink-0">
                      Acerte {Math.round(PASS_THRESHOLD * 100)}% no Nível {lvl - 1} para desbloquear
                    </div>
                  )}
                </div>
                {unlocked && qCount > 0 && (
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                      <span>Progresso para avançar ({Math.round(PASS_THRESHOLD * 100)}%)</span>
                      <span className="font-bold">{bestPct}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.min(100, bestPct)}%` }} />
                    </div>
                  </div>
                )}
                {unlocked && Object.keys(levelStats[lvl]?.skills || {}).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {Object.entries(levelStats[lvl].skills).map(([s, p]) => {
                      const pct = Math.round(p.accuracy * 100);
                      const mastered = p.total >= 2 && p.accuracy >= 0.8;
                      const weak = p.total >= 1 && p.accuracy < 0.6;
                      const cls = mastered ? 'bg-green-500/10 text-green-600' : weak ? 'bg-orange-500/10 text-orange-600' : 'bg-muted text-muted-foreground';
                      return <span key={s} className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${cls}`} title={`${p.correct}/${p.total} questões`}>{SKILL_LABELS[s] || s} · {pct}%</span>;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* Importance */}
      {topic.importance_enem && (
        <Card icon={Star} title="Importância no ENEM">
          <p className="text-sm text-muted-foreground leading-relaxed">{topic.importance_enem}</p>
        </Card>
      )}

      {/* Video */}
      {topic.video_url && (
        <Card icon={Video} title="Vídeo recomendado">
          <a href={topic.video_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary font-bold text-sm hover:underline">
            <Play className="w-4 h-4" /> Assistir no YouTube
          </a>
        </Card>
      )}

      {/* Summary */}
      {topic.summary && (
        <Card icon={BookOpen} title="Resumo">
          <ContentBlocks text={topic.summary} />
        </Card>
      )}

      {/* Deep theory */}
      {topic.deep_theory && (
        <Card icon={BookOpen} title="Teoria aprofundada">
          <ContentBlocks text={topic.deep_theory} />
        </Card>
      )}

      {/* Examples */}
      {topic.examples && (
        <Card icon={Lightbulb} title="Exemplos resolvidos">
          <ContentBlocks text={topic.examples} />
        </Card>
      )}

      {/* Common mistakes */}
      {topic.common_mistakes && (
        <Card icon={AlertTriangle} title="Erros mais comuns" accent="orange">
          <ContentBlocks text={topic.common_mistakes} />
        </Card>
      )}

      {/* Curiosities */}
      {topic.curiosities && (
        <Card icon={Sparkles} title="Curiosidades" accent="purple">
          <ContentBlocks text={topic.curiosities} />
        </Card>
      )}

      {/* Guided exercises */}
      {topic.guided_exercises && (
        <Card icon={Lightbulb} title="Exercícios guiados">
          <ContentBlocks text={topic.guided_exercises} />
        </Card>
      )}

      {/* Review */}
      {topic.review_summary && (
        <Card icon={BookOpen} title="Mini revisão">
          <ContentBlocks text={topic.review_summary} />
        </Card>
      )}

      <div className="mt-6 mb-2">
        <CalendarScheduleButton
          title={`Estudar ${topic.title} — ${subject.name}`}
          description={`Sessão de estudo no Lito: ${topic.title} (${subject.name}). Acesse a trilha em ${window.location.origin}/trilhas/${subjectId}/${topicId}`}
          durationMin={30}
        />
      </div>
    </div>
  );
}

function Card({ icon: Icon, title, children, accent }) {
  const colorMap = { orange: 'border-orange-500/30 bg-orange-500/5', purple: 'border-purple-500/30 bg-purple-500/5', primary: 'border-primary/30 bg-primary/5' };
  const iconColorMap = { orange: 'text-orange-500', purple: 'text-purple-500', primary: 'text-primary' };
  return (
    <div className={`lito-card ${colorMap[accent] || ''} p-5 mb-4`}>
      <h2 className="font-bold flex items-center gap-2 mb-2">
        <Icon className={`w-5 h-5 ${iconColorMap[accent] || 'text-primary'}`} /> {title}
      </h2>
      {children}
    </div>
  );
}

function ContentBlocks({ text }) {
  const blocks = text.split(/\n\n+/).filter(b => b.trim());
  return (
    <div className="space-y-2.5">
      {blocks.map((block, i) => {
        const lines = block.split('\n');
        const isBullet = lines.every(l => l.startsWith('- ') || l.startsWith('• ') || !l.trim());
        if (isBullet && lines.some(l => l.startsWith('- ') || l.startsWith('• '))) {
          return (
            <ul key={i} className="space-y-1">
              {lines.filter(l => l.trim()).map((l, j) => (
                <li key={j} className="text-sm text-muted-foreground flex gap-2">
                  <span className="text-primary shrink-0">•</span>
                  <span>{l.replace(/^[-•] /, '')}</span>
                </li>
              ))}
            </ul>
          );
        }
        return <p key={i} className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{block}</p>;
      })}
    </div>
  );
}