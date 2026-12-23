-- =============================================================================
-- Configuracion (clave/valor) + desactivar pedidos
--
-- 1. Tabla `configuracion` (key, value, descripcion): textos y datos de la tienda.
--    La app pide un `key` y recibe su `value`, siempre texto.
--    OJO: es de LECTURA PUBLICA (la tienda muestra nombre y logo a cualquier visitante).
--    No guardar aqui contrasenas ni datos privados.
--    NombreTienda y LogoTienda reemplazan a configuracion_empresa.nombre_empresa y logo_url.
-- 2. Bucket "tienda" para la imagen del logo.
-- 3. `pedidos.activo`: un pedido desactivado (p. ej. una prueba) no suma en ventas, cobros,
--    reportes ni historial del cliente, y devuelve el inventario que habia tomado.
--
-- Es idempotente: se puede ejecutar mas de una vez sin romper nada.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Configuracion
-- -----------------------------------------------------------------------------
create table if not exists public.configuracion (
  key            text primary key,
  value          text not null default '',
  descripcion    text,
  actualizado_en timestamptz not null default now()
);

drop trigger if exists trg_configuracion_actualizado on public.configuracion;
create trigger trg_configuracion_actualizado
  before update on public.configuracion
  for each row execute function public.set_actualizado_en();

alter table public.configuracion enable row level security;

drop policy if exists "configuracion_lectura_publica" on public.configuracion;
create policy "configuracion_lectura_publica"
  on public.configuracion for select to anon, authenticated using (true);

drop policy if exists "configuracion_escritura_admin" on public.configuracion;
create policy "configuracion_escritura_admin"
  on public.configuracion for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Valores iniciales. Si la clave ya existe se respeta lo que tenga.
insert into public.configuracion (key, value, descripcion) values
  ('NombreTienda',
   coalesce((select nullif(trim(nombre_empresa), '') from public.configuracion_empresa limit 1), 'JyD'),
   'Nombre de la tienda. Se muestra en la tienda, el panel, los informes y los mensajes.'),
  ('LogoTienda',
   coalesce((select trim(logo_url) from public.configuracion_empresa limit 1), ''),
   'Imagen del logo. Si está vacío se muestra el nombre de la tienda.'),
  ('ResumenPedido',
   'Muchas gracias por confiar en nosotros, te adjuntamos el detalle de pedido',
   'Mensaje que acompaña la imagen al compartir un pedido.'),
  ('EstadoCuenta',
   'Muchas gracias por confiar en nosotros, te adjuntamos tu estado de cuenta',
   'Mensaje que acompaña la imagen al compartir el estado de cuenta desde Cobros.'),
  ('HistorialCliente',
   'Muchas gracias por confiar en nosotros, te adjuntamos el detalle de tus compras y abonos',
   'Mensaje que acompaña la imagen al compartir las compras y abonos de un cliente.')
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- 2. Bucket del logo: lectura publica, escritura solo administradores
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('tienda', 'tienda', true)
on conflict (id) do nothing;

drop policy if exists "tienda_lectura_publica" on storage.objects;
create policy "tienda_lectura_publica"
  on storage.objects for select using (bucket_id = 'tienda');

drop policy if exists "tienda_subir_admin" on storage.objects;
create policy "tienda_subir_admin"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'tienda' and public.es_admin());

-- -----------------------------------------------------------------------------
-- 3. Pedidos activos / desactivados
-- -----------------------------------------------------------------------------
alter table public.pedidos
  add column if not exists activo boolean not null default true,
  -- Si tenia inventario reservado al desactivarlo, para volver a reservarlo al activarlo.
  add column if not exists desactivado_con_reservas boolean not null default false;

-- Un pedido desactivado no se puede modificar (editar, cambiar estado) sin activarlo antes.
create or replace function public.proteger_pedido_desactivado()
returns trigger
language plpgsql
as $$
begin
  if not old.activo and not new.activo then
    raise exception 'El pedido está desactivado. Actívalo para poder modificarlo.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_pedidos_proteger_desactivado on public.pedidos;
create trigger trg_pedidos_proteger_desactivado
  before update on public.pedidos
  for each row execute function public.proteger_pedido_desactivado();

create or replace function public.cambiar_activo_pedido(p_pedido_id uuid, p_activo boolean)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_pedido         public.pedidos%rowtype;
  v_tenia_reservas boolean;
begin
  select * into v_pedido from public.pedidos where id = p_pedido_id for update;
  if not found then
    raise exception 'El pedido no existe.';
  end if;
  if v_pedido.activo = p_activo then
    return;
  end if;

  if not p_activo then
    -- Devuelve el stock que este pedido haya descontado (neto de sus movimientos).
    insert into public.movimientos_inventario
      (variante_id, tipo, cantidad, referencia_tipo, referencia_id, notas, creado_por)
    select m.variante_id,
           (case when sum(m.cantidad) < 0 then 'devolucion' else 'venta' end)::public.tipo_movimiento,
           -sum(m.cantidad), 'pedido', p_pedido_id, 'Pedido desactivado', auth.uid()
      from public.movimientos_inventario m
     where m.referencia_tipo = 'pedido' and m.referencia_id = p_pedido_id
     group by m.variante_id
    having sum(m.cantidad) <> 0;

    update public.reservas_inventario set estado = 'liberada'
     where pedido_id = p_pedido_id and estado = 'activa';
    v_tenia_reservas := found;

    update public.pedidos
       set activo = false, desactivado_con_reservas = v_tenia_reservas
     where id = p_pedido_id;
  else
    update public.pedidos
       set activo = true, desactivado_con_reservas = false
     where id = p_pedido_id;

    -- Vuelve a descontar el stock, solo si el pedido ya lo habia descontado.
    if v_pedido.estado <> 'cancelado' and exists (
      select 1 from public.movimientos_inventario
       where referencia_tipo = 'pedido' and referencia_id = p_pedido_id
    ) then
      insert into public.movimientos_inventario
        (variante_id, tipo, cantidad, referencia_tipo, referencia_id, notas, creado_por)
      select i.variante_id, 'venta', -sum(i.cantidad), 'pedido', p_pedido_id, 'Pedido reactivado', auth.uid()
        from public.pedido_items i
       where i.pedido_id = p_pedido_id
       group by i.variante_id;
    end if;

    if v_pedido.desactivado_con_reservas then
      insert into public.reservas_inventario (pedido_id, variante_id, cantidad, estado)
      select p_pedido_id, i.variante_id, sum(i.cantidad), 'activa'
        from public.pedido_items i
       where i.pedido_id = p_pedido_id
       group by i.variante_id;
    end if;
  end if;
end;
$$;

revoke execute on function public.cambiar_activo_pedido(uuid, boolean) from public, anon;
grant  execute on function public.cambiar_activo_pedido(uuid, boolean) to authenticated;

-- Que la API de Supabase reconozca los cambios de inmediato.
notify pgrst, 'reload schema';
