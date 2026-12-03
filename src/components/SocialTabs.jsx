import React from 'react';
import { NavLink } from 'react-router-dom';
import { Users, Trophy, MessageCircle, UserPlus } from 'lucide-react';

const tabs = [
  { to: '/amigos', label: 'Amigos', icon: UserPlus, end: true },
  { to: '/comunidade', label: 'Comunidade', icon: Users, end: false },
  { to: '/ranking', label: 'Ranking', icon: Trophy, end: false },
  { to: '/mensagens', label: 'Mensagens', icon: MessageCircle, end: false },
];

export default function SocialTabs() {
  return (
    <div className="flex gap-1 mb-5 bg-card border-2 border-border rounded-2xl p-1 overflow-x-auto scrollbar-hide">
      {tabs.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex-1 min-w-[5.5rem] flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-sm transition-colors whitespace-nowrap ${
              isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`
          }
        >
          <Icon className="w-4 h-4" /> {label}
        </NavLink>
      ))}
    </div>
  );
}