import type { CSSProperties } from "react";
import type { Breakpoint } from "../../hooks/useBreakpoint";

/**
 * Estilos de la página del carrito + checkout (storefront).
 *
 * Qué: separa la presentación del componente. Los estáticos viven en `s`; los que
 * dependen de estado (línea actual, método de pago seleccionado) son funciones que
 * reciben esos valores. Se conservan las variables CSS del design system (no se rediseña nada).
 */

export const s: Record<string, CSSProperties> = {
  // Carrito vacío
  vacio: { maxWidth: "var(--container-narrow)", margin: "0 auto", padding: "120px var(--gutter)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 },
  vacioIcono: { color: "var(--coffee-500)" },
  vacioTitulo: { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 34, margin: 0, color: "var(--text-primary)" },
  vacioTexto: { fontFamily: "var(--font-sans)", fontWeight: 300, color: "var(--text-secondary)", margin: 0 },

  // Página
  pagina: { maxWidth: "var(--container-max)", margin: "0 auto", padding: "48px var(--gutter) var(--section-y)" },

  // Lista de líneas
  lista: { background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", overflow: "hidden" },
  lineaImagen: { width: 76, height: 92, borderRadius: "var(--radius-sm)", overflow: "hidden", flex: "none" },
  imagenCover: { width: "100%", height: "100%", objectFit: "cover" },
  lineaInfo: { flex: 1, minWidth: 0 },
  lineaCategoria: { fontFamily: "var(--font-sans)", fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--text-accent)" },
  lineaNombre: { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 20, color: "var(--text-primary)", marginTop: 2 },
  lineaMeta: { fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)", marginTop: 2 },
  lineaPrecio: { width: 96, textAlign: "right", fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 18, color: "var(--text-primary)" },
  botonQuitar: { width: 44, height: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" },

  // Datos de entrega
  datos: { marginTop: 28 },
  subtitulo: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)", margin: "0 0 18px" },
  campoAncho: { gridColumn: "1 / -1" },
  subtituloPago: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)", margin: "28px 0 16px" },
  opcionesPago: { display: "flex", gap: 12 },
  radioPuntoInterno: { width: 8, height: 8, borderRadius: 999, background: "var(--coffee-600)" },
  pagoLabel: { fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" },

  // Resumen
  resumen: { position: "sticky", top: 96, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", padding: 26, display: "flex", flexDirection: "column", gap: 16 },
  resumenTitulo: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)", margin: 0 },
  resumenFilas: { display: "flex", flexDirection: "column", gap: 10, paddingTop: 6 },
  resumenTotal: { borderTop: "1px solid var(--border-subtle)", paddingTop: 16, display: "flex", justifyContent: "space-between", alignItems: "baseline" },
  totalLabel: { fontFamily: "var(--font-sans)", fontSize: 13, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)" },
  totalValor: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 28, color: "var(--text-primary)" },
  proteccion: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center", marginTop: 2 },
  proteccionTexto: { fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" },

  // Subcomponente Campo
  campo: { display: "flex", flexDirection: "column", gap: 8 },
  campoLabel: { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--text-muted)" },
  campoInput: { padding: "12px 14px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-sans)", fontSize: 15, outline: "none", background: "var(--surface-card)", color: "var(--text-primary)" },

  // Subcomponente Fila
  fila: { display: "flex", justifyContent: "space-between" },
  filaClave: { fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-secondary)" },
  filaValor: { fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" },
};

/* ---- Estilos responsive (dependen del breakpoint) ---- */

/** Título de la página: se achica en pantallas pequeñas; conserva 42px en escritorio. */
export function titulo(bp: Breakpoint): CSSProperties {
  const fontSize = bp === "movil" ? 30 : bp === "tablet" ? 36 : 42;
  return { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize, letterSpacing: "-0.01em", color: "var(--text-primary)", margin: "0 0 36px" };
}

/** Layout principal: dos columnas (líneas + resumen) en escritorio; una sola apilada en tablet/móvil. */
export function grid(bp: Breakpoint): CSSProperties {
  const unaColumna = bp !== "escritorio";
  return { display: "grid", gridTemplateColumns: unaColumna ? "1fr" : "1.6fr 1fr", gap: bp === "movil" ? 24 : 40, alignItems: "start" };
}

/** Datos de entrega: dos columnas en escritorio/tablet; una sola en móvil para no desbordar. */
export function camposGrid(bp: Breakpoint): CSSProperties {
  return { display: "grid", gridTemplateColumns: bp === "movil" ? "1fr" : "1fr 1fr", gap: 16 };
}

/* ---- Estilos dinámicos (dependen de estado) ---- */

/**
 * Línea del carrito; lleva separador inferior salvo en la última.
 * En móvil reduce el padding/gap y permite que los controles bajen (flex-wrap) para evitar desbordes.
 */
export function lineaCarrito(esUltima: boolean, bp: Breakpoint): CSSProperties {
  const movil = bp === "movil";
  return {
    display: "flex",
    gap: movil ? 12 : 18,
    padding: movil ? 14 : 18,
    borderBottom: esUltima ? "none" : "1px solid var(--border-subtle)",
    alignItems: "center",
    flexWrap: movil ? "wrap" : "nowrap",
  };
}

/** Tarjeta de método de pago; se resalta la opción seleccionada. */
export function opcionPago(seleccionado: boolean): CSSProperties {
  return { flex: 1, display: "flex", alignItems: "center", gap: 12, padding: "16px 18px", borderRadius: "var(--radius-md)", cursor: "pointer", border: `1.5px solid ${seleccionado ? "var(--ink-900)" : "var(--border-default)"}`, background: seleccionado ? "var(--surface-inset)" : "var(--surface-card)" };
}

/** Anillo del radio; cambia de color al estar seleccionado. */
export function radioPago(seleccionado: boolean): CSSProperties {
  return { width: 16, height: 16, borderRadius: 999, border: `1.5px solid ${seleccionado ? "var(--coffee-600)" : "var(--border-strong)"}`, display: "inline-flex", alignItems: "center", justifyContent: "center" };
}
