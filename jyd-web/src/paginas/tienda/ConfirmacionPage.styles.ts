import type { CSSProperties } from "react";

/**
 * Estilos de la página de confirmación de pedido (storefront).
 *
 * Qué: separa la presentación del componente. Todos los estilos son estáticos y
 * viven en `s`. Se conservan las variables CSS del design system (no se rediseña nada).
 */

export const s: Record<string, CSSProperties> = {
  pagina: { maxWidth: "var(--container-narrow)", margin: "0 auto", padding: "110px var(--gutter)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 22 },

  icono: { width: 72, height: 72, borderRadius: 999, border: "1.5px solid var(--gold-500)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--gold-600)" },

  titulo: { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 44, lineHeight: 1.1, color: "var(--text-primary)", margin: 0 },

  texto: { fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 17, color: "var(--text-secondary)", maxWidth: 480, margin: 0 },

  acciones: { display: "flex", gap: 14, marginTop: 8 },
};
