import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const svc = base44.asServiceRole;
    const [stats, profs, friends] = await Promise.all([
      svc.entities.UserStat.list('-total_xp', 200),
      svc.entities.StudentProfile.list(500),
      svc.entities.Friendship.filter({ $or: [{ user_a_id: me.id }, { user_b_id: me.id }] }),
    ]);
    const friendIds = new Set(friends.flatMap(f => [f.user_a_id, f.user_b_id]).filter(id => id !== me.id));
    const profByOwner = new Map(profs.map(p => [p.created_by_id, p]));
    const statOwners = stats.map(s => s.created_by_id);
    const users = statOwners.length ? await svc.entities.User.filter({ id: { $in: statOwners } }) : [];
    const userById = new Map(users.map(u => [u.id, u]));
    const ranked = stats
      .map(s => {
        const u = userById.get(s.created_by_id);
        const p = profByOwner.get(s.created_by_id);
        if (!u) return null;
        if (p?.show_in_ranking === false && u.id !== me.id) return null;
        return {
          id: u.id, full_name: u.full_name || 'Aluno', username: p?.username || '',
          photo_url: p?.photo_url || '', level: s.level || 1, total_xp: s.total_xp || 0,
          streak_days: Math.max(s.longest_streak || 0, s.streak_days || 0), is_friend: friendIds.has(u.id), is_me: u.id === me.id,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.total_xp || 0) - (a.total_xp || 0));
    const myRank = ranked.findIndex(r => r.is_me) + 1;
    return Response.json({ ranking: ranked.slice(0, 100), myRank, total: ranked.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}