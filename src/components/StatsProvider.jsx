import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { ensureMigration, listUserStats } from '@/lib/gemEconomy';
import { todayLocal, yesterdayLocal } from '@/lib/dateUtils';
import { reconcileAchievements } from '@/lib/achievementSync';
import { withRetry } from '@/lib/withRetry';

const StatsContext = createContext({ stats: null, loading: true, addStudySession: async () => {}, reloadStats: async () => {} });

export function StatsProvider({ children }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const migrated = await withRetry(() => ensureMigration());
      if (migrated) {
        await reconcileAchievements().catch(() => {});
        const user = await withRetry(() => base44.auth.me());
        const refreshed = await withRetry(() => listUserStats(user.id));
        const base = refreshed[0] || migrated;
        const last = base?.last_study_date;
        const eff = (last === todayLocal() || last === yesterdayLocal()) ? (base?.streak_days || 0) : 0;
        setStats({ ...base, streak_days: eff });
      }
    } catch (e) {
      console.error('Failed to load stats', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const addStudySession = useCallback(async ({ xp, correct, total, gemReason = 'sessao_estudo', gemReward, activityType } = {}) => {
    try {
      const user = await base44.auth.me();
      let existing = await listUserStats(user.id);
      if (existing.length === 0) {
        // Conta nova sem registro de estatísticas: cria antes de somar o XP (antes o XP era perdido).
        await ensureMigration();
        existing = await listUserStats(user.id);
      }
      if (existing.length === 0) return;
      const s = existing[0];
      const today = todayLocal();

      // Reward: explicit or computed (= 5 base + 2 per correct).
      const reward = typeof gemReward === 'number' ? gemReward : ((correct || 0) * 2 + 5);

      // Streak logic with protection.
      const lastDate = s.last_study_date;
      let newStreak = s.streak_days;
      let streakProtectionDelta = 0;
      if (lastDate !== today) {
        const yesterday = yesterdayLocal();
        if (lastDate === yesterday) {
          newStreak = s.streak_days + 1;
        } else if ((s.streak_protection_count || 0) > 0) {
          // Streak broken: consume a protection if available.
          newStreak = s.streak_days;
          streakProtectionDelta = -1;
        } else {
          newStreak = 1;
        }
      }

      const newXP = s.total_xp + (xp || 0);
      const newLevel = Math.floor(newXP / 100) + 1;
      const newBalance = (s.gem_balance || 0) + reward;

      const update = {
        streak_days: newStreak,
        longest_streak: Math.max(s.longest_streak || 0, s.streak_days || 0, newStreak),
        total_xp: newXP,
        total_questions: s.total_questions + (total || 0),
        total_correct: s.total_correct + (correct || 0),
        last_study_date: today,
        level: newLevel,
        gem_balance: newBalance,
      };
      if (streakProtectionDelta !== 0) {
        update.streak_protection_count = (s.streak_protection_count || 0) + streakProtectionDelta;
      }
      if (activityType === 'exam') update.exams_completed = (s.exams_completed || 0) + 1;

      const updated = await base44.entities.UserStat.update(s.id, update);

      try {
        await base44.entities.GemTransaction.create({
          kind: 'ganho', amount: reward, reason: gemReason,
          item_title: (typeof correct === 'number' && typeof total === 'number')
            ? `${correct}/${total} questões acertadas`
            : 'Sessão de estudo',
          date: new Date().toISOString(),
          balance_after: newBalance,
        });
      } catch (e) { console.error('gem txn', e); }

      setStats(updated);
      await loadStats();
    } catch (e) {
      console.error('Failed to update stats', e);
    }
  }, []);

  return (
    <StatsContext.Provider value={{ stats, loading, addStudySession, reloadStats: loadStats }}>
      {children}
    </StatsContext.Provider>
  );
}

export const useStats = () => useContext(StatsContext);