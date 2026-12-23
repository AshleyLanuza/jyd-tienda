import { supabase } from "../lib/supabase/cliente";
import type { RegistroConfiguracion } from "../dominio/modelos/configuracion";

const BUCKET = "tienda";

/** Servicio de configuración (lectura pública; edición solo con sesión iniciada). */
export const configuracionService = {
  /** Todos los registros key / value / descripción. */
  async listar(): Promise<RegistroConfiguracion[]> {
    const { data, error } = await supabase.from("configuracion").select("key, value, descripcion").order("key");
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async guardar(key: string, value: string): Promise<void> {
    // `.select().single()` hace que falle si el usuario no tiene permiso (0 filas cambiadas).
    const { error } = await supabase.from("configuracion").update({ value: value.trim() }).eq("key", key).select("key").single();
    if (error) throw new Error(error.code === "PGRST116" ? "No tienes permiso para cambiar la configuración." : error.message);
  },

  /** Sube la imagen del logo y devuelve su URL pública. */
  async subirLogo(archivo: File): Promise<string> {
    const extension = archivo.name.split(".").pop()?.toLowerCase() || "png";
    const ruta = `logo-${Date.now()}.${extension}`;
    const { error } = await supabase.storage.from(BUCKET).upload(ruta, archivo, { contentType: archivo.type || undefined });
    if (error) throw new Error(error.message);
    return supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
  },
};
