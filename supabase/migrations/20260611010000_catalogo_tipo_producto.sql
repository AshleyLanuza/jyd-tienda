-- =============================================================================
-- Catálogo — Clasificación unificada del producto
--
-- Qué: agrega la columna `tipo` a productos.
-- Por qué: el diseño trata los productos como un módulo unificado donde cada
--          producto se configura como Normal / Promoción / Combo / Destacado.
--          Esa clasificación no se podía derivar por completo de las columnas
--          existentes (no había forma de marcar un "combo"), así que se persiste.
-- Cómo: columna text con CHECK (no enum, para poder ampliar tipos a futuro sin
--       migración de tipo) + índice para filtrar por tipo en la lista de productos.
-- =============================================================================

alter table public.productos
  add column if not exists tipo text not null default 'normal'
  check (tipo in ('normal', 'promo', 'combo', 'destacado'));

create index if not exists ix_productos_tipo on public.productos (tipo);
