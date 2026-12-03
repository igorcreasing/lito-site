import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function ThemeCard({ theme, color }) {
  return (
    <Link to={`/redacao/${theme.id}`} className="lito-card lito-card-hover p-5 flex flex-col group relative overflow-hidden">
      <div className="absolute -right-6 -top-6 w-16 h-16 rotate-45 rounded-2xl opacity-15" style={{ backgroundColor: color }} />
      <div className="flex items-center justify-between mb-3">
        <span className="lito-chip text-white" style={{ backgroundColor: color }}>{theme.axis || 'Geral'}</span>
        {theme.level && <span className="text-xs font-semibold text-muted-foreground">{theme.level}</span>}
      </div>
      <h3 className="font-heading font-bold leading-snug mb-1.5">{theme.title}</h3>
      {theme.description && <p className="text-sm text-muted-foreground line-clamp-2">{theme.description}</p>}
      <span className="mt-auto pt-4 flex items-center gap-1 text-primary font-bold text-sm group-hover:gap-2 transition-all">
        Começar <ArrowRight className="w-4 h-4" />
      </span>
    </Link>
  );
}