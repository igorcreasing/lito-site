import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPortal } from 'react-dom';
import { Gem, ArrowRight, Target, ChevronRight } from 'lucide-react';
import { useStats } from '@/components/StatsProvider';

const EARNINGS = [
  { icon: '✅', label: 'Completar conjuntos de questões' },
  { icon: '🧠', label: 'Revisões' },
  { icon: '📚', label: 'Lições e trilhas' },
  { icon: '🎯', label: 'Simulado completo' },
  { icon: '✍️', label: 'Enviar uma redação' },
  { icon: '🔥', label: 'Manter a sequência' },
  { icon: '🏆', label: 'Conquistar um marco' },
];

const SPENDINGS = [
  { icon: '🖼️', label: 'Molduras de perfil' },
  { icon: '🐾', label: 'Mascotes' },
  { icon: '🧢', label: 'Avatares' },
  { icon: '🗺️', label: 'Temas do Mapa do Conhecimento' },
  { icon: '🔥', label: 'Proteção de sequência' },
];

export default function GemsDashboard({ open, onClose }) {
  const { stats } = useStats();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try { setItems(await base44.entities.ShopItem.list('-created_date', 200)); }
      catch (e) { console.error(e); }
    })();
  }, [open]);

  if (!open) return null;
  const balance = stats?.gem_balance ?? 0;
  const targetItem = items.find(it => it.id === stats?.gem_target_item_id);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-card border-2 border-border rounded-t-3xl sm:rounded-3xl p-5 max-w-md w-full max-h-[88vh] overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Gem className="w-6 h-6 text-amber-500" />
            <h2 className="font-heading font-extrabold text-xl">Suas gemas</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center text-lg leading-none">✕</button>
        </div>

        <div className="bg-amber-400/15 rounded-2xl p-4 flex items-center gap-3 mb-4">
          <Gem className="w-9 h-9 text-amber-500" />
          <div>
            <p className="text-3xl font-extrabold">{balance}</p>
            <p className="text-xs text-muted-foreground">gemas no seu saldo</p>
          </div>
        </div>

        {targetItem ? (
          <div className="border-2 border-primary/20 rounded-2xl p-3 mb-4">
            <p className="text-xs font-extrabold uppercase text-primary mb-1.5 flex items-center gap-1"><Target className="w-3.5 h-3.5" /> Objetivo atual</p>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{targetItem.emoji_icon}</span>
              <div className="flex-1">
                <p className="font-bold text-sm">{targetItem.title}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${Math.min(100, (balance / Math.max(1, targetItem.price)) * 100)}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground">{balance}/{targetItem.price}</span>
                </div>
              </div>
            </div>
            <Link to="/loja" onClick={onClose} className="text-xs font-bold text-primary inline-flex items-center gap-1 mt-2 hover:underline">Ver na loja <ArrowRight className="w-3 h-3" /></Link>
          </div>
        ) : (
          <div className="border-2 border-dashed border-border rounded-2xl p-3 mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground flex-1">Defina um objetivo na Loja para saber quanto falta.</p>
            <Link to="/loja" onClick={onClose} className="text-xs font-bold text-primary">Ir →</Link>
          </div>
        )}

        <p className="text-xs font-extrabold uppercase text-muted-foreground mb-2">Como ganhar mais</p>
        <div className="space-y-1.5 mb-4">
          {EARNINGS.map(e => (
            <div key={e.label} className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="text-lg">{e.icon}</span><span>{e.label}</span>
            </div>
          ))}
        </div>

        <p className="text-xs font-extrabold uppercase text-muted-foreground mb-2">Como gastar (só cosmético)</p>
        <div className="space-y-1.5 mb-4">
          {SPENDINGS.map(e => (
            <div key={e.label} className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="text-lg">{e.icon}</span><span>{e.label}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link to="/loja" onClick={onClose} className="px-3 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-1.5">
            Ver loja <ChevronRight className="w-4 h-4" />
          </Link>
          <Link to="/historico-gemas" onClick={onClose} className="px-3 py-3 rounded-xl border-2 border-border font-bold text-sm flex items-center justify-center gap-1.5">
            Histórico <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}