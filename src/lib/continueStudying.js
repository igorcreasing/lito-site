import { base44 } from '@/api/base44Client';
import { LOG_TOPIC_ID, LEVEL_NAMES } from '@/lib/logV2';

const GENERIC_LEVELS = { 1: 'Fundamentos', 2: 'Aplicação e Propriedades', 3: 'Avançado e Interpretação' };
const items = (r) => r?.items || r || [];

// Descobre, a partir dos dados reais, qual trilha/nível o aluno deve continuar.
export async function getContinueStudying(user, subjects, topics) {
  const E = base44.entities;
  const [logLast, legacyLast] = await Promise.all([
    E.LogAttempt.filter({ student_id: user.id }, { sort: '-started_at', limit: 1 }).then(items),
    E.TopicLevelProgress.filter({ created_by_id: user.id, attempts_count: { $gt: 0 } }, { sort: '-last_attempt_date', limit: 1 }).then(items),
  ]);
  const logDate = logLast[0]?.started_at?.slice(0, 10) || '';
  const legDate = legacyLast[0]?.last_attempt_date || '';
  const topicById = Object.fromEntries(topics.map(t => [t.id, t]));
  const subjectById = Object.fromEntries(subjects.map(s => [s.id, s]));

  if (logLast[0] && logDate >= legDate) {
    const topicId = logLast[0].topic_id || LOG_TOPIC_ID;
    const unlocked = items(await E.LogLevelProgress.filter({ student_id: user.id, topic_id: topicId, unlocked: true }, { limit: 5 }));
    const level = Math.max(1, ...unlocked.map(u => u.level));
    const [best, skill] = await Promise.all([
      E.LogAttempt.filter({ student_id: user.id, topic_id: topicId, level, status: 'finalizada' }, { sort: '-percent', limit: 1 }).then(r => items(r)[0]),
      E.LogSkill.filter({ topic_id: topicId, level }, { limit: 1 }).then(r => items(r)[0]),
    ]);
    const topic = topicById[topicId];
    return build({ topic, subject: subjectById[topic?.subject_id], level, levelName: skill?.level_name || (topicId === LOG_TOPIC_ID ? LEVEL_NAMES[level] : GENERIC_LEVELS[level]), bestPct: best ? Math.round(best.percent) : null, inProgress: logLast[0].status === 'em_andamento', mastered: level === 3 && best?.passed });
  }
  if (legacyLast[0]) {
    const topicId = legacyLast[0].topic_id;
    const rows = items(await E.TopicLevelProgress.filter({ created_by_id: user.id, topic_id: topicId }, { limit: 5 }));
    const open = rows.filter(r => r.level === 1 || r.unlocked).sort((a, b) => a.level - b.level);
    const cur = open.find(r => !r.completed) || open[open.length - 1] || legacyLast[0];
    const topic = topicById[topicId];
    return build({ topic, subject: subjectById[topic?.subject_id], level: cur.level, levelName: GENERIC_LEVELS[cur.level], bestPct: cur.attempts_count ? Math.round((cur.best_accuracy || 0) * 100) : null, mastered: cur.level === 3 && cur.completed });
  }
  return null;
}

function build(d) {
  if (!d.topic || !d.subject) return null;
  return { ...d, to: `/trilhas/${d.subject.id}/${d.topic.id}` };
}