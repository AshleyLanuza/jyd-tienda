-- =============================================================================
-- Storage — Bucket de imágenes de categorías
--
-- Qué: crea el bucket público "categorias" y sus políticas.
-- Por qué: las categorías tienen imagen (requisito del diseño). El binario vive
--          en Storage; la tabla categorias solo guarda la URL en imagen_url.
-- Cómo: lectura pública; subir/editar/borrar solo usuarios autenticados.
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('categorias', 'categorias', true)
on conflict (id) do nothing;

drop policy if exists "img_categorias_lectura_publica" on storage.objects;
create policy "img_categorias_lectura_publica"
  on storage.objects for select
  using (bucket_id = 'categorias');

drop policy if exists "img_categorias_subir_auth" on storage.objects;
create policy "img_categorias_subir_auth"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'categorias');

drop policy if exists "img_categorias_actualizar_auth" on storage.objects;
create policy "img_categorias_actualizar_auth"
  on storage.objects for update to authenticated
  using (bucket_id = 'categorias');

drop policy if exists "img_categorias_borrar_auth" on storage.objects;
create policy "img_categorias_borrar_auth"
  on storage.objects for delete to authenticated
  using (bucket_id = 'categorias');
