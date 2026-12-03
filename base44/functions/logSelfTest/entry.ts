import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import {
  seededRng, selectQuestions, buildAttemptItems, gradeAttempt, isPassed, percentOf,
  skillState, pushRecent, validateBank, LETTERS,
} from '../../shared/logEngine.ts';
import { listAll } from '../../shared/logData.ts';

// Testes automatizados do motor (admin). Roda o motor real contra o banco importado.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    const sr = base44.asServiceRole;
    const questions = await listAll(sr.entities.LogQuestion, { active: true });
    const qMap = Object.fromEntries(questions.map(q => [q.qid, q]));
    const empty = () => ({ perf: {}, seen: {}, last: { qids: new Set(), wrong: new Set(), wrongSkills: new Set() } });
    const MIN = { 1: 4, 2: 4, 3: 5 };
    const results = [];
    const test = (name, fn) => {
      try { const detail = fn(); results.push({ name, pass: true, detail }); }
      catch (e) { results.push({ name, pass: false, detail: e.message }); }
    };
    const assert = (c, m) => { if (!c) throw new Error(m); };

    if (body.bank_url) {
      const bank = await (await fetch(body.bank_url)).json();
      test('validador: Anexo A passa', () => { const v = validateBank(bank); assert(v.ok, v.errors.join('; ')); });
      test('validador: detecta duplicado/correta invalida', () => {
        const bad = JSON.parse(JSON.stringify(bank)); bad.questoes.push({ ...bad.questoes[0] }); bad.questoes[1].correta = 'Z';
        const v = validateBank(bad); assert(!v.ok && v.errors.some(e => e.includes('duplicado')) && v.errors.some(e => e.includes('correta invalida')), 'nao detectou');
      });
    }

    test('selecao: 10 distintas, nivel certo, max 3/habilidade, composicao (600 sorteios)', () => {
      for (const level of [1, 2, 3]) for (let s = 1; s <= 200; s++) {
        const sel = selectQuestions({ questions, level, state: empty(), size: 10, rng: seededRng(s * 7 + level) });
        assert(sel.length === 10 && new Set(sel.map(q => q.qid)).size === 10, `tamanho L${level} s${s}`);
        assert(sel.every(q => q.level === level), 'nivel');
        const c = {}; sel.forEach(q => { c[q.skill_id] = (c[q.skill_id] || 0) + 1; });
        assert(Math.max(...Object.values(c)) <= 3, 'max por habilidade');
        assert(Object.keys(c).length >= MIN[level], `min habilidades L${level}`);
        if (level === 2) assert(sel.some(q => q.difficulty >= 3), 'L2 dificuldade');
        if (level === 3) {
          assert(sel.filter(q => q.difficulty >= 4).length >= 2, 'L3 dificuldade');
          assert(sel.filter(q => q.type === 'contextualizada' || q.type === 'vestibular').length >= 2, 'L3 contextualizadas');
        }
      }
      return 'ok';
    });

    test('variacao: sobreposicao media com a tentativa anterior', () => {
      let overlap = 0, identical = 0;
      for (let s = 1; s <= 100; s++) {
        const a = selectQuestions({ questions, level: 1, state: empty(), rng: seededRng(s) });
        const st = empty(); st.last.qids = new Set(a.map(q => q.qid)); a.forEach(q => { st.seen[q.qid] = 1; });
        const b = selectQuestions({ questions, level: 1, state: st, rng: seededRng(s + 999) });
        const o = b.filter(q => st.last.qids.has(q.qid)).length; overlap += o; if (o === 10) identical++;
      }
      assert(identical === 0 && overlap / 100 < 1, `media ${overlap / 100}`);
      return `sobreposicao media ${(overlap / 100).toFixed(2)} de 10; identicas: ${identical}`;
    });

    test('reforco estatistico (300 sorteios) + retencao das dominadas', () => {
      const weak = ['L1-H2', 'L1-H3']; let base = 0, reinf = 0, minM = 99;
      for (let s = 1; s <= 300; s++) {
        base += selectQuestions({ questions, level: 1, state: empty(), rng: seededRng(s) }).filter(q => weak.includes(q.skill_id)).length;
        const st = empty(); st.perf = { 'L1-H2': [0, 0, 0, 1], 'L1-H3': [0, 0, 1], 'L1-H1': [1, 1, 1, 1], 'L1-H5': [1, 1, 1] };
        const sel = selectQuestions({ questions, level: 1, state: st, rng: seededRng(s) });
        reinf += sel.filter(q => weak.includes(q.skill_id)).length;
        minM = Math.min(minM, sel.filter(q => ['L1-H1', 'L1-H5'].includes(q.skill_id)).length);
      }
      assert(reinf > base && minM >= 2, `base ${base / 300} reforco ${reinf / 300} minDominadas ${minM}`);
      return `habilidades fracas por tentativa: sem historico ${(base / 300).toFixed(2)} -> com erros ${(reinf / 300).toFixed(2)}; minimo de dominadas ${minM}`;
    });

    test('questao errada nao reaparece (200 sorteios)', () => {
      for (let s = 1; s <= 200; s++) {
        const st = empty(); st.last.wrong = new Set(['L1-Q01']); st.last.qids = new Set(['L1-Q01']); st.last.wrongSkills = new Set(['L1-H1']);
        const sel = selectQuestions({ questions, level: 1, state: st, rng: seededRng(s) });
        assert(sel.some(q => q.skill_id === 'L1-H1'), 'habilidade nao reforcada');
        assert(!sel.some(q => q.qid === 'L1-Q01'), 'repetiu a questao errada');
      }
      return 'ok';
    });

    test('alternativas: 2 corretas por letra em 100% (300 tentativas) + correcao pelo mapeamento', () => {
      for (let s = 1; s <= 300; s++) {
        const rng = seededRng(s);
        const items = buildAttemptItems(selectQuestions({ questions, level: (s % 3) + 1, state: empty(), rng }), rng);
        const pos = items.map(i => i.option_order.indexOf(qMap[i.qid].correct));
        LETTERS.forEach((_, k) => assert(pos.filter(p => p === k).length === 2, `letra ${k} s${s}`));
        for (let i = 2; i < pos.length; i++) assert(!(pos[i] === pos[i - 1] && pos[i] === pos[i - 2]), '3 seguidas');
        const right = items.map(i => ({ ...i, answer: i.option_order.indexOf(qMap[i.qid].correct) }));
        assert(gradeAttempt(right, qMap).correct === 10, 'correcao');
      }
      return 'ok';
    });

    test('aprovacao com aritmetica inteira', () => {
      assert(isPassed(8, 10) && !isPassed(7, 10) && isPassed(10, 10) && isPassed(3, 4) && !isPassed(2, 3) && isPassed(6, 8) && !isPassed(0, 0), 'borda');
      return '8/10 passa, 7/10 nao, 3/4 passa, 2/3 nao';
    });
    test('nao acumulacao 60/70/80', () => { assert(percentOf(6, 10) === 60 && percentOf(7, 10) === 70 && percentOf(8, 10) === 80, 'percentual'); return 'ok'; });
    test('dominio por habilidade', () => {
      assert(skillState([]) === 'nao_avaliada' && skillState([1]) === 'em_progresso' && skillState([1, 1, 1]) === 'dominada'
        && skillState([1, 0, 0]) === 'precisa_revisao' && skillState([1, 1, 0]) === 'em_progresso', 'estados');
      assert(pushRecent([1, 1, 1, 1, 1, 1, 1, 1], 0).length === 8, 'janela de 8');
      return '1 acerto nao domina; janela de 8';
    });
    test('em branco conta como erro na tentativa', () => {
      const items = buildAttemptItems(selectQuestions({ questions, level: 1, state: empty(), rng: seededRng(3) }), seededRng(3));
      const g = gradeAttempt(items, qMap); assert(g.correct === 0 && !g.passed, 'branco'); return 'ok';
    });

    return Response.json({ passed: results.filter(r => r.pass).length, total: results.length, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}