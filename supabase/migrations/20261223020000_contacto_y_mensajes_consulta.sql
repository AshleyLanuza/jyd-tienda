-- =============================================================================
-- Contacto de WhatsApp y mensajes de consulta en `configuracion`
--
-- Ejecutar DESPUES de 20261223010000_configuracion_y_pedidos_activos.sql.
--
-- 1. Nuevas claves: ContactoWhatsApp (numero o link), ConsultaProducto y ConsultaGeneral.
--    ContactoWhatsApp reemplaza a configuracion_empresa.whatsapp_numero.
--    Los mensajes admiten variables (@NombreTienda, @Producto, @Precio) que la app
--    reemplaza al momento de abrir WhatsApp.
-- 2. Cualquier usuario con sesion iniciada (y activo) puede EDITAR los valores y subir el
--    logo. Crear o borrar claves sigue siendo solo de administradores.
--
-- Es idempotente: se puede ejecutar mas de una vez sin romper nada.
-- =============================================================================

insert into public.configuracion (key, value, descripcion) values
  ('ContactoWhatsApp',
   coalesce((select trim(whatsapp_numero) from public.configuracion_empresa limit 1), ''),
   'Número o link de WhatsApp al que escriben los clientes desde la tienda. Ej.: 8888 8888 o https://wa.me/50688888888'),
  ('ConsultaProducto',
   'Hola @NombreTienda, me interesa el producto @Producto.',
   'Mensaje que envía el cliente con el botón "Consultar por WhatsApp" de un producto.'),
  ('ConsultaGeneral',
   'Hola @NombreTienda, quisiera asesoría para una compra.',
   'Mensaje que envía el cliente con el botón "Comprar por WhatsApp" de la página de inicio.')
on conflict (key) do nothing;

-- Usuario con sesion y perfil activo.
create or replace function public.es_usuario_activo()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and activo);
$$;

drop policy if exists "configuracion_edicion_usuarios" on public.configuracion;
create policy "configuracion_edicion_usuarios"
  on public.configuracion for update to authenticated
  using (public.es_usuario_activo()) with check (public.es_usuario_activo());

drop policy if exists "tienda_subir_usuarios" on storage.objects;
create policy "tienda_subir_usuarios"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'tienda' and public.es_usuario_activo());
