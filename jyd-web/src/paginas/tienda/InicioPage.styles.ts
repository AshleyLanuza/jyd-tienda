import type { CSSProperties } from "react";
import type { Breakpoint } from "../../hooks/useBreakpoint";

/**
 * Estilos de la página de inicio (storefront).
 *
 * Qué: separa la presentación del componente. Los estáticos viven en `s`; los que
 * dependen de datos o del índice (bandeja de botellas del hero, tono de las promos)
 * son funciones que reciben esos valores. Se conservan las variables CSS del design
 * system y todos los valores tal cual (no se rediseña nada).
 */

export const s: Record<string, CSSProperties> = {
  // Secciones que comparten el contenedor centrado con padding superior de sección
  seccion: { maxWidth: "var(--container-max)", margin: "0 auto", padding: "var(--section-y) var(--gutter) 0" },

  // Categorías
  encabezadoCentrado: { marginBottom: 44 },

  // Selección de la casa (destacados)
  encabezadoSeleccion: { marginBottom: 40 },

  // Separadores con margen superior de sección (TrustBar, WhatsAppBand)
  separadorSeccion: { marginTop: "var(--section-y)" },

  // Hero
  heroSeccion: { background: "var(--surface-page)", borderBottom: "1px solid var(--border-subtle)" },
  heroTituloItalica: { fontStyle: "italic", color: "var(--coffee-600)" },
  heroParrafo: { fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 19, lineHeight: 1.6, color: "var(--text-secondary)", maxWidth: 460, margin: 0 },
  heroBotones: { display: "flex", gap: 14, marginTop: 6, flexWrap: "wrap" },
  heroEstadisticaNumero: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 24, color: "var(--text-primary)" },
  heroEstadisticaLabel: { fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.04em", color: "var(--text-muted)" },
  heroBandeja: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 18 },
  heroBotellaCuello: { width: 26, height: 44, background: "rgba(0,0,0,0.4)", borderRadius: "3px 3px 0 0", marginTop: -22 },
  heroBotellaEtiqueta: { marginTop: "55%", width: "72%", height: "28%", background: "var(--cream-100)", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)" },
  heroBotellaTexto: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 16, color: "var(--coffee-700)", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  heroPie: { position: "absolute", left: 22, bottom: 20, color: "var(--beige-400)", fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase" },

  // Promociones
  encabezadoPromos: { marginBottom: 40 },
  promoContenido: { position: "relative", display: "flex", flexDirection: "column", gap: 12 },

  // Testimonios
  encabezadoTestimonios: { marginBottom: 44 },
  testimonioCard: { background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", padding: 30, display: "flex", flexDirection: "column", gap: 18 },
  testimonioEstrellas: { display: "inline-flex", gap: 2 },
  testimonioCita: { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 19, lineHeight: 1.45, color: "var(--text-primary)", margin: 0 },
  testimonioPie: { marginTop: "auto", display: "flex", flexDirection: "column", gap: 2 },
  testimonioNombre: { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--text-primary)" },
  testimonioCiudad: { fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" },
};

/* ---- Estilos responsive (dependen del breakpoint) ----
 * Escritorio (>=1024px) conserva exactamente los valores originales; tablet y
 * móvil colapsan las grillas y reducen tipografías. */

/** Categorías: 4 en escritorio, 3 en tablet, 2 en móvil. */
export function gridCategorias(bp: Breakpoint): CSSProperties {
  const cols = bp === "movil" ? 2 : bp === "tablet" ? 3 : 4;
  return { display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: bp === "movil" ? 14 : 20 };
}

/** Destacados: 4 en escritorio, 3 en tablet, 2 en móvil. */
export function gridDestacados(bp: Breakpoint): CSSProperties {
  const cols = bp === "movil" ? 2 : bp === "tablet" ? 3 : 4;
  return { display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: bp === "movil" ? 16 : 24 };
}

/** Promos: 3 columnas (1.4fr 1fr 1fr) en escritorio y tablet, 1 en móvil. */
export function gridPromos(bp: Breakpoint): CSSProperties {
  return {
    display: "grid",
    gridTemplateColumns: bp === "movil" ? "1fr" : "1.4fr 1fr 1fr",
    gap: bp === "movil" ? 16 : 20,
  };
}

/** Testimonios: 3 en escritorio, 2 en tablet, 1 en móvil. */
export function gridTestimonios(bp: Breakpoint): CSSProperties {
  const cols = bp === "movil" ? 1 : bp === "tablet" ? 2 : 3;
  return { display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: bp === "movil" ? 16 : 24 };
}

/** Hero: dos columnas (texto + visual) en escritorio; una sola apilada en tablet/móvil. */
export function heroGrid(bp: Breakpoint): CSSProperties {
  const unaColumna = bp !== "escritorio";
  return {
    maxWidth: "var(--container-max)",
    margin: "0 auto",
    padding: "0 var(--gutter)",
    display: "grid",
    gridTemplateColumns: unaColumna ? "1fr" : "1.05fr 0.95fr",
    gap: unaColumna ? 32 : 48,
    alignItems: "center",
    minHeight: unaColumna ? 0 : 560,
  };
}

/** Columna de texto del hero; menos padding vertical en pantallas chicas. */
export function heroColumna(bp: Breakpoint): CSSProperties {
  const padY = bp === "movil" ? 40 : bp === "tablet" ? 48 : 64;
  return { display: "flex", flexDirection: "column", gap: bp === "movil" ? 20 : 26, padding: `${padY}px 0` };
}

/** Título del hero (64px en escritorio); se achica notablemente en tablet/móvil. */
export function heroTitulo(bp: Breakpoint): CSSProperties {
  const fontSize = bp === "movil" ? 36 : bp === "tablet" ? 48 : 64;
  return { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize, lineHeight: 1.04, letterSpacing: "-0.02em", color: "var(--text-primary)", margin: 0 };
}

/** Estadísticas del hero: fila con separación; en móvil envuelve y reduce el gap. */
export function heroEstadisticas(bp: Breakpoint): CSSProperties {
  return { display: "flex", flexWrap: "wrap", gap: bp === "movil" ? 18 : 30, marginTop: 14 };
}

/** Visual del hero (bandeja de botellas): se oculta en móvil para no estorbar. */
export function heroVisual(bp: Breakpoint): CSSProperties {
  return {
    display: bp === "movil" ? "none" : "block",
    position: "relative",
    height: bp === "tablet" ? 400 : 480,
    borderRadius: "var(--radius-lg)",
    overflow: "hidden",
    background: "linear-gradient(150deg,#3A2C1E,#241811)",
    boxShadow: "var(--shadow-pop)",
  };
}

/* ---- Estilos dinámicos (dependen de datos o del índice) ---- */

/** Hueco de cada botella del hero; la del centro (i===1) es más alta y centrada. */
export function heroBotellaHueco(i: number): CSSProperties {
  return { width: 90, height: 280 + (i === 1 ? 40 : 0), alignSelf: i === 1 ? "center" : "flex-end", marginBottom: i === 1 ? 0 : 40 };
}

/** Cuerpo de cada botella del hero; la del centro tiene un degradado más cálido. */
export function heroBotellaCuerpo(i: number): CSSProperties {
  return { width: "100%", height: "100%", borderRadius: "10px 10px 16px 16px", background: i === 1 ? "linear-gradient(180deg,#6E5A43,#3D2E1F)" : "linear-gradient(180deg,#4A4036,#241D14)", boxShadow: "0 30px 60px rgba(0,0,0,0.45)", display: "flex", flexDirection: "column", alignItems: "center" };
}

/** Tarjeta de promo; el fondo es el degradado propio de cada oferta. */
export function promoCard(tono: string): CSSProperties {
  return { position: "relative", minHeight: 320, borderRadius: "var(--radius-md)", overflow: "hidden", padding: 30, background: tono, cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "flex-end", boxShadow: "var(--shadow-card)" };
}

/** Eyebrow de la promo; el color cambia según la tarjeta sea oscura o clara. */
export function promoEyebrow(oscura: boolean): CSSProperties {
  return { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: oscura ? "var(--gold-400)" : "var(--coffee-600)" };
}

/** Título de la promo; el color cambia según la tarjeta sea oscura o clara. */
export function promoTitulo(oscura: boolean): CSSProperties {
  return { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 27, lineHeight: 1.14, margin: 0, color: oscura ? "var(--cream-100)" : "var(--ink-900)" };
}

/** Subtítulo de la promo; el color cambia según la tarjeta sea oscura o clara. */
export function promoSubtitulo(oscura: boolean): CSSProperties {
  return { fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 14, margin: 0, color: oscura ? "var(--beige-400)" : "var(--ink-700)" };
}

/** Enlace "Ver oferta" de la promo; el color cambia según sea oscura o clara. */
export function promoEnlace(oscura: boolean): CSSProperties {
  return { fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: oscura ? "var(--cream-100)" : "var(--ink-900)", display: "inline-flex", alignItems: "center", gap: 6, marginTop: 4 };
}
