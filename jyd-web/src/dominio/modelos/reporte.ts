/**
 * Modelos de Reportes. Estructuras ya calculadas listas para la UI.
 */
import type { Gasto } from "./gasto";

/** Valor del inventario disponible de un grupo (producto, categoría o total). */
export interface FilaValorInventario {
  nombre: string;
  unidades: number;
  /** Costo de adquisición: precio de compra × unidades. */
  costo: number;
  /** Valor a precio de venta efectivo (con descuento) × unidades. */
  venta: number;
  /** venta − costo. */
  ganancia: number;
}

export interface MesHistoria {
  mes: string;
  ventas: number;
  costo: number;
  gastos: number;
  /** ventas − costo − gastos */
  neta: number;
}

export interface ReporteMensual {
  ventas: number;
  pedidos: number;
  /** Costo de adquisición de lo vendido. */
  costoVendido: number;
  /** ventas − costo de lo vendido */
  gananciaBruta: number;
  gastos: number;
  /** ganancia bruta − gastos */
  gananciaNeta: number;
  margenNeto: number;
  /** Líneas vendidas en el mes sin costo conocido (la ganancia sale inflada). */
  lineasSinCosto: number;
  gastosDelMes: Gasto[];
  historia: MesHistoria[];
  masVendidos: Array<{ nombre: string; unidades: number; ventas: number; ganancia: number }>;
}

export interface ReporteInventario {
  total: FilaValorInventario;
  unidadesReservadas: number;
  productosConStock: number;
  /** Productos con stock pero sin precio de compra registrado (inflan la ganancia). */
  productosSinCosto: string[];
  /** Ganancia como % del valor de venta. */
  margen: number;
  porCategoria: FilaValorInventario[];
  porProducto: FilaValorInventario[];
}

/** Visitantes por categoría; valor null = visitas anteriores a que se guardara el dato. */
export type GrupoVisitantes = Array<{ valor: string | null; visitantes: number }>;

/** Visitas a la tienda en un periodo (sin contar al personal). */
export interface ReporteVisitas {
  /** Páginas de la tienda abiertas. */
  visitas: number;
  /** Navegadores distintos. */
  visitantes: number;
  /** Veces que se abrió la página de un artículo. */
  vistasArticulos: number;
  /** Todos los días del periodo; fecha en YYYY-MM-DD. */
  porDia: Array<{ fecha: string; visitas: number }>;
  /** De más a menos visto. */
  articulos: Array<{ id: string; nombre: string; vistas: number; visitantes: number }>;
  dispositivos: GrupoVisitantes;
  sistemas: GrupoVisitantes;
  navegadores: GrupoVisitantes;
  origenes: GrupoVisitantes;
}
