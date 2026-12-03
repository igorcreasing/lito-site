import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listAll, getOwnAttempt } from '../../shared/logData.ts';
import { SHOW_RESOLUTION_AFTER_ATTEMPT, LOG_TOPIC_ID } from '../../shared/logConfig.ts';

// Resultado + revisao de uma tentativa FINALIZADA (so entao o gabarito e liberado).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const { attempt_id } = await req.json();
    const sr = base44.asServiceRole;
    const a = await getOwnAttempt(sr, attempt_id, user.id);
    if (a.status !== 'finalizada') return Response.json({ error: 'Tentativa ainda nao finalizada' }, { status: 409 });

    const [skills, prevList] = await Promise.all([
      listAll(sr.entities.LogSkill, { topic_id: a.topic_id || LOG_TOPIC_ID, level: a.level }),
      listAll(sr.entities.LogAttempt, { student_id: user.id, topic_id: a.topic_id || LOG_TOPIC_ID, level: a.level, status: 'finalizada', attempt_number: { $lt: a.attempt_number } }),
    ]);
    const skillMap = Object.fromEntries(skills.map(s => [s.skill_id, s]));
    const prev = prevList.sort((x, y) => y.attempt_number - x.attempt_number)[0];

    const wrongItems = a.items.filter(i => !i.correct);
    let wrongQuestions = [];
    if (SHOW_RESOLUTION_AFTER_ATTEMPT && wrongItems.length) {
      const qs = await listAll(sr.entities.LogQuestion, { qid: { $in: wrongItems.map(i => i.qid) } });
      const qMap = Object.fromEntries(qs.map(q => [q.qid, q]));
      wrongQuestions = wrongItems.map(i => {
        const q = qMap[i.qid];
        const L = ['A', 'B', 'C', 'D', 'E'];
        const correctPos = i.option_order.indexOf(q.correct);
        return {
          skill_id: i.skill_id, statement: q.statement, resolution: q.resolution,
          your_answer: i.answer === null || i.answer === undefined ? null : `${L[i.answer]}) ${q.options[i.option_order[i.answer]]}`,
          correct_answer: `${L[correctPos]}) ${q.options[q.correct]}`,
        };
      });
    }

    const weakSkills = (a.skill_results || []).filter(s => s.correct < s.total).map(s => ({
      skill_id: s.skill_id, name: skillMap[s.skill_id]?.name || s.skill_id, review_text: skillMap[s.skill_id]?.review_text || '', correct: s.correct, total: s.total,
    }));

    return Response.json({
      level: a.level, level_name: skills[0]?.level_name || null, attempt_number: a.attempt_number, correct: a.correct_count, total: a.total, percent: a.percent, passed: a.passed,
      previous_percent: prev ? prev.percent : null, weak_skills: weakSkills, wrong_questions: wrongQuestions, show_resolution: SHOW_RESOLUTION_AFTER_ATTEMPT,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}