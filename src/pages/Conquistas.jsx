import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Award, CheckCircle2 } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import AchievementBadge from '@/components/AchievementBadge';
import { listUserStats } from '@/lib/gemEconomy';
import { reconcileAchievements } from '@/lib/achievementSync';
import PageHeader from '@/components/ds/PageHeader';
import SectionHeader from '@/components/ds/SectionHeader';
import EmptyState from '@/components/ds/EmptyState';

// Flashcards foi removido do site: essas conquistas ficam ocultas (os dados continuam salvos).
const HIDDEN_CATEGORIES = new Set(['flashcards']);
const CAT_LABEL = { trilha: 'Trilhas', flashcards: 'Flashcards', sequencia: 'Sequência', questoes: 'Questões', desempenho: 'Desempenho', erros: 'Caderno de Erros', redacao: 'Redação', simulados: 'Simulados' };
const CAT_SHAPE = { trilha: 'hex', flashcards: 'hex', questoes: 'hex', simulados: 'hex', desempenho: 'hex', sequencia: 'circle', erros: 'circle', redacao: 'circle' };

const RARITY = [
  { max: 5, label: 'Comum', color: '#8a93a0' },
  { max: 20, label: 'Incomum', color: '#3EC6FF' },
  { max: 50, label: 'Raro', color: '#6C63FF' },
  { max: 100, label: 'Épico', color: '#FF689D' },
  { max: Infinity, label: 'Lendário', color: '#FFB347' },
];
const rarityOf = (ach) => RARITY.find(r => (ach.requirement_value || 0) <= r.max);

export default function Conquistas() {
  const [achievements, setAchievements] = useState([]);
  const [earned, setEarned] = useState({});
  const [stats, setStats] = useState(null);
  const [progress, setProgress] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [essays, setEssays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        await reconcileAchievements();
        const [ach, usrAch, st, prog, att, es] = await Promise.all([
          base44.entities.Achievement.list('-created_date', 500),
          base44.entities.UserAchievement.filter({ created_by_id: u.id }),
          listUserStats(u.id),
          base44.entities.UserProgress.filter({ created_by_id: u.id }),
          base44.entities.QuestionAttempt.filter({ created_by_id: u.id }),
          base44.entities.Essay.filter({ created_by_id: u.id }),
        ]);
        setAchievements(ach.filter(a => !HIDDEN_CATEGORIES.has(a.category) && a.requirement_type !== 'cards'));
        const e = {};
        usrAch.forEach(a => { e[a.achievement_id] = a.earned_date; });
        setEarned(e);
        setStats(st[0] || null);
        setProgress(prog); setAttempts(att); setEssays(es);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const computeCurrent = (ach) => {
    switch (ach.requirement_type) {
      case 'lessons_completed': return progress.filter(p => p.status === 'completed').length;
      case 'streak': return stats?.streak_days || 0;
      case 'questions_answered': return stats?.total_questions || 0;
      case 'accuracy': return stats && stats.total_questions > 0 ? Math.round((stats.total_correct / stats.total_questions) * 100) : 0;
      case 'errors': return attempts.filter(x => x.correct === false).length;
      case 'essays': return essays.filter(e => e.status === 'submitted' || e.status === 'reviewed').length;
      case 'cards': return stats?.flashcards_reviewed || 0;
      case 'exams': return stats?.exams_completed || 0;
      default: return null;
    }
  };

  const earnedCount = achievements.filter(a => earned[a.id]).length;
  const byCategory = {};
  achievements.forEach(a => { (byCategory[a.category] = byCategory[a.category] || []).push(a); });

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Conquistas', to: '/conquistas' }]} />
      <PageHeader icon={Award} eyebrow="Conquistas" title="Central de Conquistas" subtitle="Desbloqueie medalhas atingindo metas de estudo — cada conquista dá XP!">
        <div className="bg-white/15 rounded-2xl px-4 py-3 min-w-[200px]">
          <p className="text-sm font-bold">{earnedCount} <span className="text-white/70 font-medium">de {achievements.length} desbloqueadas</span></p>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden mt-2">
            <div className="h-full bg-white rounded-full" style={{ width: `${achievements.length ? Math.round(earnedCount / achievements.length * 100) : 0}%` }} />
          </div>
        </div>
      </PageHeader>

      {achievements.length === 0 && <EmptyState icon={Award} title="Nenhuma conquista disponível" description="As conquistas aparecerão aqui em breve." />}

      {Object.entries(byCategory).map(([cat, items]) => (
        <section key={cat} className="mb-8">
          <SectionHeader title={CAT_LABEL[cat] || cat} />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {items.map(ach => {
              const isEarned = !!earned[ach.id];
              const current = computeCurrent(ach);
              const required = ach.requirement_value || 0;
              const pct = current != null && required ? Math.min(100, Math.round(current / required * 100)) : null;
              const rarity = rarityOf(ach);
              return (
                <div key={ach.id} className={`lito-card lito-card-hover relative p-4 flex flex-col items-center text-center overflow-hidden ${isEarned ? 'border-primary/30' : 'opacity-90'}`}>
                  {isEarned && <div className="absolute inset-x-0 top-0 h-1.5 lito-hero" />}
                  <div className="mb-1">
                    <AchievementBadge icon={ach.icon} category={ach.category} earned={isEarned} size={68} shape={CAT_SHAPE[cat] || 'hex'} />
                  </div>
                  <span className="text-xs font-bold leading-tight">{ach.name}</span>
                  <span className="text-[10px] text-muted-foreground mt-0.5 leading-tight line-clamp-2">{ach.description}</span>
                  <span className="mt-1.5 text-[10px] font-extrabold uppercase tracking-wide" style={{ color: rarity.color }}>{rarity.label}</span>
                  <span className="text-[10px] font-bold text-yellow-500">+{ach.xp_reward || 0} XP</span>
                  {isEarned ? (
                    <span className="text-[10px] font-bold text-emerald-600 mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {earned[ach.id] ? new Date(earned[ach.id] + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : 'Conquistada'}
                    </span>
                  ) : pct != null ? (
                    <div className="w-full mt-2">
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                      <span className="text-[10px] text-muted-foreground mt-0.5 block">{Math.min(current, required)}/{required}</span>
                    </div>
                  ) : (
                    <span className="text-[10px] text-muted-foreground mt-1">Continue estudando</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}