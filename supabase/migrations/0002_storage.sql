-- Pasta pública para fotos de perfil e anexos
insert into storage.buckets (id, name, public) values ('uploads', 'uploads', true) on conflict (id) do nothing;

create policy "uploads_leitura_publica" on storage.objects for select using (bucket_id = 'uploads');
create policy "uploads_envio_proprio" on storage.objects for insert to authenticated
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "uploads_apagar_proprio" on storage.objects for delete to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
