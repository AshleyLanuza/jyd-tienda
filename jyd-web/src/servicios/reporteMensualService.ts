import { supabase } from "../lib/supabase/cliente";
import { cobroService } from "./cobroService";
import { calcularDinero, type VentaDelMes } from "./dineroMes";
import { gastoService } from "./gastoService";
import type { MetodoPago } from "../dominio/modelos/cobro";
import type { EstadoPedido } from "../dominio/modelos/pedido";
import type { PagoRegistrado, ReporteMensual } from "../dominio/modelos/reporte";

/**
 * Servicio del Reporte mensual (estado de resultados simple).
 *
 * Reglas (las mismas del Resumen):
 *  - Una venta cuenta cuando el pedido está Pagado o Entregado, en el mes de su fecha de pedido.
 *    Los pedidos desactivados (pruebas) no cuentan.
 *  - Ventas = total del pedido (ya con descuentos).
 *  - Costo de lo vendido = Σ cantidad × costo_unitario de la línea (snapshot al vender).
 *    Si la línea no tiene costo (> 0), se usa el precio de compra actual del producto.
 *  - Ganancia neta = ventas − costo de lo vendido − gastos del mes.
 *  - El dinero recibido va aparte: son los pagos con fecha en el mes (ver dineroMes.ts).
 */

const ESTADOS_VENTA: EstadoPedido[] = ["pagado", "entregado"];
const MESES_HISTORIA = 6;

type Uno<T> = T | T[] | null;
function uno<T>(v: Uno<T>): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

interface FilaPedido {
  total: number;
  estado: EstadoPedido;
  cuenta: Uno<{ saldo_pendiente: number; pagos: Array<{ notas: string | null }> | null }>;
  fecha_pedido: string;
  items: Array<{
    cantidad: number;
    total_linea: number;
    costo_unitario: number | null;
    variante: Uno<{ precio_compra: number; producto: Uno<{ nombre: string }> }>;
  }> | null;
}

interface FilaPago {
  id: string;
  pagado_en: string;
  referencia: string | null;
  monto: number;
  metodo: MetodoPago;
  notas: string | null;
  cuenta: Uno<{ pedido: Uno<{ id: string; numero_pedido: string; fecha_pedido: string; estado: EstadoPedido; cliente: Uno<{ nombre: string }> }> }>;
}

/** "YYYY-MM-DD" del primer día del mes (año, mes 0-11), en hora local. */
function primerDia(anio: number, mes: number): string {
  const d = new Date(anio, mes, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}
const claveMes = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;

export const reporteMensualService = {
  /** Reporte del mes indicado (mes 0-11) más la historia de los 6 meses que terminan en él. */
  async cargar(anio: number, mes: number): Promise<ReporteMensual> {
    const desde = primerDia(anio, mes - (MESES_HISTORIA - 1));
    const hasta = primerDia(anio, mes + 1);

    const [pedRes, pagRes, gastos] = await Promise.all([
      supabase
        .from("pedidos")
        .select(
          "total, estado, fecha_pedido, cuenta:cuentas_por_cobrar ( saldo_pendiente, pagos ( notas ) ), items:pedido_items ( cantidad, total_linea, costo_unitario, variante:producto_variantes ( precio_compra, producto:productos ( nombre ) ) )",
        )
        .in("estado", ESTADOS_VENTA)
        .eq("activo", true)
        .gte("fecha_pedido", new Date(`${desde}T00:00:00`).toISOString())
        .lt("fecha_pedido", new Date(`${hasta}T00:00:00`).toISOString()),
      supabase
        .from("pagos")
        .select("id, monto, metodo, referencia, notas, pagado_en, cuenta:cuentas_por_cobrar!inner ( pedido:pedidos!inner ( id, numero_pedido, fecha_pedido, estado, cliente:clientes ( nombre ) ) )")
        .eq("cuenta.pedido.activo", true)
        .gte("pagado_en", new Date(anio, mes, 1).toISOString())
        .lt("pagado_en", new Date(anio, mes + 1, 1).toISOString())
        .order("pagado_en", { ascending: false }),
      gastoService.listar(desde, hasta),
    ]);
    if (pedRes.error) throw new Error(pedRes.error.message);
    if (pagRes.error) throw new Error(pagRes.error.message);

    // Acumuladores por mes
    const meses = Array.from({ length: MESES_HISTORIA }, (_, k) => {
      const d = new Date(anio, mes - (MESES_HISTORIA - 1) + k, 1);
      return { clave: claveMes(d), etiqueta: d.toLocaleString("es-CR", { month: "short" }), ventas: 0, costo: 0, gastos: 0, pedidos: 0 };
    });
    const porClave = Object.fromEntries(meses.map((m) => [m.clave, m]));
    const claveActual = claveMes(new Date(anio, mes, 1));

    const productos: Record<string, { unidades: number; ventas: number; costo: number }> = {};
    let lineasSinCosto = 0;
    const ventasDelMes: VentaDelMes[] = [];

    for (const p of (pedRes.data ?? []) as unknown as FilaPedido[]) {
      const m = porClave[claveMes(new Date(p.fecha_pedido))];
      if (!m) continue;
      m.ventas += Number(p.total);
      m.pedidos += 1;
      if (m.clave === claveActual) {
        const cuenta = uno(p.cuenta);
        ventasDelMes.push({
          total: Number(p.total),
          saldo: cuenta ? Number(cuenta.saldo_pendiente) : null,
          notasPagos: (cuenta?.pagos ?? []).map((x) => x.notas),
          pagado: p.estado === "pagado",
        });
      }
      for (const it of p.items ?? []) {
        const variante = uno(it.variante);
        const costoUnit = Number(it.costo_unitario) > 0 ? Number(it.costo_unitario) : Number(variante?.precio_compra ?? 0);
        const costo = costoUnit * it.cantidad;
        m.costo += costo;
        if (m.clave === claveActual) {
          if (costoUnit <= 0) lineasSinCosto += 1;
          const nombre = uno(variante?.producto ?? null)?.nombre ?? "—";
          productos[nombre] ??= { unidades: 0, ventas: 0, costo: 0 };
          productos[nombre].unidades += it.cantidad;
          productos[nombre].ventas += Number(it.total_linea);
          productos[nombre].costo += costo;
        }
      }
    }
    for (const g of gastos) {
      const [a, mm] = g.fecha.split("-").map(Number);
      const m = porClave[`${a}-${mm - 1}`];
      if (m) m.gastos += g.monto;
    }

    const actual = porClave[claveActual];
    const gananciaBruta = actual.ventas - actual.costo;
    const gananciaNeta = gananciaBruta - actual.gastos;

    const filasPago = (pagRes.data ?? []) as unknown as FilaPago[];
    const comprobantes = await cobroService.comprobantes(filasPago.map((p) => p.id));
    const pagosDelMes: PagoRegistrado[] = filasPago.map((p) => {
      const pedido = uno(uno(p.cuenta)?.pedido ?? null);
      return {
        id: p.id,
        pagadoEn: p.pagado_en,
        monto: Number(p.monto),
        metodo: p.metodo,
        referencia: p.referencia,
        notas: p.notas,
        comprobanteUrl: comprobantes[p.id] ?? null,
        pedidoId: pedido?.id ?? "",
        pedidoNumero: pedido?.numero_pedido ?? "—",
        clienteNombre: uno(pedido?.cliente ?? null)?.nombre ?? "—",
        pedidoDelMes: !!pedido && claveMes(new Date(pedido.fecha_pedido)) === claveActual,
        cancelado: pedido?.estado === "cancelado",
      };
    });

    return {
      dinero: calcularDinero(ventasDelMes, pagosDelMes, actual.gastos),
      pagos: pagosDelMes,
      ventas: actual.ventas,
      pedidos: actual.pedidos,
      costoVendido: actual.costo,
      gananciaBruta,
      gastos: actual.gastos,
      gananciaNeta,
      margenNeto: actual.ventas > 0 ? Math.round((gananciaNeta / actual.ventas) * 100) : 0,
      lineasSinCosto,
      gastosDelMes: gastos.filter((g) => {
        const [a, mm] = g.fecha.split("-").map(Number);
        return a === anio && mm - 1 === mes;
      }),
      historia: meses.map((m) => ({ mes: m.etiqueta, ventas: m.ventas, costo: m.costo, gastos: m.gastos, neta: m.ventas - m.costo - m.gastos })),
      masVendidos: Object.entries(productos)
        .map(([nombre, v]) => ({ nombre, unidades: v.unidades, ventas: v.ventas, ganancia: v.ventas - v.costo }))
        .sort((a, b) => b.unidades - a.unidades)
        .slice(0, 5),
    };
  },
};
