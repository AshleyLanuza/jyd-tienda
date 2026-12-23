import type { CSSProperties } from "react";
import type { MetodoPago } from "../../dominio/modelos/cobro";

/** Estilos y textos de los informes. Colores fijos (sin tokens) porque la hoja se exporta como imagen. */

export const METODO_LABEL: Record<MetodoPago, string> = {
  sinpe: "SINPE",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  otro: "Otro",
};

/** Agradecimiento al pie de todos los informes; en los pedidos cancelados también acompaña la imagen. */
export const AGRADECIMIENTO = "Gracias por su preferencia";

export const etiqueta: CSSProperties = { fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: "#8A7F74" };
export const tenue: CSSProperties = { fontSize: 12, color: "#8A7F74" };
export const tituloSeccion: CSSProperties = { ...etiqueta, color: "#3B2A20", fontWeight: 600, marginBottom: 6 };
export const tabla: CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 12.5 };
export const th: CSSProperties = { textAlign: "right", padding: "6px", borderBottom: "1px solid #D9CFC0", fontWeight: 600, fontSize: 11, color: "#5A4E44" };
export const td: CSSProperties = { textAlign: "right", padding: "7px 6px", borderBottom: "1px solid #F0EBE3" };
export const cajaResumen: CSSProperties = { marginTop: 18, background: "#F6F1E8", borderRadius: 8, padding: "12px 14px" };
