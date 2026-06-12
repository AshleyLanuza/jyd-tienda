-- =============================================================================
-- Plataforma JyD — Datos semilla (seed)
-- Roles, permisos, configuracion de empresa y plantillas de mensaje base.
-- Idempotente: usa ON CONFLICT para poder re-ejecutarse sin duplicar.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Roles
-- -----------------------------------------------------------------------------
insert into public.roles (nombre, descripcion) values
  ('administrador', 'Acceso total a la plataforma'),
  ('vendedor',      'Gestiona clientes, cotizaciones, pedidos y pagos'),
  ('operador',      'Operacion de inventario y preparacion de pedidos')
on conflict (nombre) do nothing;

-- -----------------------------------------------------------------------------
-- Permisos (codigos granulares para RBAC)
-- -----------------------------------------------------------------------------
insert into public.permisos (codigo, descripcion) values
  ('catalogo.gestionar',      'Crear/editar categorias, productos y variantes'),
  ('clientes.gestionar',      'Crear/editar clientes y etiquetas'),
  ('cotizaciones.gestionar',  'Crear/editar cotizaciones'),
  ('pedidos.gestionar',       'Crear/editar pedidos'),
  ('inventario.ajustar',      'Registrar movimientos de inventario'),
  ('pagos.gestionar',         'Registrar pagos y cuentas por cobrar'),
  ('reportes.ver',            'Ver dashboards y reportes'),
  ('configuracion.gestionar', 'Editar configuracion de la empresa'),
  ('usuarios.gestionar',      'Gestionar usuarios y roles')
on conflict (codigo) do nothing;

-- -----------------------------------------------------------------------------
-- Asignacion rol -> permisos
-- -----------------------------------------------------------------------------
-- Administrador: todos los permisos
insert into public.roles_permisos (rol_id, permiso_id)
select r.id, p.id
  from public.roles r
  cross join public.permisos p
 where r.nombre = 'administrador'
on conflict do nothing;

-- Vendedor: ventas, clientes, cotizaciones, pagos, reportes y catalogo
insert into public.roles_permisos (rol_id, permiso_id)
select r.id, p.id
  from public.roles r
  join public.permisos p
    on p.codigo in ('clientes.gestionar','cotizaciones.gestionar','pedidos.gestionar',
                    'pagos.gestionar','reportes.ver','catalogo.gestionar')
 where r.nombre = 'vendedor'
on conflict do nothing;

-- Operador: inventario, pedidos y reportes
insert into public.roles_permisos (rol_id, permiso_id)
select r.id, p.id
  from public.roles r
  join public.permisos p
    on p.codigo in ('inventario.ajustar','pedidos.gestionar','reportes.ver')
 where r.nombre = 'operador'
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- Configuracion de la empresa (fila unica)
-- -----------------------------------------------------------------------------
insert into public.configuracion_empresa (nombre_empresa, whatsapp_numero, correo)
select 'JyD', '', ''
where not exists (select 1 from public.configuracion_empresa);

-- -----------------------------------------------------------------------------
-- Plantillas de mensaje base (para futura integracion con WhatsApp)
-- -----------------------------------------------------------------------------
insert into public.plantillas_mensaje (nombre, tipo, contenido) values
  ('Pedido recibido',      'pedido_recibido',
   'Hola {{cliente_nombre}}, recibimos tu pedido {{numero_pedido}}. Gracias!'),
  ('Pedido confirmado',    'pedido_confirmado',
   'Hola {{cliente_nombre}}, tu pedido {{numero_pedido}} fue confirmado. Total: {{total}}.'),
  ('Pedido enviado',       'pedido_enviado',
   'Hola {{cliente_nombre}}, tu pedido {{numero_pedido}} va en camino.'),
  ('Recordatorio de pago', 'recordatorio_pago',
   'Hola {{cliente_nombre}}, tienes un saldo pendiente de {{saldo}} del pedido {{numero_pedido}}.'),
  ('Cotizacion enviada',   'cotizacion_enviada',
   'Hola {{cliente_nombre}}, te enviamos la cotizacion {{numero_cotizacion}}, valida hasta {{valido_hasta}}.')
on conflict do nothing;
