import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumbs({ items = [] }) {
  // items: [{ label, to }]
  const all = [{ label: 'Início', to: '/' }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground mb-4 overflow-x-auto scrollbar-hide">
      {all.map((item, i) => {
        const isLast = i === all.length - 1;
        return (
          <React.Fragment key={i}>
            {i > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />}
            {isLast ? (
              <span className="font-bold text-foreground whitespace-nowrap">{item.label}</span>
            ) : (
              <Link to={item.to} className="hover:text-foreground whitespace-nowrap flex items-center gap-1">
                {i === 0 && <Home className="w-3.5 h-3.5" />}
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}