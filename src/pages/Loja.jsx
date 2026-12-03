import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Gem, Check, Star, Lock, ChevronRight, X } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import { useStats } from '@/components/StatsProvider';
import { purchaseItem, equipItem, setGemTarget } from '@/lib/gemEconomy';
import ItemVisual from '@/components/ItemVisual';
import PageHeader from '@/components/ds/PageHeader';
import EmptyState from '@/components/ds/EmptyState';
import Loader from '@/components/ds/Loader';

const CATEGORIES = [
  { id: 'moldura', label: 'Molduras', emoji: '🖼️' },
  { id: 'avatar', label: 'Avatares', emoji: '👤' },
  { id: 'banner', label: 'Banners', emoji: '📜' },
  { id: 'mascote', label: 'Mascotes', emoji: '🐾' },
  { id: 'tema_mapa', label: 'Temas do mapa', emoji: '🗺️' },
  { id: 'sequencia', label: 'Sequência', emoji: '🔥' },
];

const RARITY_STYLE = {
  comum: { ring: 'border-slate-300', text: 'text-slate-500', label: 'Comum' },
  incomum: { ring: 'border-sky-300', text: 'text-sky-600', label: 'Incomum' },
  raro: { ring: 'border-blue-400', text: 'text-blue-600', label: 'Raro' },
  epico: { ring: 'border-violet-400', text: 'text-violet-600', label: 'Épico' },
  lendario: { ring: 'border-amber-400', text: 'text-amber-600', label: 'Lendário' },
};

export default function Loja() {
  const { stats, reloadStats } = useStats();
  const [items, setItems] = useState([]);
  const [profile, setProfile] = useState(null);
  const [userItems, setUserItems] = useState([]);
  const [tab, setTab] = useState('moldura');
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const u = await base44.auth.me();
      const [allItems, owned, profiles] = await Promise.all([
        base44.entities.ShopItem.list('-created_date', 200),
        base44.entities.UserItem.filter({ created_by_id: u.id }),
        base44.entities.StudentProfile.filter({ created_by_id: u.id }),
      ]);
      setItems(allItems);
      setUserItems(owned);
      setProfile(profiles[0] || null);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const ownedMap = useMemo(() => Object.fromEntries(userItems.map(ui => [ui.item_id, ui])), [userItems]);
  const filtered = useMemo(() => items.filter(it => it.category === tab), [items, tab]);
  const targetItem = useMemo(() => items.find(it => it.id === stats?.gem_target_item_id), [items, stats]);

  const onPurchase = async () => {
    if (!confirm) return;
    setBusy(true);
    const res = await purchaseItem(confirm, stats);
    if (res.ok) {
      setFeedback({ kind: 'success', message: 'Item desbloqueado!', item: confirm });
      setConfirm(null);
      if (res.updated) reloadStats?.();
      load();
    } else {
      setFeedback({ kind: 'error', message: res.error || 'Não foi possível comprar', item: confirm });
      setConfirm(null);
    }
    setBusy(false);
  };

  const onEquip = async (item) => {
    const ui = ownedMap[item.id];
    if (!ui) return;
    setBusy(true);
    await equipItem(ui);
    setBusy(false);
    load();
  };

  if (loading) return <Loader label="Carregando loja..." />;
  const balance = stats?.gem_balance ?? 0;

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Loja de Gemas', to: '/loja' }]} />
      <PageHeader icon={Gem} eyebrow="Customização" title="Loja de Gemas" subtitle="Ganhe gemas estudando e personalize seu perfil. Gemas compram estilo, nunca conhecimento.">
        <div className="flex items-center gap-2 bg-white/20 px-4 py-2.5 rounded-2xl font-extrabold text-xl"><Gem className="w-5 h-5" /> {balance}</div>
        <Link to="/inventario" className="lito-chip bg-white/15 hover:bg-white/25 text-white py-2 px-3">Inventário</Link>
        <Link to="/historico-gemas" className="lito-chip bg-white/15 hover:bg-white/25 text-white py-2 px-3">Histórico</Link>
      </PageHeader>

      {targetItem && (
        <div className="lito-card p-5 mb-6 flex items-center gap-4 flex-wrap">
          <ItemVisual item={targetItem} photoUrl={profile?.photo_url} className="w-16 h-16" />
          <div className="flex-1 min-w-[180px]">
            <p className="text-xs font-bold uppercase text-primary mb-1">🎯 Objetivo atual</p>
            <p className="font-bold">{targetItem.title}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <div className="flex-1 max-w-[220px] h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, (balance / Math.max(1, targetItem.price)) * 100)}%` }} />
              </div>
              <span className="text-xs font-bold text-muted-foreground">{balance}/{targetItem.price} 💎</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Faltam</p>
            <p className="font-extrabold text-primary">{Math.max(0, targetItem.price - balance)} 💎</p>
          </div>
        </div>
      )}

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 mb-5">
        {CATEGORIES.map(c => (
          <button key={c.id} onClick={() => setTab(c.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-sm whitespace-nowrap shrink-0 transition-all ${tab === c.id ? 'bg-primary text-primary-foreground shadow-[var(--shadow-pop)]' : 'bg-card border border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}>
            <span>{c.emoji}</span> {c.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Gem} title="Sem itens nesta categoria" description="Novos itens chegam em breve. Confira outra categoria!" />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map(item => {
            const owned = !!ownedMap[item.id];
            const equipped = owned && ownedMap[item.id].equipped;
            const rs = RARITY_STYLE[item.rarity] || RARITY_STYLE.comum;
            const locked = !!item.is_reward;
            const canBuy = !locked && !owned && balance >= item.price;
            const isTarget = stats?.gem_target_item_id === item.id;
            return (
              <div key={item.id} className={`lito-card lito-card-hover p-4 flex flex-col ${equipped ? 'border-primary' : ''}`}>
                <div className="relative flex items-start justify-center mb-2 min-h-24">
                  <ItemVisual item={item} photoUrl={profile?.photo_url} className="w-24 h-24" />
                  <span className={`absolute right-0 top-0 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${rs.text} bg-foreground/5`}>{rs.label}</span>
                </div>
                <p className="font-bold text-sm mb-1 leading-tight">{item.title}</p>
                {item.description && <p className="text-xs text-muted-foreground mb-1">{item.description}</p>}
                <div className="flex-1" />
                {locked ? (
                  <div className="mt-2 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-muted/60 text-xs font-bold text-muted-foreground">
                    <Lock className="w-3.5 h-3.5" /> Conquista
                  </div>
                ) : owned ? (
                  equipped ? (
                    <div className="mt-2 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold">
                      <Check className="w-3.5 h-3.5" /> Equipado
                    </div>
                  ) : (
                    <button onClick={() => onEquip(item)} disabled={busy} className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 border-primary/40 text-primary text-xs font-bold hover:bg-primary/5 transition-colors disabled:opacity-50">
                      Equipar
                    </button>
                  )
                ) : (
                  <button onClick={() => canBuy && setConfirm(item)} disabled={!canBuy} className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground disabled:opacity-50 transition-colors">
                    <Gem className="w-3.5 h-3.5" /> {item.price}
                  </button>
                )}
                {!locked && !equipped && (
                  <button onClick={async () => { await setGemTarget(item.id); reloadStats?.(); }} className={`mt-1.5 text-[10px] font-bold flex items-center justify-center gap-1 ${isTarget ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}>
                    <Star className={`w-3 h-3 ${isTarget ? 'fill-primary' : ''}`} /> {isTarget ? 'Seu objetivo' : 'Definir objetivo'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm purchase modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setConfirm(null)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-card border-2 border-border rounded-2xl p-6 max-w-sm w-full shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="flex justify-center mb-2"><ItemVisual item={confirm} photoUrl={profile?.photo_url} className="w-28 h-28" /></div>
              <h3 className="font-heading text-lg font-extrabold mb-1">{confirm.title}</h3>
              <p className="text-sm text-muted-foreground">Você realmente quer comprar este item por <span className="font-bold text-amber-600">{confirm.price} 💎</span>?</p>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setConfirm(null)} disabled={busy} className="flex-1 py-3 rounded-xl border-2 border-border font-bold text-sm hover:bg-muted">Cancelar</button>
              <button onClick={onPurchase} disabled={busy} className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                {busy ? '...' : <><Gem className="w-4 h-4" /> Comprar</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success/error toast */}
      {feedback && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={() => setFeedback(null)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-card border-2 border-primary/30 rounded-t-3xl sm:rounded-2xl p-5 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-4">
              {feedback.kind === 'success'
                ? <><Check className="w-10 h-10 text-green-500 mx-auto mb-1" /><p className="font-bold mb-1">{feedback.message}</p><p className="text-sm text-muted-foreground">{feedback.item.title}</p></>
                : <><X className="w-10 h-10 text-red-500 mx-auto mb-1" /><p className="font-bold mb-1">{feedback.message}</p></>}
            </div>
            {feedback.kind === 'success' && (
              <button onClick={() => { onEquip(feedback.item); setFeedback(null); }} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm mb-2">Equipar agora</button>
            )}
            <button onClick={() => setFeedback(null)} className="w-full py-3 rounded-xl border-2 border-border font-bold text-sm">Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}