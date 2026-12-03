// Importa os CSVs exportados do Base44 (painel Dados > Exportar) para o Supabase.
// Uso:  SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/importar-csv.mjs ./dados
// Coloque na pasta ./dados um CSV por entidade, com o nome da entidade (ex.: Question.csv, UserStat.csv) e User.csv.
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY'); process.exit(1); }
const sb = createClient(url, key, { auth: { persistSession: false } });
const dir = process.argv[2] || './dados';
const COLS = JSON.parse(fs.readFileSync(new URL('./colunas.json', import.meta.url)));

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter(r => r.length > 1 || r[0]).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ''])));
}
function convert(v, type) {
  if (v === '' || v === undefined || v === null) return null;
  if (type === 'number') { const n = Number(v); return Number.isNaN(n) ? null : n; }
  if (type === 'boolean') return /^(true|1|sim)$/i.test(v);
  if (type === 'json') { try { return JSON.parse(v); } catch { return null; } }
  return v;
}

const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.csv'));
const byEntity = Object.fromEntries(files.map(f => [path.basename(f, '.csv'), f]));

// 1) Usuários antigos: guarda id antigo + e-mail (o vínculo acontece no primeiro login do aluno)
if (byEntity.User) {
  const users = parseCSV(fs.readFileSync(path.join(dir, byEntity.User), 'utf8'));
  const map = users.filter(u => u.id && u.email).map(u => ({ old_id: u.id, email: u.email.toLowerCase() }));
  for (let i = 0; i < map.length; i += 500) {
    const { error } = await sb.from('legacy_user_map').upsert(map.slice(i, i + 500), { onConflict: 'old_id' });
    if (error) { console.error('legacy_user_map:', error.message); process.exit(1); }
  }
  console.log(`User: ${map.length} usuários antigos registrados (serão vinculados no 1º login).`);
}

// 2) Demais entidades
for (const [table, meta] of Object.entries(COLS)) {
  const f = byEntity[meta.entity];
  if (!f) { console.log(`- ${meta.entity}: sem CSV, pulando`); continue; }
  const rows = parseCSV(fs.readFileSync(path.join(dir, f), 'utf8')).map(r => {
    const o = {};
    for (const [c, t] of Object.entries(meta.cols)) if (c in r) o[c] = convert(r[c], t);
    return o;
  }).filter(o => o.id);
  let ok = 0;
  for (let i = 0; i < rows.length; i += 300) {
    const { error } = await sb.from(table).upsert(rows.slice(i, i + 300), { onConflict: 'id' });
    if (error) { console.error(`${meta.entity}: erro no lote ${i}:`, error.message); break; }
    ok += Math.min(300, rows.length - i);
  }
  console.log(`${meta.entity}: ${ok}/${rows.length} linhas importadas`);
}
console.log('Concluído. Cada aluno terá os dados vinculados ao fazer o primeiro login com o MESMO e-mail.');
