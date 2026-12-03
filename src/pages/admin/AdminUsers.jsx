import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import Loader from '@/components/ds/Loader';

export default function AdminUsers() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { const timer = setTimeout(() => setTerm(search.trim()), 300); return () => clearTimeout(timer); }, [search]);
  const list = useQuery({ queryKey: ['admin-users', term], queryFn: () => {
    const rx = { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    return base44.entities.User.filter(term ? { $or: [{ full_name: rx }, { email: rx }] } : {}, '-created_date');
  }});
  const remove = async account => {
    if (account.id === user?.id || !window.confirm(`Remover ${account.full_name || account.email} do Lito?`)) return;
    setRemoving(account.id); setError('');
    try { await base44.entities.User.delete(account.id); await list.refetch(); }
    catch (e) { setError(e.message || 'Não foi possível remover o usuário.'); }
    finally { setRemoving(null); }
  };
  return <section className="lito-card p-4 md:p-6 space-y-4">
    <div className="flex flex-wrap justify-between gap-3"><h2 className="lito-title text-lg">Usuários</h2><input className="input max-w-xs" aria-label="Buscar usuários" placeholder="Buscar por nome ou e-mail" value={search} onChange={e => setSearch(e.target.value)} /></div>
    {(error || list.isError) && <p role="alert" className="text-destructive">{error || 'Não foi possível carregar os usuários.'}</p>}
    {list.isPending ? <Loader /> : <div className="overflow-x-auto"><table className="w-full text-sm">
      <thead><tr className="text-left text-muted-foreground border-b border-border">{['Nome', 'E-mail', 'Cadastro', 'Papel', 'Ações'].map(label => <th key={label} className="py-2 pr-3">{label}</th>)}</tr></thead>
      <tbody>{list.data?.map(account => <tr key={account.id} className="border-b border-border/60">
        <td className="py-3 pr-3 font-semibold">{account.full_name || '—'}</td><td className="pr-3">{account.email}</td><td className="pr-3 whitespace-nowrap">{account.created_date ? new Date(account.created_date).toLocaleDateString('pt-BR') : '—'}</td><td className="pr-3">{account.role === 'admin' ? 'ADMIN' : 'STUDENT'}</td>
        <td><button disabled={account.id === user?.id || !!removing} onClick={() => remove(account)} className="font-bold text-destructive disabled:opacity-40">{removing === account.id ? 'Removendo...' : 'Remover'}</button></td>
      </tr>)}</tbody>
    </table>{list.data?.length === 0 && <p className="py-6 text-muted-foreground">Nenhum usuário encontrado.</p>}</div>}
  </section>;
}