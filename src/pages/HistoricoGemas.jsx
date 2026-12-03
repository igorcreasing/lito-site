import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { ArrowDown, ArrowUp, Gem, History } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';

const REASON_LABEL = {
  'migracao_inicial': 'Saldo inicial',
  'sessao_estudo': 'Sessão de estudo',
  'recompensa': 'Recompensa',
  'compra_item': 'Compra de item',
  'compra_protecao_streak': 'Proteção de sequência',
  'conquista_item': 'Item de conquista',
};

function reasonLabel(r) { return REASON_LABEL[r] || r || 'Sem motivo'; }
function formatDate(d) {
  if (!d) return '';
  try { return new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  catch { return d; }
}

export default function HistoricoGemas() {
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('todos');

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        const list = await base44.entities.GemTransaction.filter({ created_by_id: u.id });
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setTxns(list);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'ganho') return txns.filter(t => t.kind === 'ganho');
    if (filter === 'gasto') return txns.filter(t => t.kind === 'gasto');
    return txns;
  }, [txns, filter]);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
      <Breadcrumbs items={[{ label: 'Histórico de gemas', to: '/historico-gemas' }]} />
      <div className="flex items-center gap-2 mb-1">
        <History className="w-7 h-7 text-primary" />
        <h1 className="font-heading text-2xl md:text-3xl font-extrabold">Histórico de gemas</h1>
      </div>
      <p className="text-muted-foreground mb-5">Toda transação é registrada com origem, quantidade e saldo após a operação.</p>

      <div className="flex gap-2 mb-5">
        {[{ id: 'todos', label: 'Todos' }, { id: 'ganho', label: 'Ganhos' }, { id: 'gasto', label: 'Gastos' }].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${filter === f.id ? 'bg-primary text-primary-foreground' : 'bg-card border-2 border-border text-muted-foreground'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border-2 border-dashed border-border rounded-2xl p-8 text-center">
          <Gem className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
          <p className="font-bold mb-1">Nenhuma transação ainda</p>
          <p className="text-sm text-muted-foreground mb-4">Responda questões, complete trilhas e mantenha o ritmo para ver seus ganhos aqui.</p>
          <Link to="/trilhas" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm">Estudar e ganhar</Link>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(t => {
            const earn = t.kind === 'ganho';
            const amnt = t.amount;
            return (
              <div key={t.id} className="bg-card border-2 border-border rounded-xl p-3 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${earn ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-500'}`}>
                  {earn ? <ArrowDown className="w-5 h-5" /> : <ArrowUp className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{t.item_title || reasonLabel(t.reason)}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{reasonLabel(t.reason)}</span><span>·</span><span>{formatDate(t.date)}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`font-extrabold text-sm ${earn ? 'text-green-600' : 'text-red-500'}`}>{earn ? '+' : ''}{amnt}</p>
                  {t.balance_after !== undefined && <p className="text-[10px] text-muted-foreground">Saldo: {t.balance_after}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}