import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { skillState } from '../../shared/logEngine.ts';
import { listAll, abandonStale, ensureProgress, topicOf } from '../../shared/logData.ts';

// Estado da Trilha v2 de um conteudo para o aluno logado (sem gabarito).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const topicId = topicOf(await req.json().catch(() => ({})));
    const sr = base44.asServiceRole;
    await abandonStale(sr, user.id, topicId);
    const { prog, unlocked } = await ensureProgress(sr, user.id, topicId);
    const [attempts, perf, skills, qs] = await Promise.all([
      listAll(sr.entities.LogAttempt, { student_id: user.id, topic_id: topicId }),
      listAll(sr.entities.LogSkillPerformance, { student_id: user.id, topic_id: topicId }),
      listAll(sr.entities.LogSkill, { topic_id: topicId }),
      sr.entities.LogQuestion.aggregate({ query: { topic_id: topicId, active: true }, groupBy: 'level' }),
    ]);
    const qCount = Object.fromEntries((qs.rows || []).map(r => [r.level, r.count]));
    const perfMap = Object.fromEntries(perf.map(p => [p.skill_id, p]));

    const levels = [1, 2, 3].map(lv => {
      const list = attempts.filter(a => a.level === lv).sort((a, b) => (a.attempt_number || 0) - (b.attempt_number || 0));
      const done = list.filter(a => a.status === 'finalizada');
      const open = list.find(a => a.status === 'em_andamento');
      const p = prog.find(x => x.level === lv && x.unlocked);
      return {
        level: lv,
        name: skills.find(s => s.level === lv)?.level_name || null,
        unlocked: unlocked[lv],
        unlock_origin: lv === 1 ? 'v2' : p?.origin || null,
        passed: done.some(a => a.passed),
        question_count: qCount[lv] || 0,
        attempts: done.map(a => ({ id: a.id, number: a.attempt_number, date: a.finished_at, correct: a.correct_count, total: a.total, percent: a.percent, passed: a.passed })),
        in_progress: open ? { id: open.id, answered: open.items.filter(i => i.answer !== null && i.answer !== undefined).length, total: open.items.length } : null,
      };
    });

    const skillList = skills.sort((a, b) => a.level - b.level || a.order - b.order).map(s => {
      const r = perfMap[s.skill_id]?.recent || [];
      const hits = r.reduce((x, y) => x + y, 0);
      return { skill_id: s.skill_id, level: s.level, name: s.name, state: skillState(r), rate: r.length ? Math.round((hits * 100) / r.length) : null, answered: r.length };
    });

    return Response.json({ levels, skills: skillList, is_admin: user.role === 'admin' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}