import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { getOwnAttempt, feedbackOf } from '../../shared/logData.ts';
import { isAnswerCorrect } from '../../shared/logEngine.ts';

// Confirma a resposta de uma questao: trava, corrige no servidor e devolve a explicacao do banco.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const { attempt_id, position, answer } = await req.json();
    if (!attempt_id || !Number.isInteger(position) || !(Number.isInteger(answer) && answer >= 0 && answer <= 4)) return Response.json({ error: 'Dados invalidos' }, { status: 400 });
    const sr = base44.asServiceRole;
    const attempt = await getOwnAttempt(sr, attempt_id, user.id);
    if (attempt.status !== 'em_andamento') return Response.json({ error: 'Tentativa nao esta em andamento' }, { status: 409 });
    const item = attempt.items.find(i => i.position === position);
    if (!item) return Response.json({ error: 'Questao nao pertence a tentativa' }, { status: 400 });
    const q = (await sr.entities.LogQuestion.filter({ qid: item.qid }))[0];
    if (!item.locked) {
      item.answer = answer;
      item.answered_at = new Date().toISOString();
      item.locked = true;
      item.correct = isAnswerCorrect(item, q.correct);
      await sr.entities.LogAttempt.update(attempt.id, { items: attempt.items });
    }
    return Response.json({ answer: item.answer, feedback: feedbackOf(item, q) });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}