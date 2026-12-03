import React, { useEffect, useState } from 'react';
import { List, X } from 'lucide-react';

export function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const obs = new IntersectionObserver(entries => {
      const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id);
    }, { rootMargin: '-80px 0px -65% 0px' });
    ids.forEach(id => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [ids.join()]);
  return active;
}

const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

function Items({ sections, active, onPick }) {
  return (
    <ol className="space-y-0.5">
      {sections.map(s => (
        <li key={s.id}>
          <button onClick={() => { go(s.id); onPick?.(); }} aria-current={active === s.id ? 'true' : undefined}
            className={`w-full text-left text-sm px-3 py-1.5 rounded-lg border-l-2 transition ${active === s.id ? 'border-primary bg-primary/10 text-primary font-bold' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            {s.num !== null ? `${s.num}. ` : ''}{s.title}
          </button>
        </li>
      ))}
    </ol>
  );
}

export function TocSidebar({ sections, active }) {
  return (
    <nav aria-label="Nesta página" data-no-print className="hidden lg:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
      <p className="text-xs font-bold uppercase text-muted-foreground mb-2 px-3">Nesta página</p>
      <Items sections={sections} active={active} />
    </nav>
  );
}

export function TocMobile({ sections, active }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden mb-4" data-no-print>
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl border-2 border-border bg-card font-bold text-sm">
        <span className="flex items-center gap-2"><List className="w-4 h-4" /> Sumário</span>{open && <X className="w-4 h-4" />}
      </button>
      {open && <div className="mt-2 p-2 rounded-xl border-2 border-border bg-card max-h-[60vh] overflow-y-auto"><Items sections={sections} active={active} onPick={() => setOpen(false)} /></div>}
    </div>
  );
}