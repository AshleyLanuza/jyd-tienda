import { supabase } from "../lib/supabase/cliente";
import type { Producto, ProductoFormulario } from "../dominio/modelos/catalogo";
import { mapearProducto, type FilaProducto } from "../dominio/mapeadores/productoMapper";
import { categoriaService } from "./categoriaService";
import { marcaService } from "./marcaService";
import { generarSku } from "../utilidades/formato";

/**
 * Servicio de Productos del Catálogo.
 *
 * Reglas de negocio aplicadas:
 *  - Un producto = una variante (la variante es la unidad de inventario: SKU,
 *    precio y stock viven ahí, nunca en el producto).
 *  - El STOCK nunca se modifica directamente: se registra un MOVIMIENTO de
 *    inventario y un trigger de la base de datos actualiza `stock_actual`.
 *  - "Mostrar" (visible) y "Destacar" son interruptores INDEPENDIENTES del tipo,
 *    controlados desde la lista. Visible = estado activo. Destacado = ventana de
 *    fechas destacado_desde/hasta.
 *  - Eliminar es un SOFT-DELETE (descontinuar), para no perder historial.
 */

// Consulta reutilizable: producto + relaciones necesarias para la UI.
const SELECT_PRODUCTO = `
  id, nombre, descripcion, estado, tipo, destacado_desde, destacado_hasta,
  marca:marcas ( id, nombre ),
  subcategoria:subcategorias ( id, categoria:categorias ( id, nombre ) ),
  variantes:producto_variantes ( id, nombre, sku, precio_compra, precio_venta, descuento, stock_actual, stock_reservado, activo ),
  imagenes:producto_imagenes ( imagen_url, es_primaria )
`;

/**
 * Traduce el precio del formulario a las columnas `precio_venta` (lista) y
 * `descuento` (monto). En promociones el "precio anterior" es el de lista.
 */
function calcularPrecios(form: ProductoFormulario): { precioVenta: number; descuento: number } {
  if (form.tipo === "promo" && form.precioAnterior && form.precioAnterior > form.precio) {
    return { precioVenta: form.precioAnterior, descuento: form.precioAnterior - form.precio };
  }
  return { precioVenta: form.precio, descuento: 0 };
}

interface DatosResueltos {
  subcategoriaId: string;
  marcaId: string | null;
  precioVenta: number;
  descuento: number;
  usuarioId: string;
}

async function crearProducto(form: ProductoFormulario, d: DatosResueltos): Promise<string> {
  // 1) Producto (destacado/visibilidad se gestionan luego con sus interruptores)
  const { data: producto, error: e1 } = await supabase
    .from("productos")
    .insert({
      nombre: form.nombre.trim(),
      descripcion: form.descripcion?.trim() || null,
      subcategoria_id: d.subcategoriaId,
      marca_id: d.marcaId,
      estado: "activo",
      tipo: form.tipo,
      creado_por: d.usuarioId,
    })
    .select("id")
    .single();
  if (e1) throw new Error(e1.message);

  // 2) Variante única (stock arranca en 0; lo sube el movimiento de inventario)
  const { data: variante, error: e2 } = await supabase
    .from("producto_variantes")
    .insert({
      producto_id: producto.id,
      nombre: form.presentacion?.trim() || "Estándar", // presentación / tamaño
      sku: generarSku(form.nombre),
      precio_compra: form.costo, // precio de costo (para ganancia/margen)
      precio_venta: d.precioVenta,
      descuento: d.descuento,
      activo: true,
    })
    .select("id")
    .single();
  if (e2) throw new Error(e2.message);

  // 3) Stock inicial vía movimiento de inventario (mantiene la auditoría)
  if (form.stock > 0) {
    const { error: e3 } = await supabase.from("movimientos_inventario").insert({
      variante_id: variante.id,
      tipo: "entrada_manual",
      cantidad: form.stock,
      notas: "Stock inicial (alta de producto)",
      creado_por: d.usuarioId,
    });
    if (e3) throw new Error(e3.message);
  }

  return producto.id;
}

async function actualizarProducto(form: ProductoFormulario, d: DatosResueltos): Promise<string> {
  const id = form.id as string;

  // 1) Producto (no se tocan estado/destacado: tienen sus propios interruptores)
  const { error: e1 } = await supabase
    .from("productos")
    .update({
      nombre: form.nombre.trim(),
      descripcion: form.descripcion?.trim() || null,
      subcategoria_id: d.subcategoriaId,
      marca_id: d.marcaId,
      tipo: form.tipo,
    })
    .eq("id", id);
  if (e1) throw new Error(e1.message);

  // 2) Variante: precio y, si cambió, ajuste de stock por movimiento
  const { data: variante, error: e2 } = await supabase
    .from("producto_variantes")
    .select("id, stock_actual")
    .eq("producto_id", id)
    .limit(1)
    .single();
  if (e2) throw new Error(e2.message);

  const { error: e3 } = await supabase
    .from("producto_variantes")
    .update({ precio_compra: form.costo, precio_venta: d.precioVenta, descuento: d.descuento, nombre: form.presentacion?.trim() || "Estándar" })
    .eq("id", variante.id);
  if (e3) throw new Error(e3.message);

  const delta = form.stock - variante.stock_actual;
  if (delta !== 0) {
    const { error: e4 } = await supabase.from("movimientos_inventario").insert({
      variante_id: variante.id,
      tipo: "ajuste",
      cantidad: delta, // con signo: + suma, - resta
      notas: "Ajuste desde edición de producto",
      creado_por: d.usuarioId,
    });
    if (e4) throw new Error(e4.message);
  }

  return id;
}

export const productoService = {
  async listar(): Promise<Producto[]> {
    const { data, error } = await supabase
      .from("productos")
      .select(SELECT_PRODUCTO)
      .neq("estado", "descontinuado") // ocultamos los "eliminados" (soft-delete)
      .order("creado_en", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as FilaProducto[]).map(mapearProducto);
  },

  async obtener(id: string): Promise<Producto | null> {
    const { data, error } = await supabase.from("productos").select(SELECT_PRODUCTO).eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapearProducto(data as unknown as FilaProducto) : null;
  },

  /** Crea o actualiza un producto (y su variante) según tenga `id` o no. */
  async guardar(form: ProductoFormulario, usuarioId: string): Promise<string> {
    const { precioVenta, descuento } = calcularPrecios(form);
    const subcategoriaId = await categoriaService.resolverSubcategoria(form.categoriaNombre);
    const marcaId = await marcaService.resolver(form.marcaNombre);

    const datos: DatosResueltos = { subcategoriaId, marcaId, precioVenta, descuento, usuarioId };
    return form.id ? actualizarProducto(form, datos) : crearProducto(form, datos);
  },

  /** Interruptor "Mostrar": activa/oculta el producto en la tienda. */
  async cambiarVisibilidad(id: string, visible: boolean): Promise<void> {
    const { error } = await supabase
      .from("productos")
      .update({ estado: visible ? "activo" : "inactivo" })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  /** Interruptor "Destacar": abre o cierra la ventana de destacado. */
  async cambiarDestacado(id: string, destacado: boolean): Promise<void> {
    const valores = destacado
      ? { destacado_desde: new Date().toISOString(), destacado_hasta: null }
      : { destacado_desde: null, destacado_hasta: null };
    const { error } = await supabase.from("productos").update(valores).eq("id", id);
    if (error) throw new Error(error.message);
  },

  /** Soft-delete: descontinúa el producto y desactiva su variante (conserva historial). */
  async eliminar(id: string): Promise<void> {
    const { error: e1 } = await supabase.from("productos").update({ estado: "descontinuado" }).eq("id", id);
    if (e1) throw new Error(e1.message);
    const { error: e2 } = await supabase.from("producto_variantes").update({ activo: false }).eq("producto_id", id);
    if (e2) throw new Error(e2.message);
  },
};
