-- =============================================================================
-- Recetas de cocteles
--
-- 1. `recetas`: nombre, preparacion, foto y cual es el coctel de la semana (solo una).
-- 2. `receta_ingredientes`: cada ingrediente es un producto del catalogo (producto_id) o
--    texto libre para lo que no se vende (jugo, hielo, limon).
-- 3. `guardar_receta`: guarda receta + ingredientes juntos; si algo falla no queda a medias.
-- 4. Bucket "recetas" para las fotos.
-- 5. Receta inicial: la que hoy muestra la portada.
--
-- Solo agrega cosas nuevas: no modifica productos, pedidos ni clientes.
-- Es idempotente: se puede ejecutar mas de una vez sin romper nada.
-- =============================================================================

create table if not exists public.recetas (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null check (trim(nombre) <> ''),
  preparacion    text not null default '',
  imagen_url     text,
  es_semana      boolean not null default false,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Como maximo una receta marcada como coctel de la semana
create unique index if not exists recetas_una_por_semana on public.recetas (es_semana) where es_semana;

create table if not exists public.receta_ingredientes (
  id          uuid primary key default gen_random_uuid(),
  receta_id   uuid not null references public.recetas(id) on delete cascade,
  -- Si se borra el producto, el ingrediente queda como texto con su nombre.
  producto_id uuid references public.productos(id) on delete set null,
  nombre      text not null check (trim(nombre) <> ''),
  cantidad    text not null default '',
  orden       int not null default 0
);
create index if not exists receta_ingredientes_receta on public.receta_ingredientes (receta_id, orden);
create index if not exists receta_ingredientes_producto on public.receta_ingredientes (producto_id);

drop trigger if exists trg_recetas_actualizado on public.recetas;
create trigger trg_recetas_actualizado
  before update on public.recetas
  for each row execute function public.set_actualizado_en();

-- Permisos iguales a los del catalogo: lectura publica, escritura con sesion iniciada
alter table public.recetas enable row level security;
alter table public.receta_ingredientes enable row level security;

drop policy if exists "recetas_lectura_publica" on public.recetas;
create policy "recetas_lectura_publica" on public.recetas for select to anon, authenticated using (true);
drop policy if exists "recetas_escritura_auth" on public.recetas;
create policy "recetas_escritura_auth" on public.recetas for all to authenticated using (true) with check (true);

drop policy if exists "receta_ingredientes_lectura_publica" on public.receta_ingredientes;
create policy "receta_ingredientes_lectura_publica" on public.receta_ingredientes for select to anon, authenticated using (true);
drop policy if exists "receta_ingredientes_escritura_auth" on public.receta_ingredientes;
create policy "receta_ingredientes_escritura_auth" on public.receta_ingredientes for all to authenticated using (true) with check (true);

-- Guarda la receta y reemplaza sus ingredientes en una sola transaccion.
-- p_ingredientes: [{"producto_id": uuid|null, "nombre": text, "cantidad": text}, ...] en orden.
-- Corre con los permisos de quien la llama, asi que respeta las politicas de arriba.
create or replace function public.guardar_receta(
  p_id uuid, p_nombre text, p_preparacion text, p_imagen_url text, p_es_semana boolean, p_ingredientes jsonb
)
returns uuid
language plpgsql
set search_path = public
as $$
declare v_id uuid := p_id;
begin
  if p_es_semana then
    update recetas set es_semana = false where es_semana and id is distinct from p_id;
  end if;

  if v_id is null then
    insert into recetas (nombre, preparacion, imagen_url, es_semana)
    values (trim(p_nombre), trim(p_preparacion), p_imagen_url, p_es_semana)
    returning id into v_id;
  else
    update recetas
       set nombre = trim(p_nombre), preparacion = trim(p_preparacion), imagen_url = p_imagen_url, es_semana = p_es_semana
     where id = v_id;
    if not found then
      raise exception 'La receta ya no existe.';
    end if;
  end if;

  delete from receta_ingredientes where receta_id = v_id;
  insert into receta_ingredientes (receta_id, producto_id, nombre, cantidad, orden)
  select v_id, nullif(i.valor->>'producto_id', '')::uuid, trim(i.valor->>'nombre'), trim(coalesce(i.valor->>'cantidad', '')), i.orden::int
    from jsonb_array_elements(p_ingredientes) with ordinality as i(valor, orden);
  return v_id;
end;
$$;

revoke execute on function public.guardar_receta(uuid, text, text, text, boolean, jsonb) from public, anon;
grant execute on function public.guardar_receta(uuid, text, text, text, boolean, jsonb) to authenticated;

-- Fotos: lectura publica, subida con sesion iniciada
insert into storage.buckets (id, name, public) values ('recetas', 'recetas', true) on conflict (id) do nothing;
drop policy if exists "img_recetas_lectura_publica" on storage.objects;
create policy "img_recetas_lectura_publica" on storage.objects for select using (bucket_id = 'recetas');
drop policy if exists "img_recetas_subir_auth" on storage.objects;
create policy "img_recetas_subir_auth" on storage.objects for insert to authenticated with check (bucket_id = 'recetas');

-- Receta inicial (solo si todavia no hay ninguna)
do $$
declare v_id uuid; v_producto uuid;
begin
  if exists (select 1 from public.recetas) then return; end if;
  select id into v_producto from public.productos where nombre ilike 'flor de ca_a coco%' order by creado_en limit 1;
  insert into public.recetas (nombre, preparacion, es_semana)
  values ('Coco y piña', 'Mezcla todo con mucho hielo y sírvelo en vaso corto, con una rodaja de limón.', true)
  returning id into v_id;
  insert into public.receta_ingredientes (receta_id, producto_id, nombre, cantidad, orden) values
    (v_id, v_producto, 'Flor de Caña Coco', '60 ml', 1),
    (v_id, null, 'Jugo de piña', '120 ml', 2),
    (v_id, null, 'Hielo', '', 3),
    (v_id, null, 'Limón', '1 rodaja', 4);
end$$;
