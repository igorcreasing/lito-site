import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from './Logo';
import { NAV_GROUPS, SETTINGS_ITEM, isNavActive } from '@/lib/navConfig';

const MASCOT = '/img/0ef3a3976f.png';

function Item({ item, pathname }) {
  const active = isNavActive(item, pathname);
  const Icon = item.icon;
  return (
    <Link to={item.to} title={item.label} aria-current={active ? 'page' : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors md:justify-center lg:justify-start ${active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground hover:bg-muted hover:text-foreground'}`}>
      <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-primary' : ''}`} />
      <span className="md:hidden lg:inline truncate">{item.label}</span>
      {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary md:hidden lg:block" />}
    </Link>
  );
}

export default function SideNav() {
  const { pathname } = useLocation();
  return (
    <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 md:w-20 lg:w-64 flex-col bg-sidebar border-r border-sidebar-border">
      <Link to="/" className="flex items-center gap-2.5 h-16 px-5 md:justify-center lg:justify-start shrink-0">
        <Logo variant="color" className="w-9 h-9" />
        <span className="lito-title text-xl md:hidden lg:inline">Lito</span>
      </Link>
      <nav className="flex-1 overflow-y-auto scrollbar-hide px-3 pb-3 space-y-5" aria-label="Navegação principal">
        {NAV_GROUPS.map(g => (
          <div key={g.title}>
            <p className="lito-eyebrow text-muted-foreground px-3 mb-1.5 md:hidden lg:block">{g.title}</p>
            <div className="space-y-0.5">{g.items.map(it => <Item key={it.to} item={it} pathname={pathname} />)}</div>
          </div>
        ))}
      </nav>
      <div className="p-3 space-y-2 border-t border-sidebar-border">
        <Item item={SETTINGS_ITEM} pathname={pathname} />

      </div>
    </aside>
  );
}