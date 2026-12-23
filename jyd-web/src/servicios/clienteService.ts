import { supabase } from "../lib/supabase/cliente";
import { presentacionVisible } from "../dominio/mapeadores/productoMapper";
import type { AbonoCliente, Cliente, ClienteFormulario, CompraCliente, HistorialCliente } from "../dominio/modelos/cliente";
import type { EstadoCxc, MetodoPago } from "../dominio/modelos/cobro";
import { cobroService } from "./cobroService";

/**
 * Servicio de Clientes.
 *
 * Regla de negocio: el teléfono es ÚNICO. Al guardar se traduce el error de
 * duplicado de la base de datos (código 23505) a un mensaje claro para el usuario.
 */

interface FilaCliente {
  id: string;
  nombre: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  notas: string | null;
  creado_en: string;
}

function mapear(f: FilaCliente): Cliente {
  return {
    id: f.id,
    nombre: f.nombre,
    telefono: f.telefono,
    correo: f.correo,
    direccion: f.direccion,
    notas: f.notas,
    creadoEn: f.creado_en,
  };
}

type Uno<T> = T | T[] | null;
function uno<T>(v: Uno<T>): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

interface FilaCompra {
  id: string;
  numero_pedido: string;
  fecha_pedido: string;
  descuento: number;
  total: number;
  items: Array<{
    id: string;
    cantidad: number;
    precio_unitario: number;
    total_linea: number;
    agregado_en: string;
    variante: Uno<{ nombre: string; producto: Uno<{ nombre: string }> }>;
  }> | null;
  cuenta: Uno<{
    id: string;
    estado: EstadoCxc;
    fecha_vencimiento: string | null;
    monto_original: number;
    saldo_pendiente: number;
    pagos: Array<{ id: string; monto: number; metodo: MetodoPago; referencia: string | null; notas: string | null; pagado_en: string }> | null;
  }>;
}

export const clienteService = {
  async listar(): Promise<Cliente[]> {
    const { data, error } = await supabase
      .from("clientes")
      .select("id, nombre, telefono, correo, direccion, notas, creado_en")
      .order("nombre", { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as FilaCliente[]).map(mapear);
  },

  /**
   * Todo lo que el cliente ha llevado y abonado. Excluye pedidos cancelados y desactivados.
   * `soloPendientes`: solo los pedidos con saldo por cobrar (estado de cuenta), con comprobantes.
   */
  async historial(clienteId: string, soloPendientes = false): Promise<HistorialCliente> {
    const { data, error } = await supabase
      .from("pedidos")
      .select(
        `id, numero_pedido, fecha_pedido, descuento, total,
         items:pedido_items ( id, cantidad, precio_unitario, total_linea, agregado_en, variante:producto_variantes ( nombre, producto:productos ( nombre ) ) ),
         cuenta:cuentas_por_cobrar ( id, estado, fecha_vencimiento, monto_original, saldo_pendiente, pagos ( id, monto, metodo, referencia, notas, pagado_en ) )`,
      )
      .eq("cliente_id", clienteId)
      .neq("estado", "cancelado")
      .eq("activo", true)
      .order("fecha_pedido", { ascending: true })
      .order("agregado_en", { referencedTable: "items" });
    if (error) throw new Error(error.message);

    const compras: CompraCliente[] = [];
    const abonos: AbonoCliente[] = [];

    for (const p of (data ?? []) as unknown as FilaCompra[]) {
      const cuenta = uno(p.cuenta);
      if (soloPendientes && !(cuenta && cuenta.saldo_pendiente > 0)) continue;
      compras.push({
        pedidoId: p.id,
        numero: p.numero_pedido,
        fecha: p.fecha_pedido,
        descuento: p.descuento,
        total: p.total,
        // Sin cuenta por cobrar no hay pagos registrados: se debe el total.
        saldo: cuenta ? cuenta.saldo_pendiente : p.total,
        cuenta: cuenta && { id: cuenta.id, estado: cuenta.estado, vence: cuenta.fecha_vencimiento },
        items: (p.items ?? []).map((it) => {
          const variante = uno(it.variante);
          const nombre = uno(variante?.producto ?? null)?.nombre ?? "—";
          const presentacion = presentacionVisible(variante?.nombre);
          return {
            id: it.id,
            nombre: presentacion ? `${nombre} · ${presentacion}` : nombre,
            cantidad: it.cantidad,
            precioUnitario: it.precio_unitario,
            totalLinea: it.total_linea,
            agregadoEn: it.agregado_en,
          };
        }),
      });

      // Saldo del pedido antes y después de cada abono, partiendo del monto original.
      let saldo = cuenta?.monto_original ?? 0;
      for (const pago of [...(cuenta?.pagos ?? [])].sort((a, b) => a.pagado_en.localeCompare(b.pagado_en))) {
        abonos.push({
          id: pago.id,
          pedidoNumero: p.numero_pedido,
          fecha: pago.pagado_en,
          metodo: pago.metodo,
          referencia: pago.referencia,
          notas: pago.notas,
          comprobanteUrl: null,
          monto: pago.monto,
          saldoAnterior: saldo,
          saldoNuevo: saldo - pago.monto,
        });
        saldo -= pago.monto;
      }
    }
    abonos.sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (soloPendientes) {
      const comprobantes = await cobroService.comprobantes(abonos.map((a) => a.id));
      for (const a of abonos) a.comprobanteUrl = comprobantes[a.id] ?? null;
    }

    return {
      compras,
      abonos,
      totalComprado: compras.reduce((a, c) => a + c.total, 0),
      totalAbonado: abonos.reduce((a, x) => a + x.monto, 0),
      saldoPendiente: compras.reduce((a, c) => a + c.saldo, 0),
    };
  },

  async guardar(form: ClienteFormulario): Promise<string> {
    const nombre = form.nombre.trim();
    const telefono = form.telefono.trim();
    if (!nombre) throw new Error("El nombre es obligatorio.");
    if (!telefono) throw new Error("El teléfono es obligatorio.");

    const payload = {
      nombre,
      telefono,
      correo: form.correo?.trim() || null,
      direccion: form.direccion?.trim() || null,
      notas: form.notas?.trim() || null,
    };

    const resultado = form.id
      ? await supabase.from("clientes").update(payload).eq("id", form.id).select("id").single()
      : await supabase.from("clientes").insert(payload).select("id").single();

    if (resultado.error) {
      // 23505 = violación de unicidad (teléfono repetido).
      if (resultado.error.code === "23505") {
        throw new Error("Ya existe un cliente con ese número de teléfono.");
      }
      throw new Error(resultado.error.message);
    }
    return resultado.data.id;
  },

  async eliminar(id: string): Promise<void> {
    const { error } = await supabase.from("clientes").delete().eq("id", id);
    if (error) {
      // FK restringida: el cliente tiene pedidos/cotizaciones asociados.
      throw new Error("No se puede eliminar: el cliente tiene pedidos o cotizaciones asociados.");
    }
  },
};
