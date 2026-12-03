import { createClientFromRequest } from '../_shared/base44.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (me.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const svc = base44.asServiceRole;
    const today = new Date().toISOString().split('T')[0];
    const stats = await svc.entities.UserStat.list('-total_xp', 500);
    const needReminder = stats.filter(s => s.last_study_date !== today);
    if (!needReminder.length) return Response.json({ sent: 0, total: 0 });
    const userIds = needReminder.map(s => s.created_by_id);
    const [users, profs] = await Promise.all([
      svc.entities.User.filter({ id: { $in: userIds } }),
      svc.entities.StudentProfile.filter({ created_by_id: { $in: userIds } }),
    ]);
    const profByOwner = new Map(profs.map(p => [p.created_by_id, p]));
    const statByOwner = new Map(stats.map(s => [s.created_by_id, s]));
    let sent = 0;
    for (const u of users) {
      const p = profByOwner.get(u.id);
      if (p?.email_study_reminders === false) continue;
      if (!u.email) continue;
      const streak = statByOwner.get(u.id)?.streak_days || 0;
      try {
        await svc.integrations.Core.SendEmail({
          to: u.email,
          subject: '🔥 Não perca seu foguinho no Lito!',
          body: streak > 0
            ? `Você está com ${streak} dias de sequência! Estude hoje para manter seu foguinho aceso. Acesse ${Deno.env.get('APP_URL') || ''} e faça pelo menos uma questão.`
            : `Bora estudar? Uma questão por dia já move o ponteiro. Acesse ${Deno.env.get('APP_URL') || ''} agora e mantenha sua preparação em dia.`,
        });
        sent++;
      } catch (e) { console.error('email', e); }
    }
    return Response.json({ sent, total: needReminder.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}