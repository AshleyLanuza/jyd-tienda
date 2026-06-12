import { supabase } from "../lib/supabase/cliente";
import type { MovimientoFormulario, MovimientoInventario, TipoMovimiento } from "../dominio/modelos/inventario";

/**
 * Servicio de Inventario (libro de movimientos).
 *
 * Al insertar un movimiento, un TRIGGER de la base de datos actualiza
 * `stock_actual` de la variante. Por eso aquí solo registramos el movimiento:
 * el stock se mantiene solo y queda auditable.
 */

// Relaciones incrustadas pueden venir como objeto o arreglo según el inferidor.
function uno<T>(v: T | T[] | null): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

interface FilaMovimiento {
  id: string;
  tipo: TipoMovimiento;
  cantidad: number;
  notas: string | null;
  creado_en: string;
  variante: { producto: { nombre: string } | { nombre: string }[] | null } | Array<{ producto: unknown }> | null;
  responsable: { nombre_completo: string | null } | { nombre_completo: string | null }[] | null;
}

export const inventarioService = {
  async listarMovimientos(limite = 100): Promise<MovimientoInventario[]> {
    const { data, error } = await supabase
      .from("movimientos_inventario")
      .select(
        `id, tipo, cantidad, notas, creado_en,
         variante:producto_variantes ( producto:productos ( nombre ) ),
         responsable:perfiles ( nombre_completo )`,
      )
      .order("creado_en", { ascending: false })
      .limit(limite);
    if (error) throw new Error(error.message);

    return ((data ?? []) as unknown as FilaMovimiento[]).map((f) => {
      const variante = uno(f.variante as never) as { producto: unknown } | null;
      const producto = variante ? (uno(variante.producto as never) as { nombre: string } | null) : null;
      const responsable = uno(f.responsable as never) as { nombre_completo: string | null } | null;
      return {
        id: f.id,
        fecha: f.creado_en,
        productoNombre: producto?.nombre ?? "—",
        tipo: f.tipo,
        cantidad: f.cantidad,
        notas: f.notas,
        responsable: responsable?.nombre_completo ?? "—",
      };
    });
  },

  /** Registra un movimiento. La cantidad ya viene con signo (+ entra / - sale). */
  async registrar(form: MovimientoFormulario, usuarioId: string): Promise<void> {
    if (form.cantidad === 0) throw new Error("La cantidad no puede ser cero.");
    const { error } = await supabase.from("movimientos_inventario").insert({
      variante_id: form.varianteId,
      tipo: form.tipo,
      cantidad: form.cantidad,
      notas: form.notas?.trim() || null,
      creado_por: usuarioId,
    });
    if (error) throw new Error(error.message);
  },
};
