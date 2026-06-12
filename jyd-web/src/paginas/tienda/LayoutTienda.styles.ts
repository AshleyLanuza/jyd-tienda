import type { CSSProperties } from "react";

/**
 * Estilos del layout publico del storefront.
 *
 * Que: separa la presentacion del componente. Solo hay un contenedor estatico,
 * asi que vive en `s`. Se conservan las variables CSS del design system.
 */

export const s: Record<string, CSSProperties> = {
  contenedor: { background: "var(--surface-page)", minHeight: "100vh" },
};
