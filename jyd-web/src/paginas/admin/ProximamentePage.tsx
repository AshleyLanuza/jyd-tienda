import { SectionTitle, Card } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";

/**
 * Marcador de posición para secciones de fases futuras (Pedidos, Inventario,
 * Clientes, Reportes, Resumen). Mantiene la navegación del diseño completa
 * mientras esas secciones aún no se implementan.
 */
export function ProximamentePage({ titulo }: { titulo: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <SectionTitle sub="Esta sección se construirá en una fase posterior.">{titulo}</SectionTitle>
      <Card
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          padding: "64px 24px",
          color: "var(--text-muted)",
        }}
      >
        <AIcon name="boxes" size={32} color="var(--coffee-500)" />
        <span style={{ fontFamily: "var(--font-serif)", fontSize: 20, color: "var(--text-secondary)" }}>Próximamente</span>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 14 }}>{titulo} estará disponible en una próxima fase.</span>
      </Card>
    </div>
  );
}
