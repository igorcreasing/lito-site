// Baixa as imagens hospedadas no Base44 (media.base44.com) para a pasta public/img e troca os links no código.
// Rode ANTES de o Base44 apagar o app. Uso: node scripts/baixar-imagens.mjs
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const root = path.resolve('src'), out = path.resolve('public/img');
fs.mkdirSync(out, { recursive: true });
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(root).filter(f => /\.(jsx?|css|html)$/.test(f));
const re = /https:\/\/(?:media\.base44\.com|base44\.app)\/[^\s'"`)\\]+/g;
const urls = new Set();
for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(re)) urls.add(m[0]);
console.log(`${urls.size} imagens encontradas`);
const map = {};
for (const u of urls) {
  try {
    const r = await fetch(u); if (!r.ok) throw new Error(r.status);
    const ext = (u.split('?')[0].match(/\.(png|jpe?g|webp|gif|svg|mp4|webm)$/i)?.[1] || (r.headers.get('content-type') || '').split('/')[1] || 'png').toLowerCase();
    const name = crypto.createHash('md5').update(u).digest('hex').slice(0, 10) + '.' + ext.replace('jpeg', 'jpg');
    fs.writeFileSync(path.join(out, name), Buffer.from(await r.arrayBuffer()));
    map[u] = '/img/' + name; console.log('ok  ', u.slice(0, 80));
  } catch (e) { console.log('FALHOU', u, String(e.message || e)); }
}
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8'), ch = false;
  for (const [u, l] of Object.entries(map)) if (s.includes(u)) { s = s.split(u).join(l); ch = true; }
  if (ch) fs.writeFileSync(f, s);
}
console.log(`Concluído: ${Object.keys(map).length}/${urls.size} imagens baixadas e links trocados.`);
