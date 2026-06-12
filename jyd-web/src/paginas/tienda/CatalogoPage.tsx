import { SectionHeader } from "../../design-system/storefront/primitivos";

/** Catálogo público (placeholder). Se construye en la siguiente fase de la tienda. */
export function CatalogoPage() {
  return (
    <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "64px var(--gutter) var(--section-y)", minHeight: "60vh" }}>
      <SectionHeader eyebrow="Catálogo" title="Próximamente" />
      <p style={{ fontFamily: "var(--font-sans)", fontSize: 16, color: "var(--text-secondary)", marginTop: 18, maxWidth: 480 }}>
        El catálogo completo de la tienda (filtros, detalle de producto y carrito) se construye en la siguiente fase.
      </p>
    </div>
  );
}
