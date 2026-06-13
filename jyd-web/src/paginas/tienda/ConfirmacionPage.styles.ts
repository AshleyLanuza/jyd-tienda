import type { CSSProperties } from "react";
import type { Breakpoint } from "../../hooks/useBreakpoint";

/**
 * Estilos de la página de confirmación de pedido (storefront).
 *
 * Qué: separa la presentación del componente. Los estilos estáticos viven en `s`.
 * Algunos se exponen como funciones `(bp) => CSSProperties` para adaptarse a móvil
 * sin tocar el diseño de escritorio (>=1024px idéntico). Se conservan las variables
 * CSS del design system (no se rediseña nada).
 */

export const s: Record<string, CSSProperties> = {
  icono: { width: 72, height: 72, borderRadius: 999, border: "1.5px solid var(--gold-500)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--gold-600)" },

  texto: { fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 17, color: "var(--text-secondary)", maxWidth: 480, margin: 0 },
};

/** Contenedor centrado; en móvil reduce el padding vertical para no empujar todo fuera del viewport. */
export const pagina = (bp: Breakpoint): CSSProperties => ({
  maxWidth: "var(--container-narrow)",
  margin: "0 auto",
  padding: bp === "movil" ? "64px var(--gutter)" : "110px var(--gutter)",
  textAlign: "center",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 22,
});

/** Título serif; se achica en móvil para no desbordar ni romper el equilibrio. */
export const titulo = (bp: Breakpoint): CSSProperties => ({
  fontFamily: "var(--font-serif)",
  fontWeight: 500,
  fontSize: bp === "movil" ? 32 : 44,
  lineHeight: 1.1,
  color: "var(--text-primary)",
  margin: 0,
});

/** Fila de botones; en móvil se apila en columna y ocupa el ancho completo. */
export const acciones = (bp: Breakpoint): CSSProperties => ({
  display: "flex",
  flexDirection: bp === "movil" ? "column" : "row",
  gap: 14,
  marginTop: 8,
  width: bp === "movil" ? "100%" : undefined,
});
