// Acesso a dados das Trilhas v2 (service role, sempre escopado ao aluno e ao conteudo).
import { LOG_TOPIC_ID, ABANDON_AFTER_MS } from './logConfig.ts';

export async function listAll(entity, query) {
  const out = [];
  let cursor;
  for (let i = 0; i < 50; i++) {
    const page = await entity.filter(query, cursor ? { limit: 500, cursor } : { limit: 500 });
    out.push(...(page.items || []));
    if (!page.has_more) break;
    cursor = page.next_cursor;
  }
  return out;
}

export function topicOf(body) {
  const t = body?.topic_id;
  if (t === undefined || t === null || t === '') return LOG_TOPIC_ID;
  if (typeof t !== 'string' || t.length > 64) throw new Error('topic_id invalido');
  return t;
}

export async function loadQuestions(sr, topicId, level) {
  const q = level ? { topic_id: topicId, level, active: true } : { topic_id: topicId, active: true };
  return listAll(sr.entities.LogQuestion, q);
}

// Tentativas em andamento ha mais de 24h viram "abandonada".
export async function abandonStale(sr, studentId, topicId) {
  const open = await listAll(sr.entities.LogAttempt, { student_id: studentId, topic_id: topicId, status: 'em_andamento' });
  const now = Date.now();
  for (const a of open) {
    if (now - new Date(a.started_at).getTime() > ABANDON_AFTER_MS) {
      await sr.entities.LogAttempt.update(a.id, { status: 'abandonada' });
    }
  }
}

// Migracao preguicosa: quem ja tinha niveis liberados no sistema anterior mantem.
export async function ensureProgress(sr, studentId, topicId) {
  let prog = await listAll(sr.entities.LogLevelProgress, { student_id: studentId, topic_id: topicId });
  if (prog.length === 0) {
    const legacy = await listAll(sr.entities.TopicLevelProgress, { topic_id: topicId, created_by_id: studentId });
    const now = new Date().toISOString();
    const recs = [{ topic_id: topicId, student_id: studentId, level: 1, unlocked: true, unlocked_at: now, origin: 'v2' }];
    [2, 3].forEach(lv => {
      if (legacy.some(p => p.level === lv && p.unlocked)) recs.push({ topic_id: topicId, student_id: studentId, level: lv, unlocked: true, unlocked_at: now, origin: 'legado' });
    });
    await sr.entities.LogLevelProgress.bulkCreate(recs);
    prog = await listAll(sr.entities.LogLevelProgress, { student_id: studentId, topic_id: topicId });
  }
  const unlocked = { 1: true, 2: false, 3: false };
  prog.forEach(p => { if (p.unlocked) unlocked[p.level] = true; });
  return { prog, unlocked };
}

export async function unlockLevel(sr, studentId, topicId, level, attemptId, origin) {
  const existing = await listAll(sr.entities.LogLevelProgress, { student_id: studentId, topic_id: topicId, level });
  if (existing.some(p => p.unlocked)) return false; // nunca rebloqueia, nunca duplica
  const data = { topic_id: topicId, student_id: studentId, level, unlocked: true, unlocked_at: new Date().toISOString(), unlocked_by_attempt_id: attemptId || null, origin };
  if (existing[0]) await sr.entities.LogLevelProgress.update(existing[0].id, data);
  else await sr.entities.LogLevelProgress.create(data);
  return true;
}

// Correcao de um item confirmado (so revelada depois que a resposta foi travada).
export function feedbackOf(item, q) {
  return { correct: !!item.correct, correct_index: item.option_order.indexOf(q.correct), resolution: q.resolution || '' };
}

// Visao da tentativa enviada ao cliente: gabarito apenas das questoes ja confirmadas.
export function sanitizeAttempt(attempt, qMap) {
  return {
    id: attempt.id,
    level: attempt.level,
    attempt_number: attempt.attempt_number,
    status: attempt.status,
    questions: [...attempt.items].sort((a, b) => a.position - b.position).map(it => {
      const q = qMap[it.qid];
      return {
        position: it.position, statement: q.statement, options: it.option_order.map(l => q.options[l]),
        answer: it.answer ?? null, feedback: it.locked ? feedbackOf(it, q) : null,
      };
    }),
  };
}

export async function getOwnAttempt(sr, attemptId, studentId) {
  const a = await sr.entities.LogAttempt.get(attemptId);
  if (!a || a.student_id !== studentId) throw new Error('Tentativa nao encontrada');
  return a;
}

// Aplica respostas (posicao -> indice exibido 0..4 ou null). Respostas confirmadas nao mudam.
export function applyAnswers(items, answers) {
  const byPos = Object.fromEntries(items.map(i => [i.position, i]));
  for (const a of answers || []) {
    const it = byPos[a.position];
    if (!it) throw new Error('Questao nao pertence a tentativa');
    if (it.locked) continue;
    if (a.answer !== null && !(Number.isInteger(a.answer) && a.answer >= 0 && a.answer <= 4)) throw new Error('Resposta invalida');
    it.answer = a.answer;
    it.answered_at = new Date().toISOString();
  }
  return items;
}