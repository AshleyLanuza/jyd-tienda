import type { CSSProperties } from "react";
import type { Breakpoint } from "../../hooks/useBreakpoint";

/**
 * Estilos de la portada (storefront).
 *
 * Los estáticos viven en `s`; los que cambian con el tamaño de pantalla son funciones
 * que reciben el breakpoint. Animaciones y hover están en portada/portada.css, porque
 * los estilos en línea no admiten :hover ni prefers-reduced-motion.
 */

const listaLimpia: CSSProperties = { listStyle: "none", margin: 0, padding: 0 };

export const s: Record<string, CSSProperties> = {

  // Banner
  banner: { position: "relative", background: "var(--espresso-900)", color: "var(--cream-100)", touchAction: "pan-y" },
  laminas: { display: "grid" },
  lamina: { gridArea: "1 / 1", position: "relative", display: "flex", flexDirection: "column" },
  laminaContenedor: { position: "relative", width: "100%", maxWidth: "var(--container-max)", margin: "0 auto", padding: "0 var(--gutter)", flex: 1, display: "flex", alignItems: "center" },
  laminaEtiqueta: { fontFamily: "var(--font-sans)", fontSize: 14, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold-400)" },
  laminaParrafo: { fontFamily: "var(--font-sans)", fontSize: 19, lineHeight: 1.55, color: "var(--beige-300)", maxWidth: 430 },
  laminaBoton: { marginTop: 8, boxShadow: "none" },
  bannerIndicador: { fontFamily: "var(--font-sans)", fontSize: 15, color: "var(--beige-300)", marginLeft: 10 },

  // Categorías
  categoriaEnlace: { position: "relative", display: "block", height: "100%", overflow: "hidden", borderRadius: "var(--radius-md)", background: "#140b06", color: "var(--cream-100)" },
  // Corrida hacia arriba para que el nombre no tape la botella
  categoriaCapa: { position: "absolute", top: "-8%", left: 0, width: "100%", height: "100%", objectFit: "cover" },
  // 12 px más alta: al subir 10 px no deja ver el borde inferior
  categoriaFoto: { position: "absolute", top: 0, left: 0, width: "100%", height: "calc(100% + 12px)", objectFit: "cover" },
  categoriaVelo: { position: "absolute", inset: 0, background: "var(--scrim-bottom)" },
  categoriaTexto: { position: "absolute", left: 18, right: 18, bottom: 16, display: "flex", flexDirection: "column", gap: 2 },
  categoriaNombre: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 27, lineHeight: 1.1 },
  categoriaCantidad: { fontFamily: "var(--font-sans)", fontSize: 15, color: "var(--beige-300)" },

  // Carruseles
  flechas: { display: "flex", gap: 8 },

  // Regalos por presupuesto
  presupuestoTitulo: { display: "flex", alignItems: "center", gap: 12, fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "clamp(25px, 2.6vw, 32px)", lineHeight: 1.1 },
  presupuestoEjemplos: { display: "block", minHeight: 48, marginTop: 10, fontFamily: "var(--font-sans)", fontSize: 16, lineHeight: 1.5, color: "var(--text-secondary)" },

  // Cóctel
  coctelIngredientes: { ...listaLimpia, width: "100%", borderTop: "1px solid var(--beige-500)", fontFamily: "var(--font-sans)", fontSize: 17, color: "var(--text-primary)" },
  coctelIngrediente: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, minHeight: 44, borderBottom: "1px solid var(--beige-400)" },
  coctelEnlace: { textDecoration: "underline", textDecorationColor: "var(--coffee-400)", textUnderlineOffset: 4 },
  coctelReceta: { fontFamily: "var(--font-sans)", fontSize: 18, lineHeight: 1.6, color: "var(--ink-700)" },
  coctelCompra: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px 22px", marginTop: 6 },
  coctelPrecio: { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 20, color: "var(--text-primary)" },
  coctelPresentacion: { fontWeight: 400, fontSize: 16, color: "var(--ink-700)" },

  // Cinta de marcas
  cinta: { marginTop: "clamp(64px, 8vw, 104px)", padding: "26px 0", overflow: "hidden", borderTop: "1px solid var(--beige-300)", borderBottom: "1px solid var(--beige-300)" },
  cintaPista: { display: "flex", width: "max-content" },
  cintaLista: { ...listaLimpia, display: "flex", justifyContent: "space-around", gap: 64, minWidth: "100vw", paddingRight: 64, fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 27, lineHeight: 1.2, color: "var(--coffee-600)", whiteSpace: "nowrap" },
};

/** Título de sección; en móvil más chico para que quepa junto al botón de pausa. */
export function encabezado(bp: Breakpoint): CSSProperties {
  if (bp !== "movil") return { marginBottom: 32 };
  return { marginBottom: 20, flexWrap: "nowrap", alignItems: "center", gap: 12, ["--fs-h1" as string]: "32px" };
}

/** Contenedor centrado de cada sección, con aire arriba. */
export function seccion(bp: Breakpoint): CSSProperties {
  const arriba = bp === "movil" ? 56 : bp === "tablet" ? 80 : 104;
  return { maxWidth: "var(--container-max)", margin: "0 auto", padding: `${arriba}px var(--gutter) 0`, scrollMarginTop: 60 };
}

/** Foto de la lámina: mitad derecha en tablet/escritorio, arriba del texto en móvil. */
export function laminaImagen(bp: Breakpoint): CSSProperties {
  if (bp === "movil") {
    const fundido = "linear-gradient(to bottom, #000 62%, transparent)";
    return { width: "100%", height: 300, objectFit: "cover", maskImage: fundido, WebkitMaskImage: fundido };
  }
  const fundido = "linear-gradient(to right, transparent, #000 38%)";
  return { position: "absolute", top: 0, right: 0, width: "54%", height: "100%", objectFit: "cover", maskImage: fundido, WebkitMaskImage: fundido };
}

export function laminaTexto(bp: Breakpoint): CSSProperties {
  const base: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 20 };
  if (bp === "movil") return { ...base, padding: "8px 0 96px" };
  return { ...base, width: bp === "tablet" ? "56%" : "50%", minHeight: bp === "tablet" ? 540 : 620, justifyContent: "center", padding: "64px 0 104px" };
}

export function laminaTitulo(bp: Breakpoint): CSSProperties {
  return { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: bp === "movil" ? 42 : bp === "tablet" ? 52 : 74, lineHeight: 1.02, letterSpacing: "-0.015em", textWrap: "balance" };
}

export function bannerControles(bp: Breakpoint): CSSProperties {
  return { position: "absolute", left: 0, right: 0, bottom: bp === "movil" ? 24 : 32, width: "100%", maxWidth: "var(--container-max)", margin: "0 auto", padding: "0 var(--gutter)", display: "flex", alignItems: "center", gap: 8 };
}

export function flechaRedonda(oscura: boolean): CSSProperties {
  return {
    width: 46, height: 46, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
    border: `1px solid ${oscura ? "var(--coffee-500)" : "var(--coffee-400)"}`,
    background: oscura ? "var(--espresso-900)" : "transparent",
    color: oscura ? "var(--cream-100)" : "var(--ink-900)",
  };
}

/** Fila deslizable. En tablet y móvil llega a los bordes de la pantalla. */
export function filaCarrusel(bp: Breakpoint): CSSProperties {
  const base: CSSProperties = { ...listaLimpia, position: "relative", display: "flex", gap: bp === "movil" ? 14 : 18, overflowX: "auto", scrollSnapType: "x proximity", padding: "4px 0 12px" };
  return bp === "escritorio" ? base : { ...base, margin: "0 calc(-1 * var(--gutter))", padding: "4px var(--gutter) 12px", scrollPaddingInline: "var(--gutter)" };
}

export function tarjetaCategoria(bp: Breakpoint): CSSProperties {
  return { flex: `0 0 ${bp === "movil" ? "min(68vw, 280px)" : bp === "tablet" ? "240px" : "274px"}`, aspectRatio: "3 / 4", borderRadius: "var(--radius-md)", scrollSnapAlign: "start" };
}

export function tarjetaProducto(bp: Breakpoint): CSSProperties {
  return { flex: `0 0 ${bp === "movil" ? "min(72vw, 290px)" : "274px"}`, scrollSnapAlign: "start", display: "flex" };
}

export function filaPresupuestos(bp: Breakpoint, cantidad: number): CSSProperties {
  return { display: "grid", gridTemplateColumns: bp === "movil" ? "1fr" : `repeat(${cantidad}, 1fr)`, borderTop: "1px solid var(--beige-500)", borderBottom: "1px solid var(--beige-500)" };
}

export function presupuesto(bp: Breakpoint, indice: number): CSSProperties {
  const separador = indice > 0 ? "1px solid var(--beige-400)" : "none";
  return bp === "movil"
    ? { display: "block", padding: "24px 0", borderTop: separador }
    : { display: "block", padding: `32px 24px 32px ${indice > 0 ? 28 : 0}px`, borderLeft: separador };
}

export function coctelGrid(bp: Breakpoint): CSSProperties {
  return { display: "grid", gridTemplateColumns: bp === "escritorio" ? "1.05fr 1fr" : "1fr", background: "var(--beige-300)", borderRadius: "var(--radius-md)", overflow: "clip" };
}

export function coctelImagen(bp: Breakpoint): CSSProperties {
  return { width: "100%", height: bp === "movil" ? 260 : bp === "tablet" ? 380 : "100%", minHeight: bp === "escritorio" ? 460 : 0, objectFit: "cover" };
}

export function coctelTexto(bp: Breakpoint): CSSProperties {
  return { display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", gap: 18, padding: bp === "movil" ? "32px 24px 36px" : "52px 48px" };
}

export function coctelTitulo(bp: Breakpoint): CSSProperties {
  return { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: bp === "movil" ? 34 : 44, lineHeight: 1.08, textWrap: "balance" };
}
