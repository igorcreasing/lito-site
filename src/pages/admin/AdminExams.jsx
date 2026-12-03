import React from 'react';
import CrudManager from '@/components/admin/CrudManager';

export default function AdminExams() {
  return <CrudManager entity="PastExam" title="Provas oficiais do ENEM" sort="-year" defaults={{ year: new Date().getFullYear() }}
    columns={[{ key: 'year' }, { key: 'subject_id', subject: true }, { key: 'gabarito_url', render: e => e.gabarito_url ? 'Com gabarito' : 'Sem gabarito' }]}
    fields={[
      { key: 'year', label: 'Ano', type: 'number', required: true }, { key: 'title', label: 'Prova/caderno (ex.: 1º dia – Caderno Azul)', required: true },
      { key: 'subject_id', label: 'Área/matéria', type: 'subject' },
      { key: 'file_url', label: 'Link do PDF oficial da prova', type: 'url' }, { key: 'gabarito_url', label: 'Link do gabarito oficial', type: 'url' },
      { key: 'description', label: 'Observações / links oficiais', type: 'textarea' },
    ]} />;
}