/** Ingrediente de una receta: un producto del catálogo o texto libre (jugo, hielo…). */
export interface IngredienteReceta {
  /** null = no se vende en la tienda. */
  productoId: string | null;
  nombre: string;
  /** Texto libre: "60 ml", "1 rodaja". */
  cantidad: string;
}

export interface Receta {
  id: string;
  nombre: string;
  preparacion: string;
  imagenUrl: string | null;
  /** La que se muestra en la portada; como máximo hay una. */
  esSemana: boolean;
  ingredientes: IngredienteReceta[];
}

export type RecetaFormulario = Omit<Receta, "id"> & { id: string | null };
