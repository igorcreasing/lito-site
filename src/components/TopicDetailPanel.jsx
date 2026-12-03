import React from 'react';
import { Link } from 'react-router-dom';
import { Brain, RefreshCw, BookOpen, Video, ArrowRight, Lightbulb, Bookmark, BookmarkCheck } from 'lucide-react';
import CircularProgressGauge from '@/components/CircularProgressGauge';
import { todayLocal, yesterdayLocal } from '@/lib/dateUtils';
import { errorReasonLabel } from '@/lib/learningEngine';

const STATUS_INFO = {
  nao_iniciado: { label: 'Não iniciado', color: 'text-slate-500 dark:text-muted-foreground' },
  em_aprendizado: { label: 'Em aprendizado', color: 'text-amber-600 dark:text-amber-400' },
  consistente: { label: 'Consistente', color: 'text-sky-600 dark:text-sky-400' },
  dominio: { label: 'Domínio', color: 'text-emerald-600 dark:text-emerald-400' },
  revisao: { label: 'Revisão recomendada', color: 'text-violet-600 dark:text-violet-400' },
};

function progressFromStat(stat) {
  if (!stat || stat.total === 0) return 0;
  if (stat.status === 'dominio') return 100;
  if (stat.status === 'consistente') return 80;
  if (stat.status === 'revisao') return 70;
  const acc = stat.correct / stat.total;
  return Math.max(10, Math.round(acc * 50));
}

function formatLastDate(dateStr) {
  if (!dateStr) return '—';
  const today = todayLocal();
  const yesterday = yesterdayLocal();
  if (dateStr === today) return 'Hoje';
  if (dateStr === yesterday) return 'Ontem';
  const d = new Date(dateStr + 'T00:00:00');
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff < 7 && diff >= 0) return `Há ${diff} ${diff === 1 ? 'dia' : 'dias'}`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

const DIFF_LABEL = { facil: 'básicas', medio: 'intermediárias', dificil: 'avançadas' };

function generateRec(topic, stat, questions, manualReview) {
  if (manualReview) {
    return `Você marcou "${topic.title}" para revisão. Como anotação pessoal, use o conteúdo aprofundado e os exercícios guiados para fixar o que ainda não sente seguro. Quando dominar, desmarque para o status voltar ao automático.`;
  }
  if (!stat || stat.total === 0) {
    return `Ainda não há dados suficientes para te recomendar algo com precisão. Comece lendo o conteúdo aprofundado de "${topic.title}" e faça sua primeira sequência de questões para gerarmos um diagnóstico real.`;
  }

  const accuracy = Math.round((stat.correct / stat.total) * 100);
  const wrongCount = stat.total - stat.correct;
  const reasonEntries = stat.reasons ? Object.entries(stat.reasons).sort((a, b) => b[1] - a[1]) : [];
  const skillEntries = stat.bySkill ? Object.entries(stat.bySkill).filter(([, d]) => d.total >= 2) : [];
  const weakSkills = [...skillEntries].sort((a, b) => (a[1].correct / a[1].total) - (b[1].correct / b[1].total));
  const strongSkills = [...skillEntries].sort((a, b) => (b[1].correct / b[1].total) - (a[1].correct / a[1].total));
  const diffEntries = stat.byDiff ? Object.entries(stat.byDiff).filter(([, d]) => d.total > 0) : [];
  const weakDiff = [...diffEntries].sort((a, b) => (a[1].correct / a[1].total) - (b[1].correct / b[1].total))[0];

  if (stat.status === 'dominio') {
    let msg = `Você demonstra domínio em "${topic.title}" com ${accuracy}% de acerto em ${stat.total} questões.`;
    if (strongSkills.length > 0) {
      const [best] = strongSkills;
      msg += ` Seu ponto forte é "${best[0]}" (${Math.round(best[1].correct / best[1].total * 100)}% de acerto).`;
    }
    if (weakDiff) {
      const acc = Math.round((weakDiff[1].correct / weakDiff[1].total) * 100);
      if (acc < 100) msg += ` Para evoluir, treine mais questões ${DIFF_LABEL[weakDiff[0]] || weakDiff[0]} (${acc}% de acerto).`;
    }
    msg += ` Mantenha o nível revisando a teoria periodicamente.`;
    return msg;
  }

  if (stat.status === 'consistente') {
    let msg = `Bom desempenho em "${topic.title}" (${accuracy}% de acerto).`;
    if (weakSkills.length > 0) {
      const [weak] = weakSkills;
      msg += ` Para alcançar o domínio, foque em "${weak[0]}" (${Math.round(weak[1].correct / weak[1].total * 100)}% de acerto).`;
    } else if (weakDiff) {
      msg += ` Para alcançar o domínio, foque em questões ${DIFF_LABEL[weakDiff[0]] || weakDiff[0]}.`;
    } else {
      msg += ` Para alcançar o domínio, busque questões de dificuldade maior.`;
    }
    return msg;
  }

  // em_aprendizado
  let parts = [`Você acertou ${accuracy}% das ${stat.total} questões de "${topic.title}".`];
  if (reasonEntries.length > 0 && wrongCount > 0) {
    const [topR, count] = reasonEntries[0];
    parts.push(`seu erro mais frequente foi "${errorReasonLabel(topR)}" (${count} de ${wrongCount} erros)`);
  }
  if (weakSkills.length > 0) {
    const [weak] = weakSkills;
    parts.push(`você tem mais dificuldade em "${weak[0]}" (${Math.round(weak[1].correct / weak[1].total * 100)}% de acerto)`);
  }
  if (weakDiff) {
    const acc = Math.round((weakDiff[1].correct / weakDiff[1].total) * 100);
    parts.push(`o aproveitamento cai em questões ${DIFF_LABEL[weakDiff[0]] || weakDiff[0]} (${acc}%)`);
  } else if (wrongCount > 0) {
    parts.push(`vale revisar a base do conteúdo antes de avançar`);
  }
  const wrongQs = questions.filter(q => stat.wrongIds && stat.wrongIds.includes(q.id));
  if (wrongQs.length > 0 && wrongQs[0].skill) {
    parts.push(`comece revisando questões de "${wrongQs[0].skill}"`);
  }
  let msg = parts[0] + '.';
  if (parts.length > 1) msg += ' ' + parts.slice(1).join(', ') + '.';
  msg += ' Recomendamos reler o conteúdo aprofundado e resolver questões de fixação antes de seguir para o próximo assunto.';
  return msg;
}

export default function TopicDetailPanel({ topic, subject, stat, totalQuestions = 0, groupName, neighbors, questions = [], manualReview = false, onToggleReview }) {
  if (!topic) return null;
  const status = stat?.status || 'nao_iniciado';
  const accuracy = stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
  const progress = progressFromStat(stat);
  const info = STATUS_INFO[status];

  return (
    <div className="space-y-3">
      <div className="bg-card border-2 border-border rounded-2xl p-5">
        <p className="text-xs font-bold text-muted-foreground">{groupName || subject?.name || ''}</p>
        <h2 className="font-heading text-2xl font-extrabold mb-3">{topic.title}</h2>

        <p className="text-[11px] font-bold uppercase text-muted-foreground mb-2">Seu progresso neste tópico</p>
        <div className="flex flex-col items-center mb-3">
          <CircularProgressGauge value={progress} size={140} stroke={12} />
          <p className="text-sm font-bold mt-2">
            <span className={info.color}>{progress}%</span>{' '}
            <span className="text-muted-foreground font-medium">· {info.label}</span>
          </p>
        </div>

        <div className="space-y-2 text-sm border-t border-border pt-3 mb-3">
          <Row label="Questões disponíveis" value={totalQuestions} />
          <Row label="Questões respondidas" value={stat ? stat.total : 0} />
          <Row label="Tentativas realizadas" value={stat ? (stat.attemptsCount || 0) : 0} />
          <Row label="Taxa de acerto" value={stat && stat.total > 0 ? `${accuracy}%` : '—'} />
          <Row label="Último estudo" value={formatLastDate(stat?.lastDate)} />
        </div>

        <button
          onClick={() => onToggleReview?.(topic.id, !manualReview)}
          className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm mb-3 transition-all ${manualReview ? 'bg-violet-500 text-white' : 'border-2 border-violet-300 text-violet-600 dark:text-violet-400 dark:border-violet-500/40 hover:bg-violet-500/10'}`}
        >
          {manualReview ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          {manualReview ? 'Marcado para revisão' : 'Marcar para revisão'}
        </button>

        <Link
          to={`/aprender/cont/${topic.id}`}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-[0_3px_0_hsl(88_50%_30%)] active:translate-y-0.5 active:shadow-[0_1px_0_hsl(88_50%_30%)] transition-all"
        >
          Continuar estudando <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="bg-card border-2 border-violet-300/50 dark:border-violet-500/40 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Brain className="w-4 h-4 text-violet-500" />
          <p className="text-[11px] font-bold uppercase text-muted-foreground">Recomendação da IA</p>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed mb-3">{generateRec(topic, stat, questions, manualReview)}</p>
        <Link to={`/aprender/cont/${topic.id}`} className="text-sm font-bold text-primary inline-flex items-center gap-1 hover:underline">
          Ver plano de estudo <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="bg-card border-2 border-border rounded-2xl p-5">
        <p className="text-[11px] font-bold uppercase text-muted-foreground mb-3">Próximos passos sugeridos</p>
        <ul className="space-y-2.5 text-sm">
          {buildNextSteps(topic, neighbors).map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={i} className="flex items-start gap-2 text-muted-foreground">
                <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{s.text}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-bold text-foreground">{value}</span>
    </div>
  );
}

function buildNextSteps(topic, neighbors) {
  const steps = [];
  if (neighbors?.next) {
    steps.push({ icon: RefreshCw, text: `Revisar "${neighbors.next.title}" antes de avançar` });
  } else {
    steps.push({ icon: BookOpen, text: `Revisar o conteúdo de "${topic.title}"` });
  }
  steps.push({ icon: Lightbulb, text: 'Fazer 10 questões de fixação' });
  steps.push({ icon: Video, text: 'Assistir vídeo recomendado' });
  return steps;
}