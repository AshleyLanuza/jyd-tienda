-- =============================================================================
-- Visitas: con que dispositivo entran y de donde llegan
--
-- Agrega a `visitas` cuatro categorias simples: dispositivo, sistema, navegador y origen.
-- No se guarda la IP, la ubicacion ni el texto completo que envia el navegador.
-- Las visitas anteriores quedan vacias y el reporte las muestra como "Sin dato".
--
-- Requiere 20261223050000_visitas_tienda.sql.
-- Es idempotente: se puede ejecutar mas de una vez sin romper nada.
-- =============================================================================

alter table public.visitas
  add column if not exists dispositivo text check (dispositivo in ('celular', 'tableta', 'computadora')),
  add column if not exists sistema     text check (sistema in ('android', 'ios', 'windows', 'mac', 'linux', 'otro')),
  add column if not exists navegador   text check (navegador in ('chrome', 'safari', 'samsung', 'edge', 'firefox', 'opera', 'instagram', 'facebook', 'tiktok', 'otro')),
  add column if not exists origen      text check (origen in ('directo', 'instagram', 'facebook', 'whatsapp', 'tiktok', 'google', 'otro'));

-- Reemplaza la version de 3 parametros. Los nuevos son opcionales: quien tenga abierta
-- la version anterior de la tienda sigue contando.
drop function if exists public.registrar_visita(uuid, text, uuid);

create or replace function public.registrar_visita(
  p_visitante   uuid,
  p_pagina      text,
  p_producto_id uuid default null,
  p_dispositivo text default null,
  p_sistema     text default null,
  p_navegador   text default null,
  p_origen      text default null
)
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

  insert into public.visitas (visitante, pagina, producto_id, dispositivo, sistema, navegador, origen)
  values (p_visitante, p_pagina, p_producto_id, p_dispositivo, p_sistema, p_navegador, p_origen);
end;
$$;

revoke execute on function public.registrar_visita(uuid, text, uuid, text, text, text, text) from public;
grant  execute on function public.registrar_visita(uuid, text, uuid, text, text, text, text) to anon, authenticated;

-- Periodo [p_desde, p_hasta) en hora de Costa Rica. Respeta las politicas de quien consulta.
create or replace function public.reporte_visitas(p_desde date, p_hasta date)
returns jsonb
language sql
stable
set search_path = public
as $$
  with v as materialized (
    select visitante, pagina, producto_id, creado_en, dispositivo, sistema, navegador, origen,
           (creado_en at time zone 'America/Costa_Rica')::date as dia
      from public.visitas
     where creado_en >= p_desde::timestamp at time zone 'America/Costa_Rica'
       and creado_en <  p_hasta::timestamp at time zone 'America/Costa_Rica'
  ),
  -- Cada visitante cuenta una vez: su primera visita del periodo que tenga estos datos.
  u as materialized (
    select distinct on (visitante) visitante, dispositivo, sistema, navegador, origen
      from v
     order by visitante, (dispositivo is null), creado_en
  ),
  grupos as (
    select c.tipo, c.valor, count(*) as n
      from u cross join lateral (values
        ('dispositivos', u.dispositivo), ('sistemas', u.sistema),
        ('navegadores', u.navegador), ('origenes', u.origen)
      ) as c(tipo, valor)
     group by c.tipo, c.valor
  ),
  listas as (
    select tipo, jsonb_agg(jsonb_build_object('valor', valor, 'visitantes', n) order by n desc, valor) as lista
      from grupos group by tipo
  )
  select jsonb_build_object(
    'visitas',        (select count(*) from v),
    'visitantes',     (select count(*) from u),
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
    ),
    'dispositivos', coalesce((select lista from listas where tipo = 'dispositivos'), '[]'::jsonb),
    'sistemas',     coalesce((select lista from listas where tipo = 'sistemas'), '[]'::jsonb),
    'navegadores',  coalesce((select lista from listas where tipo = 'navegadores'), '[]'::jsonb),
    'origenes',     coalesce((select lista from listas where tipo = 'origenes'), '[]'::jsonb)
  );
$$;

revoke execute on function public.reporte_visitas(date, date) from public, anon;
grant  execute on function public.reporte_visitas(date, date) to authenticated;

-- Que la API de Supabase reconozca los cambios de inmediato.
notify pgrst, 'reload schema';
