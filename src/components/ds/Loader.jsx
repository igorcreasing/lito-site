import React from 'react';

export default function Loader({ label = 'Carregando...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <div className="w-10 h-10 rotate-45 rounded-xl lito-hero animate-pulse" />
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}