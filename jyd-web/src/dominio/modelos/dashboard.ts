/**
 * Modelos del Resumen (dashboard). Estructuras ya calculadas listas para la UI.
 */
import type { EstadoPedido } from "./pedido";

export interface PuntoMes {
  mes: string;
  valor: number;
}
export interface SegmentoCanal {
  canal: string;
  valor: number;
  color: string;
}
export interface PedidoReciente {
  id: string;
  numero: string;
  cliente: string;
  estado: EstadoPedido;
  total: number;
}
export interface ProductoStockBajo {
  nombre: string;
  stock: number;
}
export interface ProductoMasVendido {
  nombre: string;
  unidades: number;
  ingresos: number;
}

export interface ResumenDashboard {
  ventasMes: number;
  pedidosMes: number;
  ticketPromedio: number;
  clientesNuevosMes: number;
  totalPorCobrar: number;
  productosStockBajo: number;
  /** Valor del inventario a costo: Σ (precio de costo × stock). */
  valorInventario: number;
  /** Ganancia potencial si se vende todo el stock al precio vigente: Σ (precio − costo) × stock. */
  gananciaPotencial: number;
  /** Margen promedio del inventario: ganancia potencial ÷ valor de venta del stock (%). */
  margenPromedio: number;
  ventasPorMes: PuntoMes[];
  pedidosPorCanal: SegmentoCanal[];
  pedidosRecientes: PedidoReciente[];
  stockBajo: ProductoStockBajo[];
  masVendidos: ProductoMasVendido[];
}
