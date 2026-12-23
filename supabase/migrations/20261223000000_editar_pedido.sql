-- =============================================================================
-- Editar pedidos
--
-- Funcion `editar_pedido`: cambia cliente, canal, fecha, lineas, descuento y notas de
-- un pedido y deja CUADRADO todo lo que depende de el, en una sola transaccion (si algo
-- falla, no se guarda nada):
--   * Lineas: las que siguen conservan su costo_unitario (snapshot); las nuevas lo toman
--     del trigger trg_pedido_items_costo.
--   * Reservas activas: se rehacen con las cantidades nuevas.
--   * Stock: si el pedido ya desconto inventario (fue entregado), se registra un
--     movimiento solo por la DIFERENCIA de cada producto.
--   * Cuenta por cobrar: monto = nuevo total; saldo y estado se recalculan.
--   * Estado del pedido: pagado <-> por cobrar segun quede el saldo.
--
-- Es idempotente: se puede ejecutar mas de una vez sin romper nada.
-- =============================================================================

create or replace function public.editar_pedido(
  p_pedido_id           uuid,
  p_cliente_id          uuid,
  p_origen              public.origen_pedido,
  p_fecha_pedido        timestamptz,
  p_descuento           numeric,
  p_notas               text,
  p_fecha_vencimiento   date,
  p_items               jsonb,    -- [{ id | null, variante_id, cantidad, precio_unitario }]
  p_ajustar_pago_contado boolean default false
)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_pedido         public.pedidos%rowtype;
  v_cuenta         public.cuentas_por_cobrar%rowtype;
  v_estado         public.estado_pedido;
  v_subtotal       numeric(14,2);
  v_total          numeric(14,2);
  v_pagado         numeric(14,2);
  v_saldo          numeric(14,2);
  v_tenia_reservas boolean;
begin
  select * into v_pedido from public.pedidos where id = p_pedido_id for update;
  if not found then
    raise exception 'El pedido no existe.';
  end if;
  if v_pedido.estado = 'cancelado' then
    raise exception 'Un pedido cancelado no se puede editar.';
  end if;

  -- ---------------------------------------------------------------------------
  -- Validaciones de las lineas
  -- ---------------------------------------------------------------------------
  if coalesce(jsonb_array_length(p_items), 0) = 0 then
    raise exception 'El pedido debe tener al menos un producto.';
  end if;
  if exists (
    select 1
      from jsonb_to_recordset(p_items) as n(id uuid, variante_id uuid, cantidad int, precio_unitario numeric)
     where n.variante_id is null
        or coalesce(n.cantidad, 0) <= 0
        or coalesce(n.precio_unitario, 0) <= 0
  ) then
    raise exception 'Todos los productos deben tener cantidad y precio mayores a cero.';
  end if;
  -- Una linea con id debe seguir existiendo en ESTE pedido y con el mismo producto.
  if exists (
    select 1
      from jsonb_to_recordset(p_items) as n(id uuid, variante_id uuid)
     where n.id is not null
       and not exists (
         select 1 from public.pedido_items i
          where i.id = n.id and i.pedido_id = p_pedido_id and i.variante_id = n.variante_id
       )
  ) then
    raise exception 'El pedido cambió mientras lo editabas. Vuelve a abrirlo e intenta de nuevo.';
  end if;

  select sum(n.cantidad * n.precio_unitario) into v_subtotal
    from jsonb_to_recordset(p_items) as n(cantidad int, precio_unitario numeric);

  if coalesce(p_descuento, 0) < 0 or coalesce(p_descuento, 0) > v_subtotal then
    raise exception 'El descuento debe estar entre 0 y el subtotal.';
  end if;
  v_total := v_subtotal - coalesce(p_descuento, 0);

  -- ---------------------------------------------------------------------------
  -- Stock: solo si este pedido ya desconto inventario. Se compara lo que habia
  -- con lo nuevo, por eso va ANTES de tocar las lineas.
  -- ---------------------------------------------------------------------------
  if exists (
    select 1 from public.movimientos_inventario
     where referencia_tipo = 'pedido' and referencia_id = p_pedido_id
  ) then
    insert into public.movimientos_inventario
      (variante_id, tipo, cantidad, referencia_tipo, referencia_id, notas, creado_por)
    select d.variante_id,
           (case when sum(d.cantidad) > 0 then 'devolucion' else 'venta' end)::public.tipo_movimiento,
           sum(d.cantidad),
           'pedido',
           p_pedido_id,
           'Ajuste por edición de pedido',
           auth.uid()
      from (
        select i.variante_id, i.cantidad
          from public.pedido_items i
         where i.pedido_id = p_pedido_id
        union all
        select n.variante_id, -n.cantidad
          from jsonb_to_recordset(p_items) as n(variante_id uuid, cantidad int)
      ) d
     group by d.variante_id
    having sum(d.cantidad) <> 0;
  end if;

  -- ---------------------------------------------------------------------------
  -- Lineas
  -- ---------------------------------------------------------------------------
  delete from public.pedido_items i
   where i.pedido_id = p_pedido_id
     and not exists (
       select 1 from jsonb_to_recordset(p_items) as n(id uuid) where n.id = i.id
     );

  update public.pedido_items i
     set cantidad        = n.cantidad,
         precio_unitario = n.precio_unitario,
         descuento       = 0,
         total_linea     = n.cantidad * n.precio_unitario
    from jsonb_to_recordset(p_items) as n(id uuid, cantidad int, precio_unitario numeric)
   where i.id = n.id
     and i.pedido_id = p_pedido_id;

  insert into public.pedido_items (pedido_id, variante_id, cantidad, precio_unitario, descuento, total_linea)
  select p_pedido_id, n.variante_id, n.cantidad, n.precio_unitario, 0, n.cantidad * n.precio_unitario
    from jsonb_to_recordset(p_items) as n(id uuid, variante_id uuid, cantidad int, precio_unitario numeric)
   where n.id is null;

  -- ---------------------------------------------------------------------------
  -- Reservas activas: se rehacen (el trigger ajusta stock_reservado)
  -- ---------------------------------------------------------------------------
  delete from public.reservas_inventario where pedido_id = p_pedido_id and estado = 'activa';
  v_tenia_reservas := found;
  if v_tenia_reservas then
    insert into public.reservas_inventario (pedido_id, variante_id, cantidad, estado)
    select p_pedido_id, i.variante_id, sum(i.cantidad), 'activa'
      from public.pedido_items i
     where i.pedido_id = p_pedido_id
     group by i.variante_id;
  end if;

  -- ---------------------------------------------------------------------------
  -- Cuenta por cobrar y pagos
  -- ---------------------------------------------------------------------------
  v_estado := v_pedido.estado;

  select * into v_cuenta from public.cuentas_por_cobrar where pedido_id = p_pedido_id for update;
  if found then
    -- Venta de contado: su unico pago lo genero el sistema por el total del pedido.
    if p_ajustar_pago_contado
       and (select count(*) from public.pagos where cuenta_por_cobrar_id = v_cuenta.id) = 1 then
      if v_total <= 0 then
        raise exception 'El total de un pedido de contado debe ser mayor a cero.';
      end if;
      update public.pagos
         set monto = v_total
       where cuenta_por_cobrar_id = v_cuenta.id
         and notas = 'Pago de contado';
    end if;

    select coalesce(sum(monto), 0) into v_pagado
      from public.pagos where cuenta_por_cobrar_id = v_cuenta.id;

    -- No se puede bajar el total por debajo de lo que el cliente ya pago.
    if v_total < v_pagado and v_total < v_pedido.total then
      raise exception 'El nuevo total no puede ser menor a lo que el cliente ya pagó.';
    end if;

    update public.cuentas_por_cobrar
       set monto_original    = v_total,
           cliente_id        = p_cliente_id,
           fecha_vencimiento = p_fecha_vencimiento
     where id = v_cuenta.id;
    perform public.recalcular_cuenta_por_cobrar(v_cuenta.id);

    select saldo_pendiente into v_saldo from public.cuentas_por_cobrar where id = v_cuenta.id;

    if v_estado = 'pagado' and v_cuenta.saldo_pendiente <= 0 and v_saldo > 0 then
      -- Estaba pagado y ahora queda debiendo.
      v_estado := case when v_tenia_reservas then 'reservado' else 'confirmado' end;
    elsif v_estado in ('pendiente', 'confirmado', 'reservado') and v_cuenta.saldo_pendiente > 0 and v_saldo <= 0 then
      -- Lo ya abonado cubre el nuevo total.
      v_estado := 'pagado';
    end if;
  end if;

  update public.pedidos
     set cliente_id   = p_cliente_id,
         origen       = p_origen,
         fecha_pedido = coalesce(p_fecha_pedido, fecha_pedido),
         estado       = v_estado,
         subtotal     = v_subtotal,
         descuento    = coalesce(p_descuento, 0),
         total        = v_total,
         notas        = nullif(trim(p_notas), '')
   where id = p_pedido_id;
end;
$$;

-- Solo usuarios del panel (la tienda publica usa el rol anon).
revoke execute on function public.editar_pedido(uuid, uuid, public.origen_pedido, timestamptz, numeric, text, date, jsonb, boolean) from public, anon;
grant  execute on function public.editar_pedido(uuid, uuid, public.origen_pedido, timestamptz, numeric, text, date, jsonb, boolean) to authenticated;

-- Que la API de Supabase reconozca la funcion de inmediato.
notify pgrst, 'reload schema';
