import type { CSSProperties } from "react";

/** Constantes, estilos y utilidades compartidas por las pestañas de Reportes. */

export const COLOR_COSTO = "var(--coffee-600)";
export const COLOR_GANANCIA = "var(--gold-500)";
export const COLOR_POSITIVO = "var(--success-600, #46603F)";
export const COLOR_NEGATIVO = "#8A4435";

/** "YYYY-MM-DD" -> "21 dic 2026" sin desfase de zona horaria. */
export function fechaCorta(ymd: string): string {
  const [a, m, d] = ymd.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" });
}

/** Primer día de un mes y del siguiente, como "YYYY-MM-DD". */
export function rangoMes(anio: number, mes: number): [string, string] {
  const f = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  return [f(new Date(anio, mes, 1)), f(new Date(anio, mes + 1, 1))];
}

export const titulo: CSSProperties = { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 19, color: "var(--text-primary)", margin: 0 };
export const th: CSSProperties = {
  textAlign: "right",
  padding: "11px 22px",
  fontFamily: "var(--font-sans)",
  fontSize: 11.5,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  fontWeight: 500,
  color: "var(--text-muted)",
  borderBottom: "1px solid var(--border-subtle)",
};
export const td: CSSProperties = { textAlign: "right", padding: "12px 22px", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-subtle)", whiteSpace: "nowrap" };
export const chip = (activo: boolean): CSSProperties => ({
  padding: "7px 14px",
  borderRadius: 999,
  border: `1px solid ${activo ? "var(--coffee-700)" : "var(--border-default)"}`,
  background: activo ? "var(--coffee-700)" : "var(--surface-card)",
  color: activo ? "var(--cream-100)" : "var(--text-secondary)",
  fontFamily: "var(--font-sans)",
  fontSize: 12.5,
  cursor: "pointer",
  whiteSpace: "nowrap",
});
