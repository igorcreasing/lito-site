import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    let body;
    try { body = await req.json(); } catch (e) { body = {}; }
    const q = (body?.query || '').trim();
    if (q.length < 2) return Response.json({ results: [] });

    const svc = base44.asServiceRole;
    const rx = { $regex: q, $options: 'i' };
    const [byName, byUsername] = await Promise.all([
      svc.entities.User.filter({ $or: [{ full_name: rx }, { email: rx }] }, '-created_date', 20),
      svc.entities.StudentProfile.filter({ username: rx }, '-created_date', 20),
    ]);
    const userMap = new Map(byName.map(u => [u.id, u]));
    const missing = byUsername.map(p => p.created_by_id).filter(id => !userMap.has(id) && id !== me.id);
    if (missing.length) {
      const extra = await svc.entities.User.filter({ id: { $in: missing } });
      extra.forEach(u => userMap.set(u.id, u));
    }
    const allIds = [...userMap.keys()].filter(id => id !== me.id);
    const profs = allIds.length ? await svc.entities.StudentProfile.filter({ created_by_id: { $in: allIds } }) : [];
    const profByOwner = new Map(profs.map(p => [p.created_by_id, p]));
    const results = allIds.slice(0, 20).map(id => {
      const u = userMap.get(id);
      const p = profByOwner.get(id);
      return { id, full_name: u?.full_name || 'Aluno', photo_url: p?.photo_url || '', username: p?.username || '' };
    });
    return Response.json({ results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}