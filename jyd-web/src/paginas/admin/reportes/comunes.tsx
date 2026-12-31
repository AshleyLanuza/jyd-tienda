import type { CSSProperties, ReactNode } from "react";
import { Card } from "../../../design-system/admin/primitivos";
import { AIcon } from "../../../design-system/admin/iconos";
import { formatearCRC } from "../../../utilidades/formato";

/** Componentes compartidos por las pestañas de Reportes. */


export function Kpi({ label, valor, sub, icon, color = "var(--text-primary)" }: { label: string; valor: string; sub?: string; icon: string; color?: string }) {
  return (
    <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
        <span style={{ width: 34, height: 34, borderRadius: "var(--radius-sm)", background: "var(--surface-inset)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--coffee-600)" }}>
          <AIcon name={icon} size={18} />
        </span>
      </div>
      <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 28, color, lineHeight: 1 }}>{valor}</div>
      {sub && <span style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>{sub}</span>}
    </Card>
  );
}

/** Aviso amarillo (datos incompletos). */
export function Aviso({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", background: "#F1E7D2", color: "#6E5420", borderRadius: "var(--radius-sm)", padding: "12px 16px", fontFamily: "var(--font-sans)", fontSize: 13, lineHeight: 1.5 }}>
      <span style={{ flex: "none", display: "inline-flex", paddingTop: 1 }}>
        <AIcon name="alert" size={17} />
      </span>
      <span>{children}</span>
    </div>
  );
}

/** Renglón "concepto … monto" de un estado de resultados. */
export function Linea({ label, valor, total = false, fuerte = false, color }: { label: string; valor: number; total?: boolean; fuerte?: boolean; color?: string }) {
  const texto = valor < 0 ? `− ${formatearCRC(-valor)}` : formatearCRC(valor);
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        padding: "8px 0",
        borderTop: total ? "1px solid var(--border-default)" : "none",
        fontFamily: fuerte ? "var(--font-serif)" : "var(--font-sans)",
        fontSize: fuerte ? 18 : 14,
        fontWeight: total ? 600 : 400,
        color: "var(--text-primary)",
      }}
    >
      <span style={{ color: total ? "var(--text-primary)" : "var(--text-secondary)" }}>{label}</span>
      <span style={{ color: color ?? (valor < 0 ? "var(--text-secondary)" : "var(--text-primary)"), whiteSpace: "nowrap" }}>{texto}</span>
    </div>
  );
}

export function Centro({ texto }: { texto: string }) {
  return <div style={{ padding: "60px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{texto}</div>;
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "◀ Diciembre 2026 ▶". mes: 0-11. No deja avanzar más allá del mes actual. */
export function SelectorMes({ anio, mes, onCambiar }: { anio: number; mes: number; onCambiar: (anio: number, mes: number) => void }) {
  const hoy = new Date();
  const esActual = anio === hoy.getFullYear() && mes === hoy.getMonth();
  const mover = (delta: number) => {
    const d = new Date(anio, mes + delta, 1);
    onCambiar(d.getFullYear(), d.getMonth());
  };
  const nombre = MESES[mes];
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <button onClick={() => mover(-1)} style={botonMes} title="Mes anterior">
        <AIcon name="chevL" size={16} />
      </button>
      <span style={{ minWidth: 150, textAlign: "center", fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 17, color: "var(--text-primary)" }}>
        {nombre[0].toUpperCase() + nombre.slice(1)} {anio}
      </span>
      <button onClick={() => mover(1)} disabled={esActual} style={{ ...botonMes, opacity: esActual ? 0.4 : 1, cursor: esActual ? "default" : "pointer" }} title="Mes siguiente">
        <AIcon name="chevR" size={16} />
      </button>
    </div>
  );
}

const botonMes: CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--border-default)",
  background: "var(--surface-card)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "var(--text-secondary)",
};

