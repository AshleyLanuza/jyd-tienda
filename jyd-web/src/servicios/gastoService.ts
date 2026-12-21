import { supabase } from "../lib/supabase/cliente";
import type { Gasto, GastoFormulario } from "../dominio/modelos/gasto";

/**
 * Servicio de Gastos operativos. Tabla `gastos` (cualquier usuario autenticado).
 * La foto de la factura va al bucket "comprobantes" bajo la carpeta gastos/.
 */

interface FilaGasto {
  id: string;
  fecha: string;
  tipo: Gasto["tipo"];
  monto: number;
  descripcion: string | null;
  comprobante_url: string | null;
}

const mapear = (f: FilaGasto): Gasto => ({
  id: f.id,
  fecha: f.fecha,
  tipo: f.tipo,
  monto: Number(f.monto),
  descripcion: f.descripcion,
  comprobanteUrl: f.comprobante_url,
});

async function subirComprobante(gastoId: string, archivo: File): Promise<string> {
  const ext = archivo.name.split(".").pop()?.toLowerCase() || "jpg";
  const ruta = `gastos/${gastoId}.${ext}`;
  const { error } = await supabase.storage.from("comprobantes").upload(ruta, archivo, { upsert: true, contentType: archivo.type || undefined });
  if (error) throw new Error(error.message);
  return supabase.storage.from("comprobantes").getPublicUrl(ruta).data.publicUrl;
}

export const gastoService = {
  /** Gastos con fecha en [desde, hasta) — fechas YYYY-MM-DD. */
  async listar(desde: string, hasta: string): Promise<Gasto[]> {
    const { data, error } = await supabase
      .from("gastos")
      .select("id, fecha, tipo, monto, descripcion, comprobante_url")
      .gte("fecha", desde)
      .lt("fecha", hasta)
      .order("fecha", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as FilaGasto[]).map(mapear);
  },

  async guardar(form: GastoFormulario, usuarioId: string, id?: string | null, archivo?: File | null): Promise<void> {
    if (!(form.monto > 0)) throw new Error("El monto debe ser mayor que cero.");
    const fila = { fecha: form.fecha, tipo: form.tipo, monto: form.monto, descripcion: form.descripcion?.trim() || null };

    let gastoId = id ?? null;
    if (gastoId) {
      const { error } = await supabase.from("gastos").update(fila).eq("id", gastoId);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await supabase.from("gastos").insert({ ...fila, creado_por: usuarioId }).select("id").single();
      if (error) throw new Error(error.message);
      gastoId = data.id as string;
    }

    if (archivo) {
      const url = await subirComprobante(gastoId, archivo);
      const { error } = await supabase.from("gastos").update({ comprobante_url: url }).eq("id", gastoId);
      if (error) throw new Error(error.message);
    }
  },

  async eliminar(id: string): Promise<void> {
    const { error } = await supabase.from("gastos").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },
};
