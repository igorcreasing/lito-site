import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import Loader from '@/components/ds/Loader';
import OverviewSection from '@/components/admin/dash/OverviewSection';
import ActivitySection from '@/components/admin/dash/ActivitySection';
import EssaysSection from '@/components/admin/dash/EssaysSection';
import PerformanceSection from '@/components/admin/dash/PerformanceSection';

export default function AdminDashboard() {
  const [period, setPeriod] = useState(7);
  const { user } = useAuth();
  const dashboard = useQuery({
    queryKey: ['admin-dashboard', user?.id], enabled: user?.role === 'admin', staleTime: 300000, retry: false,
    queryFn: async () => { const response = await base44.functions.invoke('getAdminDashboard', {}); return response.data; },
  });
  if (dashboard.isPending) return <Loader label="Carregando indicadores..." />;
  if (dashboard.isError) return <div role="alert" className="lito-card p-5 text-destructive">Não foi possível carregar os indicadores. <button className="underline" onClick={() => dashboard.refetch()}>Tentar novamente</button></div>;
  const d = { ...dashboard.data, ...dashboard.data.windows[period] };
  return <div className="space-y-8">
    <div><h2 className="lito-title text-2xl">Dashboard</h2><p className="text-muted-foreground text-sm">Visão geral do desempenho e utilização do Lito</p></div>
    <OverviewSection d={d} period={period} setPeriod={setPeriod} />
    <ActivitySection d={d} />
    <div className="grid xl:grid-cols-2 gap-8"><EssaysSection d={d} /><PerformanceSection d={d} /></div>
  </div>;
}