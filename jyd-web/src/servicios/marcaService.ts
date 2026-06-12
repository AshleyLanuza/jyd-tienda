import { supabase } from "../lib/supabase/cliente";
import type { Marca } from "../dominio/modelos/catalogo";

/** Servicio de Marcas (catálogo normalizado de marcas). */
export const marcaService = {
  async listar(): Promise<Marca[]> {
    const { data, error } = await supabase
      .from("marcas")
      .select("id, nombre, activo")
      .order("nombre", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /**
   * Busca la marca por nombre o la crea (find-or-create). Devuelve null si el
   * nombre viene vacío, porque la marca es opcional en el producto.
   */
  async resolver(nombreMarca: string): Promise<string | null> {
    const nombre = nombreMarca.trim();
    if (!nombre) return null;

    const { data: existente, error: e1 } = await supabase
      .from("marcas")
      .select("id")
      .ilike("nombre", nombre)
      .maybeSingle();
    if (e1) throw new Error(e1.message);
    if (existente) return existente.id;

    const { data: nueva, error: e2 } = await supabase
      .from("marcas")
      .insert({ nombre })
      .select("id")
      .single();
    if (e2) throw new Error(e2.message);
    return nueva.id;
  },
};
