import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Shield, LayoutDashboard, Users, BookOpen, FileText, GraduationCap, Library } from 'lucide-react';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/alunos', label: 'Usuários', icon: Users },
  { to: '/admin/materiais', label: 'Materiais', icon: Library },
  { to: '/admin/provas', label: 'Provas do ENEM', icon: FileText },
  { to: '/admin/vestibulares', label: 'Vestibulares', icon: GraduationCap },
  { to: '/admin/conteudos', label: 'Conteúdos', icon: BookOpen },
];

export default function AdminLayout() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 rounded-3xl border-2 border-warning/40 bg-warning/10 px-5 py-4 mb-5">
        <span className="w-11 h-11 rounded-2xl bg-warning text-white flex items-center justify-center"><Shield className="w-6 h-6" /></span>
        <div>
          <p className="lito-eyebrow text-warning">Área administrativa</p>
          <h1 className="lito-title text-xl md:text-2xl">Painel do Lito</h1>
        </div>
      </div>
      <nav aria-label="Administração" className="flex gap-2 overflow-x-auto scrollbar-hide mb-6 pb-1">
        {NAV.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-2 whitespace-nowrap px-4 py-2 rounded-2xl text-sm font-bold transition-colors ${isActive ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-primary/15'}`}><Icon className="w-4 h-4" />{label}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  );
}