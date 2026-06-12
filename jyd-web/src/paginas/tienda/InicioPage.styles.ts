import type { CSSProperties } from "react";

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
  gridCategorias: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20 },

  // Selección de la casa (destacados)
  encabezadoSeleccion: { marginBottom: 40 },
  gridDestacados: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24 },

  // Separadores con margen superior de sección (TrustBar, WhatsAppBand)
  separadorSeccion: { marginTop: "var(--section-y)" },

  // Hero
  heroSeccion: { background: "var(--surface-page)", borderBottom: "1px solid var(--border-subtle)" },
  heroGrid: { maxWidth: "var(--container-max)", margin: "0 auto", padding: "0 var(--gutter)", display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 48, alignItems: "center", minHeight: 560 },
  heroColumna: { display: "flex", flexDirection: "column", gap: 26, padding: "64px 0" },
  heroTitulo: { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 64, lineHeight: 1.04, letterSpacing: "-0.02em", color: "var(--text-primary)", margin: 0 },
  heroTituloItalica: { fontStyle: "italic", color: "var(--coffee-600)" },
  heroParrafo: { fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 19, lineHeight: 1.6, color: "var(--text-secondary)", maxWidth: 460, margin: 0 },
  heroBotones: { display: "flex", gap: 14, marginTop: 6 },
  heroEstadisticas: { display: "flex", gap: 30, marginTop: 14 },
  heroEstadisticaNumero: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 24, color: "var(--text-primary)" },
  heroEstadisticaLabel: { fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.04em", color: "var(--text-muted)" },
  heroVisual: { position: "relative", height: 480, borderRadius: "var(--radius-lg)", overflow: "hidden", background: "linear-gradient(150deg,#3A2C1E,#241811)", boxShadow: "var(--shadow-pop)" },
  heroBandeja: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 18 },
  heroBotellaCuello: { width: 26, height: 44, background: "rgba(0,0,0,0.4)", borderRadius: "3px 3px 0 0", marginTop: -22 },
  heroBotellaEtiqueta: { marginTop: "55%", width: "72%", height: "28%", background: "var(--cream-100)", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)" },
  heroBotellaTexto: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 16, color: "var(--coffee-700)" },
  heroPie: { position: "absolute", left: 22, bottom: 20, color: "var(--beige-400)", fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase" },

  // Promociones
  encabezadoPromos: { marginBottom: 40 },
  gridPromos: { display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", gap: 20 },
  promoContenido: { position: "relative", display: "flex", flexDirection: "column", gap: 12 },

  // Testimonios
  encabezadoTestimonios: { marginBottom: 44 },
  gridTestimonios: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 },
  testimonioCard: { background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", padding: 30, display: "flex", flexDirection: "column", gap: 18 },
  testimonioEstrellas: { display: "inline-flex", gap: 2 },
  testimonioCita: { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 19, lineHeight: 1.45, color: "var(--text-primary)", margin: 0 },
  testimonioPie: { marginTop: "auto", display: "flex", flexDirection: "column", gap: 2 },
  testimonioNombre: { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--text-primary)" },
  testimonioCiudad: { fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" },
};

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
