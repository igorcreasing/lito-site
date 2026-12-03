import React from 'react';

export default function DashEmpty({ label = 'Sem dados suficientes ainda' }) {
  return <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-8"><div className="w-10 h-10 rotate-45 rounded-xl lito-hero opacity-40" /><p className="text-sm font-semibold text-muted-foreground">{label}</p></div>;
}