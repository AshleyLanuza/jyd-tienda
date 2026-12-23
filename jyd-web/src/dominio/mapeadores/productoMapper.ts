import type { EstadoProducto, Producto, TipoProducto } from "../modelos/catalogo";

/**
 * Mapeador BD -> dominio para el Catálogo.
 *
 * Qué: convierte la fila anidada que devuelve Supabase (producto + relaciones)
 *      en el modelo `Producto` plano que consume la UI.
 * Por qué: aísla a la UI de la forma de la base de datos. Si mañana cambia el
 *          esquema, sólo se ajusta este mapeador, no las pantallas (SRP).
 */

interface FilaVariante {
  id: string;
  nombre: string;
  sku: string;
  precio_compra: number;
  precio_venta: number;
  descuento: number;
  stock_actual: number;
  stock_reservado: number;
  activo: boolean;
}
interface FilaImagen {
  imagen_url: string;
  es_primaria: boolean;
}
interface FilaCategoria {
  id: string;
  nombre: string;
}
interface FilaSubcategoria {
  id: string;
  categoria: FilaCategoria | null;
}
interface FilaMarca {
  id: string;
  nombre: string;
}

export interface FilaProducto {
  id: string;
  nombre: string;
  descripcion: string | null;
  estado: EstadoProducto;
  tipo: TipoProducto;
  destacado_desde: string | null;
  destacado_hasta: string | null;
  marca: FilaMarca | null;
  subcategoria: FilaSubcategoria | null;
  variantes: FilaVariante[] | null;
  imagenes: FilaImagen[] | null;
}

/**
 * Calcula si el producto está destacado AHORA según su ventana de fechas.
 * destacado_desde nulo => no destacado. Sin destacado_hasta => destacado indefinido.
 */
function estaDestacado(desde: string | null, hasta: string | null): boolean {
  if (!desde) return false;
  const ahora = Date.now();
  const inicio = new Date(desde).getTime();
  if (inicio > ahora) return false;
  if (hasta && new Date(hasta).getTime() < ahora) return false;
  return true;
}

/** El nombre de la variante guarda la presentación ("750 ml"); se ocultan los valores genéricos. */
export function presentacionVisible(nombre: string | null | undefined): string | null {
  return nombre && nombre !== "Única" && nombre !== "Estándar" ? nombre : null;
}

export function mapearProducto(fila: FilaProducto): Producto {
  // Fase 1: un producto = una variante. Tomamos la primera (unidad de inventario).
  const variante = fila.variantes?.[0] ?? null;
  const imagen = fila.imagenes?.find((i) => i.es_primaria) ?? fila.imagenes?.[0] ?? null;

  const precioVenta = variante?.precio_venta ?? 0;
  const descuento = variante?.descuento ?? 0;

  return {
    id: fila.id,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    tipo: fila.tipo,
    estado: fila.estado,
    visible: fila.estado === "activo",
    destacado: estaDestacado(fila.destacado_desde, fila.destacado_hasta),
    marcaId: fila.marca?.id ?? null,
    marcaNombre: fila.marca?.nombre ?? null,
    categoriaId: fila.subcategoria?.categoria?.id ?? null,
    categoriaNombre: fila.subcategoria?.categoria?.nombre ?? null,
    varianteId: variante?.id ?? null,
    presentacion: presentacionVisible(variante?.nombre),
    sku: variante?.sku ?? "",
    costo: variante?.precio_compra ?? 0,
    // precio_venta = precio de lista; descuento = monto rebajado.
    precio: precioVenta - descuento, // precio efectivo que paga el cliente
    precioAnterior: descuento > 0 ? precioVenta : null,
    stock: variante?.stock_actual ?? 0,
    reservado: variante?.stock_reservado ?? 0,
    imagenUrl: imagen?.imagen_url ?? null,
  };
}
