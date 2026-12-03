import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { getOwnAttempt, applyAnswers } from '../../shared/logData.ts';

// Autosave: grava uma ou mais respostas (posicao -> alternativa exibida 0..4, ou null).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const { attempt_id, answers } = await req.json();
    if (!attempt_id || !Array.isArray(answers) || answers.length > 20) return Response.json({ error: 'Dados invalidos' }, { status: 400 });
    const sr = base44.asServiceRole;
    const attempt = await getOwnAttempt(sr, attempt_id, user.id);
    if (attempt.status !== 'em_andamento') return Response.json({ error: 'Tentativa nao esta em andamento', status: attempt.status }, { status: 409 });
    const items = applyAnswers(attempt.items, answers);
    await sr.entities.LogAttempt.update(attempt.id, { items });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}