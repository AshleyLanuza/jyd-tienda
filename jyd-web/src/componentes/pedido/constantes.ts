import type { OrigenPedido } from "../../dominio/modelos/pedido";

/** Opciones y estilos compartidos por los formularios de pedido (nuevo y editar). */

export const ORIGENES: Array<[OrigenPedido, string]> = [
  ["whatsapp", "WhatsApp"],
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["web", "Web"],
  ["manual", "Manual / Tienda"],
];

/** Nombre corto del origen, para listas y detalle. */
export const ORIGEN_LABEL: Record<OrigenPedido, string> = {
  web: "Web",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  manual: "Manual",
};

export const campoCol = { display: "flex", flexDirection: "column", gap: 7 } as const;
export const botonAtras = {
  width: 36,
  height: 36,
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--border-default)",
  background: "var(--surface-card)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
} as const;
export const botonQty = { width: 30, height: 32, border: "none", background: "transparent", cursor: "pointer", color: "var(--ink-700)" } as const;
export const tituloCard = { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 18, margin: 0, color: "var(--text-primary)" } as const;
export const inputStyle = {
  padding: "11px 13px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-sm)",
  fontFamily: "var(--font-sans)",
  fontSize: 14,
  color: "var(--text-primary)",
  background: "var(--surface-card)",
  outline: "none",
} as const;
export const labelTxt = {
  fontFamily: "var(--font-sans)",
  fontWeight: 500,
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
} as const;
