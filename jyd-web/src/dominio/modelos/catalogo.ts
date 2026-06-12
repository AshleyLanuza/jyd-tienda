/**
 * Modelos de dominio del Catálogo.
 *
 * Qué: tipos que representan el negocio tal como lo usa la UI, NO como están las
 * filas en la base de datos. La traducción BD <-> dominio vive en los mapeadores.
 *
 * Por qué: la UI del diseño trata cada producto como una sola fila (un precio, un
 * stock), pero en la base de datos el inventario vive en la VARIANTE. Por decisión
 * de negocio (fase 1) cada producto tiene UNA variante; este modelo "aplana" esa
 * relación para que las pantallas sean simples, dejando las variantes múltiples
 * listas para el futuro.
 */

/** Clasificación unificada del producto (un producto es exactamente uno de estos). */
export type TipoProducto = "normal" | "promo" | "combo" | "destacado";

/** Estado de publicación del producto. */
export type EstadoProducto = "activo" | "inactivo" | "descontinuado";

export interface Marca {
  id: string;
  nombre: string;
  activo: boolean;
}

export interface Categoria {
  id: string;
  nombre: string;
  descripcion: string | null;
  imagenUrl: string | null;
  activo: boolean;
  orden: number;
}

/** Datos del formulario de categoría (la imagen se sube aparte y se pasa como URL). */
export interface CategoriaFormulario {
  id: string | null;
  nombre: string;
  descripcion: string | null;
  orden: number;
  activo: boolean;
}

/**
 * Producto tal como lo consume la UI (producto + su variante única, aplanados).
 */
export interface Producto {
  id: string;
  nombre: string;
  descripcion: string | null;
  tipo: TipoProducto;
  estado: EstadoProducto;
  /** Interruptor "Mostrar": el producto es visible en la tienda (estado activo). */
  visible: boolean;
  /** Interruptor "Destacar": independiente del tipo; deriva de la ventana destacado_desde/hasta. */
  destacado: boolean;
  marcaId: string | null;
  marcaNombre: string | null;
  categoriaId: string | null;
  categoriaNombre: string | null;

  // Datos provenientes de la variante (unidad de inventario)
  varianteId: string | null;
  /** Presentación / tamaño: "750 ml", "1 L", etc. (clave en licores). */
  presentacion: string | null;
  sku: string;
  /** Precio de costo / compra (variante.precio_compra). Interno: para ganancia y margen. */
  costo: number;
  /** Precio que paga el cliente (precio_venta - descuento). */
  precio: number;
  /** Precio de lista tachado; solo aplica a promociones. */
  precioAnterior: number | null;
  stock: number;
  reservado: number;

  imagenUrl: string | null;
}

/**
 * Datos que el formulario envía al guardar (crear o editar) un producto.
 * Categoría y marca van por NOMBRE: el servicio resuelve o crea el registro
 * relacionado (find-or-create), conservando la UX de texto libre del diseño.
 */
export interface ProductoFormulario {
  id: string | null;
  nombre: string;
  descripcion: string | null;
  marcaNombre: string;
  categoriaNombre: string;
  /** Presentación / tamaño (ej. "1 L", "950 ml"). Opcional. */
  presentacion: string;
  tipo: TipoProducto;
  /** Precio de costo / compra. Interno: alimenta ganancia, margen y valor de inventario. */
  costo: number;
  precio: number;
  /** Solo para promociones: precio de lista (mayor que `precio`). */
  precioAnterior: number | null;
  stock: number;
}
