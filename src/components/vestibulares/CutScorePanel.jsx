import React, { useState, useMemo } from 'react';
import { Search, ExternalLink } from 'lucide-react';
import { formatDateBR } from '@/lib/vestibularUtils';

export default function CutScorePanel({ scores }) {
  const [q, setQ] = useState('');
  const [year, setYear] = useState('all');

  const years = useMemo(() => [...new Set(scores.map(s => s.year))].sort((a, b) => b - a), [scores]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return scores
      .filter(s => (year === 'all' || s.year === Number(year)))
      .filter(s => !term || s.course?.toLowerCase().includes(term) || s.institution?.toLowerCase().includes(term))
      .sort((a, b) => b.year - a.year || a.institution.localeCompare(b.institution) || a.course.localeCompare(b.course));
  }, [scores, q, year]);

  if (scores.length === 0) {
    return (
      <div className="bg-card border-2 border-dashed border-border rounded-2xl p-10 text-center">
        <Search className="w-10 h-10 text-muted-foreground/50 mx-auto mb-2" />
        <p className="text-sm font-bold mb-1">Nenhuma nota de corte cadastrada</p>
        <p className="text-xs text-muted-foreground">As notas de corte oficiais aparecerão aqui assim que forem publicadas.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por curso ou instituição" className="input pl-9" />
        </div>
        <select value={year} onChange={e => setYear(e.target.value)} className="input sm:w-40">
          <option value="all">Todos os anos</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Nenhum resultado para sua busca.</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((s, i) => (
            <div key={i} className="lito-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{s.course}</p>
                <p className="text-xs text-muted-foreground">{s.institution}{s.modality ? ` · ${s.modality}` : ''}{s.state ? ` · ${s.state}` : ''}</p>
                {s.source && <p className="text-[11px] text-muted-foreground mt-1">Fonte: {s.source}{s.source_url ? ' · ' : ''}{s.source_url && <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-0.5">ver <ExternalLink className="w-3 h-3" /></a>}</p>}
              </div>
              <div className="text-right shrink-0">
                <p className="text-xl font-extrabold text-primary">{Number(s.score).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</p>
                <p className="text-[11px] text-muted-foreground">{s.year}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}