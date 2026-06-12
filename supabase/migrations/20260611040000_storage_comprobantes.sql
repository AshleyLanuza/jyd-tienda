-- =============================================================================
-- Storage — Bucket de comprobantes de pago (SINPE / transferencias)
--
-- Qué: bucket "comprobantes" para las imágenes de comprobantes de pago.
-- Por qué: cada pago puede (opcionalmente) adjuntar su comprobante. La URL se
--          guarda en la tabla `adjuntos` (entidad_tipo = 'pago').
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('comprobantes', 'comprobantes', true)
on conflict (id) do nothing;

drop policy if exists "comprobantes_lectura_publica" on storage.objects;
create policy "comprobantes_lectura_publica"
  on storage.objects for select using (bucket_id = 'comprobantes');

drop policy if exists "comprobantes_subir_auth" on storage.objects;
create policy "comprobantes_subir_auth"
  on storage.objects for insert to authenticated with check (bucket_id = 'comprobantes');

drop policy if exists "comprobantes_actualizar_auth" on storage.objects;
create policy "comprobantes_actualizar_auth"
  on storage.objects for update to authenticated using (bucket_id = 'comprobantes');

drop policy if exists "comprobantes_borrar_auth" on storage.objects;
create policy "comprobantes_borrar_auth"
  on storage.objects for delete to authenticated using (bucket_id = 'comprobantes');
