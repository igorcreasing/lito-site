import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Boxes, Check, ArrowRight, Gem } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import ItemVisual from '@/components/ItemVisual';
import PageHeader from '@/components/ds/PageHeader';
import SectionHeader from '@/components/ds/SectionHeader';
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

export default function Inventario() {
  const [items, setItems] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const u = await base44.auth.me();
      const [owned, profiles] = await Promise.all([
        base44.entities.UserItem.filter({ created_by_id: u.id }),
        base44.entities.StudentProfile.filter({ created_by_id: u.id }),
      ]);
      setItems(owned);
      setProfile(profiles[0] || null);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Loader label="Carregando inventário..." />;

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Inventário', to: '/inventario' }]} />
      <PageHeader icon={Boxes} eyebrow="Customização" title="Meu inventário" subtitle="Seus itens adquiridos. Equipe os que combinam com você.">
        <span className="lito-chip bg-white/20 text-white py-2 px-3">{items.length} itens</span>
        <Link to="/loja" className="lito-chip bg-white text-primary py-2 px-3"><Gem className="w-4 h-4" /> Ir para a Loja</Link>
      </PageHeader>

      {items.length === 0 ? (
        <EmptyState icon={Gem} title="Seu inventário está vazio" description="Estude mais, ganhe gemas e comece a personalizar seu perfil." actionLabel="Ir para a Loja" to="/loja" />
      ) : (
        <div className="space-y-8">
          {CATEGORIES.map(c => {
            const catItems = items.filter(it => it.category === c.id);
            if (catItems.length === 0) return null;
            return (
              <section key={c.id}>
                <SectionHeader title={`${c.emoji} ${c.label} (${catItems.length})`} />
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {catItems.map(ui => {
                    const equipFn = async (item) => {
                      try {
                        if (item.equipped) {
                          const { unequipItem } = await import('@/lib/gemEconomy');
                          await unequipItem(item);
                        } else {
                          const { equipItem } = await import('@/lib/gemEconomy');
                          await equipItem(item);
                        }
                        load();
                      } catch (e) { console.error(e); }
                    };
                    return (
                      <div key={ui.id} className={`lito-card lito-card-hover p-4 flex flex-col ${ui.equipped ? 'border-primary ring-2 ring-primary/20' : ''}`}>
                        <div className="relative flex items-start justify-center min-h-24">
                          <ItemVisual item={ui} photoUrl={profile?.photo_url} className="w-24 h-24" />
                          {ui.equipped && <span className="absolute right-0 top-0 text-[10px] font-extrabold text-primary bg-primary/10 px-1.5 py-0.5 rounded-md">EQUIPADO</span>}
                        </div>
                        <p className="font-bold text-sm mt-1 mb-2 flex-1 leading-tight">{ui.item_title || ui.item_id}</p>
                        {ui.equipped ? (
                          <button onClick={() => equipFn(ui)} className="w-full py-2 rounded-xl border-2 border-border text-xs font-bold hover:bg-muted transition-colors">Desequipar</button>
                        ) : (
                          <button onClick={() => equipFn(ui)} className="w-full py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:brightness-95">Equipar</button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}