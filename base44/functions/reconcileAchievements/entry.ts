import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const [achievements, existing, statsList, progress, attempts, essays, ownedItems, rewardItems] = await Promise.all([
      base44.entities.Achievement.list(200),
      base44.entities.UserAchievement.filter({ created_by_id: user.id }),
      base44.entities.UserStat.filter({ created_by_id: user.id }),
      base44.entities.UserProgress.filter({ created_by_id: user.id }),
      base44.entities.QuestionAttempt.filter({ created_by_id: user.id }),
      base44.entities.Essay.filter({ created_by_id: user.id }),
      base44.entities.UserItem.filter({ created_by_id: user.id }),
      base44.entities.ShopItem.filter({ is_reward: true }),
    ]);

    const stats = [...statsList].sort((a, b) => (b.total_xp || 0) - (a.total_xp || 0))[0] || null;
    const completedLessons = progress.filter((item) => item.status === 'completed').length;
    const submittedEssays = essays.filter((item) => item.status === 'submitted' || item.status === 'reviewed').length;
    const accuracy = stats && stats.total_questions > 0 ? Math.round((stats.total_correct / stats.total_questions) * 100) : 0;
    const metrics = {
      lessons_completed: completedLessons,
      streak: stats?.streak_days || 0,
      questions_answered: stats?.total_questions || 0,
      accuracy,
      errors: attempts.filter((item) => item.correct === false).length,
      essays: submittedEssays,
      cards: 0, // flashcards foi removido do site
      exams: stats?.exams_completed || 0,
    };

    const existingIds = new Set(existing.map((item) => item.achievement_id));
    const newlyEarned = achievements.filter((achievement) => {
      const current = metrics[achievement.requirement_type];
      return !existingIds.has(achievement.id) && current !== undefined && current >= (achievement.requirement_value || 0);
    });

    const earnedDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());

    if (newlyEarned.length) {
      await base44.entities.UserAchievement.bulkCreate(newlyEarned.map((achievement) => ({
        achievement_id: achievement.id,
        earned_date: earnedDate,
      })));
      if (stats) {
        const rewardXp = newlyEarned.reduce((sum, achievement) => sum + (achievement.xp_reward || 0), 0);
        const totalXp = (stats.total_xp || 0) + rewardXp;
        await base44.entities.UserStat.update(stats.id, {
          total_xp: totalXp,
          level: Math.floor(totalXp / 100) + 1,
        });
      }
    }

    const ownedIds = new Set(ownedItems.map((item) => item.item_id));
    const rewardsToGrant = rewardItems.filter((item) => {
      if (ownedIds.has(item.id)) return false;
      if (item.title === 'Moldura Maratona — 30 dias') return metrics.streak >= 30;
      if (item.title === 'Moldura Redação Master') return metrics.essays >= 10;
      return false;
    });
    if (rewardsToGrant.length) {
      await base44.entities.UserItem.bulkCreate(rewardsToGrant.map((item) => ({
        item_id: item.id,
        item_title: item.title,
        category: item.category,
        rarity: item.rarity || 'lendario',
        emoji_icon: item.emoji_icon || '',
        color_key: item.color_key || '',
        acquired_date: earnedDate,
        equipped: false,
      })));
    }

    return Response.json({
      earnedCount: existing.length + newlyEarned.length,
      total: achievements.length,
      newlyEarned: newlyEarned.map((item) => item.id),
      rewardsGranted: rewardsToGrant.map((item) => item.id),
      metrics,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}