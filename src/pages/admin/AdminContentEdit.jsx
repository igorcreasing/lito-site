import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAdminTopic, useAdminSubjects } from '@/components/admin/useAdminTopics';
import TopicEditForm from '@/components/admin/TopicEditForm';
import Loader from '@/components/ds/Loader';

export default function AdminContentEdit() {
  const { topicId } = useParams();
  const topic = useAdminTopic(topicId);
  const subjectQuery = useAdminSubjects();
  const subjects = subjectQuery.data?.pages.flatMap(p => p.items) || [];
  if (topic.isPending || subjectQuery.isPending) return <Loader label="Abrindo conteúdo..." />;
  return <div className="space-y-4">
    <Link to="/admin/conteudos" className="text-sm font-semibold text-primary hover:underline">Voltar aos conteúdos</Link>
    {topic.isError || subjectQuery.isError ? <div role="alert" className="lito-card p-5 text-destructive">Não foi possível abrir o conteúdo ou suas matérias. <button className="underline" onClick={() => { topic.refetch(); subjectQuery.refetch(); }}>Tentar novamente</button></div> : !topic.data ? <p>Conteúdo não encontrado.</p> : <>
      {subjectQuery.hasNextPage && <button className="lito-btn-soft" disabled={subjectQuery.isFetchingNextPage} onClick={() => subjectQuery.fetchNextPage()}>Carregar mais matérias</button>}
      <TopicEditForm key={topicId} topic={topic.data} subjects={subjects} />
    </>}
  </div>;
}