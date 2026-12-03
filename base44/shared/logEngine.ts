// Motor puro da Trilha Logaritmos v2. Sem dependencias de plataforma (testavel).
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];

// ---------- Aleatoriedade injetavel ----------
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Regras ----------
export const isPassed = (correct, total) => total > 0 && correct * 4 >= total * 3;
export const percentOf = (correct, total) => (total > 0 ? Math.floor((correct * 100) / total) : 0);

// Estado da habilidade a partir das ultimas 8 respostas (1/0).
export function skillState(recent) {
  const r = (recent || []).slice(-8);
  const n = r.length;
  if (n === 0) return 'nao_avaliada';
  if (n < 3) return 'em_progresso';
  const hits = r.reduce((s, x) => s + x, 0);
  if (hits * 4 >= n * 3) return 'dominada';
  if (hits * 10 < n * 6) return 'precisa_revisao';
  return 'em_progresso';
}

export function pushRecent(recent, value) {
  return [...(recent || []), value].slice(-8);
}

// ---------- Validador do banco ----------
export function validateBank(bank) {
  const errors = [];
  const skillLevel = {};
  (bank.niveis || []).forEach(n => (n.habilidades || []).forEach(h => { skillLevel[h.id] = n.nivel; }));
  const qs = bank.questoes || [];
  const ids = new Set();
  qs.forEach(q => {
    if (ids.has(q.id)) errors.push(`${q.id}: id duplicado`);
    ids.add(q.id);
    const alts = q.alternativas || {};
    const vals = LETTERS.map(l => alts[l]).filter(v => typeof v === 'string' && v.trim() !== '');
    if (vals.length !== 5 || new Set(vals).size !== 5) errors.push(`${q.id}: precisa de 5 alternativas distintas`);
    if (!LETTERS.includes(q.correta) || !alts[q.correta]) errors.push(`${q.id}: correta invalida`);
    if (!(q.habilidade_id in skillLevel)) errors.push(`${q.id}: habilidade inexistente`);
    else if (skillLevel[q.habilidade_id] !== q.nivel) errors.push(`${q.id}: habilidade de outro nivel`);
    if (!q.resolucao || !String(q.resolucao).trim()) errors.push(`${q.id}: sem resolucao`);
  });
  const levels = [...new Set(Object.values(skillLevel))];
  levels.forEach(lv => {
    const L = qs.filter(q => q.nivel === lv);
    if (L.length < 30) errors.push(`Nivel ${lv}: menos de 30 questoes (${L.length})`);
    Object.entries(skillLevel).filter(([, l]) => l === lv).forEach(([sid]) => {
      const c = L.filter(q => q.habilidade_id === sid).length;
      if (c < 3) errors.push(`${sid}: menos de 3 questoes (${c})`);
    });
    const ideal = L.length / 5;
    LETTERS.forEach(letter => {
      const c = L.filter(q => q.correta === letter).length;
      if (Math.abs(c - ideal) > ideal * 0.1 + 1e-9) errors.push(`Nivel ${lv}: letra ${letter} com ${c} corretas (ideal ${ideal})`);
    });
  });
  return { ok: errors.length === 0, errors };
}

// ---------- Selecao ----------
const MIN_SKILLS = { 1: 4, 2: 4, 3: 5 };

function checkComposition(picked, level, weak, mastered, size) {
  const skills = new Set(picked.map(q => q.skill_id));
  if (skills.size < Math.min(MIN_SKILLS[level] || 4, size)) return false;
  if (weak.length && picked.filter(q => weak.includes(q.skill_id)).length < Math.ceil(size / 2)) return false;
  if (mastered.length && picked.filter(q => mastered.includes(q.skill_id)).length < 2) return false;
  if (level === 2 && !picked.some(q => (q.difficulty || 0) >= 3)) return false;
  if (level === 3) {
    if (picked.filter(q => (q.difficulty || 0) >= 4).length < 2) return false;
    if (picked.filter(q => q.type === 'contextualizada' || q.type === 'vestibular').length < 2) return false;
  }
  return true;
}

function weightedPick(candidates, weight, rng) {
  const total = candidates.reduce((s, c) => s + weight[c], 0);
  let r = rng() * total;
  for (const c of candidates) { r -= weight[c]; if (r <= 0) return c; }
  return candidates[candidates.length - 1];
}

/**
 * state: { perf: {skill_id: recent[]}, seen: {qid: times_shown}, last: {qids:Set, wrong:Set, wrongSkills:Set} }
 */
export function selectQuestions({ questions, level, state, size = 10, rng }) {
  const pool = questions.filter(q => q.level === level && q.active !== false);
  const bySkill = {};
  pool.forEach(q => { (bySkill[q.skill_id] = bySkill[q.skill_id] || []).push(q); });
  const skills = Object.keys(bySkill);
  const perf = state?.perf || {};
  const seen = state?.seen || {};
  const last = state?.last || { qids: new Set(), wrong: new Set(), wrongSkills: new Set() };

  const weight = {};
  const st = {};
  skills.forEach(h => {
    const r = (perf[h] || []).slice(-8);
    const errRate = r.length ? 1 - r.reduce((s, x) => s + x, 0) / r.length : 0.3;
    weight[h] = 1 + 3 * errRate + (last.wrongSkills.has(h) ? 2 : 0);
    st[h] = skillState(r);
  });
  const weak = skills.filter(h => st[h] === 'precisa_revisao' || last.wrongSkills.has(h));
  const mastered = skills.filter(h => st[h] === 'dominada' && !weak.includes(h));
  const cap = h => (weak.length === 1 && weak[0] === h ? 4 : 3);

  const buildOnce = () => {
    const count = {};
    const picked = [];
    const used = new Set();
    const take = (h) => {
      const avail = bySkill[h].filter(q => !used.has(q.qid));
      if (!avail.length) return false;
      const scored = avail.map(q => ({
        q,
        p: (seen[q.qid] || 0) + (last.qids.has(q.qid) ? 4 : 0) + (last.wrong.has(q.qid) ? 3 : 0) + rng() * 1.5,
      })).sort((a, b) => a.p - b.p);
      const q = scored[0].q;
      used.add(q.qid); picked.push(q); count[h] = (count[h] || 0) + 1;
      return true;
    };
    const fill = (group, n) => {
      let guard = 0;
      while (n > 0 && picked.length < size && guard++ < 100) {
        const cands = group.filter(h => (count[h] || 0) < cap(h) && bySkill[h].some(q => !used.has(q.qid)));
        if (!cands.length) break;
        if (take(weightedPick(cands, weight, rng))) n--;
      }
    };
    if (weak.length) fill(weak, Math.ceil(size / 2));
    if (mastered.length) fill(mastered, 2);
    // garante diversidade minima de habilidades
    const minS = MIN_SKILLS[level] || 4;
    const unused = shuffle(skills.filter(h => !count[h]), rng);
    while (new Set(Object.keys(count)).size < minS && unused.length && picked.length < size) take(unused.pop());
    fill(skills, size - picked.length);
    return picked;
  };

  let best = null;
  for (let i = 0; i < 300; i++) {
    const picked = buildOnce();
    if (picked.length === Math.min(size, pool.length) && checkComposition(picked, level, weak, mastered, size)) { best = picked; break; }
    if (!best || picked.length > best.length) best = picked;
  }
  return shuffle(best, rng);
}

// Posicoes da correta balanceadas (2 por letra em 10), sem 3 iguais seguidas.
export function balancedPositions(n, rng) {
  const base = Array.from({ length: n }, (_, i) => i % 5);
  for (let t = 0; t < 200; t++) {
    const p = shuffle(base, rng);
    let ok = true;
    for (let i = 2; i < p.length; i++) if (p[i] === p[i - 1] && p[i] === p[i - 2]) { ok = false; break; }
    if (ok) return p;
  }
  return shuffle(base, rng);
}

// option_order[displayIndex] = letra original exibida naquela posicao.
export function buildOptionOrder(correctLetter, targetPos, rng) {
  const others = shuffle(LETTERS.filter(l => l !== correctLetter), rng);
  const order = [];
  for (let i = 0; i < 5; i++) order.push(i === targetPos ? correctLetter : others.shift());
  return order;
}

export function isAnswerCorrect(item, correctLetter) {
  return item.answer !== null && item.answer !== undefined && item.option_order[item.answer] === correctLetter;
}

// Monta os itens persistidos da tentativa.
export function buildAttemptItems(selected, rng) {
  const pos = balancedPositions(selected.length, rng);
  return selected.map((q, i) => ({
    qid: q.qid, skill_id: q.skill_id, position: i,
    option_order: buildOptionOrder(q.correct, pos[i], rng),
    answer: null,
  }));
}

// Correcao: devolve itens corrigidos + resultados por habilidade (pior -> melhor).
export function gradeAttempt(items, qMap) {
  const graded = items.map(it => ({ ...it, correct: isAnswerCorrect(it, qMap[it.qid]?.correct) }));
  const correct = graded.filter(i => i.correct).length;
  const total = graded.length;
  const bySkill = {};
  graded.forEach(i => {
    const s = (bySkill[i.skill_id] = bySkill[i.skill_id] || { skill_id: i.skill_id, correct: 0, total: 0 });
    s.total++; if (i.correct) s.correct++;
  });
  const skill_results = Object.values(bySkill).sort((a, b) => a.correct / a.total - b.correct / b.total);
  return { items: graded, correct, total, percent: percentOf(correct, total), passed: isPassed(correct, total), skill_results };
}