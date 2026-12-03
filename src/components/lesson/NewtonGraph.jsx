import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ReferenceDot, ResponsiveContainer } from 'recharts';
import { Slider } from '@/components/ui/slider';

// Bloco "grafico" das Leis de Newton, conforme a especificação do material:
// bloco sem atrito com setas de força e aceleração; sliders F (0–100 N) e m (1–20 kg);
// mostra a = F/m, gráfico F × a (reta de inclinação m) e a leitura "dobrando a força, a aceleração dobra".
export default function NewtonGraph({ title }) {
  const [F, setF] = useState(40);
  const [m, setM] = useState(5);
  const a = F / m;
  const fmt = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const data = Array.from({ length: 11 }, (_, i) => ({ a: (i * 10) / m, F: i * 10 }));
  const fLen = 20 + (F / 100) * 140;
  const aLen = 20 + Math.min(a / 100, 1) * 140;

  return (
    <div className="my-6 rounded-2xl border-2 border-border bg-card p-4 md:p-5" data-hl-skip>
      <h3 className="font-bold mb-3">{title}</h3>
      <svg viewBox="0 0 360 120" className="w-full max-w-lg mx-auto block" role="img" aria-label={`Bloco de ${m} kg com força de ${F} N e aceleração de ${fmt(a)} m/s²`}>
        <line x1="10" y1="100" x2="350" y2="100" className="stroke-muted-foreground" strokeWidth="2" />
        <rect x="70" y="50" width={40 + m * 2} height="50" rx="8" className="fill-primary/20 stroke-primary" strokeWidth="2" />
        <text x={90 + m} y="80" textAnchor="middle" className="fill-foreground text-[12px] font-bold">{m} kg</text>
        <line x1={110 + m * 2} y1="65" x2={110 + m * 2 + fLen} y2="65" className="stroke-primary" strokeWidth="4" markerEnd="url(#ah-f)" />
        <text x={115 + m * 2} y="58" className="fill-primary text-[11px] font-bold">F = {F} N</text>
        <line x1="70" y1="30" x2={70 + aLen} y2="30" className="stroke-success" strokeWidth="3" markerEnd="url(#ah-a)" />
        <text x="70" y="22" className="fill-success text-[11px] font-bold">a = {fmt(a)} m/s²</text>
        <defs>
          <marker id="ah-f" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="fill-primary" /></marker>
          <marker id="ah-a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="fill-success" /></marker>
        </defs>
      </svg>

      <div className="grid md:grid-cols-2 gap-4 my-4">
        <label className="block"><span className="text-sm font-bold">Força: {F} N</span><Slider className="mt-2" min={0} max={100} step={1} value={[F]} onValueChange={([v]) => setF(v)} /></label>
        <label className="block"><span className="text-sm font-bold">Massa: {m} kg</span><Slider className="mt-2" min={1} max={20} step={1} value={[m]} onValueChange={([v]) => setM(v)} /></label>
      </div>
      <p className="text-center font-bold text-lg mb-3">a = F / m = {F} / {m} = {fmt(a)} m/s²</p>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="a" type="number" domain={[0, 'dataMax']} tickFormatter={fmt} label={{ value: 'a (m/s²)', position: 'insideBottom', offset: -8 }} />
            <YAxis dataKey="F" type="number" domain={[0, 100]} label={{ value: 'F (N)', angle: -90, position: 'insideLeft' }} />
            <Line dataKey="F" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} isAnimationActive={false} />
            <ReferenceDot x={a} y={F} r={6} fill="hsl(var(--success))" stroke="none" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm text-muted-foreground mt-2" aria-live="polite">
        Reta de inclinação m = {m} kg. Dobrando a força, a aceleração dobra: com {Math.min(F * 2, 200)} N, a seria {fmt((F * 2) / m)} m/s².
      </p>
    </div>
  );
}