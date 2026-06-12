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
  ventasPorMes: PuntoMes[];
  pedidosPorCanal: SegmentoCanal[];
  pedidosRecientes: PedidoReciente[];
  stockBajo: ProductoStockBajo[];
  masVendidos: ProductoMasVendido[];
}
