-- =============================================================================
-- Fecha real en que se agrego cada articulo a un pedido
--
-- `pedido_items.agregado_en`: la pone SIEMPRE la base de datos (fecha y hora del servidor)
-- y no se puede cambiar despues, para que sirva como evidencia en el estado de cuenta.
--   * Articulos nuevos (al crear o editar un pedido): momento real en que se guardaron.
--   * Articulos que ya existian: no hay registro de cuando se agregaron, asi que toman
--     la fecha del pedido.
--
-- Es idempotente: se puede ejecutar mas de una vez sin romper nada.
-- =============================================================================

alter table public.pedido_items add column if not exists agregado_en timestamptz;

update public.pedido_items i
   set agregado_en = p.fecha_pedido
  from public.pedidos p
 where p.id = i.pedido_id
   and i.agregado_en is null;

alter table public.pedido_items alter column agregado_en set default now();
alter table public.pedido_items alter column agregado_en set not null;

create or replace function public.fijar_fecha_agregado()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.agregado_en := now();
  else
    new.agregado_en := old.agregado_en;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_pedido_items_agregado on public.pedido_items;
create trigger trg_pedido_items_agregado
  before insert or update on public.pedido_items
  for each row execute function public.fijar_fecha_agregado();

-- Que la API de Supabase reconozca la columna de inmediato.
notify pgrst, 'reload schema';
