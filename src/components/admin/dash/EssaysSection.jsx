import React from 'react';
import { PenLine, CheckCircle2, Star, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import DashKpi from '@/components/admin/dash/DashKpi';
import DashEmpty from '@/components/admin/dash/DashEmpty';

export default function EssaysSection({ d }) {
  const max = Math.max(1, ...d.topThemes.map(t => t.total));
  return <section className="space-y-4"><div><h3 className="lito-title text-lg">Redações</h3><p className="text-xs text-muted-foreground">Acompanhamento das redações enviadas</p></div>
    <div className="grid grid-cols-2 gap-4"><DashKpi icon={PenLine} label="Redações enviadas" value={d.essaysSent} /><DashKpi icon={CheckCircle2} tone="success" label="Redações corrigidas" value={d.essaysReviewed} /><DashKpi icon={Star} tone="warning" label="Média de nota" value={d.essayAvg ?? '—'} deltaLabel="Notas de 0 a 1000" /><DashKpi icon={TrendingUp} tone="accent" label="Temas utilizados" value={d.themeCount} /></div>
    <div className="lito-card p-5"><h4 className="font-bold mb-1">Redações enviadas por mês</h4><div className="h-56">{d.essaysByMonth.length ? <ResponsiveContainer><BarChart data={d.essaysByMonth}><CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis dataKey="mes" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Bar dataKey="total" name="Redações" fill="hsl(var(--success))" radius={[8,8,0,0]} /></BarChart></ResponsiveContainer> : <DashEmpty label="Nenhuma redação enviada ainda" />}</div></div>
    <div className="lito-card p-5"><h4 className="font-bold mb-2">Temas mais utilizados</h4>{d.topThemes.length ? <div className="space-y-3">{d.topThemes.map(t => <div key={t.name}><div className="flex justify-between text-sm font-semibold mb-1"><span className="truncate pr-2">{t.name}</span><span>{t.total}</span></div><div className="h-3 rounded-full bg-secondary overflow-hidden"><div className="h-full rounded-full bg-primary" style={{ width: `${t.total / max * 100}%` }} /></div></div>)}</div> : <DashEmpty label="Nenhum tema utilizado ainda" />}</div>
  </section>;
}