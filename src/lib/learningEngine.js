// Shared "learning engine" — derives real signals from the user's QuestionAttempts.
// No RNG, no fabricated data. Consumes raw records and returns computed structures.

export const ERROR_REASON_OPTIONS = [
  { id: 'nao_conhecia', label: 'Não conhecia o conteúdo', emoji: '❓' },
  { id: 'nao_apliquei', label: 'Conhecia, mas não soube aplicar', emoji: '🤔' },
  { id: 'interpretei_errado', label: 'Interpretei o enunciado errado', emoji: '🔍' },
  { id: 'errei_calculo', label: 'Errei o cálculo', emoji: '➗' },
  { id: 'rapido_demais', label: 'Fui rápido demais', emoji: '⚡' },
  { id: 'chutei', label: 'Chutei', emoji: '🎲' },
  { id: 'incerteza', label: 'Não tenho certeza', emoji: '🤷' },
];

export function errorReasonLabel(id) {
  return ERROR_REASON_OPTIONS.find(r => r.id === id)?.label || id || 'Sem motivo';
}
export function errorReasonEmoji(id) {
  return ERROR_REASON_OPTIONS.find(r => r.id === id)?.emoji || '🤷';
}

// Map of question_id -> topic_id (for older attempts that lack topic_id)
export function buildQuestionIndex(questions) {
  const qToTopic = {};
  const qToSubject = {};
  const qById = {};
  questions.forEach(q => {
    qById[q.id] = q;
    if (q.topic_id) qToTopic[q.id] = q.topic_id;
    if (q.subject_id) qToSubject[q.id] = q.subject_id;
  });
  return { qToTopic, qToSubject, qById };
}

// Automatic status, based ONLY on accumulated performance.
// "revisao" is never automatic — it is a manual flag (see resolveStatus).
export function computeAutoStatus({ total, correct }) {
  if (!total || total === 0) return 'nao_iniciado';
  const acc = correct / total;
  if (acc >= 0.9) return 'dominio';
  if (acc >= 0.75) return 'consistente';
  return 'em_aprendizado';
}

// Resolve the final visual status: a manual review flag takes priority over
// the automatic performance status.
export function resolveStatus(stat, manualReview) {
  if (manualReview) return 'revisao';
  return stat?.status || 'nao_iniciado';
}

// Per-topic aggregated stats (accumulated across ALL attempts/history).
export function buildTopicStats({ questions, attempts }) {
  const { qToTopic, qById } = buildQuestionIndex(questions);
  const byTopic = {};
  attempts.forEach(a => {
    const tid = qToTopic[a.question_id] || a.topic_id;
    if (!tid) return;
    if (!byTopic[tid]) byTopic[tid] = {
      total: 0, correct: 0, recent: [], reasons: {}, lastDate: null,
      attemptedIds: new Set(), wrongIds: new Set(),
      bySkill: {}, byDiff: {}, sessionIds: new Set(),
    };
    const s = byTopic[tid];
    const q = qById[a.question_id];
    const skill = q?.skill || 'geral';
    const diff = q?.difficulty || 'medio';
    s.total++;
    if (a.correct) s.correct++;
    else {
      s.wrongIds.add(a.question_id);
      if (a.error_reason) s.reasons[a.error_reason] = (s.reasons[a.error_reason] || 0) + 1;
    }
    if (!s.bySkill[skill]) s.bySkill[skill] = { total: 0, correct: 0 };
    s.bySkill[skill].total++;
    if (a.correct) s.bySkill[skill].correct++;
    if (!s.byDiff[diff]) s.byDiff[diff] = { total: 0, correct: 0 };
    s.byDiff[diff].total++;
    if (a.correct) s.byDiff[diff].correct++;
    s.recent.push(a.correct ? 1 : 0);
    s.attemptedIds.add(a.question_id);
    if (a.session_id) s.sessionIds.add(a.session_id);
    if (a.attempt_date && (!s.lastDate || a.attempt_date > s.lastDate)) s.lastDate = a.attempt_date;
  });
  const result = {};
  Object.keys(byTopic).forEach(tid => {
    const s = byTopic[tid];
    const recent = s.recent.slice(-5);
    s.recentAcc = recent.length > 0 ? recent.reduce((a, b) => a + b, 0) / recent.length : 1;
    s.accuracy = s.total > 0 ? s.correct / s.total : 0;
    s.status = computeAutoStatus({ total: s.total, correct: s.correct });
    s.totalQuestions = questions.filter(q => q.topic_id === tid).length;
    s.attemptsCount = s.sessionIds.size || (s.total > 0 ? 1 : 0);
    s.attemptedIds = Array.from(s.attemptedIds);
    s.wrongIds = Array.from(s.wrongIds);
    delete s.sessionIds;
    result[tid] = s;
  });
  return result;
}

// Build a report for a SINGLE attempt/session (the just-finished one).
// `attempts` here are only the attempts of that session.
export function buildAttemptReport({ attempts, questions }) {
  const qById = {};
  questions.forEach(q => { qById[q.id] = q; });

  const total = attempts.length;
  const correct = attempts.filter(a => a.correct).length;
  const wrong = total - correct;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const avgTime = total > 0 ? Math.round(attempts.reduce((s, a) => s + (a.time_spent || 0), 0) / total) : 0;
  const wrongAttempts = attempts.filter(a => !a.correct);

  const bySkill = {};
  const byDiff = {};
  const reasons = {};
  attempts.forEach(a => {
    const q = qById[a.question_id];
    const skill = q?.skill || 'geral';
    const diff = q?.difficulty || 'medio';
    if (!bySkill[skill]) bySkill[skill] = { total: 0, correct: 0 };
    bySkill[skill].total++; if (a.correct) bySkill[skill].correct++;
    if (!byDiff[diff]) byDiff[diff] = { total: 0, correct: 0 };
    byDiff[diff].total++; if (a.correct) byDiff[diff].correct++;
    if (!a.correct && a.error_reason) reasons[a.error_reason] = (reasons[a.error_reason] || 0) + 1;
  });

  const insights = [];
  if (avgTime > 0 && avgTime < 25) insights.push({ icon: 'clock', color: 'orange', text: `Você respondeu rápido demais (média de ${avgTime}s por questão). Reserve mais tempo para interpretar o enunciado.` });
  if (avgTime > 0 && avgTime > 120) insights.push({ icon: 'clock', color: 'blue', text: `Você gastou bastante tempo por questão (média ${avgTime}s). Com a prática, sua velocidade vai aumentar naturalmente.` });

  Object.entries(bySkill).forEach(([skill, d]) => {
    if (d.total >= 2) {
      const acc = d.correct / d.total;
      if (acc >= 0.75) insights.push({ icon: 'check', color: 'green', text: `Você domina bem questões de ${skill} (${Math.round(acc * 100)}% de acerto).` });
      if (acc < 0.5) insights.push({ icon: 'alert', color: 'orange', text: `Você tem mais dificuldade em ${skill} (${Math.round(acc * 100)}% de acerto). Vale revisar este tipo de raciocínio.` });
    }
  });

  if (byDiff['dificil'] && byDiff['dificil'].total >= 2 && byDiff['dificil'].correct / byDiff['dificil'].total < 0.4) {
    insights.push({ icon: 'trending', color: 'red', text: 'Nas questões avançadas seu aproveitamento caiu. A revisão de conceitos e prática guiada ajudam a destravar.' });
  }
  if (byDiff['facil'] && byDiff['facil'].total > 0 && byDiff['facil'].correct / byDiff['facil'].total < 0.6) {
    insights.push({ icon: 'alert', color: 'orange', text: 'Atenção às questões básicas — revise a teoria antes de progredir para questões avançadas.' });
  }

  const reasonEntries = Object.entries(reasons).sort((a, b) => b[1] - a[1]);
  if (reasonEntries.length > 0 && wrong > 0) {
    const [topReason, count] = reasonEntries[0];
    insights.push({ icon: 'alert', color: 'orange', text: `Seu erro mais frequente nesta tentativa foi "${errorReasonLabel(topReason)}" (${count} de ${wrong} erros).` });
  }

  if (insights.length === 0) insights.push({ icon: 'sparkles', color: 'primary', text: 'Continue praticando para que possamos identificar padrões no seu aprendizado e gerar insights personalizados.' });

  return { total, correct, wrong, accuracy, avgTime, wrongAttempts, bySkill, byDiff, reasons, insights };
}

// Aggregate error pattern across all wrong attempts (returns sorted list).
export function buildErrorProfile({ attempts }) {
  const counts = {};
  let totalWrong = 0;
  attempts.forEach(a => { if (a.correct === false && a.error_reason) { counts[a.error_reason] = (counts[a.error_reason] || 0) + 1; totalWrong++; } });
  const items = ERROR_REASON_OPTIONS.map(r => ({
    id: r.id, label: r.label, emoji: r.emoji,
    count: counts[r.id] || 0,
    pct: totalWrong > 0 ? Math.round((counts[r.id] || 0) / totalWrong * 100) : 0,
  })).filter(r => r.count > 0).sort((a, b) => b.count - a.count);
  return { items, totalWrong };
}

// Determine "reviews due": topics attempted > thresholdDays ago with accuracy below floor.
export function computeReviewsDue({ topics, attempts, questions, todayStr, days = 3, accuracyFloor = 0.6 }) {
  const stats = buildTopicStats({ questions, attempts });
  const due = [];
  topics.forEach(t => {
    const s = stats[t.id];
    if (!s || s.total === 0) return;
    const daysSince = s.lastDate ? Math.floor((new Date(todayStr) - new Date(s.lastDate + 'T00:00:00')) / 86400000) : null;
    const isStale = daysSince === null || daysSince >= days;
    if (!isStale) return;
    if (s.accuracy < accuracyFloor) {
      due.push({ topic: t, stat: s, daysSince: daysSince ?? Infinity });
    }
  });
  due.sort((a, b) => a.daysSince - b.daysSince || a.stat.accuracy - b.stat.accuracy);
  return due;
}

// Determine recommended session items: review/continue/application chain.
export function buildRecommendedSession({ topics, attempts, questions, subjects, profile, minutesAvailable = 25 }) {
  const stats = buildTopicStats({ questions, attempts });
  const items = [];
  let minutos = 0;

  const subjectById = {};
  subjects.forEach(s => { subjectById[s.id] = s; });

  const attemptedTopicsWithStats = topics
    .filter(t => stats[t.id] && stats[t.id].total > 0)
    .sort((a, b) => stats[a.id].accuracy - stats[b.id].accuracy);

  const worstTopic = attemptedTopicsWithStats[0];
  if (worstTopic && stats[worstTopic.id].accuracy < 0.7) {
    const sub = subjectById[worstTopic.subject_id];
    const t = Math.min(7, Math.max(5, Math.round(stats[worstTopic.id].total * 0.6 * 1.2)));
    items.push({
      kind: 'revisao',
      icon: '🔄',
      label: `Revisar ${worstTopic.title}`,
      minutes: t,
      to: sub ? `/trilhas/${sub.id}/${worstTopic.id}/questoes` : '/aprender',
      color: '#FF4B4B',
      detail: `${Math.round(stats[worstTopic.id].accuracy * 100)}% de acerto`,
    });
    minutos += t;
  }

  const subByOrder = [...subjects].sort((a, b) => (a.order || 0) - (b.order || 0));
  let nextContinueTopic = null;
  let nextContinueSubject = null;
  for (const s of subByOrder) {
    const subTopics = topics
      .filter(t => t.subject_id === s.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const firstNotStarted = subTopics.find(t => !stats[t.id] || stats[t.id].total === 0) || subTopics.find(t => stats[t.id] && stats[t.id].status === 'em_aprendizado');
    if (firstNotStarted) { nextContinueTopic = firstNotStarted; nextContinueSubject = s; break; }
  }
  if (nextContinueTopic) {
    const t = Math.min(15, Math.max(10, Math.max(5, (profile?.weekly_hours || 5) * 2)));
    items.push({
      kind: 'continuar',
      icon: '📚',
      label: `Continuar ${nextContinueTopic.title}`,
      minutes: t,
      to: nextContinueSubject ? `/trilhas/${nextContinueSubject.id}/${nextContinueTopic.id}` : '/trilhas',
      color: '#1CB0F6',
      detail: nextContinueSubject?.name || '',
    });
    minutos += t;
  }

  const t3 = Math.min(8, 6);
  items.push({
    kind: 'aplicacao',
    icon: '🎯',
    label: '5 questões de aplicação',
    minutes: t3,
    to: '/aprender',
    color: '#58CC02',
    detail: 'Treino rápido',
  });
  minutos += t3;

  return { items, totalMinutes: minutos };
}

// ============================================================================
// Level progression system — 3 levels per content, unlock at 75%, persisted.
// ============================================================================

export const LEVELS = [1, 2, 3];
export const PASS_THRESHOLD = 0.75;

// Load the user's persisted per-level progress for a topic.
// Returns { [level]: progressRecord }. Level 1 is always treated as unlocked.
export async function getLevelProgress(client, topicId) {
  const res = await client.entities.TopicLevelProgress.filter({ topic_id: topicId });
  const list = res.items || res;
  const map = {};
  list.forEach(p => { map[p.level] = p; });
  if (!map[1]) map[1] = { level: 1, unlocked: true, best_accuracy: 0, attempts_count: 0, completed: false };
  else map[1] = { ...map[1], unlocked: true };
  return map;
}

// Apply the result of a finished attempt to the persistent level progress.
// `accuracy` is a 0..1 fraction. Unlocks the next level when accuracy >= 75%.
export async function persistLevelResult(client, { topicId, level, accuracy, correct, total, sessionId }) {
  const res = await client.entities.TopicLevelProgress.filter({ topic_id: topicId });
  const list = res.items || res;
  const byLevel = {};
  list.forEach(p => { byLevel[p.level] = p; });

  const today = new Date().toISOString().split('T')[0];
  const passed = accuracy >= PASS_THRESHOLD;
  const prev = byLevel[level];
  const prevBest = prev?.best_accuracy || 0;
  const isBest = accuracy > prevBest;

  const curUpdate = {
    unlocked: level === 1 ? true : (prev?.unlocked ?? false),
    best_accuracy: Math.max(prevBest, accuracy),
    best_correct: isBest ? correct : (prev?.best_correct || 0),
    best_total: isBest ? total : (prev?.best_total || 0),
    attempts_count: (prev?.attempts_count || 0) + 1,
    completed: (prev?.completed || false) || passed,
    last_session_id: sessionId,
    last_attempt_date: today,
  };

  if (prev?.id) {
    await client.entities.TopicLevelProgress.update(prev.id, curUpdate);
  } else {
    byLevel[level] = await client.entities.TopicLevelProgress.create({ topic_id: topicId, level, ...curUpdate });
  }

  let unlockedNext = false;
  if (passed && level < 3) {
    const nextLevel = level + 1;
    const next = byLevel[nextLevel];
    if (next?.id) {
      if (!next.unlocked) await client.entities.TopicLevelProgress.update(next.id, { unlocked: true });
    } else {
      await client.entities.TopicLevelProgress.create({
        topic_id: topicId, level: nextLevel, unlocked: true,
        best_accuracy: 0, best_correct: 0, best_total: 0, attempts_count: 0, completed: false,
      });
    }
    unlockedNext = true;
  }

  return { passed, unlockedNext, accuracy };
}