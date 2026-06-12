-- =============================================================================
-- Storage — Bucket de imágenes de productos
--
-- Qué: crea el bucket público "productos" y sus políticas de acceso.
-- Por qué: las fotos de producto se guardan en Supabase Storage; en la tabla
--          producto_imagenes solo se guarda la URL pública.
-- Cómo: lectura pública (catálogo visible para todos), escritura/edición/borrado
--       solo para usuarios autenticados (personal del panel).
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do nothing;

-- Lectura pública de las imágenes del bucket
drop policy if exists "img_productos_lectura_publica" on storage.objects;
create policy "img_productos_lectura_publica"
  on storage.objects for select
  using (bucket_id = 'productos');

-- Subir imágenes: solo autenticados
drop policy if exists "img_productos_subir_auth" on storage.objects;
create policy "img_productos_subir_auth"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'productos');

-- Actualizar imágenes: solo autenticados
drop policy if exists "img_productos_actualizar_auth" on storage.objects;
create policy "img_productos_actualizar_auth"
  on storage.objects for update to authenticated
  using (bucket_id = 'productos');

-- Borrar imágenes: solo autenticados
drop policy if exists "img_productos_borrar_auth" on storage.objects;
create policy "img_productos_borrar_auth"
  on storage.objects for delete to authenticated
  using (bucket_id = 'productos');
