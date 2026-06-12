-- =============================================================================
-- Plataforma JyD — Esquema inicial (PostgreSQL / Supabase)
-- Plataforma de gestion de negocio, agnostica al tipo de producto.
-- Jerarquia: Categoria -> Subcategoria -> Producto -> Variante (unidad de inventario)
--
-- Convenciones:
--   * PK uuid con gen_random_uuid()
--   * Dinero: numeric(14,2)
--   * Auditoria: creado_en / actualizado_en en tablas transaccionales; creado_por -> perfiles
--   * El inventario NO se modifica sin registrar un movimiento (ledger append-only)
--   * stock_actual y saldo_pendiente son CACHE mantenida por triggers
--   * Identificadores en espanol, sin enie ni tildes
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Extensiones
-- -----------------------------------------------------------------------------
create extension if not exists pgcrypto;       -- gen_random_uuid()
create extension if not exists pg_trgm;        -- busquedas por texto

-- -----------------------------------------------------------------------------
-- 1. Funcion auxiliar: mantener actualizado_en
-- -----------------------------------------------------------------------------
create or replace function public.set_actualizado_en()
returns trigger
language plpgsql
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tipos enumerados (dominios fijos del negocio)
-- -----------------------------------------------------------------------------
create type public.estado_producto   as enum ('activo', 'inactivo', 'descontinuado');
create type public.origen_pedido      as enum ('web', 'whatsapp', 'instagram', 'facebook', 'manual');
create type public.estado_pedido      as enum ('pendiente', 'confirmado', 'reservado', 'pagado', 'preparando', 'enviado', 'entregado', 'cancelado');
create type public.estado_cotizacion  as enum ('borrador', 'enviada', 'aceptada', 'rechazada', 'expirada');
create type public.metodo_pago        as enum ('sinpe', 'transferencia', 'efectivo', 'otro');
create type public.estado_cxc         as enum ('pendiente', 'parcial', 'pagado', 'vencido');
create type public.tipo_movimiento    as enum ('compra', 'venta', 'ajuste', 'devolucion', 'entrada_manual');
create type public.estado_reserva     as enum ('activa', 'liberada', 'cumplida');

-- =============================================================================
-- 3. Acceso y RBAC
-- =============================================================================

create table public.roles (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null unique,          -- administrador, vendedor, operador
  descripcion   text,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.permisos (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null unique,            -- p.ej. catalogo.gestionar, inventario.ajustar
  descripcion text,
  creado_en   timestamptz not null default now()
);

create table public.roles_permisos (
  rol_id     uuid not null references public.roles(id) on delete cascade,
  permiso_id uuid not null references public.permisos(id) on delete cascade,
  primary key (rol_id, permiso_id)
);

-- perfiles extiende auth.users (identidad nativa de Supabase)
create table public.perfiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  rol_id         uuid references public.roles(id),
  nombre_completo text,
  telefono       text,
  activo         boolean not null default true,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Crear automaticamente un perfil cuando se registra un usuario en auth.users.
-- Por seguridad, el rol por defecto es el de menor privilegio (operador).
create or replace function public.manejar_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rol_defecto uuid;
begin
  select id into rol_defecto from public.roles where nombre = 'operador' limit 1;
  insert into public.perfiles (id, nombre_completo, rol_id)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), rol_defecto);
  return new;
end;
$$;

create trigger trg_auth_usuario_creado
  after insert on auth.users
  for each row execute function public.manejar_nuevo_usuario();

-- =============================================================================
-- 4. Catalogo
-- =============================================================================

create table public.marcas (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null unique,
  logo_url      text,
  activo        boolean not null default true,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.categorias (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null unique,
  descripcion   text,
  imagen_url    text,
  activo        boolean not null default true,
  orden         int not null default 0,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.subcategorias (
  id            uuid primary key default gen_random_uuid(),
  categoria_id  uuid not null references public.categorias(id) on delete restrict,
  nombre        text not null,
  descripcion   text,
  imagen_url    text,
  activo        boolean not null default true,
  orden         int not null default 0,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (categoria_id, nombre)                -- nombre unico dentro de la categoria
);

create table public.productos (
  id              uuid primary key default gen_random_uuid(),
  subcategoria_id uuid not null references public.subcategorias(id) on delete restrict,
  marca_id        uuid references public.marcas(id) on delete set null,
  nombre          text not null,
  descripcion     text,
  estado          public.estado_producto not null default 'activo',
  destacado_desde timestamptz,                 -- ventana de destacado (reemplaza el flag booleano)
  destacado_hasta timestamptz,
  creado_por      uuid references public.perfiles(id),
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  constraint ventana_destacado_valida
    check (destacado_hasta is null or destacado_desde is null or destacado_hasta >= destacado_desde)
);

create table public.producto_imagenes (
  id          uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos(id) on delete cascade,
  imagen_url  text not null,
  es_primaria boolean not null default false,
  orden       int not null default 0,
  creado_en   timestamptz not null default now()
);

-- Solo una imagen primaria por producto
create unique index ux_producto_imagenes_primaria
  on public.producto_imagenes (producto_id)
  where es_primaria;

create table public.producto_variantes (
  id             uuid primary key default gen_random_uuid(),
  producto_id    uuid not null references public.productos(id) on delete cascade,
  nombre         text not null,               -- p.ej. 750ml, 100ml
  sku            text not null unique,
  precio_compra  numeric(14,2) not null default 0 check (precio_compra >= 0),
  precio_venta   numeric(14,2) not null default 0 check (precio_venta >= 0),
  descuento      numeric(14,2) not null default 0 check (descuento >= 0),
  stock_actual   int not null default 0,       -- CACHE: mantenido por trigger desde movimientos_inventario
  stock_reservado int not null default 0 check (stock_reservado >= 0),
  activo         boolean not null default true,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- =============================================================================
-- 5. Clientes (CRM) y etiquetas dinamicas
-- =============================================================================

create table public.clientes (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null,
  telefono      text not null unique,          -- identificador principal (WhatsApp, formato E.164)
  correo        text,
  direccion     text,
  notas         text,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.cliente_etiquetas (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null unique,          -- VIP, Mayorista, Moroso, etc. (gestionadas por admin)
  color         text,                          -- hex para el chip de UI
  activo        boolean not null default true,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.cliente_etiqueta_asignaciones (
  cliente_id   uuid not null references public.clientes(id) on delete cascade,
  etiqueta_id  uuid not null references public.cliente_etiquetas(id) on delete cascade,
  asignado_en  timestamptz not null default now(),
  asignado_por uuid references public.perfiles(id),
  primary key (cliente_id, etiqueta_id)
);

-- =============================================================================
-- 6. Ventas: cotizaciones y pedidos
-- =============================================================================

create table public.cotizaciones (
  id               uuid primary key default gen_random_uuid(),
  numero_cotizacion text not null unique,      -- p.ej. COT-2026-0001
  cliente_id       uuid not null references public.clientes(id) on delete restrict,
  fecha_emision    date not null default current_date,
  valido_hasta     date,
  estado           public.estado_cotizacion not null default 'borrador',
  subtotal         numeric(14,2) not null default 0 check (subtotal >= 0),
  descuento        numeric(14,2) not null default 0 check (descuento >= 0),
  total            numeric(14,2) not null default 0 check (total >= 0),
  notas            text,
  creado_por       uuid references public.perfiles(id),
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now()
);

create table public.cotizacion_items (
  id             uuid primary key default gen_random_uuid(),
  cotizacion_id  uuid not null references public.cotizaciones(id) on delete cascade,
  variante_id    uuid not null references public.producto_variantes(id) on delete restrict,
  cantidad       int not null check (cantidad > 0),
  precio_unitario numeric(14,2) not null check (precio_unitario >= 0),  -- snapshot del precio
  descuento      numeric(14,2) not null default 0 check (descuento >= 0),
  total_linea    numeric(14,2) not null check (total_linea >= 0)
);

create table public.pedidos (
  id             uuid primary key default gen_random_uuid(),
  numero_pedido  text not null unique,         -- p.ej. PED-2026-0001
  cliente_id     uuid not null references public.clientes(id) on delete restrict,
  cotizacion_id  uuid references public.cotizaciones(id) on delete set null,  -- origen si se convirtio
  origen         public.origen_pedido not null default 'manual',
  fecha_pedido   timestamptz not null default now(),
  estado         public.estado_pedido not null default 'pendiente',
  subtotal       numeric(14,2) not null default 0 check (subtotal >= 0),
  descuento      numeric(14,2) not null default 0 check (descuento >= 0),
  total          numeric(14,2) not null default 0 check (total >= 0),
  notas          text,
  creado_por     uuid references public.perfiles(id),
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.pedido_items (
  id             uuid primary key default gen_random_uuid(),
  pedido_id      uuid not null references public.pedidos(id) on delete cascade,
  variante_id    uuid not null references public.producto_variantes(id) on delete restrict,
  cantidad       int not null check (cantidad > 0),
  precio_unitario numeric(14,2) not null check (precio_unitario >= 0),  -- snapshot del precio
  descuento      numeric(14,2) not null default 0 check (descuento >= 0),
  total_linea    numeric(14,2) not null check (total_linea >= 0)
);

-- =============================================================================
-- 7. Inventario: ledger (fuente de verdad) y reservas
-- =============================================================================

create table public.movimientos_inventario (
  id             uuid primary key default gen_random_uuid(),
  variante_id    uuid not null references public.producto_variantes(id) on delete restrict,
  tipo           public.tipo_movimiento not null,
  cantidad       int not null check (cantidad <> 0),  -- con signo: + entra / - sale
  referencia_tipo text,                               -- 'pedido', 'compra', etc.
  referencia_id  uuid,                                -- enlace polimorfico al documento de origen
  notas          text,
  creado_por     uuid references public.perfiles(id),
  creado_en      timestamptz not null default now()
);

create table public.reservas_inventario (
  id          uuid primary key default gen_random_uuid(),
  pedido_id   uuid not null references public.pedidos(id) on delete cascade,
  variante_id uuid not null references public.producto_variantes(id) on delete restrict,
  cantidad    int not null check (cantidad > 0),
  estado      public.estado_reserva not null default 'activa',
  expira_en   timestamptz,
  creado_en   timestamptz not null default now()
);

-- =============================================================================
-- 8. Cuentas por cobrar y pagos
-- =============================================================================

create table public.cuentas_por_cobrar (
  id              uuid primary key default gen_random_uuid(),
  pedido_id       uuid not null unique references public.pedidos(id) on delete cascade,
  cliente_id      uuid not null references public.clientes(id) on delete restrict,
  monto_original  numeric(14,2) not null check (monto_original >= 0),
  saldo_pendiente numeric(14,2) not null default 0,   -- CACHE: recalculado desde pagos
  fecha_vencimiento date,
  estado          public.estado_cxc not null default 'pendiente',
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);

create table public.pagos (
  id                  uuid primary key default gen_random_uuid(),
  cuenta_por_cobrar_id uuid not null references public.cuentas_por_cobrar(id) on delete cascade,
  monto               numeric(14,2) not null check (monto > 0),
  metodo              public.metodo_pago not null,
  referencia          text,                   -- # de confirmacion SINPE / transferencia
  pagado_en           timestamptz not null default now(),
  registrado_por      uuid references public.perfiles(id),
  notas               text,
  creado_en           timestamptz not null default now()
);

-- =============================================================================
-- 9. Plantillas de mensaje (preparacion para WhatsApp; sin integracion aun)
-- =============================================================================

create table public.plantillas_mensaje (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null,
  tipo          text not null,                 -- pedido_recibido, recordatorio_pago, etc.
  contenido     text not null,                 -- soporta placeholders {{cliente_nombre}} ...
  activo        boolean not null default true,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Una sola plantilla activa por tipo de evento
create unique index ux_plantillas_mensaje_tipo_activo
  on public.plantillas_mensaje (tipo)
  where activo;

-- =============================================================================
-- 10. Adjuntos genericos (polimorficos)
-- =============================================================================

create table public.adjuntos (
  id           uuid primary key default gen_random_uuid(),
  entidad_tipo text not null,                  -- 'pedido', 'pago', 'producto', 'cotizacion', ...
  entidad_id   uuid not null,
  archivo_url  text not null,                  -- ruta en Supabase Storage
  archivo_nombre text not null,
  tipo_mime    text,
  subido_en    timestamptz not null default now(),
  subido_por   uuid references public.perfiles(id)
);

-- =============================================================================
-- 11. Configuracion de la empresa
-- =============================================================================

create table public.configuracion_empresa (
  id              uuid primary key default gen_random_uuid(),
  nombre_empresa  text not null,
  logo_url        text,
  whatsapp_numero text,
  correo          text,
  sinpe_info      text,
  direccion       text,
  actualizado_en  timestamptz not null default now()
);

create table public.cuentas_bancarias (
  id            uuid primary key default gen_random_uuid(),
  banco_nombre  text not null,
  numero_cuenta text not null,
  titular       text,
  tipo_cuenta   text,
  activo        boolean not null default true,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.redes_sociales (
  id            uuid primary key default gen_random_uuid(),
  plataforma    text not null,                 -- facebook, instagram, ...
  url           text not null,
  activo        boolean not null default true,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- =============================================================================
-- 12. Indices (las FK no se indexan automaticamente en PostgreSQL)
-- =============================================================================

-- Catalogo
create index ix_subcategorias_categoria   on public.subcategorias (categoria_id);
create index ix_productos_subcategoria     on public.productos (subcategoria_id);
create index ix_productos_marca            on public.productos (marca_id);
create index ix_productos_estado           on public.productos (estado);
create index ix_productos_destacado        on public.productos (destacado_hasta) where destacado_desde is not null;
create index ix_producto_imagenes_producto on public.producto_imagenes (producto_id);
create index ix_producto_variantes_producto on public.producto_variantes (producto_id);
create index ix_producto_variantes_stock   on public.producto_variantes (stock_actual) where activo;
create index ix_productos_nombre_trgm      on public.productos using gin (nombre gin_trgm_ops);

-- Clientes y etiquetas
create index ix_clientes_nombre_trgm       on public.clientes using gin (nombre gin_trgm_ops);
create index ix_asignaciones_etiqueta      on public.cliente_etiqueta_asignaciones (etiqueta_id);
create index ix_cliente_etiquetas_activo   on public.cliente_etiquetas (activo);

-- Ventas
create index ix_cotizaciones_cliente       on public.cotizaciones (cliente_id);
create index ix_cotizacion_items_cotizacion on public.cotizacion_items (cotizacion_id);
create index ix_cotizacion_items_variante  on public.cotizacion_items (variante_id);
create index ix_pedidos_cliente            on public.pedidos (cliente_id);
create index ix_pedidos_cotizacion         on public.pedidos (cotizacion_id);
create index ix_pedidos_estado_fecha       on public.pedidos (estado, fecha_pedido);
create index ix_pedidos_origen             on public.pedidos (origen);
create index ix_pedido_items_pedido        on public.pedido_items (pedido_id);
create index ix_pedido_items_variante      on public.pedido_items (variante_id);

-- Inventario
create index ix_mov_inventario_variante    on public.movimientos_inventario (variante_id, creado_en desc);
create index ix_mov_inventario_referencia  on public.movimientos_inventario (referencia_tipo, referencia_id);
create index ix_reservas_pedido            on public.reservas_inventario (pedido_id);
create index ix_reservas_variante          on public.reservas_inventario (variante_id);

-- Finanzas
create index ix_cxc_cliente                on public.cuentas_por_cobrar (cliente_id);
create index ix_cxc_estado_vencimiento     on public.cuentas_por_cobrar (estado, fecha_vencimiento);
create index ix_pagos_cxc                  on public.pagos (cuenta_por_cobrar_id);
create index ix_pagos_pagado_en            on public.pagos (pagado_en);

-- Adjuntos (ruta de acceso principal del modulo polimorfico)
create index ix_adjuntos_entidad           on public.adjuntos (entidad_tipo, entidad_id);
create index ix_adjuntos_subido_por        on public.adjuntos (subido_por);

-- =============================================================================
-- 13. Logica de negocio (triggers)
-- =============================================================================

-- 13.1 Sincronizacion de stock desde el ledger -------------------------------
create or replace function public.aplicar_movimiento_inventario()
returns trigger
language plpgsql
as $$
begin
  update public.producto_variantes
     set stock_actual = stock_actual + new.cantidad,
         actualizado_en = now()
   where id = new.variante_id;
  return new;
end;
$$;

create trigger trg_movimiento_inventario_stock
  after insert on public.movimientos_inventario
  for each row execute function public.aplicar_movimiento_inventario();

-- 13.2 Gestion de stock_reservado desde reservas -----------------------------
create or replace function public.aplicar_reserva()
returns trigger
language plpgsql
as $$
begin
  if (tg_op = 'INSERT') then
    if new.estado = 'activa' then
      update public.producto_variantes
         set stock_reservado = stock_reservado + new.cantidad, actualizado_en = now()
       where id = new.variante_id;
    end if;

  elsif (tg_op = 'UPDATE') then
    -- liberar la reserva anterior si estaba activa
    if old.estado = 'activa' then
      update public.producto_variantes
         set stock_reservado = stock_reservado - old.cantidad, actualizado_en = now()
       where id = old.variante_id;
    end if;
    -- aplicar la nueva si pasa a activa
    if new.estado = 'activa' then
      update public.producto_variantes
         set stock_reservado = stock_reservado + new.cantidad, actualizado_en = now()
       where id = new.variante_id;
    end if;

  elsif (tg_op = 'DELETE') then
    if old.estado = 'activa' then
      update public.producto_variantes
         set stock_reservado = stock_reservado - old.cantidad, actualizado_en = now()
       where id = old.variante_id;
    end if;
    return old;
  end if;
  return new;
end;
$$;

create trigger trg_reserva_stock
  after insert or update or delete on public.reservas_inventario
  for each row execute function public.aplicar_reserva();

-- 13.3 Recalcular saldo de cuentas por cobrar desde pagos --------------------
create or replace function public.recalcular_cuenta_por_cobrar(p_cxc_id uuid)
returns void
language plpgsql
as $$
declare
  v_pagado numeric(14,2);
  v_orig   numeric(14,2);
  v_venc   date;
  v_saldo  numeric(14,2);
  v_estado public.estado_cxc;
begin
  select monto_original, fecha_vencimiento into v_orig, v_venc
    from public.cuentas_por_cobrar where id = p_cxc_id;

  select coalesce(sum(monto), 0) into v_pagado
    from public.pagos where cuenta_por_cobrar_id = p_cxc_id;

  v_saldo := greatest(v_orig - v_pagado, 0);

  if v_saldo <= 0 then
    v_estado := 'pagado';
  elsif v_venc is not null and v_venc < current_date then
    v_estado := 'vencido';
  elsif v_pagado > 0 then
    v_estado := 'parcial';
  else
    v_estado := 'pendiente';
  end if;

  update public.cuentas_por_cobrar
     set saldo_pendiente = v_saldo,
         estado = v_estado,
         actualizado_en = now()
   where id = p_cxc_id;
end;
$$;

create or replace function public.trg_pago_recalcular()
returns trigger
language plpgsql
as $$
begin
  if (tg_op = 'DELETE') then
    perform public.recalcular_cuenta_por_cobrar(old.cuenta_por_cobrar_id);
    return old;
  else
    perform public.recalcular_cuenta_por_cobrar(new.cuenta_por_cobrar_id);
    return new;
  end if;
end;
$$;

create trigger trg_pagos_recalcular
  after insert or update or delete on public.pagos
  for each row execute function public.trg_pago_recalcular();

-- Inicializar el saldo al crear la cuenta por cobrar
create or replace function public.trg_cxc_inicializar_saldo()
returns trigger
language plpgsql
as $$
begin
  if (tg_op = 'INSERT') then
    new.saldo_pendiente := new.monto_original;
  end if;
  return new;
end;
$$;

create trigger trg_cxc_saldo_inicial
  before insert on public.cuentas_por_cobrar
  for each row execute function public.trg_cxc_inicializar_saldo();

-- 13.4 Marcar cuentas vencidas (ejecutar a diario con pg_cron) ---------------
create or replace function public.marcar_cuentas_vencidas()
returns void
language sql
as $$
  update public.cuentas_por_cobrar
     set estado = 'vencido', actualizado_en = now()
   where saldo_pendiente > 0
     and fecha_vencimiento is not null
     and fecha_vencimiento < current_date
     and estado <> 'vencido';
$$;

-- 13.5 Triggers actualizado_en en todas las tablas con esa columna -----------
create trigger trg_roles_actualizado            before update on public.roles                  for each row execute function public.set_actualizado_en();
create trigger trg_perfiles_actualizado         before update on public.perfiles               for each row execute function public.set_actualizado_en();
create trigger trg_marcas_actualizado           before update on public.marcas                 for each row execute function public.set_actualizado_en();
create trigger trg_categorias_actualizado       before update on public.categorias             for each row execute function public.set_actualizado_en();
create trigger trg_subcategorias_actualizado    before update on public.subcategorias          for each row execute function public.set_actualizado_en();
create trigger trg_productos_actualizado        before update on public.productos              for each row execute function public.set_actualizado_en();
create trigger trg_variantes_actualizado        before update on public.producto_variantes     for each row execute function public.set_actualizado_en();
create trigger trg_clientes_actualizado         before update on public.clientes               for each row execute function public.set_actualizado_en();
create trigger trg_cliente_etiquetas_actualizado before update on public.cliente_etiquetas     for each row execute function public.set_actualizado_en();
create trigger trg_cotizaciones_actualizado     before update on public.cotizaciones           for each row execute function public.set_actualizado_en();
create trigger trg_pedidos_actualizado          before update on public.pedidos                for each row execute function public.set_actualizado_en();
create trigger trg_cxc_actualizado              before update on public.cuentas_por_cobrar     for each row execute function public.set_actualizado_en();
create trigger trg_plantillas_actualizado       before update on public.plantillas_mensaje     for each row execute function public.set_actualizado_en();
create trigger trg_config_empresa_actualizado   before update on public.configuracion_empresa  for each row execute function public.set_actualizado_en();
create trigger trg_cuentas_banc_actualizado     before update on public.cuentas_bancarias      for each row execute function public.set_actualizado_en();
create trigger trg_redes_actualizado            before update on public.redes_sociales         for each row execute function public.set_actualizado_en();

-- =============================================================================
-- 14. Vistas
-- =============================================================================

-- 14.1 Helper: esta el producto destacado ahora mismo?
create or replace function public.es_producto_destacado(p_desde timestamptz, p_hasta timestamptz)
returns boolean
language sql
immutable
as $$
  select p_desde is not null
     and p_desde <= now()
     and (p_hasta is null or p_hasta >= now());
$$;

-- 14.2 Variantes disponibles (con stock real disponible)
create or replace view public.v_variantes_disponibles as
  select v.*, (v.stock_actual - v.stock_reservado) as stock_disponible
    from public.producto_variantes v
   where v.activo
     and (v.stock_actual - v.stock_reservado) > 0;

-- 14.3 Menu publico dinamico: solo categorias/subcategorias con producto disponible
create or replace view public.v_menu_publico as
  select c.id   as categoria_id,
         c.nombre as categoria_nombre,
         c.imagen_url as categoria_imagen,
         c.orden as categoria_orden,
         s.id   as subcategoria_id,
         s.nombre as subcategoria_nombre,
         s.imagen_url as subcategoria_imagen,
         s.orden as subcategoria_orden
    from public.categorias c
    join public.subcategorias s on s.categoria_id = c.id
   where c.activo and s.activo
     and exists (
       select 1
         from public.productos p
         join public.producto_variantes v on v.producto_id = p.id
        where p.subcategoria_id = s.id
          and p.estado = 'activo'
          and v.activo
          and (v.stock_actual - v.stock_reservado) > 0
     )
   order by c.orden, c.nombre, s.orden, s.nombre;

-- =============================================================================
-- 15. Row Level Security (RLS)
-- =============================================================================

-- Helper: rol del usuario autenticado
create or replace function public.rol_usuario_actual()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select r.nombre
    from public.perfiles p
    join public.roles r on r.id = p.rol_id
   where p.id = auth.uid();
$$;

create or replace function public.es_admin()
returns boolean
language sql
stable
as $$
  select public.rol_usuario_actual() = 'administrador';
$$;

-- Activar RLS en todas las tablas
alter table public.roles                          enable row level security;
alter table public.permisos                       enable row level security;
alter table public.roles_permisos                 enable row level security;
alter table public.perfiles                       enable row level security;
alter table public.marcas                         enable row level security;
alter table public.categorias                     enable row level security;
alter table public.subcategorias                  enable row level security;
alter table public.productos                      enable row level security;
alter table public.producto_imagenes              enable row level security;
alter table public.producto_variantes             enable row level security;
alter table public.clientes                       enable row level security;
alter table public.cliente_etiquetas              enable row level security;
alter table public.cliente_etiqueta_asignaciones  enable row level security;
alter table public.cotizaciones                   enable row level security;
alter table public.cotizacion_items               enable row level security;
alter table public.pedidos                        enable row level security;
alter table public.pedido_items                   enable row level security;
alter table public.movimientos_inventario         enable row level security;
alter table public.reservas_inventario            enable row level security;
alter table public.cuentas_por_cobrar             enable row level security;
alter table public.pagos                          enable row level security;
alter table public.plantillas_mensaje             enable row level security;
alter table public.adjuntos                       enable row level security;
alter table public.configuracion_empresa          enable row level security;
alter table public.cuentas_bancarias              enable row level security;
alter table public.redes_sociales                 enable row level security;

-- 15.1 Catalogo: lectura publica (anon) de lo activo; escritura solo autenticados
do $$
declare t text;
begin
  foreach t in array array[
    'marcas','categorias','subcategorias','productos','producto_imagenes','producto_variantes'
  ] loop
    execute format(
      'create policy %1$s_lectura_publica on public.%1$s for select to anon, authenticated using (true);',
      t);
    execute format(
      'create policy %1$s_escritura_auth on public.%1$s for all to authenticated using (true) with check (true);',
      t);
  end loop;
end$$;

-- 15.2 Empresa: lectura publica; escritura solo admin
create policy empresa_lectura_publica on public.configuracion_empresa for select to anon, authenticated using (true);
create policy empresa_escritura_admin on public.configuracion_empresa for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy banco_lectura_publica   on public.cuentas_bancarias    for select to anon, authenticated using (activo);
create policy banco_escritura_admin   on public.cuentas_bancarias    for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy redes_lectura_publica   on public.redes_sociales       for select to anon, authenticated using (activo);
create policy redes_escritura_admin   on public.redes_sociales       for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- 15.3 Perfiles: el usuario ve/edita el suyo; el admin todo
create policy perfiles_lectura_propia  on public.perfiles for select to authenticated using (id = auth.uid() or public.es_admin());
create policy perfiles_edicion_propia  on public.perfiles for update to authenticated using (id = auth.uid() or public.es_admin()) with check (id = auth.uid() or public.es_admin());
create policy perfiles_admin_total     on public.perfiles for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- 15.4 RBAC (roles/permisos): lectura autenticados; escritura admin
do $$
declare t text;
begin
  foreach t in array array['roles','permisos','roles_permisos'] loop
    execute format('create policy %1$s_lectura on public.%1$s for select to authenticated using (true);', t);
    execute format('create policy %1$s_admin   on public.%1$s for all to authenticated using (public.es_admin()) with check (public.es_admin());', t);
  end loop;
end$$;

-- 15.5 Operacion interna: acceso completo a usuarios autenticados
--      (la granularidad por permiso se puede endurecer luego con rol_usuario_actual())
do $$
declare t text;
begin
  foreach t in array array[
    'clientes','cliente_etiquetas','cliente_etiqueta_asignaciones',
    'cotizaciones','cotizacion_items','pedidos','pedido_items',
    'movimientos_inventario','reservas_inventario',
    'cuentas_por_cobrar','pagos','plantillas_mensaje','adjuntos'
  ] loop
    execute format(
      'create policy %1$s_auth_total on public.%1$s for all to authenticated using (true) with check (true);',
      t);
  end loop;
end$$;

-- =============================================================================
-- Fin del esquema
-- =============================================================================
