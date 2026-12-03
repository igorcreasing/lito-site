import React, { useState, useEffect, useRef } from 'react';
import GlobalSearch from '@/components/GlobalSearch';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Flame, Gem, Moon, Sun, Menu, X, User, TrendingUp, Settings, Shield, Bell, Calendar, UserPlus, MessageCircle } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useStats } from './StatsProvider';
import { base44 } from '@/api/base44Client';
import GemsDashboard from './GemsDashboard';
import Logo from './Logo';
import UserAvatar from './UserAvatar';
import { createPortal } from 'react-dom';
import SideNav from './SideNav';
import { NAV_GROUPS, SETTINGS_ITEM, MOBILE_NAV, isNavActive } from '@/lib/navConfig';

export default function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const { stats } = useStats();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [userItems, setUserItems] = useState([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [gemsOpen, setGemsOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const profileRef = useRef(null);

  useEffect(() => {
    const loadIdentity = async () => {
      const current = await base44.auth.me();
      const [profiles, items] = await Promise.all([
        base44.entities.StudentProfile.filter({ created_by_id: current.id }),
        base44.entities.UserItem.filter({ created_by_id: current.id }),
      ]);
      setUser(current); setProfile(profiles[0] || null); setUserItems(items);
    };
    loadIdentity().catch(() => {});
    const refresh = () => loadIdentity().catch(() => {});
    window.addEventListener('lito-profile-updated', refresh);
    const unsubscribe = base44.entities.UserItem.subscribe(refresh);
    return () => { window.removeEventListener('lito-profile-updated', refresh); unsubscribe(); };
  }, []);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const u = await base44.auth.me();
        const [notifications, messages] = await Promise.all([
          base44.entities.Notification.count({ recipient_id: u.id, read: false }),
          base44.entities.Message.count({ recipient_id: u.id, read: false }),
        ]);
        setUnread(notifications);
        setUnreadMsgs(messages);
      } catch (e) {}
    };
    fetchUnread();
    const id = setInterval(fetchUnread, 30000);
    const unsubNotifs = base44.entities.Notification.subscribe(fetchUnread);
    const unsubMsgs = base44.entities.Message.subscribe(fetchUnread);
    return () => { clearInterval(id); unsubNotifs(); unsubMsgs(); };
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target) && !e.target.closest('[data-profile-menu]')) setProfileOpen(false);
      if (!e.target.closest('[data-more-btn]') && !e.target.closest('[data-more-menu]')) setMoreOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => { setProfileOpen(false); setMoreOpen(false); }, [location.pathname]);

  const handleLogout = async () => { await base44.auth.logout(); window.location.href = '/'; };

  const profileItems = [
    { to: '/perfil', label: 'Meu Perfil', icon: User },
    { to: '/desempenho', label: 'Desempenho', icon: TrendingUp },
    { to: '/amigos', label: 'Amigos', icon: UserPlus },
    { to: '/calendario', label: 'Calendário', icon: Calendar },
    { to: '/configuracoes', label: 'Configurações', icon: Settings },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Painel Admin', icon: Shield }] : []),
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Desktop Top Navbar */}
      <SideNav />
      <header className="hidden md:flex fixed top-0 right-0 md:left-20 lg:left-64 z-30 bg-background/80 backdrop-blur-md border-b border-border/60 items-center px-4 lg:px-8 h-16 gap-4">
        <div className="flex-1 min-w-0 flex items-center gap-4">
          <GlobalSearch />
          <p className="text-sm text-muted-foreground truncate hidden xl:block">Nível <span className="font-bold text-primary">{stats?.level ?? 1}</span> · {stats?.total_xp ?? 0} XP</p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <NavLink to="/mensagens" className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors" aria-label="Mensagens" title="Mensagens">
            <MessageCircle className="w-5 h-5" />
            {unreadMsgs > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">{unreadMsgs > 9 ? '9+' : unreadMsgs}</span>}
          </NavLink>
          <NavLink to="/notificacoes" className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors" aria-label="Notificações" title="Notificações">
            <Bell className="w-5 h-5" />
            {unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
          </NavLink>
          <div className="flex items-center gap-1.5 bg-orange-500/10 text-orange-500 px-2.5 py-1.5 rounded-xl font-bold text-sm" title="Sequência">
            <Flame className="w-4 h-4" />{stats?.streak_days ?? 0}
          </div>
          <button onClick={() => setGemsOpen(true)} className="flex items-center gap-1.5 bg-yellow-400/10 text-yellow-500 px-2.5 py-1.5 rounded-xl font-bold text-sm hover:brightness-95 transition" title="Suas gemas">
            <Gem className="w-4 h-4" />{stats?.gem_balance ?? 0}
          </button>
          <button onClick={toggleTheme} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors" aria-label="Alternar tema">
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
          <div className="relative" ref={profileRef}>
            <button onClick={(e) => { e.stopPropagation(); setProfileOpen(o => !o); }}
              className="w-9 h-9 rounded-xl flex items-center justify-center" aria-label="Menu do perfil">
              <UserAvatar user={user} profile={profile} items={userItems} size="xs" showMascote={false} />
            </button>
            {profileOpen && createPortal(
              <div data-profile-menu className="fixed right-4 md:right-6 top-16 w-72 bg-card border-2 border-border rounded-2xl shadow-xl py-2 z-50">
                <div className="px-4 py-3 border-b border-border">
                  <p className="font-bold truncate">{user?.full_name || 'Aluno'}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs">
                    <span className="font-bold text-orange-500 flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> {stats?.streak_days ?? 0}</span>
                    <span className="font-bold text-yellow-500 flex items-center gap-1"><Gem className="w-3.5 h-3.5" /> {stats?.gem_balance ?? 0}</span>
                    <span className="font-bold text-primary">Nível {stats?.level ?? 1}</span>
                  </div>
                </div>
                {profileItems.map(({ to, label, icon: Icon }) => (
                  <button key={to} onClick={() => { setProfileOpen(false); navigate(to); }}
                    className="group w-full text-left px-4 py-2.5 text-sm hover:bg-muted hover:text-primary flex items-center gap-3 transition-colors">
                    <Icon className="w-4 h-4 text-muted-foreground group-hover:text-primary" /> {label}
                  </button>
                ))}
                <button onClick={handleLogout} className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted text-destructive flex items-center gap-3 border-t border-border mt-1">
                  <X className="w-4 h-4" /> Sair da conta
                </button>
              </div>,
              document.body
            )}
          </div>
        </div>
      </header>

      {/* Mobile Top Bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-40 bg-card/90 backdrop-blur-md border-b border-border flex items-center justify-between px-3 h-14">
        <NavLink to="/" className="flex items-center gap-2">
          <Logo variant="color" className="w-8 h-8" />
          <span className="font-heading font-extrabold">Lito</span>
        </NavLink>
        <div className="flex items-center gap-2">
          <NavLink to="/mensagens" className="relative w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted" aria-label="Mensagens">
            <MessageCircle className="w-4 h-4" />
            {unreadMsgs > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">{unreadMsgs > 9 ? '9+' : unreadMsgs}</span>}
          </NavLink>
          <NavLink to="/notificacoes" className="relative w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted" aria-label="Notificações">
            <Bell className="w-4 h-4" />
            {unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
          </NavLink>
          <div className="flex items-center gap-1 bg-orange-500/10 text-orange-500 px-2 py-1 rounded-lg font-bold text-xs"><Flame className="w-3.5 h-3.5" />{stats?.streak_days ?? 0}</div>
          <button onClick={() => setGemsOpen(true)} className="flex items-center gap-1 bg-yellow-400/10 text-yellow-500 px-2 py-1 rounded-lg font-bold text-xs hover:brightness-95 transition"><Gem className="w-3.5 h-3.5" />{stats?.gem_balance ?? 0}</button>
          <button onClick={toggleTheme} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted" aria-label="Tema">
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pt-14 md:pt-16 pb-20 md:pb-8 md:pl-20 lg:pl-64">
        <Outlet />
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border flex justify-around items-center h-16 z-50">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon; const active = isNavActive(item, location.pathname);
          return (
            <NavLink key={item.to} to={item.to} className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-bold ${active ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}>
              <span className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${active ? 'bg-secondary' : ''}`}><Icon className="w-5 h-5" /></span>{item.label}
            </NavLink>
          );
        })}
        <button data-more-btn onClick={(e) => { e.stopPropagation(); setMoreOpen(true); }}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-bold text-muted-foreground hover:text-primary">
          <Menu className="w-5 h-5" />Mais
        </button>
      </nav>

      {/* Mobile Mais Sheet */}
      {moreOpen && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end md:hidden" onClick={() => setMoreOpen(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div data-more-menu className="relative w-full bg-card rounded-t-3xl p-4 pb-8" onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1.5 bg-muted rounded-full mx-auto mb-4" />
            <div className="max-h-[60vh] overflow-y-auto space-y-4">
              {[...NAV_GROUPS, { title: 'Conta', items: [{ to: '/perfil', label: 'Meu perfil', icon: User }, SETTINGS_ITEM, ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Painel Admin', icon: Shield }] : [])] }].map(g => (
                <div key={g.title}>
                  <p className="lito-eyebrow text-muted-foreground mb-2 ml-2">{g.title}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {g.items.map(({ to, label, icon: Icon }) => (
                      <NavLink key={to} to={to} onClick={() => setMoreOpen(false)}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-muted text-center text-foreground transition-colors">
                        <span className="w-11 h-11 rounded-2xl bg-secondary flex items-center justify-center"><Icon className="w-5 h-5 text-primary" /></span>
                        <span className="text-[11px] font-semibold leading-tight">{label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button onClick={handleLogout} className="w-full mt-4 py-3 rounded-xl border-2 border-border font-bold text-sm text-destructive flex items-center justify-center gap-2">
              <X className="w-4 h-4" /> Sair da conta
            </button>
          </div>
        </div>,
        document.body
      )}

      <GemsDashboard open={gemsOpen} onClose={() => setGemsOpen(false)} />
    </div>
  );
}