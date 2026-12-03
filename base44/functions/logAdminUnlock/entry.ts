import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { ensureProgress, unlockLevel, topicOf } from '../../shared/logData.ts';

// Somente administradores: libera os 3 niveis do conteudo para a propria conta (testes).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const topicId = topicOf(await req.json().catch(() => ({})));
    const sr = base44.asServiceRole;
    await ensureProgress(sr, user.id, topicId);
    await unlockLevel(sr, user.id, topicId, 2, null, 'admin');
    await unlockLevel(sr, user.id, topicId, 3, null, 'admin');
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}