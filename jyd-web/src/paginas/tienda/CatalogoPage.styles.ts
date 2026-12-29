import type { CSSProperties } from "react";
import type { Breakpoint } from "../../hooks/useBreakpoint";

/**
 * Estilos del catálogo público (storefront).
 *
 * Qué: separa la presentación del componente. Los estáticos viven en `s`; los que
 * dependen de estado (categoría seleccionada, casilla marcada) son funciones que
 * reciben esos valores. Se conservan las variables CSS del design system (no se
 * rediseña nada).
 */

export const s: Record<string, CSSProperties> = {
  pagina: { maxWidth: "var(--container-max)", margin: "0 auto", padding: "48px var(--gutter) var(--section-y)" },

  // Encabezado
  encabezado: { display: "flex", flexDirection: "column", gap: 14, marginBottom: 36 },

  // Filtros (columna lateral)
  busqueda: { display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: "var(--surface-card)", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)" },
  busquedaInput: { flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" },

  // Filtro de categoría (radios)
  listaCategorias: { display: "flex", flexDirection: "column", gap: 0 },
  radioPunto: { width: 7, height: 7, borderRadius: 999, background: "var(--coffee-600)" },

  // Filtro de marca
  selectMarca: { padding: "11px 12px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)", background: "var(--surface-card)", outline: "none", cursor: "pointer" },

  // Filtro de precio (chips)
  rangos: { display: "flex", flexWrap: "wrap", gap: 8 },

  // Grilla de productos
  barraOrden: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 22, paddingBottom: 16, borderBottom: "1px solid var(--border-subtle)" },
  conteo: { fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" },
  ordenes: { display: "flex", flexWrap: "wrap", gap: 8 },
  vacio: { padding: "80px 0", textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-sans)" },

  // Subcomponente Grupo
  grupo: { display: "flex", flexDirection: "column", gap: 14 },
  grupoTitulo: { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--text-muted)" },

  // Subcomponente CheckRow
  checkFila: { display: "flex", alignItems: "center", gap: 10, minHeight: 44, cursor: "pointer" },
};

/* ---- Estilos responsive (dependen del breakpoint) ---- */

/** Título del catálogo: 42px en escritorio, se achica en tablet y móvil. */
export function titulo(bp: Breakpoint): CSSProperties {
  const fontSize = bp === "movil" ? 28 : bp === "tablet" ? 36 : 42;
  return { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize, letterSpacing: "-0.01em", color: "var(--text-primary)", margin: 0 };
}

/** Layout principal: filtros + productos en dos columnas en escritorio; una sola apilada en móvil/tablet. */
export function grid(bp: Breakpoint): CSSProperties {
  const unaColumna = bp !== "escritorio";
  return { display: "grid", gridTemplateColumns: unaColumna ? "minmax(0, 1fr)" : "248px minmax(0, 1fr)", gap: bp === "movil" ? 24 : 40, alignItems: "start" };
}

/** Filtros: pegajosos (sticky) solo en escritorio; en pantallas chicas fluyen arriba de los productos. */
export function filtros(bp: Breakpoint): CSSProperties {
  const base: CSSProperties = { display: "flex", flexDirection: "column", gap: 26 };
  return bp === "escritorio" ? { ...base, position: "sticky", top: 96 } : base;
}

/** Grilla de productos: 3 columnas en escritorio, 2 en tablet y móvil; gap menor en móvil. */
export function productos(bp: Breakpoint): CSSProperties {
  const cols = bp === "escritorio" ? 3 : 2;
  return { display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: bp === "movil" ? 14 : 22 };
}

/* ---- Estilos dinámicos (dependen de estado) ---- */

/** Fila de categoría; se resalta el fondo cuando está seleccionada. */
export function categoriaFila(seleccionada: boolean): CSSProperties {
  return { display: "flex", alignItems: "center", gap: 10, minHeight: 44, padding: "7px 8px", borderRadius: "var(--radius-sm)", cursor: "pointer", background: seleccionada ? "var(--surface-inset)" : "transparent" };
}

/** Círculo del radio de categoría; el borde se oscurece al seleccionar. */
export function categoriaRadio(seleccionada: boolean): CSSProperties {
  return { width: 14, height: 14, borderRadius: 999, border: `1.5px solid ${seleccionada ? "var(--coffee-600)" : "var(--border-strong)"}`, display: "inline-flex", alignItems: "center", justifyContent: "center" };
}

/** Texto de la categoría; más oscuro cuando está seleccionada. */
export function categoriaTexto(seleccionada: boolean): CSSProperties {
  return { fontFamily: "var(--font-sans)", fontSize: 14, color: seleccionada ? "var(--text-primary)" : "var(--text-secondary)" };
}

/** Casilla del filtro de disponibilidad; se rellena en café al marcar. */
export function checkCasilla(marcado: boolean): CSSProperties {
  return { width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${marcado ? "var(--coffee-600)" : "var(--border-strong)"}`, background: marcado ? "var(--coffee-600)" : "transparent", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--cream-100)" };
}

/** Texto de la casilla; más oscuro cuando está marcada. */
export function checkTexto(marcado: boolean): CSSProperties {
  return { fontFamily: "var(--font-sans)", fontSize: 14, color: marcado ? "var(--text-primary)" : "var(--text-secondary)" };
}
