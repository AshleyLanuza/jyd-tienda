import { AIcon } from "../../design-system/admin/iconos";

/** Piezas visuales compartidas por los formularios de pedido. */

export function BuscadorInput({ valor, onChange, ph }: { valor: string; onChange: (v: string) => void; ph: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 13px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)" }}>
      <AIcon name="search" size={16} color="var(--text-muted)" />
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }} />
    </div>
  );
}

export function Fila({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{k}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-primary)" }}>{v}</span>
    </div>
  );
}
