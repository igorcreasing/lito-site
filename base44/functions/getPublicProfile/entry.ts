import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let userId;
    try { const body = await req.json(); userId = body?.userId; } catch (e) {}
    if (!userId) return Response.json({ error: 'userId é obrigatório' }, { status: 400 });

    const svc = base44.asServiceRole;
    let users, profiles, stats, essays, usrAch, progress, userItems;
    try {
      [users, profiles, stats, essays, usrAch, progress, userItems] = await Promise.all([
        svc.entities.User.filter({ id: userId }),
        svc.entities.StudentProfile.filter({ created_by_id: userId }),
        svc.entities.UserStat.filter({ created_by_id: userId }),
        svc.entities.Essay.filter({ created_by_id: userId }),
        svc.entities.UserAchievement.filter({ created_by_id: userId }),
        svc.entities.UserProgress.filter({ created_by_id: userId }),
        svc.entities.UserItem.filter({ created_by_id: userId, equipped: true }),
      ]);
    } catch (e) {
      return Response.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }
    const user = users[0];
    if (!user) return Response.json({ error: 'Usuário não encontrado' }, { status: 404 });
    const profile = profiles[0] || null;
    const stat = stats[0] || null;

    const isSelf = me.id === userId;
    let friendship = 'none';
    if (isSelf) {
      friendship = 'self';
    } else {
      const [fs, rq] = await Promise.all([
        svc.entities.Friendship.filter({ $or: [{ user_a_id: me.id, user_b_id: userId }, { user_a_id: userId, user_b_id: me.id }] }),
        svc.entities.FriendshipRequest.filter({ $or: [{ from_user_id: me.id, to_user_id: userId }, { from_user_id: userId, to_user_id: me.id }] }),
      ]);
      if (fs.length) friendship = 'friends';
      else if (rq.some(r => r.from_user_id === userId && r.to_user_id === me.id && r.status === 'pending')) friendship = 'pending_in';
      else if (rq.some(r => r.from_user_id === me.id && r.to_user_id === userId && r.status === 'pending')) friendship = 'pending_out';
    }
    const visibility = profile?.profile_visibility || 'todos';
    const restricted = !isSelf && visibility !== 'todos' &&
      (visibility === 'ninguem' || (visibility === 'amigos' && friendship !== 'friends'));
    if (restricted) {
      return Response.json({
        user: { id: user.id, full_name: user.full_name, created_date: user.created_date },
        profile: null, stats: null, private: true, friendship,
      });
    }

    const statsPrivacy = profile?.privacy_stats || 'todos';
    const statsVisible = isSelf || statsPrivacy === 'todos' ||
      (statsPrivacy === 'amigos' && friendship === 'friends');
    let publicStats = null;
    if (statsVisible) {
      const total = stat?.total_questions || 0;
      const correct = stat?.total_correct || 0;
      publicStats = {
        streak_days: stat?.streak_days || 0,
        level: stat?.level || 1,
        total_xp: stat?.total_xp || 0,
        total_questions: total,
        accuracy: total > 0 ? Math.round(correct / total * 100) : 0,
        essays_count: essays.length,
        achievements_count: usrAch.length,
        completed_lessons: progress.filter(p => p.status === 'completed').length,
      };
    }

    return Response.json({
      user: { id: user.id, full_name: user.full_name, created_date: user.created_date },
      profile: profile ? {
        username: profile.username, bio: profile.bio, photo_url: profile.photo_url,
        target_course: profile.target_course, target_university: profile.target_university,
        target_score: profile.target_score, school_year: profile.school_year, state: profile.state,
      } : null,
      stats: publicStats,
      items: userItems,
      private: false,
      friendship,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}