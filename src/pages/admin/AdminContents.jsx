import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Search } from 'lucide-react';
import useAdminTopics, { useAdminSubjects } from '@/components/admin/useAdminTopics';
import Loader from '@/components/ds/Loader';

export default function AdminContents() {
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const list = useAdminTopics(search, subjectId);
  const subjectQuery = useAdminSubjects();
  const subjects = subjectQuery.data?.pages.flatMap(p => p.items) || [];
  const names = Object.fromEntries(subjects.map(s => [s.id, s.name]));
  const topics = list.data?.pages.flatMap(p => p.items) || [];
  return <section className="space-y-4">
    <h2 className="lito-title text-xl">Conteúdos existentes</h2>
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="relative"><span className="sr-only">Buscar conteúdo por nome</span><Search className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" /><input className="input pl-9" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar conteúdo por nome" /></label>
      <label><span className="sr-only">Filtrar por matéria</span><select className="input" value={subjectId} onChange={e => setSubjectId(e.target.value)}><option value="">Todas as matérias</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    </div>
    {subjectQuery.hasNextPage && <button className="lito-btn-soft" disabled={subjectQuery.isFetchingNextPage} onClick={() => subjectQuery.fetchNextPage()}>Carregar mais matérias</button>}
    {(list.isError || subjectQuery.isError) && <div role="alert" className="text-destructive">Não foi possível carregar os conteúdos ou matérias. <button className="underline" onClick={() => { list.refetch(); subjectQuery.refetch(); }}>Tentar novamente</button></div>}
    {list.isPending ? <Loader label="Carregando conteúdos..." /> : <div className="space-y-2" aria-busy={list.isFetching}>
      {!list.isError && topics.length === 0 && <p className="lito-card p-6 text-muted-foreground">Nenhum conteúdo encontrado para estes filtros.</p>}
      {topics.map(t => <article key={t.id} className="lito-card p-4 flex items-center gap-4">
        <div className="min-w-0 flex-1"><h3 className="font-bold break-words">{t.title}</h3><p className="text-sm text-muted-foreground">{names[t.subject_id] || 'Matéria não carregada'}{t.group ? ` · ${t.group}` : ''} · Ordem {t.order ?? 0}</p></div>
        <Link to={`/admin/conteudos/${t.id}`} className="lito-btn-soft shrink-0" aria-label={`Editar ${t.title}`}><Pencil className="w-4 h-4" /><span className="hidden sm:inline">Editar</span></Link>
      </article>)}
      {list.hasNextPage && <button className="lito-btn-soft" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage ? 'Carregando...' : 'Carregar mais conteúdos'}</button>}
    </div>}
  </section>;
}