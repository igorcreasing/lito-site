import React, { useState } from 'react';
import { LineChart } from 'lucide-react';

const BASES = [{ v: 0.25, l: '0,25' }, { v: 0.5, l: '0,5' }, { v: 2, l: '2' }, { v: Math.E, l: 'e ≈ 2,718' }, { v: 3, l: '3' }, { v: 5, l: '5' }, { v: 10, l: '10' }];
const MIN = -3, MAX = 6, S = 36, W = (MAX - MIN) * S;
const px = x => (x - MIN) * S;
const py = y => (MAX - y) * S;

function path(fn, from, to) {
  let d = '', pen = false;
  for (let i = 0; i <= 400; i++) {
    const x = from + ((to - from) * i) / 400;
    const y = fn(x);
    if (!isFinite(y) || y < MIN - 1 || y > MAX + 1) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${px(x).toFixed(1)},${py(y).toFixed(1)} `;
    pen = true;
  }
  return d;
}

export default function LessonGraph({ title }) {
  const [a, setA] = useState(2);
  const label = BASES.find(b => b.v === a).l;
  const ticks = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);

  return (
    <div data-hl-skip className="my-6 bg-card border-2 border-border rounded-2xl p-4 md:p-5">
      <h3 className="font-bold flex items-center gap-2 mb-3"><LineChart className="w-5 h-5 text-primary" /> {title}</h3>
      <p className="text-sm text-muted-foreground mb-2" id="base-label">Escolha a base <i>a</i> (a = 1 não é permitido):</p>
      <div className="flex flex-wrap gap-1.5 mb-3" role="radiogroup" aria-labelledby="base-label">
        {BASES.map(b => (
          <button key={b.l} role="radio" aria-checked={a === b.v} onClick={() => setA(b.v)}
            className={`px-3 py-2 min-h-[40px] rounded-lg text-sm font-bold border-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${a === b.v ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary/40'}`}>{b.l}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${W}`} className="w-full max-w-md mx-auto block aspect-square text-muted-foreground" role="img" aria-label={`Gráfico de y = log na base ${label} de x, sua inversa y = ${label} elevado a x e a reta y = x`}>
        {ticks.map(t => <g key={t}><line x1={px(t)} y1={0} x2={px(t)} y2={W} stroke="currentColor" strokeOpacity="0.12" /><line x1={0} y1={py(t)} x2={W} y2={py(t)} stroke="currentColor" strokeOpacity="0.12" /></g>)}
        <line x1={0} y1={py(0)} x2={W} y2={py(0)} stroke="currentColor" strokeWidth="1.5" />
        <line x1={px(0)} y1={0} x2={px(0)} y2={W} stroke="currentColor" strokeWidth="1.5" />
        {ticks.filter(t => t !== 0).map(t => <g key={`l${t}`} fontSize="10" fill="currentColor"><text x={px(t)} y={py(0) + 13} textAnchor="middle">{t}</text><text x={px(0) - 5} y={py(t) + 3} textAnchor="end">{t}</text></g>)}
        <line x1={px(0)} y1={0} x2={px(0)} y2={W} stroke="#f97316" strokeWidth="2" strokeDasharray="6 5" />
        <path d={path(x => x, MIN, MAX)} stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 5" fill="none" />
        <path d={path(x => Math.pow(a, x), MIN, MAX)} stroke="#38bdf8" strokeWidth="2.5" fill="none" />
        <path d={path(x => Math.log(x) / Math.log(a), 0.0005, MAX)} stroke="hsl(var(--primary))" strokeWidth="3" fill="none" />
        <circle cx={px(1)} cy={py(0)} r="5" fill="hsl(var(--primary))" />
        {a <= MAX && <circle cx={px(a)} cy={py(1)} r="5" fill="hsl(var(--primary))" />}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs mt-3 justify-center">
        <li className="flex items-center gap-1.5"><span className="w-5 h-1 rounded bg-primary" /> y = log<sub>{label}</sub> x</li>
        <li className="flex items-center gap-1.5"><span className="w-5 h-1 rounded bg-sky-400" /> y = {label}<sup>x</sup></li>
        <li className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-muted-foreground" /> y = x</li>
        <li className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-orange-500" /> assíntota x = 0</li>
        <li>● pontos (1, 0) e ({label}, 1){a > MAX ? ' — fora da área visível' : ''}</li>
      </ul>
      <p className="text-center mt-3 font-medium" aria-live="polite">
        {a > 1 ? <>Base maior que 1: a função é <b>crescente</b>.</> : <>Base entre 0 e 1: a função é <b>decrescente</b>.</>}
      </p>
    </div>
  );
}