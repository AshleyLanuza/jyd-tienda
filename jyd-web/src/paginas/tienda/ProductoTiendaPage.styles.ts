import type { CSSProperties } from "react";
import type { Breakpoint } from "../../hooks/useBreakpoint";

/**
 * Estilos de la página de detalle de producto (storefront).
 *
 * Qué: separa la presentación del componente. Los estáticos viven en `s`; los que
 * dependen de estado (imagen activa, zoom, etc.) son funciones que reciben esos
 * valores. Se conservan las variables CSS del design system (no se rediseña nada).
 */

export const s: Record<string, CSSProperties> = {
  pagina: { maxWidth: "var(--container-max)", margin: "0 auto", padding: "32px var(--gutter) var(--section-y)" },

  // Breadcrumb
  breadcrumb: { display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)", marginBottom: 28 },
  enlace: { cursor: "pointer" },
  breadcrumbActual: { color: "var(--text-secondary)" },

  // Galería / carrusel
  miniaturas: { display: "flex", flexDirection: "column", gap: 12 },
  miniaturaImg: { width: "100%", height: "100%", objectFit: "cover" },
  marcoPrincipal: { flex: 1, minWidth: 0, position: "relative" },
  imagenCover: { width: "100%", height: "100%", objectFit: "cover" },
  pistaAmpliar: { position: "absolute", top: 12, right: 12, width: 34, height: 34, borderRadius: 999, background: "rgba(255,255,255,0.9)", border: "1px solid var(--border-subtle)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--ink-900)", cursor: "zoom-in", boxShadow: "var(--shadow-card)" },
  puntos: { position: "absolute", left: 0, right: 0, bottom: 12, display: "flex", justifyContent: "center", gap: 7 },

  // Info
  info: { display: "flex", flexDirection: "column", gap: 20, minWidth: 0 },
  filaCategoria: { display: "flex", alignItems: "center", gap: 12 },
  categoriaLabel: { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--text-accent)" },
  filaStock: { display: "flex", alignItems: "center", gap: 10 },
  filaPrecio: { display: "flex", alignItems: "baseline", gap: 12 },
  precio: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 34, color: "var(--text-primary)" },
  precioAnterior: { fontFamily: "var(--font-sans)", fontSize: 16, color: "var(--text-faint)", textDecoration: "line-through" },
  descripcion: { fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 16, lineHeight: 1.7, color: "var(--text-secondary)", margin: 0 },

  // Ficha técnica
  ficha: { display: "grid", gridTemplateColumns: "1fr 1fr", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden", background: "var(--surface-card)" },
  fichaLabel: { fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)" },
  fichaValor: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 17, color: "var(--text-primary)", marginTop: 3 },

  // Acciones
  acciones: { display: "flex", alignItems: "center", gap: 14, marginTop: 4 },
  // En móvil: cantidad + favorito en una fila, y "Añadir" a todo el ancho debajo.
  accionesMovil: { display: "flex", flexDirection: "column", gap: 12, marginTop: 4 },
  accionesFilaMovil: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 },
  botonFlex: { flex: 1 },
  enlaceWhatsApp: { flex: 1, textDecoration: "none" },

  // Relacionados
  relacionados: { marginTop: "var(--section-y)" },
  seccionRelacionados: { marginBottom: 36 },

  // Visor a pantalla completa
  overlay: { position: "fixed", inset: 0, zIndex: 100, background: "rgba(20,16,14,0.92)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 },
  botonCerrar: { position: "absolute", top: 20, right: 20, width: 44, height: 44, borderRadius: 999, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(0,0,0,0.35)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", zIndex: 2 },
  puntosVisor: { position: "absolute", left: 0, right: 0, bottom: 22, display: "flex", justifyContent: "center", gap: 8 },

  // Centro (cargando / no encontrado)
  centro: { maxWidth: "var(--container-max)", margin: "0 auto", padding: "120px var(--gutter)", textAlign: "center", fontFamily: "var(--font-sans)", color: "var(--text-muted)" },
};

/** Rotación reutilizable para reusar `chevR` como flecha izquierda. */
export const rotar180: CSSProperties = { transform: "rotate(180deg)" };

/* ---- Estilos responsive (dependen del breakpoint) ---- */

/** Layout principal: dos columnas en escritorio, una sola apilada en móvil/tablet. */
export function grid(bp: Breakpoint): CSSProperties {
  const unaColumna = bp !== "escritorio";
  return { display: "grid", gridTemplateColumns: unaColumna ? "1fr" : "1fr 1fr", gap: unaColumna ? 28 : 56, alignItems: "start" };
}

/**
 * Galería: pegajosa (sticky) en escritorio; en pantallas chicas fluye normal y se
 * limita el ancho (centrada) para que la imagen no quede gigante en tablet.
 */
export function galeria(bp: Breakpoint): CSSProperties {
  if (bp === "escritorio") return { display: "flex", gap: 16, position: "sticky", top: 96 };
  return { display: "flex", gap: 16, width: "100%", maxWidth: 460, margin: "0 auto" };
}

/** Título del producto: se achica en pantallas pequeñas. */
export function titulo(bp: Breakpoint): CSSProperties {
  const fontSize = bp === "movil" ? 28 : bp === "tablet" ? 34 : 40;
  return { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize, lineHeight: 1.12, letterSpacing: "-0.01em", color: "var(--text-primary)", margin: 0 };
}

/** Grilla de relacionados: 4 en escritorio, 3 en tablet, 2 en móvil. */
export function relacionadosGrid(bp: Breakpoint): CSSProperties {
  const cols = bp === "movil" ? 2 : bp === "tablet" ? 3 : 4;
  return { display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: bp === "movil" ? 14 : 22 };
}

/** Acciones secundarias (Comprar / WhatsApp): lado a lado salvo en móvil, donde se apilan. */
export function accionesSec(bp: Breakpoint): CSSProperties {
  return { display: "flex", flexDirection: bp === "movil" ? "column" : "row", gap: 12 };
}

/* ---- Estilos dinámicos (dependen de estado) ---- */

/** Miniatura del carrusel; se resalta en dorado la imagen activa. */
export function miniatura(activa: boolean): CSSProperties {
  return { width: 64, height: 80, borderRadius: "var(--radius-sm)", overflow: "hidden", cursor: "pointer", border: `1px solid ${activa ? "var(--gold-500)" : "var(--border-subtle)"}`, transition: "border-color var(--t-hover)" };
}

/** Marco de la imagen principal; cuadrada en móvil (más manejable) y 4/5 en el resto. */
export function imagenPrincipal(hayImagen: boolean, bp: Breakpoint): CSSProperties {
  return { width: "100%", aspectRatio: bp === "movil" ? "1 / 1" : "4 / 5", borderRadius: "var(--radius-lg)", overflow: "hidden", border: "1px solid var(--border-subtle)", boxShadow: "var(--shadow-card)", cursor: hayImagen ? "zoom-in" : "default" };
}

/** Flecha circular sobre la imagen (carrusel), a izquierda o derecha. */
export function flechaCarrusel(lado: "left" | "right"): CSSProperties {
  return { position: "absolute", top: "50%", [lado]: 12, transform: "translateY(-50%)", width: 40, height: 40, borderRadius: 999, border: "1px solid var(--border-subtle)", background: "rgba(255,255,255,0.92)", color: "var(--ink-900)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--shadow-card)", zIndex: 2 };
}

/** Punto indicador del carrusel; el activo se alarga en dorado. */
export function puntoCarrusel(activo: boolean): CSSProperties {
  return { width: activo ? 22 : 7, height: 7, borderRadius: 999, cursor: "pointer", background: activo ? "var(--gold-500)" : "rgba(0,0,0,0.28)", transition: "all var(--t-hover)" };
}

/** Color del texto de disponibilidad según haya stock. */
export function textoStock(agotado: boolean): CSSProperties {
  return { fontFamily: "var(--font-sans)", fontSize: 13, color: agotado ? "var(--danger-500)" : "var(--success-500)" };
}

/** Celda de la ficha técnica; los bordes dependen de la posición (rejilla 2×2). */
export function fichaCelda(i: number): CSSProperties {
  return { padding: "14px 18px", borderBottom: i < 2 ? "1px solid var(--border-subtle)" : "none", borderRight: i % 2 === 0 ? "1px solid var(--border-subtle)" : "none" };
}

/** Marco del visor; el cursor refleja si se puede ampliar o reducir. */
export function marcoVisor(zoom: number): CSSProperties {
  return { overflow: "hidden", maxWidth: "92vw", maxHeight: "88vh", borderRadius: "var(--radius-md)", cursor: zoom > 1 ? "zoom-out" : "zoom-in" };
}

/** Imagen del visor: escala y punto de enfoque del zoom. */
export function imagenVisor(zoom: number, origen: { x: number; y: number }): CSSProperties {
  return { display: "block", maxWidth: "92vw", maxHeight: "88vh", objectFit: "contain", transform: `scale(${zoom})`, transformOrigin: `${origen.x}% ${origen.y}%`, transition: zoom > 1 ? "none" : "transform 0.18s var(--ease-out, ease-out)" };
}

/** Flecha del visor (vidrio oscuro), a izquierda o derecha. */
export function flechaVisor(lado: "left" | "right"): CSSProperties {
  return { position: "absolute", top: "50%", [lado]: 20, transform: "translateY(-50%)", width: 48, height: 48, borderRadius: 999, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(0,0,0,0.35)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", zIndex: 2 };
}

/** Punto indicador dentro del visor; el activo se alarga en dorado. */
export function puntoVisor(activo: boolean): CSSProperties {
  return { width: activo ? 24 : 8, height: 8, borderRadius: 999, cursor: "pointer", background: activo ? "var(--gold-500)" : "rgba(255,255,255,0.4)", transition: "all var(--t-hover)" };
}
