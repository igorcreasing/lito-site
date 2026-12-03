import React from 'react';
import CrudManager from '@/components/admin/CrudManager';

export default function AdminMaterials() {
  return <CrudManager entity="VideoLesson" title="Materiais da Biblioteca"
    columns={[{ key: 'subject_id', subject: true }, { key: 'channel' }]}
    fields={[
      { key: 'title', label: 'Título', required: true }, { key: 'subject_id', label: 'Matéria', type: 'subject', required: true },
      { key: 'youtube_url', label: 'Link (YouTube)', type: 'url', required: true }, { key: 'channel', label: 'Canal/autor' },
      { key: 'duration', label: 'Duração' }, { key: 'description', label: 'Descrição', type: 'textarea' },
    ]} />;
}