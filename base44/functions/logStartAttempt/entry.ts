import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { selectQuestions, buildAttemptItems } from '../../shared/logEngine.ts';
import { listAll, loadQuestions, abandonStale, ensureProgress, sanitizeAttempt, topicOf } from '../../shared/logData.ts';
import { QUESTIONS_PER_ATTEMPT } from '../../shared/logConfig.ts';

// Retoma a tentativa em andamento do nivel ou cria uma nova (persistida antes de responder).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await req.json();
    const { level } = body;
    const topicId = topicOf(body);
    if (![1, 2, 3].includes(level)) return Response.json({ error: 'Nivel invalido' }, { status: 400 });
    const sr = base44.asServiceRole;

    await abandonStale(sr, user.id, topicId);
    const { unlocked } = await ensureProgress(sr, user.id, topicId);
    if (!unlocked[level]) return Response.json({ error: 'Nivel bloqueado' }, { status: 403 });

    const questions = await loadQuestions(sr, topicId, level);
    if (!questions.length) return Response.json({ error: 'Sem questoes' }, { status: 404 });
    const qMap = Object.fromEntries(questions.map(q => [q.qid, q]));
    const attempts = await listAll(sr.entities.LogAttempt, { student_id: user.id, topic_id: topicId, level });

    const open = attempts.find(a => a.status === 'em_andamento');
    if (open) return Response.json({ attempt: sanitizeAttempt(open, qMap), resumed: true });

    const perfRecs = await listAll(sr.entities.LogSkillPerformance, { student_id: user.id, topic_id: topicId, level });
    const seenRecs = await listAll(sr.entities.LogSeenQuestion, { student_id: user.id, topic_id: topicId });
    const lastDone = attempts.filter(a => a.status === 'finalizada').sort((a, b) => (b.attempt_number || 0) - (a.attempt_number || 0))[0];
    const state = {
      perf: Object.fromEntries(perfRecs.map(p => [p.skill_id, p.recent || []])),
      seen: Object.fromEntries(seenRecs.map(s => [s.qid, s.times_shown || 0])),
      last: {
        qids: new Set((lastDone?.items || []).map(i => i.qid)),
        wrong: new Set((lastDone?.items || []).filter(i => !i.correct).map(i => i.qid)),
        wrongSkills: new Set((lastDone?.items || []).filter(i => !i.correct).map(i => i.skill_id)),
      },
    };

    const selected = selectQuestions({ questions, level, state, size: QUESTIONS_PER_ATTEMPT, rng: Math.random });
    const items = buildAttemptItems(selected, Math.random);
    const topic = await sr.entities.Topic.get(topicId).catch(() => null);
    const attempt = await sr.entities.LogAttempt.create({
      topic_id: topicId, subject_id: topic?.subject_id || null,
      student_id: user.id, level, status: 'em_andamento', origin: 'v2',
      attempt_number: attempts.length + 1, started_at: new Date().toISOString(),
      total: items.length, items, effects_applied: false,
    });

    // "vezes_apresentada" conta ja na apresentacao (mantem a rotacao mesmo se abandonar).
    const seenMap = Object.fromEntries(seenRecs.map(s => [s.qid, s]));
    const now = new Date().toISOString();
    const toCreate = [], toUpdate = [];
    items.forEach(i => {
      const s = seenMap[i.qid];
      if (s) toUpdate.push({ id: s.id, times_shown: (s.times_shown || 0) + 1, last_at: now });
      else toCreate.push({ topic_id: topicId, student_id: user.id, qid: i.qid, times_shown: 1, times_answered: 0, last_at: now });
    });
    if (toCreate.length) await sr.entities.LogSeenQuestion.bulkCreate(toCreate);
    if (toUpdate.length) await sr.entities.LogSeenQuestion.bulkUpdate(toUpdate);

    return Response.json({ attempt: sanitizeAttempt(attempt, qMap), resumed: false });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}