import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminField from '@/components/admin/AdminField';
import { useAdminSubjects } from '@/components/admin/useAdminTopics';

export default function AdminRecordForm({ entity, title, fields, record, onClose, onSaved }) {
  const [form, setForm] = useState(record);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const subjects = useAdminSubjects();
  const save = async event => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const data = Object.fromEntries(fields.filter(f => form[f.key] !== undefined).map(f => [f.key, form[f.key]]));
      if (record.id) await base44.entities[entity].update(record.id, data);
      else await base44.entities[entity].create(data);
      await onSaved(); onClose();
    } catch (e) { setError(e.message || 'Não foi possível salvar.'); }
    finally { setSaving(false); }
  };
  return <Dialog open onOpenChange={open => !open && !saving && onClose()}>
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{record.id ? 'Editar' : 'Novo'} — {title}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <fieldset disabled={saving} className="grid md:grid-cols-2 gap-3">
          {fields.map(field => <AdminField key={field.key} field={field} subjects={subjects.data?.pages.flatMap(p => p.items) || []} value={form[field.key]} onChange={value => setForm(f => ({ ...f, [field.key]: value }))} />)}
        </fieldset>
        {subjects.hasNextPage && <button type="button" className="lito-btn-soft" disabled={subjects.isFetchingNextPage} onClick={() => subjects.fetchNextPage()}>Carregar mais matérias</button>}
        {subjects.isError && <p role="alert" className="text-destructive">Não foi possível carregar as matérias. <button type="button" onClick={() => subjects.refetch()}>Tentar novamente</button></p>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" disabled={saving} className="lito-btn-soft" onClick={onClose}>Cancelar</button><button disabled={saving} className="lito-btn-primary">{saving ? 'Salvando...' : 'Salvar'}</button></div>
      </form>
    </DialogContent>
  </Dialog>;
}