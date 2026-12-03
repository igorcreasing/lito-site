// Converte a aula (Markdown + LaTeX + blocos ":::") em { intro, sections }.
// Nao altera o texto: apenas separa em pedacos.
export function extractBody(md) {
  const start = md.indexOf('::: objetivos');
  const end = md.indexOf('**Botão final:**');
  return md.slice(start >= 0 ? start : 0, end >= 0 ? end : undefined).trim();
}

export function parseLesson(md) {
  const lines = md.split('\n');
  const intro = [];
  const sections = [];
  let target = intro;
  let buf = [];
  let block = null;

  const flushMd = () => {
    const text = buf.join('\n').trim();
    if (text) target.push({ kind: 'md', text });
    buf = [];
  };

  for (const line of lines) {
    if (block) {
      if (line.trim() === ':::') { target.push(block); block = null; }
      else block.body.push(line);
      continue;
    }
    const open = line.match(/^:::\s*(\w+)\s*(.*)$/);
    if (open) { flushMd(); block = { kind: open[1], title: open[2].trim(), body: [] }; continue; }
    const h = line.match(/^##\s+(\d+)\.\s+(.+)$/);
    if (h) {
      flushMd();
      const sec = { id: `secao-${h[1]}`, num: h[1], title: h[2].trim(), blocks: [] };
      sections.push(sec);
      target = sec.blocks;
      continue;
    }
    if (line.trim() === '---') { flushMd(); continue; }
    buf.push(line);
  }
  flushMd();
  const finalize = (arr) => arr.forEach(b => { if (Array.isArray(b.body)) b.body = b.body.join('\n').trim(); });
  finalize(intro); sections.forEach(s => finalize(s.blocks));

  // Blocos finais (erros, formulas, curiosidades, resumo) apos a ultima secao viram secoes proprias no sumario.
  const last = sections[sections.length - 1];
  if (last) {
    const tailKinds = ['erros', 'formulas', 'curiosidade', 'resumo'];
    const keep = []; const tail = [];
    last.blocks.forEach(b => (tailKinds.includes(b.kind) ? tail : keep).push(b));
    last.blocks = keep;
    tail.forEach(b => sections.push({ id: `secao-${b.kind}`, num: null, title: b.title, blocks: [b], plain: true }));
  }
  return { intro, sections };
}

export function parseCheck(body) {
  const out = { question: '', options: [], answer: 0, explanation: '' };
  body.split('\n').forEach(l => {
    let m;
    if ((m = l.match(/^pergunta:\s*(.*)$/))) out.question = m[1];
    else if ((m = l.match(/^([a-e])\)\s*(.*)$/))) out.options.push(m[2]);
    else if ((m = l.match(/^gabarito:\s*([a-e])/))) out.answer = 'abcde'.indexOf(m[1]);
    else if ((m = l.match(/^explicacao:\s*(.*)$/))) out.explanation = m[1];
  });
  return out;
}