import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Bell, Check, Trash2, MessageSquare, Heart, UserPlus, Trophy, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Breadcrumbs from '@/components/Breadcrumbs';

const ICONS = {
  like: Heart, comment: MessageSquare, friend: UserPlus, achievement: Trophy, system: Sparkles,
};

export default function Notificacoes() {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const u = await base44.auth.me();
      const list = await base44.entities.Notification.filter({ recipient_id: u.id });
      list.sort((a, b) => (b.created_date || '').localeCompare(a.created_date || ''));
      setNotifs(list);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (n) => {
    if (n.read) return;
    await base44.entities.Notification.update(n.id, { read: true });
    load();
  };
  const markAll = async () => {
    await Promise.all(notifs.filter(n => !n.read).map(n => base44.entities.Notification.update(n.id, { read: true })));
    load();
  };
  const remove = async (n) => { await base44.entities.Notification.delete(n.id); load(); };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  const unread = notifs.filter(n => !n.read).length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Notificações', to: '/notificacoes' }]} />
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="w-7 h-7 text-primary" />
          <h1 className="font-heading text-2xl md:text-3xl font-extrabold">Notificações</h1>
          {unread > 0 && <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full">{unread}</span>}
        </div>
        {unread > 0 && <button onClick={markAll} className="text-sm font-bold text-primary hover:underline flex items-center gap-1"><Check className="w-4 h-4" /> Marcar todas lidas</button>}
      </div>

      {notifs.length === 0 ? (
        <div className="bg-card border-2 border-dashed border-border rounded-2xl p-10 text-center">
          <Bell className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="font-bold mb-1">Sem notificações por enquanto</p>
          <p className="text-sm text-muted-foreground">Curtidas, comentários, conquistas e lembretes aparecem aqui.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifs.map(n => {
            const Icon = ICONS[n.type] || Bell;
            const inner = (
              <div className={`flex items-start gap-3 p-4 rounded-2xl border-2 bg-card transition-colors ${n.read ? 'border-border' : 'border-primary/40 bg-primary/5'}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${n.read ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{n.text}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">{new Date(n.created_date || Date.now()).toLocaleString('pt-BR')}</p>
                </div>
                {!n.read && <button onClick={(e) => { e.preventDefault(); markRead(n); }} className="text-xs font-bold text-primary hover:underline shrink-0">Marcar lida</button>}
                <button onClick={(e) => { e.preventDefault(); remove(n); }} className="text-muted-foreground hover:text-red-500 shrink-0"><Trash2 className="w-4 h-4" /></button>
              </div>
            );
            return n.link
              ? <Link key={n.id} to={n.link} onClick={() => markRead(n)} className="block">{inner}</Link>
              : <div key={n.id}>{inner}</div>;
          })}
        </div>
      )}
    </div>
  );
}