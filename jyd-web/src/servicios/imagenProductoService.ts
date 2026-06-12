import { supabase } from "../lib/supabase/cliente";

/**
 * Servicio de imágenes de producto (galería de varias fotos).
 *
 * Qué: gestiona las fotos en Supabase Storage (bucket "productos") y su registro
 *      en la tabla producto_imagenes (una principal + varias secundarias).
 * Por qué: el binario vive en Storage (CDN); la base de datos solo guarda la URL,
 *          el orden y cuál es la principal. La BD ya soporta múltiples imágenes.
 */
const BUCKET = "productos";

export interface ImagenProducto {
  id: string;
  url: string;
  esPrincipal: boolean;
  orden: number;
}

/** Extrae la ruta interna del Storage a partir de la URL pública (para poder borrarla). */
function rutaDesdeUrl(url: string): string | null {
  const marcador = `/object/public/${BUCKET}/`;
  const i = url.indexOf(marcador);
  return i === -1 ? null : url.slice(i + marcador.length);
}

export const imagenProductoService = {
  async listar(productoId: string): Promise<ImagenProducto[]> {
    const { data, error } = await supabase
      .from("producto_imagenes")
      .select("id, imagen_url, es_primaria, orden")
      .eq("producto_id", productoId)
      .order("es_primaria", { ascending: false })
      .order("orden", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({ id: r.id, url: r.imagen_url, esPrincipal: r.es_primaria, orden: r.orden }));
  },

  /**
   * Sube una foto al Storage y la registra. `hacerPrincipal` la marca como
   * principal (desmarcando la anterior para respetar el índice único).
   */
  async subir(productoId: string, archivo: File, hacerPrincipal: boolean): Promise<void> {
    const extension = archivo.name.split(".").pop()?.toLowerCase() || "jpg";
    const aleatorio = Math.random().toString(36).slice(2, 8);
    const ruta = `${productoId}/${Date.now()}-${aleatorio}.${extension}`;

    const { error: errorSubida } = await supabase.storage
      .from(BUCKET)
      .upload(ruta, archivo, { upsert: true, contentType: archivo.type || undefined });
    if (errorSubida) throw new Error(errorSubida.message);

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(ruta);

    if (hacerPrincipal) {
      await supabase.from("producto_imagenes").update({ es_primaria: false }).eq("producto_id", productoId).eq("es_primaria", true);
    }
    const { error: errorTabla } = await supabase
      .from("producto_imagenes")
      .insert({ producto_id: productoId, imagen_url: data.publicUrl, es_primaria: hacerPrincipal, orden: 0 });
    if (errorTabla) throw new Error(errorTabla.message);
  },

  /** Marca una imagen como principal (y desmarca la anterior). */
  async marcarPrincipal(productoId: string, imagenId: string): Promise<void> {
    // Primero desmarca todas (evita conflicto con el índice único de "primaria").
    await supabase.from("producto_imagenes").update({ es_primaria: false }).eq("producto_id", productoId).eq("es_primaria", true);
    const { error } = await supabase.from("producto_imagenes").update({ es_primaria: true }).eq("id", imagenId);
    if (error) throw new Error(error.message);
  },

  /** Elimina una imagen (de la tabla y del Storage). Asciende otra a principal si hace falta. */
  async eliminar(productoId: string, imagen: ImagenProducto): Promise<void> {
    const { error } = await supabase.from("producto_imagenes").delete().eq("id", imagen.id);
    if (error) throw new Error(error.message);

    const ruta = rutaDesdeUrl(imagen.url);
    if (ruta) await supabase.storage.from(BUCKET).remove([ruta]);

    // Si se borró la principal, ascendemos la primera restante.
    if (imagen.esPrincipal) {
      const restantes = await this.listar(productoId);
      if (restantes.length > 0) await this.marcarPrincipal(productoId, restantes[0].id);
    }
  },
};
