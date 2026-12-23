-- =============================================================================
-- Visitas de la tienda (Reportes -> Visitas)
--
-- 1. Tabla `visitas`: una fila por pagina de la tienda que abre un visitante.
--    No guarda datos personales: `visitante` es un codigo al azar del navegador.
-- 2. `registrar_visita`: unica forma de agregar visitas. No cuenta al personal (usuarios
--    con sesion) ni repite la misma pagina del mismo visitante en menos de 30 minutos.
-- 3. `reporte_visitas`: totales, visitas por dia y articulos mas vistos de un periodo.
--
-- Es idempotente: se puede ejecutar mas de una vez sin romper nada.
-- =============================================================================

create table if not exists public.visitas (
  id          bigint generated always as identity primary key,
  creado_en   timestamptz not null default now(),
  visitante   uuid not null,
  pagina      text not null check (pagina in ('inicio', 'catalogo', 'producto', 'carrito', 'confirmacion')),
  producto_id uuid references public.productos(id) on delete cascade,
  constraint visita_producto_valida check ((pagina = 'producto') = (producto_id is not null))
);

create index if not exists ix_visitas_creado_en on public.visitas (creado_en);
create index if not exists ix_visitas_visitante on public.visitas (visitante, creado_en);
create index if not exists ix_visitas_producto  on public.visitas (producto_id);

-- Solo lectura, y solo para usuarios activos. Nadie escribe directo en la tabla.
alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;
grant select on public.visitas to authenticated;

drop policy if exists "visitas_lectura_usuarios" on public.visitas;
create policy "visitas_lectura_usuarios"
  on public.visitas for select to authenticated
  using ((select public.es_usuario_activo()));

create or replace function public.registrar_visita(p_visitante uuid, p_pagina text, p_producto_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null or p_visitante is null then
    return;
  end if;
  -- Un enlace viejo a un producto que ya no existe no es un error: solo no se cuenta.
  if p_producto_id is not null and not exists (select 1 from public.productos where id = p_producto_id) then
    return;
  end if;

  -- Evita que dos llamadas simultaneas del mismo visitante se cuenten dos veces.
  perform pg_advisory_xact_lock(hashtextextended(p_visitante::text, 0));
  if exists (
    select 1 from public.visitas
     where visitante = p_visitante
       and pagina = p_pagina
       and producto_id is not distinct from p_producto_id
       and creado_en > now() - interval '30 minutes'
  ) then
    return;
  end if;

  insert into public.visitas (visitante, pagina, producto_id) values (p_visitante, p_pagina, p_producto_id);
end;
$$;

revoke execute on function public.registrar_visita(uuid, text, uuid) from public;
grant  execute on function public.registrar_visita(uuid, text, uuid) to anon, authenticated;

-- Periodo [p_desde, p_hasta) en hora de Costa Rica. Respeta las politicas de quien consulta.
create or replace function public.reporte_visitas(p_desde date, p_hasta date)
returns jsonb
language sql
stable
set search_path = public
as $$
  with v as materialized (
    select visitante, pagina, producto_id,
           (creado_en at time zone 'America/Costa_Rica')::date as dia
      from public.visitas
     where creado_en >= p_desde::timestamp at time zone 'America/Costa_Rica'
       and creado_en <  p_hasta::timestamp at time zone 'America/Costa_Rica'
  )
  select jsonb_build_object(
    'visitas',        (select count(*) from v),
    'visitantes',     (select count(distinct visitante) from v),
    'vistasArticulos', (select count(*) from v where pagina = 'producto'),
    'porDia', (
      select coalesce(jsonb_agg(jsonb_build_object('fecha', d.dia, 'visitas', d.n) order by d.dia), '[]'::jsonb)
        from (select g::date as dia, (select count(*) from v where v.dia = g::date) as n
                from generate_series(p_desde::timestamp, p_hasta::timestamp - interval '1 day', interval '1 day') g) d
    ),
    'articulos', (
      select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nombre', a.nombre, 'vistas', a.vistas, 'visitantes', a.visitantes)
                                order by a.vistas desc, a.visitantes desc, a.nombre), '[]'::jsonb)
        from (select p.id, p.nombre, count(*) as vistas, count(distinct v.visitante) as visitantes
                from v join public.productos p on p.id = v.producto_id
               group by p.id, p.nombre) a
    )
  );
$$;

revoke execute on function public.reporte_visitas(date, date) from public, anon;
grant  execute on function public.reporte_visitas(date, date) to authenticated;

-- Que la API de Supabase reconozca los cambios de inmediato.
notify pgrst, 'reload schema';
