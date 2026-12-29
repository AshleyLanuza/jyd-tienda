import { supabase } from "../lib/supabase/cliente";
import type { Receta, RecetaFormulario } from "../dominio/modelos/receta";

/** Servicio de Recetas (tablas `recetas` y `receta_ingredientes`, bucket "recetas"). */
const BUCKET = "recetas";

interface FilaReceta {
  id: string;
  nombre: string;
  preparacion: string;
  imagen_url: string | null;
  es_semana: boolean;
  ingredientes: Array<{ producto_id: string | null; nombre: string; cantidad: string; orden: number }>;
}

function mapear(f: FilaReceta): Receta {
  return {
    id: f.id,
    nombre: f.nombre,
    preparacion: f.preparacion,
    imagenUrl: f.imagen_url,
    esSemana: f.es_semana,
    ingredientes: [...f.ingredientes].sort((a, b) => a.orden - b.orden).map((i) => ({ productoId: i.producto_id, nombre: i.nombre, cantidad: i.cantidad })),
  };
}

export const recetaService = {
  /** Todas las recetas, o null si aún no se ejecutó el script 20261224000000_recetas.sql. */
  async listar(): Promise<Receta[] | null> {
    const { data, error } = await supabase
      .from("recetas")
      .select("id, nombre, preparacion, imagen_url, es_semana, ingredientes:receta_ingredientes ( producto_id, nombre, cantidad, orden )")
      .order("es_semana", { ascending: false })
      .order("nombre");
    // PGRST205 / 42P01: la tabla no existe
    if (error && (error.code === "PGRST205" || error.code === "42P01")) return null;
    if (error) throw new Error(error.message);
    return ((data ?? []) as FilaReceta[]).map(mapear);
  },

  async subirImagen(archivo: File): Promise<string> {
    const extension = archivo.name.split(".").pop()?.toLowerCase() || "jpg";
    const ruta = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
    const { error } = await supabase.storage.from(BUCKET).upload(ruta, archivo, { contentType: archivo.type || undefined });
    if (error) throw new Error(error.message);
    return supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
  },

  /** Crea o actualiza la receta con sus ingredientes, todo junto (función `guardar_receta`). */
  async guardar(r: RecetaFormulario): Promise<void> {
    const { error } = await supabase.rpc("guardar_receta", {
      p_id: r.id,
      p_nombre: r.nombre,
      p_preparacion: r.preparacion,
      p_imagen_url: r.imagenUrl,
      p_es_semana: r.esSemana,
      p_ingredientes: r.ingredientes.map((i) => ({ producto_id: i.productoId, nombre: i.nombre, cantidad: i.cantidad })),
    });
    if (error) throw new Error(error.message);
  },

  async eliminar(id: string): Promise<void> {
    const { error } = await supabase.from("recetas").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },
};
