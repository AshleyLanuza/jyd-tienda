import { supabase } from "../lib/supabase/cliente";
import type { EstadoPedido, PedidoDetalle, PedidoLista, PedidoNuevo } from "../dominio/modelos/pedido";

/**
 * Servicio de Pedidos.
 *
 * Lógica de inventario por estado (acordada como punto de partida):
 *  - "Reservado": crea reservas (stock_reservado sube, disponible baja). No
 *    descuenta stock real todavía — útil para pagos SINPE pendientes.
 *  - "Entregado": descuenta stock real con un movimiento de VENTA por línea y
 *    marca las reservas como cumplidas.
 *  - "Cancelado": libera las reservas activas.
 * Los triggers de la base de datos mantienen stock_actual y stock_reservado.
 */

function uno<T>(v: T | T[] | null): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

/** Número legible de pedido: PED-2026-XXXXXX (único por marca de tiempo). */
function generarNumero(): string {
  const anio = new Date().getFullYear();
  return `PED-${anio}-${Date.now().toString().slice(-6)}`;
}

export const pedidoService = {
  async listar(): Promise<PedidoLista[]> {
    const { data, error } = await supabase
      .from("pedidos")
      .select("id, numero_pedido, origen, fecha_pedido, estado, total, cliente:clientes ( nombre ), items:pedido_items ( id )")
      .order("fecha_pedido", { ascending: false });
    if (error) throw new Error(error.message);

    return ((data ?? []) as unknown as Array<{
      id: string;
      numero_pedido: string;
      origen: PedidoLista["origen"];
      fecha_pedido: string;
      estado: EstadoPedido;
      total: number;
      cliente: { nombre: string } | { nombre: string }[] | null;
      items: { id: string }[] | null;
    }>).map((f) => ({
      id: f.id,
      numero: f.numero_pedido,
      clienteNombre: uno(f.cliente)?.nombre ?? "—",
      origen: f.origen,
      fecha: f.fecha_pedido,
      estado: f.estado,
      total: f.total,
      cantidadItems: f.items?.length ?? 0,
    }));
  },

  async obtener(id: string): Promise<PedidoDetalle | null> {
    const { data, error } = await supabase
      .from("pedidos")
      .select(
        `id, numero_pedido, origen, fecha_pedido, estado, subtotal, descuento, total, notas,
         cliente:clientes ( nombre, telefono ),
         items:pedido_items ( id, cantidad, precio_unitario, total_linea, variante:producto_variantes ( producto:productos ( nombre ) ) )`,
      )
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;

    const f = data as unknown as {
      id: string;
      numero_pedido: string;
      origen: PedidoDetalle["origen"];
      fecha_pedido: string;
      estado: EstadoPedido;
      subtotal: number;
      descuento: number;
      total: number;
      notas: string | null;
      cliente: { nombre: string; telefono: string | null } | { nombre: string; telefono: string | null }[] | null;
      items: Array<{
        id: string;
        cantidad: number;
        precio_unitario: number;
        total_linea: number;
        variante: { producto: { nombre: string } | { nombre: string }[] | null } | Array<{ producto: unknown }> | null;
      }> | null;
    };
    const cliente = uno(f.cliente);

    return {
      id: f.id,
      numero: f.numero_pedido,
      clienteNombre: cliente?.nombre ?? "—",
      clienteTelefono: cliente?.telefono ?? null,
      origen: f.origen,
      fecha: f.fecha_pedido,
      estado: f.estado,
      subtotal: f.subtotal,
      descuento: f.descuento,
      total: f.total,
      notas: f.notas,
      items: (f.items ?? []).map((it) => {
        const variante = uno(it.variante as never) as { producto: unknown } | null;
        const producto = variante ? (uno(variante.producto as never) as { nombre: string } | null) : null;
        return {
          id: it.id,
          productoNombre: producto?.nombre ?? "—",
          cantidad: it.cantidad,
          precioUnitario: it.precio_unitario,
          totalLinea: it.total_linea,
        };
      }),
    };
  },

  /**
   * Crea un pedido manual: resuelve/crea cliente, líneas, reservas y la CONDICIÓN
   * DE PAGO. Si es "contado" se registra el pago completo (queda Pagado); si es
   * "crédito" se crea la cuenta por cobrar (con vencimiento y abono inicial opcional).
   */
  async crear(nuevo: PedidoNuevo, usuarioId: string): Promise<string> {
    if (nuevo.lineas.length === 0) throw new Error("Agrega al menos un producto.");

    // 1) Resolver cliente (existente o nuevo por teléfono único)
    const clienteId = await resolverCliente(nuevo);

    // 2) Totales
    const subtotal = nuevo.lineas.reduce((a, l) => a + l.precioUnitario * l.cantidad, 0);
    const total = Math.max(0, subtotal - nuevo.descuento);
    const contado = nuevo.condicionPago === "contado";
    // Estado inicial: contado -> Pagado; crédito -> Reservado (si reserva) o Pendiente.
    const estado: EstadoPedido = contado ? "pagado" : nuevo.reservar ? "reservado" : "pendiente";

    // 3) Pedido
    const { data: pedido, error: e1 } = await supabase
      .from("pedidos")
      .insert({
        numero_pedido: generarNumero(),
        cliente_id: clienteId,
        origen: nuevo.origen,
        estado,
        subtotal,
        descuento: nuevo.descuento,
        total,
        notas: nuevo.notas?.trim() || null,
        creado_por: usuarioId,
      })
      .select("id")
      .single();
    if (e1) throw new Error(e1.message);

    // 4) Líneas (snapshot del precio)
    const items = nuevo.lineas.map((l) => ({
      pedido_id: pedido.id,
      variante_id: l.varianteId,
      cantidad: l.cantidad,
      precio_unitario: l.precioUnitario,
      descuento: 0,
      total_linea: l.precioUnitario * l.cantidad,
    }));
    const { error: e2 } = await supabase.from("pedido_items").insert(items);
    if (e2) throw new Error(e2.message);

    // 5) Reservas de inventario (solo crédito con reserva marcada)
    if (!contado && nuevo.reservar) {
      const reservas = nuevo.lineas.map((l) => ({
        pedido_id: pedido.id,
        variante_id: l.varianteId,
        cantidad: l.cantidad,
        estado: "activa",
      }));
      const { error: e3 } = await supabase.from("reservas_inventario").insert(reservas);
      if (e3) throw new Error(e3.message);
    }

    // 6) Cuenta por cobrar (siempre) + pago inicial según condición
    const { data: cuenta, error: e4 } = await supabase
      .from("cuentas_por_cobrar")
      .insert({
        pedido_id: pedido.id,
        cliente_id: clienteId,
        monto_original: total,
        fecha_vencimiento: !contado ? nuevo.fechaVencimiento : null,
      })
      .select("id")
      .single();
    if (e4) throw new Error(e4.message);

    // Pago: contado = total; crédito = abono inicial (puede ser 0).
    const montoPago = contado ? total : Math.max(0, nuevo.abonoInicial);
    if (montoPago > 0) {
      const { error: e5 } = await supabase.from("pagos").insert({
        cuenta_por_cobrar_id: cuenta.id,
        monto: montoPago,
        metodo: nuevo.metodoPago,
        notas: contado ? "Pago de contado" : "Abono inicial",
        registrado_por: usuarioId,
      });
      if (e5) throw new Error(e5.message);
    }

    return pedido.id;
  },

  /** Cambia el estado y aplica los efectos de inventario correspondientes. */
  async cambiarEstado(id: string, nuevoEstado: EstadoPedido, usuarioId: string): Promise<void> {
    // Estado actual + líneas (variante y cantidad) para los efectos.
    const { data, error } = await supabase
      .from("pedidos")
      .select("estado, items:pedido_items ( variante_id, cantidad )")
      .eq("id", id)
      .single();
    if (error) throw new Error(error.message);

    const estadoActual = data.estado as EstadoPedido;
    const items = (data.items ?? []) as Array<{ variante_id: string; cantidad: number }>;
    if (estadoActual === nuevoEstado) return;

    const { error: eUpd } = await supabase.from("pedidos").update({ estado: nuevoEstado }).eq("id", id);
    if (eUpd) throw new Error(eUpd.message);

    // Pasa a Reservado: crear reservas si aún no hay activas.
    if (nuevoEstado === "reservado") {
      const { data: activas } = await supabase
        .from("reservas_inventario")
        .select("id")
        .eq("pedido_id", id)
        .eq("estado", "activa");
      if (!activas || activas.length === 0) {
        await supabase
          .from("reservas_inventario")
          .insert(items.map((it) => ({ pedido_id: id, variante_id: it.variante_id, cantidad: it.cantidad, estado: "activa" })));
      }
    }

    // Cancelado: liberar reservas activas.
    if (nuevoEstado === "cancelado") {
      await supabase.from("reservas_inventario").update({ estado: "liberada" }).eq("pedido_id", id).eq("estado", "activa");
    }

    // Entregado: descontar stock real (venta) y cumplir reservas.
    if (nuevoEstado === "entregado" && estadoActual !== "entregado") {
      const movimientos = items.map((it) => ({
        variante_id: it.variante_id,
        tipo: "venta",
        cantidad: -Math.abs(it.cantidad), // salida
        referencia_tipo: "pedido",
        referencia_id: id,
        notas: "Venta por pedido entregado",
        creado_por: usuarioId,
      }));
      const { error: eMov } = await supabase.from("movimientos_inventario").insert(movimientos);
      if (eMov) throw new Error(eMov.message);
      await supabase.from("reservas_inventario").update({ estado: "cumplida" }).eq("pedido_id", id).eq("estado", "activa");
    }
  },
};

/** Resuelve el cliente del pedido: usa el existente o crea uno por teléfono único. */
async function resolverCliente(nuevo: PedidoNuevo): Promise<string> {
  if (nuevo.clienteId) return nuevo.clienteId;
  if (!nuevo.clienteNuevo) throw new Error("Selecciona o crea un cliente.");

  const nombre = nuevo.clienteNuevo.nombre.trim();
  const telefono = nuevo.clienteNuevo.telefono.trim();
  if (!nombre || !telefono) throw new Error("El cliente nuevo necesita nombre y teléfono.");

  // ¿Ya existe por teléfono? (identificador único)
  const { data: existente } = await supabase.from("clientes").select("id").eq("telefono", telefono).maybeSingle();
  if (existente) return existente.id;

  const { data: creado, error } = await supabase.from("clientes").insert({ nombre, telefono }).select("id").single();
  if (error) throw new Error(error.message);
  return creado.id;
}
