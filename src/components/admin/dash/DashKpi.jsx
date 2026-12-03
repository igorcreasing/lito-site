import React from 'react';

export default function DashKpi({ icon: Icon, label, value, delta, deltaLabel, tone = 'primary' }) {
  const toneCls = { primary: 'bg-primary/10 text-primary', accent: 'bg-accent/10 text-accent', success: 'bg-success/15 text-success', warning: 'bg-warning/15 text-warning' }[tone];
  const deltaCls = typeof delta === 'number' && delta !== 0 ? (delta > 0 ? 'text-success' : 'text-destructive') : 'text-muted-foreground';
  return <div className="lito-card p-5">
    <div className="flex items-center gap-3 mb-2"><span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${toneCls}`}><Icon className="w-5 h-5" /></span><p className="lito-title text-3xl leading-none">{value ?? '—'}</p></div>
    <p className="text-sm font-bold">{label}</p>{deltaLabel && <p className={`text-xs font-semibold mt-0.5 ${deltaCls}`}>{deltaLabel}</p>}
  </div>;
}