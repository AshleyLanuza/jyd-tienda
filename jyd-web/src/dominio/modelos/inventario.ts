/**
 * Modelos de dominio de Inventario.
 *
 * Qué: tipos del libro de movimientos (ledger) de inventario.
 * Por qué: el stock NUNCA cambia sin registrar un movimiento; cada cambio es
 *          auditable (quién, cuándo, cuánto y por qué).
 */

/** Tipos de movimiento permitidos por la base de datos. */
export type TipoMovimiento = "compra" | "venta" | "ajuste" | "devolucion" | "entrada_manual";

export interface MovimientoInventario {
  id: string;
  fecha: string; // creado_en (ISO)
  productoNombre: string;
  tipo: TipoMovimiento;
  cantidad: number; // con signo: + entra / - sale
  notas: string | null;
  responsable: string | null;
}

/** Datos para registrar un nuevo movimiento. */
export interface MovimientoFormulario {
  varianteId: string;
  tipo: TipoMovimiento;
  cantidad: number; // con signo ya aplicado
  notas: string | null;
}
