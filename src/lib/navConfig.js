import { Home, Compass, Pen, FileText, BookMarked, TrendingUp, Award, GraduationCap, Calendar, BookOpen, Users, Gem, Boxes, History, Settings } from 'lucide-react';

export const NAV_GROUPS = [
  { title: 'Estudar', items: [
    { to: '/', label: 'Início', icon: Home },
    { to: '/aprender', label: 'Trilhas', icon: Compass, match: ['/aprender', '/trilhas'] },
    { to: '/redacao', label: 'Redações', icon: Pen },
    { to: '/simulados', label: 'Simulados', icon: FileText },
    { to: '/biblioteca', label: 'Biblioteca', icon: BookOpen },
    { to: '/caderno-de-erros', label: 'Caderno de erros', icon: BookMarked },
  ] },
  { title: 'Acompanhar', items: [
    { to: '/desempenho', label: 'Meu progresso', icon: TrendingUp },
    { to: '/conquistas', label: 'Conquistas', icon: Award },
    { to: '/vestibulares', label: 'Vestibulares', icon: GraduationCap },
    { to: '/calendario', label: 'Calendário', icon: Calendar },
  ] },
  { title: 'Explorar', items: [
    { to: '/comunidade', label: 'Comunidade', icon: Users, match: ['/comunidade', '/amigos', '/ranking', '/mensagens'] },
    { to: '/loja', label: 'Loja de gemas', icon: Gem },
    { to: '/inventario', label: 'Inventário', icon: Boxes },
    { to: '/historico-gemas', label: 'Histórico de gemas', icon: History },
  ] },
];

export const SETTINGS_ITEM = { to: '/configuracoes', label: 'Configurações', icon: Settings };

export const MOBILE_NAV = ['/', '/aprender', '/simulados', '/desempenho'].map(
  path => NAV_GROUPS.flatMap(group => group.items).find(item => item.to === path)
);

export function isNavActive(item, pathname) {
  if (item.to === '/') return pathname === '/';
  return (item.match || [item.to]).some(p => pathname === p || pathname.startsWith(p + '/'));
}