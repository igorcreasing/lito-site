import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import Loader from '@/components/ds/Loader';
import AdminRecordForm from '@/components/admin/AdminRecordForm';
import useAdminRecords from '@/components/admin/useAdminRecords';
import { useAdminSubjects } from '@/components/admin/useAdminTopics';

export default function CrudManager({ entity, title, fields, titleField = 'title', sort = '-created_date', columns = [], allowDelete = true, defaults = {} }) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const list = useAdminRecords(entity, search, titleField, sort);
  const subjects = useAdminSubjects();
  const names = Object.fromEntries((subjects.data?.pages.flatMap(p => p.items) || []).map(s => [s.id, s.name]));
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-records', entity] });
  const remove = async item => {
    if (!window.confirm(`Excluir "${item[titleField]}"? Esta ação não pode ser desfeita.`)) return;
    setRemoving(item.id); setError('');
    try { await base44.entities[entity].delete(item.id); await refresh(); }
    catch (e) { setError(e.message || 'Não foi possível excluir.'); }
    finally { setRemoving(null); }
  };
  const items = list.data?.pages.flatMap(p => p.items) || [];
  return <section className="lito-card p-4 md:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 className="lito-title text-lg">{title}</h2><div className="flex gap-2"><input className="input max-w-xs" aria-label={`Buscar em ${title}`} placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} /><button className="lito-btn-primary py-2" onClick={() => setEditing({ ...defaults })}><Plus className="w-4 h-4" />Novo</button></div></div>
    {(error || list.isError) && <p role="alert" className="text-destructive">{error || 'Não foi possível carregar.'} <button onClick={() => list.refetch()} className="underline">Tentar novamente</button></p>}
    {list.isPending ? <Loader /> : <div className="divide-y divide-border">{items.map(item => <div key={item.id} className="flex items-center gap-3 py-3">
      <div className="flex-1 min-w-0"><p className="font-semibold truncate">{item[titleField] || '(sem título)'}</p><p className="text-xs text-muted-foreground truncate">{columns.map(c => c.subject ? names[item[c.key]] || '—' : c.render ? c.render(item) : item[c.key] ?? '—').join(' · ')}</p></div>
      <button className="p-2 rounded-xl hover:bg-muted" aria-label="Editar" onClick={() => setEditing({ ...item })}><Pencil className="w-4 h-4" /></button>
      {allowDelete && <button disabled={!!removing} className="p-2 rounded-xl text-destructive hover:bg-destructive/10 disabled:opacity-40" aria-label="Excluir" onClick={() => remove(item)}><Trash2 className="w-4 h-4" /></button>}
    </div>)}{!list.isError && !items.length && <p className="py-10 text-center text-muted-foreground">Nenhum registro encontrado.</p>}</div>}
    {list.hasNextPage && <button disabled={list.isFetchingNextPage} className="lito-btn-soft mt-4" onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage ? 'Carregando...' : 'Carregar mais'}</button>}
    {editing && <AdminRecordForm entity={entity} title={title} fields={fields} record={editing} onClose={() => setEditing(null)} onSaved={refresh} />}
  </section>;
}