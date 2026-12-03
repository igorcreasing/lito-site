import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { validateBank } from '../../shared/logEngine.ts';
import { listAll } from '../../shared/logData.ts';

// Importador idempotente de um banco (admin) para um conteudo. Mesmo id = atualizacao (versao+1).
// O texto das questoes e gravado exatamente como esta no arquivo.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const { url, topic_id, dry_run } = await req.json();
    if (!url || !String(url).startsWith('https://media.base44.com/')) return Response.json({ error: 'url invalida' }, { status: 400 });
    if (!topic_id || typeof topic_id !== 'string') return Response.json({ error: 'topic_id obrigatorio' }, { status: 400 });
    const sr = base44.asServiceRole;
    const topic = await sr.entities.Topic.get(topic_id);
    if (!topic) return Response.json({ error: 'Conteudo nao encontrado' }, { status: 404 });
    const bank = await (await fetch(url)).json();
    const v = validateBank(bank);
    if (!v.ok) return Response.json({ ok: false, errors: v.errors }, { status: 422 });
    if (dry_run) return Response.json({ ok: true, validated: bank.questoes.length });

    const skills = [];
    bank.niveis.forEach(n => n.habilidades.forEach((h, i) => skills.push({ topic_id, skill_id: h.id, level: n.nivel, level_name: n.nome, name: h.nome, review_text: h.revisao, order: i })));
    await sr.entities.LogSkill.upsert(skills, { key: 'skill_id' });

    const existing = Object.fromEntries((await listAll(sr.entities.LogQuestion, { topic_id })).map(q => [q.qid, q]));
    let created = 0, updated = 0;
    const recs = bank.questoes.map(q => {
      const rec = {
        topic_id, qid: q.id, level: q.nivel, skill_id: q.habilidade_id, type: q.tipo, difficulty: q.dificuldade,
        statement: q.enunciado, options: q.alternativas, correct: q.correta, resolution: q.resolucao, source: q.fonte || q.origem || null, active: true,
      };
      const old = existing[q.id];
      if (!old) { created++; return { ...rec, version: 1 }; }
      const changed = ['statement', 'correct', 'resolution', 'skill_id', 'difficulty', 'type'].some(k => old[k] !== rec[k]) || JSON.stringify(old.options) !== JSON.stringify(rec.options);
      if (changed) updated++;
      return { ...rec, version: changed ? (old.version || 1) + 1 : (old.version || 1) };
    });
    for (let i = 0; i < recs.length; i += 200) await sr.entities.LogQuestion.upsert(recs.slice(i, i + 200), { key: 'qid' });
    return Response.json({ ok: true, skills: skills.length, created, updated, total: recs.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}