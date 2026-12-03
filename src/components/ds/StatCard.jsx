import React from 'react';

const TONES = {
  primary: 'bg-primary/10 text-primary',
  accent: 'bg-accent/10 text-accent',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-destructive/10 text-destructive',
};

export default function StatCard({ icon: Icon, label, value, hint, tone = 'primary' }) {
  return (
    <div className="lito-card p-4 md:p-5 flex items-center gap-3">
      {Icon && <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${TONES[tone]}`}><Icon className="w-5 h-5" /></span>}
      <div className="min-w-0">
        <p className="lito-title text-xl md:text-2xl leading-tight">{value}</p>
        <p className="text-xs font-semibold text-muted-foreground truncate">{label}</p>
        {hint && <p className="text-[11px] text-muted-foreground/80 truncate">{hint}</p>}
      </div>
    </div>
  );
}