import { supabase } from "../lib/supabase/cliente";
import type { FilaValorInventario, ReporteInventario } from "../dominio/modelos/reporte";

/**
 * Servicio del reporte de valor de inventario.
 *
 * Qué: calcula cuánto inventario hay, cuánto costó adquirirlo, cuánto vale a precio
 *      de venta y la ganancia si se vendiera todo.
 * Reglas:
 *  - Solo cuenta stock DISPONIBLE (stock actual − reservado): lo reservado ya está
 *    comprometido con un pedido y su venta se registra allí.
 *  - Precio de venta efectivo = precio de lista − descuento (igual que en la tienda).
 *  - Ganancia = valor a precio de venta − costo de adquisición.
 *  - Excluye productos descontinuados y variantes inactivas.
 */

type Uno<T> = T | T[] | null;
function uno<T>(v: Uno<T>): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

interface FilaBD {
  precio_compra: number;
  precio_venta: number;
  descuento: number;
  stock_actual: number;
  stock_reservado: number;
  producto: Uno<{
    nombre: string;
    estado: string;
    subcategoria: Uno<{ categoria: Uno<{ nombre: string }> }>;
  }>;
}

function acumular(destino: FilaValorInventario, unidades: number, costo: number, venta: number) {
  destino.unidades += unidades;
  destino.costo += costo;
  destino.venta += venta;
  destino.ganancia += venta - costo;
}

export const reporteInventarioService = {
  async cargar(): Promise<ReporteInventario> {
    const { data, error } = await supabase
      .from("producto_variantes")
      .select(
        "precio_compra, precio_venta, descuento, stock_actual, stock_reservado, producto:productos ( nombre, estado, subcategoria:subcategorias ( categoria:categorias ( nombre ) ) )",
      )
      .eq("activo", true);
    if (error) throw new Error(error.message);

    const porProducto: Record<string, FilaValorInventario> = {};
    const porCategoria: Record<string, FilaValorInventario> = {};
    const total: FilaValorInventario = { nombre: "Total", unidades: 0, costo: 0, venta: 0, ganancia: 0 };
    let unidadesReservadas = 0;
    const sinCosto = new Set<string>();

    for (const f of (data ?? []) as unknown as FilaBD[]) {
      const prod = uno(f.producto);
      if (!prod || prod.estado === "descontinuado") continue;

      unidadesReservadas += Math.max(0, f.stock_reservado);
      const unidades = Math.max(0, f.stock_actual - f.stock_reservado);
      if (unidades === 0) continue;

      if (f.precio_compra <= 0) sinCosto.add(prod.nombre);
      const costo = f.precio_compra * unidades;
      const venta = Math.max(0, f.precio_venta - f.descuento) * unidades;
      const categoria = uno(uno(prod.subcategoria)?.categoria ?? null)?.nombre ?? "Sin categoría";

      porProducto[prod.nombre] ??= { nombre: prod.nombre, unidades: 0, costo: 0, venta: 0, ganancia: 0 };
      porCategoria[categoria] ??= { nombre: categoria, unidades: 0, costo: 0, venta: 0, ganancia: 0 };
      acumular(porProducto[prod.nombre], unidades, costo, venta);
      acumular(porCategoria[categoria], unidades, costo, venta);
      acumular(total, unidades, costo, venta);
    }

    const ordenar = (filas: FilaValorInventario[]) => filas.sort((a, b) => b.venta - a.venta);
    const productos = ordenar(Object.values(porProducto));

    return {
      total,
      unidadesReservadas,
      productosConStock: productos.length,
      productosSinCosto: [...sinCosto].sort(),
      margen: total.venta > 0 ? Math.round((total.ganancia / total.venta) * 100) : 0,
      porCategoria: ordenar(Object.values(porCategoria)),
      porProducto: productos,
    };
  },
};
