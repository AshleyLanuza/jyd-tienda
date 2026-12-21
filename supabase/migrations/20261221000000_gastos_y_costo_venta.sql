-- =============================================================================
-- Reportes: gastos operativos + costo de lo vendido
--
-- 1. Tabla `gastos`: gasolina, viáticos, hospedaje, etc. Se restan de la ganancia
--    del mes en que ocurren (Reporte mensual). Cualquier usuario autenticado.
-- 2. `pedido_items.costo_unitario`: guarda el precio de compra AL MOMENTO de vender
--    (snapshot), para que cambiar el costo de un producto no altere meses pasados.
--
-- Es idempotente: se puede ejecutar más de una vez sin romper nada.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Gastos
-- -----------------------------------------------------------------------------
create table if not exists public.gastos (
  id              uuid primary key default gen_random_uuid(),
  fecha           date not null default current_date,
  tipo            text not null check (tipo in ('gasolina', 'viaticos', 'hospedaje', 'peajes', 'envio', 'otro')),
  monto           numeric(14,2) not null check (monto > 0),
  descripcion     text,
  comprobante_url text,                                  -- foto de la factura (bucket "comprobantes")
  creado_por      uuid references public.perfiles(id),
  creado_en       timestamptz not null default now()
);

create index if not exists ix_gastos_fecha on public.gastos (fecha);

alter table public.gastos enable row level security;

drop policy if exists "gastos_solo_admin" on public.gastos;
drop policy if exists "gastos_autenticados" on public.gastos;
create policy "gastos_autenticados"
  on public.gastos for all to authenticated
  using (true)
  with check (true);

-- -----------------------------------------------------------------------------
-- 2. Costo de lo vendido (snapshot en cada línea de pedido)
-- -----------------------------------------------------------------------------
alter table public.pedido_items
  add column if not exists costo_unitario numeric(14,2) check (costo_unitario >= 0);

-- Al crear una línea, si no trae costo, se copia el precio de compra actual de la variante.
create or replace function public.fijar_costo_unitario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.costo_unitario is null then
    select precio_compra into new.costo_unitario
      from public.producto_variantes
     where id = new.variante_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_pedido_items_costo on public.pedido_items;
create trigger trg_pedido_items_costo
  before insert on public.pedido_items
  for each row execute function public.fijar_costo_unitario();

-- Pedidos existentes: toman el precio de compra actual (no había histórico).
-- Las líneas que queden en 0 se calculan en el reporte con el costo actual del
-- producto, así que se corrigen solas cuando completes los precios de compra.
update public.pedido_items pi
   set costo_unitario = v.precio_compra
  from public.producto_variantes v
 where v.id = pi.variante_id
   and pi.costo_unitario is null;
