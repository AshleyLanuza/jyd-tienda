import { supabase } from "../lib/supabase/cliente";
import { presentacionVisible } from "../dominio/mapeadores/productoMapper";
import { NOTA_PAGO_CONTADO } from "../dominio/modelos/pedido";
import type { EstadoPedido, PedidoDetalle, PedidoEdicion, PedidoLista, PedidoNuevo } from "../dominio/modelos/pedido";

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

/** Pagado por completo. Sin cuenta por cobrar (saldo undefined) solo queda guiarse por el estado. */
export function estaSaldado(estado: EstadoPedido, saldo: number | undefined): boolean {
  return saldo === undefined ? estado === "pagado" : saldo <= 0;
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
      .select("id, numero_pedido, origen, fecha_pedido, estado, activo, total, cliente:clientes ( nombre ), items:pedido_items ( id ), cuenta:cuentas_por_cobrar ( saldo_pendiente )")
      .order("fecha_pedido", { ascending: false });
    if (error) throw new Error(error.message);

    return ((data ?? []) as unknown as Array<{
      id: string;
      numero_pedido: string;
      origen: PedidoLista["origen"];
      fecha_pedido: string;
      estado: EstadoPedido;
      activo: boolean;
      total: number;
      cliente: { nombre: string } | { nombre: string }[] | null;
      items: { id: string }[] | null;
      cuenta: { saldo_pendiente: number } | { saldo_pendiente: number }[] | null;
    }>).map((f) => ({
      id: f.id,
      numero: f.numero_pedido,
      clienteNombre: uno(f.cliente)?.nombre ?? "—",
      origen: f.origen,
      fecha: f.fecha_pedido,
      estado: f.estado,
      activo: f.activo,
      total: f.total,
      cantidadItems: f.items?.length ?? 0,
      saldado: estaSaldado(f.estado, uno(f.cuenta)?.saldo_pendiente),
    }));
  },

  async obtener(id: string): Promise<PedidoDetalle | null> {
    const { data, error } = await supabase
      .from("pedidos")
      .select(
        `id, numero_pedido, origen, fecha_pedido, estado, activo, subtotal, descuento, total, notas,
         cliente:clientes ( id, nombre, telefono ),
         items:pedido_items ( id, cantidad, precio_unitario, total_linea, agregado_en, variante_id, variante:producto_variantes ( nombre, producto:productos ( id, nombre ) ) )`,
      )
      .eq("id", id)
      .order("agregado_en", { referencedTable: "items" })
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;

    const f = data as unknown as {
      id: string;
      numero_pedido: string;
      origen: PedidoDetalle["origen"];
      fecha_pedido: string;
      estado: EstadoPedido;
      activo: boolean;
      subtotal: number;
      descuento: number;
      total: number;
      notas: string | null;
      cliente: { id: string; nombre: string; telefono: string | null } | { id: string; nombre: string; telefono: string | null }[] | null;
      items: Array<{
        id: string;
        cantidad: number;
        precio_unitario: number;
        total_linea: number;
        agregado_en: string;
        variante_id: string;
        variante: { nombre: string; producto: unknown } | Array<{ nombre: string; producto: unknown }> | null;
      }> | null;
    };
    const cliente = uno(f.cliente);

    return {
      id: f.id,
      numero: f.numero_pedido,
      clienteId: cliente?.id ?? "",
      clienteNombre: cliente?.nombre ?? "—",
      clienteTelefono: cliente?.telefono ?? null,
      origen: f.origen,
      fecha: f.fecha_pedido,
      estado: f.estado,
      activo: f.activo,
      subtotal: f.subtotal,
      descuento: f.descuento,
      total: f.total,
      notas: f.notas,
      items: (f.items ?? []).map((it) => {
        const variante = uno(it.variante as never) as { nombre: string; producto: unknown } | null;
        const producto = variante ? (uno(variante.producto as never) as { id: string; nombre: string } | null) : null;
        return {
          id: it.id,
          varianteId: it.variante_id,
          productoId: producto?.id ?? "",
          productoNombre: producto?.nombre ?? "—",
          presentacion: presentacionVisible(variante?.nombre),
          cantidad: it.cantidad,
          precioUnitario: it.precio_unitario,
          totalLinea: it.total_linea,
          agregadoEn: it.agregado_en,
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
    // Estado inicial: crédito -> Reservado (si reserva) o Pendiente. El de contado pasa a
    // Pagado al final, cuando su pago ya quedó guardado (así nunca dice Pagado y debe).
    const estado: EstadoPedido = contado ? "confirmado" : nuevo.reservar ? "reservado" : "pendiente";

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
        notas: contado ? NOTA_PAGO_CONTADO : "Abono inicial",
        registrado_por: usuarioId,
      });
      if (e5) throw new Error(`el pedido se creó, pero no se guardó su pago (${e5.message}). No lo crees de nuevo: regístrale el pago desde su detalle.`);
    }
    if (contado) {
      const { error: e6 } = await supabase.from("pedidos").update({ estado: "pagado" }).eq("id", pedido.id);
      if (e6) throw new Error(e6.message);
    }

    return pedido.id;
  },

  /**
   * Edita un pedido. Todo ocurre en la función SQL `editar_pedido` (una transacción):
   * líneas, reservas, stock si ya se entregó, cuenta por cobrar y estado.
   */
  async editar(e: PedidoEdicion): Promise<void> {
    const { error } = await supabase.rpc("editar_pedido", {
      p_pedido_id: e.id,
      p_cliente_id: e.clienteId,
      p_origen: e.origen,
      p_fecha_pedido: e.fecha,
      p_descuento: e.descuento,
      p_notas: e.notas,
      p_fecha_vencimiento: e.fechaVencimiento,
      p_items: e.lineas.map((l) => ({
        id: l.itemId ?? null,
        variante_id: l.varianteId,
        cantidad: l.cantidad,
        precio_unitario: l.precioUnitario,
      })),
      p_ajustar_pago_contado: e.ajustarPagoContado,
    });
    if (error) {
      // PGRST202 = la función no existe todavía en la base de datos.
      if (error.code === "PGRST202") {
        throw new Error("Falta actualizar la base de datos: ejecuta la migración 20261223000000_editar_pedido.sql en Supabase.");
      }
      throw new Error(error.message);
    }
  },

  /**
   * Activa o desactiva un pedido (función SQL `cambiar_activo_pedido`). Al desactivarlo
   * deja de sumar y devuelve el inventario que había tomado; al activarlo lo vuelve a tomar.
   */
  async cambiarActivo(id: string, activo: boolean): Promise<void> {
    const { error } = await supabase.rpc("cambiar_activo_pedido", { p_pedido_id: id, p_activo: activo });
    if (error) throw new Error(error.message);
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

    // "Pagado" exige que el dinero esté registrado; si no, el pedido seguiría en Cobros.
    if (nuevoEstado === "pagado") {
      const { data: cuenta, error: eCuenta } = await supabase.from("cuentas_por_cobrar").select("saldo_pendiente").eq("pedido_id", id).maybeSingle();
      if (eCuenta) throw new Error(eCuenta.message);
      if (cuenta && cuenta.saldo_pendiente > 0) throw new Error("el pedido tiene saldo pendiente. Registra el pago y pasará a Pagado.");
    }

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
