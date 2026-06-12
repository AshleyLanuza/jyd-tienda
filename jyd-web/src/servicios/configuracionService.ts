import { supabase } from "../lib/supabase/cliente";
import type { ConfiguracionEmpresa } from "../dominio/modelos/configuracion";

/** Servicio de configuración de la empresa (lectura pública). */
export const configuracionService = {
  async obtener(): Promise<ConfiguracionEmpresa | null> {
    const { data, error } = await supabase
      .from("configuracion_empresa")
      .select("nombre_empresa, whatsapp_numero, correo, direccion")
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      nombreEmpresa: data.nombre_empresa,
      whatsappNumero: data.whatsapp_numero,
      correo: data.correo,
      direccion: data.direccion,
    };
  },
};
