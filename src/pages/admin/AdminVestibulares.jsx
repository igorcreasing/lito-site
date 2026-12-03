import React from 'react';
import CrudManager from '@/components/admin/CrudManager';
import { STATUS_INFO, STATUS_OPTIONS, vestStatus } from '@/lib/vestibularUtils';

export default function AdminVestibulares() {
  return <div className="space-y-6">
    <CrudManager entity="Vestibular" title="Vestibulares" titleField="exam_name" sort="exam_date"
      columns={[{ key: 'institution' }, { key: 'exam_date', render: v => v.exam_date ? `Prova ${v.exam_date}` : 'Sem data' }, { key: 'status_override', render: v => STATUS_INFO[vestStatus(v)].label + (v.status_override && v.status_override !== 'auto' ? ' (manual)' : '') }]}
      fields={[
        { key: 'institution', label: 'Instituição', required: true }, { key: 'exam_name', label: 'Vestibular', required: true },
        { key: 'exam_type', label: 'Tipo (ENEM, SiSU, Fuvest...)' }, { key: 'state', label: 'UF' }, { key: 'modality', label: 'Modalidade' },
        { key: 'fee', label: 'Taxa (R$)', type: 'number' },
        { key: 'status_override', label: 'Categoria na página Vestibulares', type: 'select', options: STATUS_OPTIONS },
        { key: 'registration_start', label: 'Início das inscrições', type: 'date' }, { key: 'registration_end', label: 'Fim das inscrições', type: 'date' },
        { key: 'exam_date', label: 'Data da prova', type: 'date' }, { key: 'last_updated', label: 'Atualizado em', type: 'date' },
        { key: 'official_url', label: 'Site oficial', type: 'url' }, { key: 'source', label: 'Fonte' }, { key: 'source_url', label: 'Link da fonte', type: 'url' },
      ]} />
    <CrudManager entity="CutScore" title="Notas de corte" titleField="course" sort="-year"
      columns={[{ key: 'institution' }, { key: 'year' }, { key: 'score' }]}
      fields={[
        { key: 'institution', label: 'Instituição', required: true }, { key: 'course', label: 'Curso', required: true },
        { key: 'year', label: 'Ano', type: 'number', required: true }, { key: 'score', label: 'Nota de corte', type: 'number', required: true },
        { key: 'modality', label: 'Modalidade' }, { key: 'state', label: 'UF' },
        { key: 'source', label: 'Fonte' }, { key: 'source_url', label: 'Link da fonte', type: 'url' },
      ]} />
  </div>;
}