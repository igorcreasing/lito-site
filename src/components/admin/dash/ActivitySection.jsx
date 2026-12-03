import React from 'react';
import { ListChecks, Layers, BookOpenCheck, Layers3 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import DashKpi from '@/components/admin/dash/DashKpi';
import DashEmpty from '@/components/admin/dash/DashEmpty';
const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))'];

export default function ActivitySection({ d }) {
  const max = Math.max(1, ...d.activityDist.map(x => x.total));
  return <section className="space-y-4"><div><h3 className="lito-title text-lg">Atividade dos estudantes</h3><p className="text-xs text-muted-foreground">Quanto os alunos estão utilizando o Lito</p></div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><DashKpi icon={ListChecks} label="Questões respondidas" value={d.qAnswered} /><DashKpi icon={Layers3} tone="accent" label="Simulados concluídos" value={d.exams ?? 0} /><DashKpi icon={BookOpenCheck} tone="warning" label="Trilhas iniciadas" value={d.trailsStarted} /><DashKpi icon={Layers} tone="success" label="Trilhas concluídas" value={d.trailsDone} /></div>
    <div className="grid lg:grid-cols-2 gap-4"><div className="lito-card p-5"><h4 className="font-bold mb-1">Distribuição das atividades</h4><div className="space-y-3 mt-2">{d.activityDist.map((x, i) => <div key={x.name}><div className="flex justify-between text-sm font-semibold mb-1"><span>{x.name}</span><span>{x.total}</span></div><div className="h-3 rounded-full bg-secondary overflow-hidden"><div className="h-full rounded-full" style={{ width: `${x.total / max * 100}%`, backgroundColor: COLORS[i] }} /></div></div>)}</div></div>
      <div className="lito-card p-5"><h4 className="font-bold mb-1">Evolução mensal</h4><p className="text-xs text-muted-foreground mb-2">Estudos, redações e publicações por mês</p><div className="h-56">{d.monthly.length ? <ResponsiveContainer><BarChart data={d.monthly}><CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis dataKey="mes" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Legend /><Bar dataKey="estudos" stackId="a" fill="hsl(var(--primary))" /><Bar dataKey="redacoes" stackId="a" fill="hsl(var(--success))" /><Bar dataKey="posts" stackId="a" fill="hsl(var(--accent))" radius={[8,8,0,0]} /></BarChart></ResponsiveContainer> : <DashEmpty />}</div></div>
    </div>
  </section>;
}