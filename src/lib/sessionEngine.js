// Adaptive learning engine: randomized question selection per attempt,
// skill tracking and reinforcement of weak skills (with different questions),
// and attempt history. Pure functions, no side effects.

export const SESSION_SIZE = 10;

export const SKILL_LABELS = {
  // Nível 1 — Fundamentos
  conceito_logaritmo: 'Conceito de logaritmo',
  relacao_potenciacao: 'Relação logaritmo × potenciação',
  calculo_simples: 'Cálculo de logaritmos',
  identificacao_base_logaritmando: 'Base, logaritmando e resultado',
  propriedades_basicas: 'Propriedades básicas',
  interpretacao_expressoes: 'Interpretação de expressões',
  // Nível 2 — Aplicação e Propriedades
  propriedades: 'Propriedades dos logaritmos',
  produto_quociente: 'Produto e quociente',
  potencia_log: 'Potência no logaritmo',
  mudanca_base: 'Mudança de base',
  equacoes_simples: 'Equações logarítmicas simples',
  contextualizados: 'Problemas contextualizados',
  // Nível 3 — Avançado e Interpretação
  equacoes_complexas: 'Equações logarítmicas complexas',
  inequacoes: 'Inequações logarítmicas',
  combinacao_propriedades: 'Combinação de propriedades',
  graficos_funcoes: 'Gráficos e funções',
  multi_etapas: 'Múltiplas etapas',
};

export function skillsInBank(bank) {
  return [...new Set(bank.map(q => q.skill).filter(Boolean))];
}

// Per-skill accuracy from a set of attempts joined with questions by id.
export function skillPerformance({ attempts, questions }) {
  const qMap = Object.fromEntries(questions.map(q => [q.id, q]));
  const perf = {};
  attempts.forEach(a => {
    const q = qMap[a.question_id];
    if (!q || !q.skill) return;
    if (!perf[q.skill]) perf[q.skill] = { correct: 0, total: 0 };
    perf[q.skill].total++;
    if (a.correct) perf[q.skill].correct++;
  });
  Object.keys(perf).forEach(s => {
    perf[s].accuracy = perf[s].total > 0 ? perf[s].correct / perf[s].total : 0;
  });
  return perf;
}

// Group attempts by session_id into per-attempt summaries (most recent first).
export function attemptHistory({ attempts, questions }) {
  const qMap = Object.fromEntries(questions.map(q => [q.id, q]));
  const bySession = {};
  attempts.forEach(a => {
    if (!qMap[a.question_id]) return;
    if (!bySession[a.session_id]) bySession[a.session_id] = { sessionId: a.session_id, correct: 0, total: 0, date: a.created_date };
    bySession[a.session_id].total++;
    if (a.correct) bySession[a.session_id].correct++;
  });
  const list = Object.values(bySession).map(s => ({
    ...s,
    accuracy: s.total ? s.correct / s.total : 0,
  }));
  list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return list;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickN(arr, n) {
  return shuffle(arr).slice(0, Math.max(0, n));
}

// Select a randomized set of questions for a new attempt.
// - Avoids questions shown in the immediately previous attempt.
// - Biases toward skills the student got wrong in the last attempt (reinforcement),
//   but still includes mastered/other skills for retention.
export function selectSessionQuestions({ bank, allAttempts, questions, size = SESSION_SIZE }) {
  const skills = skillsInBank(bank);
  if (skills.length === 0 || bank.length === 0) return shuffle(bank).slice(0, size);
  const bySkill = {};
  bank.forEach(q => { (bySkill[q.skill] = bySkill[q.skill] || []).push(q); });

  const history = attemptHistory({ attempts: allAttempts, questions });
  const recentQids = new Set();
  if (history.length > 0) {
    const lastSid = history[0].sessionId;
    allAttempts.filter(a => a.session_id === lastSid).forEach(a => recentQids.add(a.question_id));
  }

  // Identify weak skills from the last attempt only.
  let weakSkills = [];
  if (history.length > 0) {
    const lastSid = history[0].sessionId;
    const lastAttempts = allAttempts.filter(a => a.session_id === lastSid);
    const perf = skillPerformance({ attempts: lastAttempts, questions });
    Object.entries(perf).forEach(([s, p]) => {
      if (p.total >= 1 && p.accuracy < 0.6) weakSkills.push(s);
    });
  }
  weakSkills = weakSkills.filter(s => bySkill[s] && bySkill[s].length > 0);

  const total = Math.min(size, bank.length);
  const selected = [];

  const freshOf = (skill) => {
    const cands = bySkill[skill].filter(q => !recentQids.has(q.id));
    return cands.length > 0 ? cands : bySkill[skill];
  };

  if (weakSkills.length > 0) {
    // ~60% from weak skills (reinforcement), ~40% from the rest (retention + coverage).
    const weakTarget = Math.max(weakSkills.length, Math.round(total * 0.6));
    let remaining = total;
    const perWeak = Math.max(1, Math.floor(weakTarget / weakSkills.length));
    weakSkills.forEach(s => {
      const n = Math.min(perWeak, freshOf(s).length, remaining);
      selected.push(...pickN(freshOf(s), n));
      remaining -= n;
    });
    const others = shuffle(skills.filter(s => !weakSkills.includes(s)));
    others.forEach(s => {
      if (remaining <= 0) return;
      const pool = bySkill[s].filter(q => !selected.includes(q));
      const n = Math.min(Math.max(1, Math.ceil(remaining / (others.length || 1))), pool.length, remaining);
      selected.push(...pickN(pool, n));
      remaining -= n;
    });
    if (remaining > 0) {
      const rest = bank.filter(q => !selected.includes(q));
      selected.push(...pickN(rest, remaining));
    }
  } else {
    // Balanced across all skills of the level.
    const perSkill = Math.floor(total / skills.length);
    let rem = total;
    skills.forEach(s => {
      const n = Math.min(perSkill, bySkill[s].length, rem);
      selected.push(...pickN(bySkill[s], n));
      rem -= n;
    });
    let i = 0;
    while (rem > 0 && i < skills.length * 4) {
      const s = skills[i % skills.length];
      const cands = bySkill[s].filter(q => !selected.includes(q));
      if (cands.length > 0) { selected.push(pickN(cands, 1)[0]); rem--; }
      i++;
    }
  }

  const uniq = [...new Map(selected.map(q => [q.id, q])).values()];
  return shuffle(uniq).slice(0, total);
}

// Test helper: unlock all 3 levels for the current user on a topic
// (creates/updates TopicLevelProgress records owned by the logged-in user).
export async function unlockAllLevels(client, topicId) {
  const res = await client.entities.TopicLevelProgress.filter({ topic_id: topicId });
  const list = res.items || res;
  const byLevel = {};
  list.forEach(p => { byLevel[p.level] = p; });
  for (const lv of [2, 3]) {
    if (byLevel[lv]?.id) {
      if (!byLevel[lv].unlocked) await client.entities.TopicLevelProgress.update(byLevel[lv].id, { unlocked: true });
    } else {
      await client.entities.TopicLevelProgress.create({
        topic_id: topicId, level: lv, unlocked: true,
        best_accuracy: 0, best_correct: 0, best_total: 0, attempts_count: 0, completed: false,
      });
    }
  }
}