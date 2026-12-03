import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/ds/PageHeader';
import { Link } from 'react-router-dom';
import { UserPlus, MessageCircle, UserX, Check, X, Search, Users, Clock } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import SocialTabs from '@/components/SocialTabs';
import { Image } from '@/components/ui/image';

export default function Amigos() {
  const [me, setMe] = useState(null);
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('amigos');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState({});
  const [ranking, setRanking] = useState([]);
  const [rankLoading, setRankLoading] = useState(false);

  const load = async () => {
    try {
      const u = await base44.auth.me(); setMe(u);
      const [fs, rq] = await Promise.all([
        base44.entities.Friendship.filter({}),
        base44.entities.FriendshipRequest.filter({}),
      ]);
      setFriends(fs.map(f => f.user_a_id === u.id
        ? { id: f.user_b_id, name: f.user_b_name, photo: f.user_b_photo_url }
        : { id: f.user_a_id, name: f.user_a_name, photo: f.user_a_photo_url }));
      setIncoming(rq.filter(r => r.to_user_id === u.id && r.status === 'pending'));
      setOutgoing(rq.filter(r => r.from_user_id === u.id && r.status === 'pending'));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const loadRanking = async () => {
    setRankLoading(true);
    try { const res = await base44.functions.invoke('getRanking', {}); setRanking(res.data?.ranking || []); }
    catch (e) { console.error(e); }
    finally { setRankLoading(false); }
  };
  useEffect(() => { if (tab === 'ranking' && ranking.length === 0) loadRanking(); }, [tab]);

  const isFriend = (id) => friends.some(f => f.id === id);
  const isPendingOut = (id) => outgoing.some(r => r.to_user_id === id);

  const search = async () => {
    if (query.trim().length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await base44.functions.invoke('searchUsers', { query: query.trim() });
      const list = res.data?.results || [];
      setResults(list.map(r => ({
        ...r,
        status: isFriend(r.id) ? 'amigos' : isPendingOut(r.id) ? 'pendente' : 'none',
      })));
    } catch (e) { console.error(e); }
    finally { setSearching(false); }
  };

  const act = async (action, id) => {
    setBusy(b => ({ ...b, [id + action]: true }));
    try {
      await base44.functions.invoke('friendAction', { action, targetUserId: id });
      await load();
      if (action === 'send') setResults(rs => rs.map(r => r.id === id ? { ...r, status: 'pendente' } : r));
    } catch (e) { console.error(e); }
    finally { setBusy(b => ({ ...b, [id + action]: false })); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Amigos', to: '/amigos' }]} />
      <PageHeader icon={Users} eyebrow="Comunidade" title="Amigos" subtitle="Conecte-se e acompanhe a jornada de quem estuda com você." />

      <SocialTabs />

      <div className="flex gap-1 mb-5 bg-card border-2 border-border rounded-2xl p-1">
        {[['amigos', 'Amigos'], ['ranking', 'Ranking'], ['solicitacoes', 'Solicitações'], ['encontrar', 'Encontrar']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-1 py-2 rounded-xl font-bold text-sm transition-colors ${tab === k ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>{l}</button>
        ))}
      </div>

      {tab === 'amigos' && (
        friends.length === 0 ? (
          <Empty icon={Users} title="Você ainda não tem amigos" text="Use a aba Encontrar para buscar estudantes." />
        ) : (
          <div className="space-y-2">
            {friends.map(f => (
              <div key={f.id} className="bg-card border-2 border-border rounded-2xl p-3 flex items-center gap-3">
                <Link to={`/perfil/${f.id}`} className="w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-muted">
                  {f.photo ? <Image src={f.photo} fittingType="fill" className="w-full h-full" /> : <div className="w-full h-full bg-primary/15 text-primary flex items-center justify-center font-extrabold">{(f.name || 'A')[0]}</div>}
                </Link>
                <Link to={`/perfil/${f.id}`} className="flex-1 min-w-0 font-bold text-sm hover:underline truncate">{f.name}</Link>
                <Link to={`/mensagens?u=${f.id}`} className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20"><MessageCircle className="w-5 h-5" /></Link>
                <button onClick={() => act('remove', f.id)} disabled={busy[f.id + 'remove']} className="w-9 h-9 rounded-xl bg-muted text-muted-foreground hover:text-red-500 flex items-center justify-center"><UserX className="w-5 h-5" /></button>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'solicitacoes' && (
        <div className="space-y-3">
          {incoming.length === 0 && outgoing.length === 0 && <Empty icon={UserPlus} title="Sem solicitações" text="Novas solicitações de amizade aparecem aqui." />}
          {incoming.length > 0 && <>
            <p className="text-xs font-bold text-muted-foreground uppercase">Recebidas</p>
            {incoming.map(r => (
              <div key={r.id} className="bg-card border-2 border-border rounded-2xl p-3 flex items-center gap-3">
                <Link to={`/perfil/${r.from_user_id}`} className="w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-muted">
                  {r.from_photo_url ? <Image src={r.from_photo_url} fittingType="fill" className="w-full h-full" /> : <div className="w-full h-full bg-primary/15 text-primary flex items-center justify-center font-extrabold">{(r.from_name || 'A')[0]}</div>}
                </Link>
                <Link to={`/perfil/${r.from_user_id}`} className="flex-1 min-w-0 font-bold text-sm hover:underline truncate">{r.from_name}</Link>
                <button onClick={() => act('accept', r.from_user_id)} disabled={busy[r.from_user_id + 'accept']} className="px-3 h-9 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center gap-1"><Check className="w-4 h-4" /> Aceitar</button>
                <button onClick={() => act('decline', r.from_user_id)} disabled={busy[r.from_user_id + 'decline']} className="w-9 h-9 rounded-xl bg-muted text-muted-foreground hover:text-red-500 flex items-center justify-center"><X className="w-5 h-5" /></button>
              </div>
            ))}
          </>}
          {outgoing.length > 0 && <>
            <p className="text-xs font-bold text-muted-foreground uppercase mt-4">Enviadas</p>
            {outgoing.map(r => (
              <div key={r.id} className="bg-card border-2 border-border rounded-2xl p-3 flex items-center gap-3 opacity-70">
                <Link to={`/perfil/${r.to_user_id}`} className="w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-muted">
                  {r.to_photo_url ? <Image src={r.to_photo_url} fittingType="fill" className="w-full h-full" /> : <div className="w-full h-full bg-primary/15 text-primary flex items-center justify-center font-extrabold">{(r.to_name || 'A')[0]}</div>}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/perfil/${r.to_user_id}`} className="font-bold text-sm hover:underline truncate block">{r.to_name}</Link>
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> Aguardando resposta</p>
                </div>
                <button onClick={() => act('decline', r.to_user_id)} className="text-xs font-bold text-muted-foreground hover:text-red-500">Cancelar</button>
              </div>
            ))}
          </>}
        </div>
      )}

      {tab === 'encontrar' && (
        <div>
          <div className="flex gap-2 mb-4">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') search(); }} placeholder="Buscar por nome, e-mail ou @" className="w-full pl-9 pr-3 py-2.5 rounded-xl border-2 border-border bg-background outline-none focus:border-primary text-sm" />
            </div>
            <button onClick={search} disabled={searching} className="px-4 rounded-xl bg-primary text-primary-foreground font-bold text-sm disabled:opacity-50">Buscar</button>
          </div>
          {searching && <p className="text-sm text-muted-foreground text-center py-4">Buscando...</p>}
          {!searching && results.length === 0 && query.length >= 2 && <Empty icon={Search} title="Nenhum estudante encontrado" text="Tente outro nome, e-mail ou @" />}
          {!searching && results.length > 0 && (
            <div className="space-y-2">
              {results.map(r => (
                <div key={r.id} className="bg-card border-2 border-border rounded-2xl p-3 flex items-center gap-3">
                  <Link to={`/perfil/${r.id}`} className="w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-muted">
                    {r.photo_url ? <Image src={r.photo_url} fittingType="fill" className="w-full h-full" /> : <div className="w-full h-full bg-primary/15 text-primary flex items-center justify-center font-extrabold">{(r.full_name || 'A')[0]}</div>}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/perfil/${r.id}`} className="font-bold text-sm hover:underline truncate block">{r.full_name}</Link>
                    {r.username && <p className="text-xs text-muted-foreground">@{r.username}</p>}
                  </div>
                  {r.status === 'none' && <button onClick={() => act('send', r.id)} disabled={busy[r.id + 'send']} className="px-3 h-9 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center gap-1"><UserPlus className="w-4 h-4" /> Adicionar</button>}
                  {r.status === 'pendente' && <span className="text-xs font-bold text-muted-foreground px-3">Enviada</span>}
                  {r.status === 'amigos' && <Link to={`/mensagens?u=${r.id}`} className="px-3 h-9 rounded-xl bg-primary/10 text-primary font-bold text-sm flex items-center gap-1"><MessageCircle className="w-4 h-4" /> Mensagem</Link>}
                </div>
              ))}
            </div>
          )}
          {query.length < 2 && <p className="text-sm text-muted-foreground text-center py-4">Digite ao menos 2 caracteres para buscar.</p>}
        </div>
      )}

      {tab === 'ranking' && (
        rankLoading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>
        ) : ranking.length === 0 ? (
          <Empty icon={Users} title="Sem dados de ranking ainda" text="Estude algumas questões para entrar no ranking." />
        ) : (
          <div className="space-y-2">
            {ranking.map((r, i) => (
              <div key={r.id} className={`bg-card border-2 rounded-2xl p-3 flex items-center gap-3 ${r.is_me ? 'border-primary bg-primary/5' : 'border-border'}`}>
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${i === 0 ? 'bg-yellow-400/25 text-yellow-500' : i === 1 ? 'bg-slate-300/40 text-slate-500' : i === 2 ? 'bg-orange-500/20 text-orange-500' : 'bg-muted text-muted-foreground'}`}>{i + 1}</span>
                <Link to={`/perfil/${r.id}`} className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-muted">
                  {r.photo_url ? <Image src={r.photo_url} fittingType="fill" className="w-full h-full" /> : <div className="w-full h-full bg-primary/15 text-primary flex items-center justify-center font-extrabold">{(r.full_name || 'A')[0]}</div>}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/perfil/${r.id}`} className="font-bold text-sm hover:underline truncate block">{r.full_name} {r.is_me && <span className="text-xs text-primary">(você)</span>}</Link>
                  <p className="text-xs text-muted-foreground">Nível {r.level} · {r.total_xp} XP · 🔥 {r.streak_days}d{r.is_friend ? ' · amigo' : ''}</p>
                </div>
                {r.is_friend && !r.is_me && <Link to={`/mensagens?u=${r.id}`} className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20"><MessageCircle className="w-5 h-5" /></Link>}
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

function Empty({ icon: Icon, title, text }) {
  return <div className="bg-card border-2 border-dashed border-border rounded-2xl p-8 text-center"><Icon className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" /><p className="font-bold mb-1">{title}</p><p className="text-sm text-muted-foreground">{text}</p></div>;
}