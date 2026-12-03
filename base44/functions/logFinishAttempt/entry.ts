import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { gradeAttempt, pushRecent } from '../../shared/logEngine.ts';
import { listAll, loadQuestions, getOwnAttempt, applyAnswers, unlockLevel } from '../../shared/logData.ts';
import { LOG_TOPIC_ID } from '../../shared/logConfig.ts';

// Finaliza (idempotente): corrige no servidor, grava tentativa, desbloqueio, dominio e questoes vistas.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const { attempt_id, answers } = await req.json();
    if (!attempt_id) return Response.json({ error: 'Dados invalidos' }, { status: 400 });
    const sr = base44.asServiceRole;
    let attempt = await getOwnAttempt(sr, attempt_id, user.id);
    const topicId = attempt.topic_id || LOG_TOPIC_ID;

    if (attempt.status === 'abandonada') return Response.json({ error: 'Tentativa expirada' }, { status: 409 });
    if (attempt.status === 'finalizada' && attempt.effects_applied) {
      return Response.json({ ok: true, already: true, attempt_id: attempt.id });
    }

    if (attempt.status === 'em_andamento') {
      const questions = await loadQuestions(sr, topicId, attempt.level);
      const qMap = Object.fromEntries(questions.map(q => [q.qid, q]));
      const items = applyAnswers(attempt.items, answers || []);
      const g = gradeAttempt(items, qMap);
      // 1) Registro critico primeiro: tentativa corrigida (percentual so desta tentativa).
      attempt = await sr.entities.LogAttempt.update(attempt.id, {
        status: 'finalizada', finished_at: new Date().toISOString(), items: g.items,
        correct_count: g.correct, total: g.total, percent: g.percent, passed: g.passed,
        skill_results: g.skill_results, effects_applied: false,
      });
    }

    // 2) Efeitos derivados (reaplicaveis se uma execucao anterior parou no meio).
    if (attempt.passed && attempt.level < 3) await unlockLevel(sr, user.id, topicId, attempt.level + 1, attempt.id, 'v2');

    const now = new Date().toISOString();
    const perfRecs = await listAll(sr.entities.LogSkillPerformance, { student_id: user.id, topic_id: topicId });
    const perfMap = Object.fromEntries(perfRecs.map(p => [p.skill_id, p]));
    const perfUpd = {};
    attempt.items.forEach(i => {
      if (i.answer === null || i.answer === undefined) return; // em branco nao entra na janela de 8
      const cur = perfUpd[i.skill_id] || { recent: perfMap[i.skill_id]?.recent || [], total_answered: perfMap[i.skill_id]?.total_answered || 0, total_correct: perfMap[i.skill_id]?.total_correct || 0 };
      cur.recent = pushRecent(cur.recent, i.correct ? 1 : 0);
      cur.total_answered++; if (i.correct) cur.total_correct++;
      perfUpd[i.skill_id] = cur;
    });
    const pCreate = [], pUpdate = [];
    Object.entries(perfUpd).forEach(([sid, v]) => {
      const data = { ...v, updated_at: now };
      if (perfMap[sid]) pUpdate.push({ id: perfMap[sid].id, ...data });
      else pCreate.push({ topic_id: topicId, student_id: user.id, skill_id: sid, level: attempt.level, ...data });
    });
    if (pCreate.length) await sr.entities.LogSkillPerformance.bulkCreate(pCreate);
    if (pUpdate.length) await sr.entities.LogSkillPerformance.bulkUpdate(pUpdate);

    const seen = await listAll(sr.entities.LogSeenQuestion, { student_id: user.id, topic_id: topicId, qid: { $in: attempt.items.map(i => i.qid) } });
    const seenMap = Object.fromEntries(seen.map(s => [s.qid, s]));
    const sUpdate = attempt.items.filter(i => seenMap[i.qid]).map(i => {
      const blank = i.answer === null || i.answer === undefined;
      return { id: seenMap[i.qid].id, times_answered: (seenMap[i.qid].times_answered || 0) + (blank ? 0 : 1), last_at: now, last_result: blank ? 'em_branco' : i.correct ? 'acerto' : 'erro' };
    });
    if (sUpdate.length) await sr.entities.LogSeenQuestion.bulkUpdate(sUpdate);

    // Alimenta o Desempenho (historico de respostas do aluno), uma vez por tentativa.
    const already = await base44.entities.QuestionAttempt.filter({ session_id: attempt.id }, { limit: 1 });
    if (!(already.items || already).length) {
      const today = now.slice(0, 10);
      if (!attempt.subject_id) attempt.subject_id = (await sr.entities.Topic.get(topicId).catch(() => null))?.subject_id;
      await base44.entities.QuestionAttempt.bulkCreate(attempt.items.map(i => ({
        question_id: i.qid, session_id: attempt.id, subject_id: attempt.subject_id || null, topic_id: topicId, level: attempt.level,
        selected_index: i.answer ?? null, correct: !!i.correct, attempt_date: today,
        times_wrong: i.correct ? 0 : 1, reviewed: false,
      })));
    }

    await sr.entities.LogAttempt.update(attempt.id, { effects_applied: true });
    console.log('evento: tentativa_finalizada', attempt.id);
    return Response.json({ ok: true, attempt_id: attempt.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}