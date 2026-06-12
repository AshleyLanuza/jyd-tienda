import { supabase } from "../lib/supabase/cliente";
import type { Categoria, CategoriaFormulario } from "../dominio/modelos/catalogo";

/**
 * Servicio de Categorías.
 *
 * Nota de arquitectura (decisión fase 1): el diseño usa "categorías directas"
 * (Whisky, Ron, Vinos…), pero en la base de datos un PRODUCTO cuelga de una
 * SUBCATEGORÍA. Para respetar ambas cosas, cada categoría tiene una subcategoría
 * por defecto "General" que se crea de forma transparente al asignar productos.
 */
const BUCKET = "categorias";

interface FilaCategoria {
  id: string;
  nombre: string;
  descripcion: string | null;
  imagen_url: string | null;
  activo: boolean;
  orden: number;
}

function mapear(f: FilaCategoria): Categoria {
  return {
    id: f.id,
    nombre: f.nombre,
    descripcion: f.descripcion,
    imagenUrl: f.imagen_url,
    activo: f.activo,
    orden: f.orden,
  };
}

export const categoriaService = {
  async listar(): Promise<Categoria[]> {
    const { data, error } = await supabase
      .from("categorias")
      .select("id, nombre, descripcion, imagen_url, activo, orden")
      .order("orden", { ascending: true })
      .order("nombre", { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as FilaCategoria[]).map(mapear);
  },

  /** Cuenta cuántos productos (no descontinuados) hay por categoría. */
  async contarProductos(): Promise<Record<string, number>> {
    // productos -> subcategoria -> categoria. Traemos el id de categoría por producto.
    const { data, error } = await supabase
      .from("productos")
      .select("subcategoria:subcategorias ( categoria_id )")
      .neq("estado", "descontinuado");
    if (error) throw new Error(error.message);

    // Supabase puede tipar la relación incrustada como objeto o arreglo; normalizamos.
    type FilaConteo = { subcategoria: { categoria_id: string } | { categoria_id: string }[] | null };
    const conteo: Record<string, number> = {};
    for (const fila of (data ?? []) as unknown as FilaConteo[]) {
      const sub = Array.isArray(fila.subcategoria) ? fila.subcategoria[0] : fila.subcategoria;
      const catId = sub?.categoria_id;
      if (catId) conteo[catId] = (conteo[catId] ?? 0) + 1;
    }
    return conteo;
  },

  /** Sube una imagen de categoría al Storage y devuelve su URL pública. */
  async subirImagen(archivo: File): Promise<string> {
    const extension = archivo.name.split(".").pop()?.toLowerCase() || "jpg";
    const aleatorio = Math.random().toString(36).slice(2, 8);
    const ruta = `${Date.now()}-${aleatorio}.${extension}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(ruta, archivo, { upsert: true, contentType: archivo.type || undefined });
    if (error) throw new Error(error.message);
    return supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
  },

  /**
   * Crea o actualiza una categoría. `imagenUrl` undefined = no cambiar la imagen;
   * null = quitarla; string = nueva URL.
   */
  async guardar(form: CategoriaFormulario, imagenUrl: string | null | undefined): Promise<string> {
    const nombre = form.nombre.trim();
    if (!nombre) throw new Error("El nombre es obligatorio.");

    const payload: Record<string, unknown> = {
      nombre,
      descripcion: form.descripcion?.trim() || null,
      orden: form.orden,
      activo: form.activo,
    };
    if (imagenUrl !== undefined) payload.imagen_url = imagenUrl;

    if (form.id) {
      const { error } = await supabase.from("categorias").update(payload).eq("id", form.id);
      if (error) throw new Error(error.message);
      return form.id;
    }
    const { data, error } = await supabase.from("categorias").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return data.id;
  },

  /** Interruptor de activación (mostrar/ocultar la categoría). */
  async cambiarActivo(id: string, activo: boolean): Promise<void> {
    const { error } = await supabase.from("categorias").update({ activo }).eq("id", id);
    if (error) throw new Error(error.message);
  },

  /**
   * Elimina la categoría. Solo funciona si está vacía: la base de datos restringe
   * el borrado cuando tiene subcategorías/productos. Si falla, se informa para
   * que el usuario la desactive en lugar de borrarla.
   */
  async eliminar(id: string): Promise<void> {
    const { error } = await supabase.from("categorias").delete().eq("id", id);
    if (error) {
      throw new Error("No se puede eliminar: la categoría tiene productos. Desactívala en su lugar.");
    }
  },

  /**
   * Busca la categoría por nombre (o la crea) y devuelve el id de su subcategoría
   * por defecto "General". Patrón find-or-create usado por el alta de productos.
   */
  async resolverSubcategoria(nombreCategoria: string): Promise<string> {
    const nombre = nombreCategoria.trim();
    if (!nombre) throw new Error("La categoría es obligatoria.");

    let categoriaId: string;
    const { data: catExistente, error: e1 } = await supabase
      .from("categorias")
      .select("id")
      .ilike("nombre", nombre)
      .maybeSingle();
    if (e1) throw new Error(e1.message);

    if (catExistente) {
      categoriaId = catExistente.id;
    } else {
      const { data: catNueva, error: e2 } = await supabase
        .from("categorias")
        .insert({ nombre })
        .select("id")
        .single();
      if (e2) throw new Error(e2.message);
      categoriaId = catNueva.id;
    }

    const { data: subExistente, error: e3 } = await supabase
      .from("subcategorias")
      .select("id")
      .eq("categoria_id", categoriaId)
      .ilike("nombre", "General")
      .maybeSingle();
    if (e3) throw new Error(e3.message);
    if (subExistente) return subExistente.id;

    const { data: subNueva, error: e4 } = await supabase
      .from("subcategorias")
      .insert({ categoria_id: categoriaId, nombre: "General" })
      .select("id")
      .single();
    if (e4) throw new Error(e4.message);
    return subNueva.id;
  },
};
