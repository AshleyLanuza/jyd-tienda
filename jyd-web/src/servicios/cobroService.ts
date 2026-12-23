import { supabase } from "../lib/supabase/cliente";
import type { ClientePorCobrar, CuentaPorCobrar, EstadoCxc, Pago, PagoFormulario } from "../dominio/modelos/cobro";

/**
 * Servicio de Cuentas por Cobrar y Pagos.
 *
 * El saldo (`saldo_pendiente`) y el estado de la cuenta los recalcula un TRIGGER
 * de la base de datos a partir de los pagos. Aquí solo registramos los pagos y,
 * cuando la cuenta queda saldada, sincronizamos el pedido a "Pagado".
 */

function uno<T>(v: T | T[] | null): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

interface FilaCuenta {
  id: string;
  pedido_id: string;
  monto_original: number;
  saldo_pendiente: number;
  fecha_vencimiento: string | null;
  estado: EstadoCxc;
  pedido: { numero_pedido: string } | { numero_pedido: string }[] | null;
  cliente_id: string;
  cliente: { nombre: string; telefono: string | null } | { nombre: string; telefono: string | null }[] | null;
}

function mapearCuenta(f: FilaCuenta): CuentaPorCobrar {
  return {
    id: f.id,
    pedidoId: f.pedido_id,
    pedidoNumero: uno(f.pedido)?.numero_pedido ?? "—",
    clienteId: f.cliente_id,
    clienteNombre: uno(f.cliente)?.nombre ?? "—",
    clienteTelefono: uno(f.cliente)?.telefono ?? null,
    montoOriginal: f.monto_original,
    saldoPendiente: f.saldo_pendiente,
    fechaVencimiento: f.fecha_vencimiento,
    estado: f.estado,
  };
}

const SELECT_CUENTA = `id, pedido_id, cliente_id, monto_original, saldo_pendiente, fecha_vencimiento, estado,
  pedido:pedidos!inner ( numero_pedido ), cliente:clientes ( nombre, telefono )`;

/** El estado del cliente es el más urgente de sus cuentas. */
const URGENCIA: Record<EstadoCxc, number> = { vencido: 3, parcial: 2, pendiente: 1, pagado: 0 };

export const cobroService = {
  /**
   * Clientes que deben, con el total de sus pedidos con saldo (primero el que más debe).
   * No cuentan los pedidos ya pagados, cancelados ni desactivados.
   */
  async listarClientes(): Promise<ClientePorCobrar[]> {
    const { data, error } = await supabase
      .from("cuentas_por_cobrar")
      .select(SELECT_CUENTA)
      .gt("saldo_pendiente", 0)
      .eq("pedido.activo", true)
      .neq("pedido.estado", "cancelado");
    if (error) throw new Error(error.message);

    const clientes = new Map<string, ClientePorCobrar>();
    for (const c of ((data ?? []) as unknown as FilaCuenta[]).map(mapearCuenta)) {
      const previo = clientes.get(c.clienteId);
      if (!previo) {
        clientes.set(c.clienteId, {
          clienteId: c.clienteId,
          nombre: c.clienteNombre,
          telefono: c.clienteTelefono,
          pedidos: 1,
          total: c.montoOriginal,
          saldo: c.saldoPendiente,
          vence: c.fechaVencimiento,
          estado: c.estado,
        });
        continue;
      }
      previo.pedidos += 1;
      previo.total += c.montoOriginal;
      previo.saldo += c.saldoPendiente;
      if (c.fechaVencimiento && (!previo.vence || c.fechaVencimiento < previo.vence)) previo.vence = c.fechaVencimiento;
      if (URGENCIA[c.estado] > URGENCIA[previo.estado]) previo.estado = c.estado;
    }
    return [...clientes.values()].sort((a, b) => b.saldo - a.saldo);
  },

  async obtenerPorPedido(pedidoId: string): Promise<CuentaPorCobrar | null> {
    const { data, error } = await supabase.from("cuentas_por_cobrar").select(SELECT_CUENTA).eq("pedido_id", pedidoId).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapearCuenta(data as unknown as FilaCuenta) : null;
  },

  /** Crea la cuenta por cobrar de un pedido (monto = total del pedido). */
  async crearParaPedido(pedidoId: string, fechaVencimiento: string | null): Promise<string> {
    const { data: ped, error: e1 } = await supabase.from("pedidos").select("cliente_id, total").eq("id", pedidoId).single();
    if (e1) throw new Error(e1.message);

    const { data, error } = await supabase
      .from("cuentas_por_cobrar")
      .insert({
        pedido_id: pedidoId,
        cliente_id: ped.cliente_id,
        monto_original: ped.total,
        fecha_vencimiento: fechaVencimiento,
      })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505") throw new Error("Este pedido ya tiene una cuenta por cobrar.");
      throw new Error(error.message);
    }
    return data.id;
  },

  /** URL del comprobante de cada pago que lo tenga (módulo genérico `adjuntos`, entidad = 'pago'). */
  async comprobantes(pagoIds: string[]): Promise<Record<string, string>> {
    if (pagoIds.length === 0) return {};
    const { data } = await supabase.from("adjuntos").select("entidad_id, archivo_url").eq("entidad_tipo", "pago").in("entidad_id", pagoIds);
    return Object.fromEntries(((data ?? []) as Array<{ entidad_id: string; archivo_url: string }>).map((a) => [a.entidad_id, a.archivo_url]));
  },

  async listarPagos(cuentaId: string): Promise<Pago[]> {
    const { data, error } = await supabase
      .from("pagos")
      .select("id, monto, metodo, referencia, pagado_en, notas")
      .eq("cuenta_por_cobrar_id", cuentaId)
      .order("pagado_en", { ascending: false });
    if (error) throw new Error(error.message);

    const pagos = data ?? [];
    const comprobantes = await cobroService.comprobantes(pagos.map((p) => p.id));

    return pagos.map((p) => ({
      id: p.id,
      monto: p.monto,
      metodo: p.metodo,
      referencia: p.referencia,
      pagadoEn: p.pagado_en,
      notas: p.notas,
      comprobanteUrl: comprobantes[p.id] ?? null,
    }));
  },

  /**
   * Registra un pago (con comprobante opcional). El trigger recalcula el saldo;
   * si queda en 0, marca el pedido como Pagado.
   */
  async registrarPago(cuentaId: string, form: PagoFormulario, usuarioId: string, archivo?: File | null): Promise<void> {
    if (form.monto <= 0) throw new Error("El monto debe ser mayor que cero.");

    const { data: pago, error } = await supabase
      .from("pagos")
      .insert({
        cuenta_por_cobrar_id: cuentaId,
        monto: form.monto,
        metodo: form.metodo,
        referencia: form.referencia?.trim() || null,
        notas: form.notas?.trim() || null,
        registrado_por: usuarioId,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    // Comprobante opcional -> Storage + tabla `adjuntos`.
    if (archivo) {
      const ext = archivo.name.split(".").pop()?.toLowerCase() || "jpg";
      const ruta = `${cuentaId}/${pago.id}.${ext}`;
      const { error: eUp } = await supabase.storage.from("comprobantes").upload(ruta, archivo, { upsert: true, contentType: archivo.type || undefined });
      if (eUp) throw new Error(eUp.message);
      const url = supabase.storage.from("comprobantes").getPublicUrl(ruta).data.publicUrl;
      await supabase.from("adjuntos").insert({
        entidad_tipo: "pago",
        entidad_id: pago.id,
        archivo_url: url,
        archivo_nombre: archivo.name,
        tipo_mime: archivo.type || null,
        subido_por: usuarioId,
      });
    }

    // Sincroniza el pedido a "Pagado" si la cuenta quedó saldada.
    const { data: cuenta } = await supabase.from("cuentas_por_cobrar").select("saldo_pendiente, pedido_id").eq("id", cuentaId).single();
    if (cuenta && cuenta.saldo_pendiente <= 0) {
      const { data: ped } = await supabase.from("pedidos").select("estado").eq("id", cuenta.pedido_id).single();
      if (ped && ped.estado !== "entregado" && ped.estado !== "cancelado") {
        await supabase.from("pedidos").update({ estado: "pagado" }).eq("id", cuenta.pedido_id);
      }
    }
  },
};
