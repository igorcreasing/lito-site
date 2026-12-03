import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from '@/components/ui/use-toast';
import AdminField from '@/components/admin/AdminField';
import { topicFields } from '@/components/admin/topicFields';

export default function TopicEditForm({ topic, subjects }) {
  const [form, setForm] = useState(() => ({ ...topic }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const save = async e => {
    e.preventDefault(); setError('');
    if (!form.title?.trim() || !form.subject_id) { setError('Informe o título e a matéria.'); return; }
    setSaving(true);
    try {
      const user = await base44.auth.me();
      if (user.role !== 'admin') throw new Error('A edição é permitida somente ao administrador.');
      const payload = {};
      for (const { key } of topicFields) if (form[key] !== topic[key]) payload[key] = form[key];
      if ('title' in payload) payload.title = payload.title.trim();
      if ('order' in payload && !Number.isFinite(payload.order)) throw new Error('Informe uma ordem numérica.');
      if ('difficulty' in payload && !payload.difficulty) throw new Error('Selecione uma dificuldade.');
      if (Object.keys(payload).length) await base44.entities.Topic.update(topic.id, payload);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['admin-topics'] }), queryClient.invalidateQueries({ queryKey: ['admin-topic', topic.id] })]);
      toast({ title: 'Conteúdo salvo com sucesso', description: 'As Trilhas e Aprender utilizam este mesmo conteúdo.' });
      navigate('/admin/conteudos');
    } catch (err) { setError(err.message || 'Não foi possível salvar. Tente novamente.'); }
    finally { setSaving(false); }
  };
  return <form onSubmit={save} className="lito-card p-4 md:p-6 space-y-5">
    <h2 className="lito-title text-xl">Editar conteúdo</h2>
    {form.long_content_url && <p className="text-sm text-muted-foreground bg-muted p-3 rounded-xl">Aprender exibe a aula completa do link Markdown abaixo. Resumo e teoria são campos separados e não substituem o texto desse arquivo.</p>}
    <fieldset disabled={saving} className="grid md:grid-cols-2 gap-4">
      {topicFields.map(field => <AdminField key={field.key} field={field} value={form[field.key]} subjects={subjects} onChange={value => setForm(f => ({ ...f, [field.key]: value }))} />)}
    </fieldset>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-3"><button type="submit" disabled={saving} className="lito-btn-primary">{saving ? 'Salvando...' : 'Salvar alterações'}</button><button type="button" disabled={saving} className="lito-btn-soft" onClick={() => navigate('/admin/conteudos')}>Cancelar</button></div>
  </form>;
}