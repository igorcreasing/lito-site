import React from 'react';
import { Users, Activity, UserPlus, Flame } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import DashKpi from '@/components/admin/dash/DashKpi';
import DashEmpty from '@/components/admin/dash/DashEmpty';

export default function OverviewSection({ d, period, setPeriod }) {
  const delta = d.newUsersPrev > 0 ? Math.round((d.newUsers - d.newUsersPrev) / d.newUsersPrev * 100) : null;
  return <section className="space-y-4">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <DashKpi icon={Users} label="Total de usuários" value={d.totalUsers} />
      <DashKpi icon={Activity} tone="success" label="Usuários ativos" value={d.activeUsers} deltaLabel={`Últimos ${period} dias`} />
      <DashKpi icon={UserPlus} tone="accent" label="Novos usuários" value={d.newUsers} delta={delta} deltaLabel={delta == null ? `Últimos ${period} dias` : `${delta > 0 ? '+' : ''}${delta}% vs período anterior`} />
      <DashKpi icon={Flame} tone="warning" label="Sessões de estudo" value={d.sessions} deltaLabel="Trilhas iniciadas no total" />
    </div>
    <div className="lito-card p-5"><div className="flex flex-wrap justify-between gap-3 mb-3"><div><h3 className="font-bold">Atividade na plataforma</h3><p className="text-xs text-muted-foreground">Estudos e novos cadastros por dia</p></div><div className="flex gap-1 bg-secondary rounded-xl p-1">{[7, 30].map(n => <button key={n} onClick={() => setPeriod(n)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${period === n ? 'bg-primary text-primary-foreground' : 'text-secondary-foreground'}`}>{n} dias</button>)}</div></div>
      <div className="h-64">{d.activity.length ? <ResponsiveContainer><AreaChart data={d.activity}><CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis dataKey="dia" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Legend /><Area dataKey="estudos" name="Estudos" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.18} strokeWidth={2} /><Area dataKey="cadastros" name="Novos cadastros" stroke="hsl(var(--accent))" fill="hsl(var(--accent))" fillOpacity={0.18} strokeWidth={2} /></AreaChart></ResponsiveContainer> : <DashEmpty />}</div>
    </div>
  </section>;
}