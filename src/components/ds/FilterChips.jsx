import React from 'react';

// options: [{ value, label }]
export default function FilterChips({ options, value, onChange }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {options.map(o => (
        <button key={String(o.value)} onClick={() => onChange(o.value)}
          className={`px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all border ${
            value === o.value ? 'bg-primary text-primary-foreground border-primary shadow-[var(--shadow-pop)]' : 'bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
          }`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}