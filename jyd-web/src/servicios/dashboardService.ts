import { supabase } from "../lib/supabase/cliente";
import { productoService } from "./productoService";
import type { EstadoPedido, OrigenPedido } from "../dominio/modelos/pedido";
import type { ResumenDashboard } from "../dominio/modelos/dashboard";

/**
 * Servicio del Resumen (dashboard).
 *
 * Calcula las métricas del negocio a partir de pedidos, cuentas, clientes,
 * productos y líneas de pedido. La definición exacta de cada cálculo está
 * documentada aquí y se muestra al usuario en los íconos de información (ⓘ).
 * Los pedidos desactivados (pruebas) no cuentan en ninguna métrica.
 */

const UMBRAL_STOCK_BAJO = 6;
// Una "venta" cuenta cuando el pedido está Pagado o Entregado.
const ESTADOS_VENTA: EstadoPedido[] = ["pagado", "entregado"];

const CANAL_LABEL: Record<OrigenPedido, string> = {
  web: "Web",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  manual: "Manual",
};
const CANAL_COLOR: Record<OrigenPedido, string> = {
  web: "var(--coffee-600)",
  whatsapp: "var(--gold-500)",
  instagram: "var(--beige-500)",
  facebook: "var(--espresso-700)",
  manual: "var(--coffee-500)",
};

function uno<T>(v: T | T[] | null | undefined): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

interface FilaPedido {
  id: string;
  numero_pedido: string;
  total: number;
  estado: EstadoPedido;
  origen: OrigenPedido;
  fecha_pedido: string;
  cliente: { nombre: string } | { nombre: string }[] | null;
}
interface FilaItem {
  cantidad: number;
  total_linea: number;
  variante: { producto: { nombre: string } | { nombre: string }[] | null } | Array<{ producto: unknown }> | null;
  pedido: { estado: EstadoPedido } | { estado: EstadoPedido }[] | null;
}

export const dashboardService = {
  async cargar(): Promise<ResumenDashboard> {
    const ahora = new Date();
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

    const [pedRes, cliRes, cuentasRes, productos, itemsRes] = await Promise.all([
      supabase
        .from("pedidos")
        .select("id, numero_pedido, total, estado, origen, fecha_pedido, cliente:clientes ( nombre )")
        .eq("activo", true)
        .order("fecha_pedido", { ascending: false }),
      supabase.from("clientes").select("id", { count: "exact", head: true }).gte("creado_en", inicioMes.toISOString()),
      supabase.from("cuentas_por_cobrar").select("saldo_pendiente, estado, pedido:pedidos!inner ( id )").eq("pedido.activo", true).neq("pedido.estado", "cancelado"),
      productoService.listar(),
      supabase
        .from("pedido_items")
        .select("cantidad, total_linea, variante:producto_variantes ( producto:productos ( nombre ) ), pedido:pedidos!inner ( estado )")
        .eq("pedido.activo", true),
    ]);

    if (pedRes.error) throw new Error(pedRes.error.message);

    const pedidos = (pedRes.data ?? []) as unknown as FilaPedido[];
    const enMes = (f: string) => new Date(f) >= inicioMes;
    const ventas = pedidos.filter((p) => ESTADOS_VENTA.includes(p.estado));

    // --- KPIs ---
    const ventasMes = ventas.filter((p) => enMes(p.fecha_pedido)).reduce((a, p) => a + p.total, 0);
    const pedidosMes = pedidos.filter((p) => enMes(p.fecha_pedido) && p.estado !== "cancelado").length;
    const ventasDelMes = ventas.filter((p) => enMes(p.fecha_pedido));
    const ticketPromedio = ventasDelMes.length > 0 ? Math.round(ventasMes / ventasDelMes.length) : 0;
    const clientesNuevosMes = cliRes.count ?? 0;
    const totalPorCobrar = ((cuentasRes.data ?? []) as Array<{ saldo_pendiente: number; estado: string }>)
      .filter((c) => c.estado !== "pagado")
      .reduce((a, c) => a + c.saldo_pendiente, 0);
    const productosStockBajo = productos.filter((p) => p.stock <= UMBRAL_STOCK_BAJO).length;

    // --- Inventario: valor a costo, ganancia potencial y margen promedio ---
    // Solo cuentan unidades en stock; el precio ya es el efectivo (con descuento).
    const valorInventario = productos.reduce((a, p) => a + p.costo * p.stock, 0);
    const valorVentaInventario = productos.reduce((a, p) => a + p.precio * p.stock, 0);
    const gananciaPotencial = valorVentaInventario - valorInventario;
    const margenPromedio = valorVentaInventario > 0 ? Math.round((gananciaPotencial / valorVentaInventario) * 100) : 0;

    // --- Ventas por mes (últimos 6) ---
    const ventasPorMes = Array.from({ length: 6 }, (_, k) => {
      const d = new Date(ahora.getFullYear(), ahora.getMonth() - (5 - k), 1);
      const fin = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const valor = ventas
        .filter((p) => {
          const f = new Date(p.fecha_pedido);
          return f >= d && f < fin;
        })
        .reduce((a, p) => a + p.total, 0);
      return { mes: d.toLocaleString("es-CR", { month: "short" }), valor };
    });

    // --- Pedidos por canal ---
    const canales: Partial<Record<OrigenPedido, number>> = {};
    pedidos
      .filter((p) => p.estado !== "cancelado")
      .forEach((p) => {
        canales[p.origen] = (canales[p.origen] ?? 0) + 1;
      });
    const pedidosPorCanal = (Object.entries(canales) as Array<[OrigenPedido, number]>).map(([canal, valor]) => ({
      canal: CANAL_LABEL[canal] ?? canal,
      valor,
      color: CANAL_COLOR[canal] ?? "var(--beige-500)",
    }));

    // --- Pedidos recientes ---
    const pedidosRecientes = pedidos.slice(0, 5).map((p) => ({
      id: p.id,
      numero: p.numero_pedido,
      cliente: uno(p.cliente)?.nombre ?? "—",
      estado: p.estado,
      total: p.total,
    }));

    // --- Stock bajo ---
    const stockBajo = productos
      .filter((p) => p.stock <= UMBRAL_STOCK_BAJO)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 5)
      .map((p) => ({ nombre: p.nombre, stock: p.stock }));

    // --- Más vendidos (por unidades, excluye pedidos cancelados) ---
    const items = (itemsRes.data ?? []) as unknown as FilaItem[];
    const agg: Record<string, { unidades: number; ingresos: number }> = {};
    for (const it of items) {
      const ped = uno(it.pedido);
      if (ped?.estado === "cancelado") continue;
      const variante = uno(it.variante as never) as { producto: unknown } | null;
      const prod = variante ? (uno(variante.producto as never) as { nombre: string } | null) : null;
      const nombre = prod?.nombre ?? "—";
      if (!agg[nombre]) agg[nombre] = { unidades: 0, ingresos: 0 };
      agg[nombre].unidades += it.cantidad;
      agg[nombre].ingresos += it.total_linea;
    }
    const masVendidos = Object.entries(agg)
      .map(([nombre, v]) => ({ nombre, unidades: v.unidades, ingresos: v.ingresos }))
      .sort((a, b) => b.unidades - a.unidades)
      .slice(0, 5);

    return {
      ventasMes,
      pedidosMes,
      ticketPromedio,
      clientesNuevosMes,
      totalPorCobrar,
      productosStockBajo,
      valorInventario,
      gananciaPotencial,
      margenPromedio,
      ventasPorMes,
      pedidosPorCanal,
      pedidosRecientes,
      stockBajo,
      masVendidos,
    };
  },
};
