import React from 'react';
import { ListChecks, Check, X, Target } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import DashKpi from '@/components/admin/dash/DashKpi';
import DashEmpty from '@/components/admin/dash/DashEmpty';
const tone = acc => acc >= 70 ? 'hsl(var(--success))' : acc >= 50 ? 'hsl(var(--primary))' : 'hsl(var(--destructive))';

export default function PerformanceSection({ d }) {
  return <section className="space-y-4"><div><h3 className="lito-title text-lg">Questões e desempenho</h3><p className="text-xs text-muted-foreground">Como os estudantes estão saindo nas questões</p></div>
    <div className="grid grid-cols-2 gap-4"><DashKpi icon={ListChecks} label="Questões respondidas" value={d.totalAns} /><DashKpi icon={Check} tone="success" label="Acertos" value={d.totalCorrect} /><DashKpi icon={X} tone="warning" label="Erros" value={d.totalWrong} /><DashKpi icon={Target} tone="accent" label="Taxa de acerto" value={`${d.accRate}%`} /></div>
    <div className="lito-card p-5"><h4 className="font-bold mb-2">Desempenho por área do ENEM</h4><div className="h-72">{d.byArea.length ? <ResponsiveContainer><BarChart data={d.byArea} layout="vertical"><CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} /><XAxis type="number" domain={[0,100]} unit="%" fontSize={12} /><YAxis type="category" dataKey="area" width={130} fontSize={12} /><Tooltip formatter={v => `${v}%`} /><Bar dataKey="acc" name="Acerto" radius={[0,8,8,0]}>{d.byArea.map(a => <Cell key={a.area} fill={tone(a.acc)} />)}</Bar></BarChart></ResponsiveContainer> : <DashEmpty label="Sem questões registradas por área" />}</div></div>
    <div className="lito-card p-5"><h4 className="font-bold mb-2">Desempenho por nível da trilha</h4><div className="h-72">{d.byLevel.length ? <ResponsiveContainer><BarChart data={d.byLevel}><CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis dataKey="nivel" fontSize={12} /><YAxis domain={[0,100]} unit="%" fontSize={12} /><Tooltip formatter={v => `${v}%`} /><Bar dataKey="acc" name="Aproveitamento" radius={[8,8,0,0]}>{d.byLevel.map(a => <Cell key={a.nivel} fill={tone(a.acc)} />)}</Bar></BarChart></ResponsiveContainer> : <DashEmpty label="Nenhuma trilha finalizada ainda" />}</div></div>
  </section>;
}