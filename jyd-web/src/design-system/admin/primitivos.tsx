import type { CSSProperties, ReactNode } from "react";
import { AIcon } from "./iconos";
import type { TipoProducto } from "../../dominio/modelos/catalogo";
import type { EstadoPedido } from "../../dominio/modelos/pedido";
import type { EstadoCxc } from "../../dominio/modelos/cobro";

/**
 * Primitivos visuales del panel de administración (portados del Design System).
 * Mantienen los mismos estilos en línea y tokens CSS para conservar el diseño 1:1;
 * sólo se les agregó tipado de TypeScript.
 */

export function Card({
  children,
  style = {},
  pad = 24,
}: {
  children: ReactNode;
  style?: CSSProperties;
  pad?: number;
}) {
  return (
    <div
      style={{
        background: "var(--surface-card)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-md)",
        boxShadow: "var(--shadow-card)",
        padding: pad,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <h1
        style={{
          fontFamily: "var(--font-serif)",
          fontWeight: 500,
          fontSize: 30,
          letterSpacing: "-0.01em",
          color: "var(--text-primary)",
          margin: 0,
        }}
      >
        {children}
      </h1>
      {sub && (
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)", margin: 0 }}>{sub}</p>
      )}
    </div>
  );
}

type VarianteBoton = "primary" | "secondary" | "ghost" | "gold";

const ESTILOS_BOTON: Record<VarianteBoton, CSSProperties> = {
  primary: { background: "var(--coffee-700)", color: "var(--cream-100)", border: "1px solid var(--coffee-700)" },
  secondary: { background: "var(--surface-card)", color: "var(--ink-800)", border: "1px solid var(--border-default)" },
  ghost: { background: "transparent", color: "var(--coffee-700)", border: "1px solid transparent" },
  gold: { background: "var(--gold-500)", color: "var(--ink-900)", border: "1px solid var(--gold-500)" },
};

export function AdminButton({
  children,
  variant = "primary",
  size = "md",
  iconLeft,
  onClick,
  type = "button",
  disabled = false,
  style = {},
}: {
  children: ReactNode;
  variant?: VarianteBoton;
  size?: "sm" | "md";
  iconLeft?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  style?: CSSProperties;
}) {
  const sz = size === "sm" ? { p: "8px 14px", fs: 12 } : { p: "11px 20px", fs: 13 };
  const v = ESTILOS_BOTON[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        padding: sz.p,
        borderRadius: "var(--radius-sm)",
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: sz.fs,
        letterSpacing: "0.04em",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        whiteSpace: "nowrap",
        transition: "all var(--t-hover)",
        ...v,
        ...style,
      }}
    >
      {iconLeft && <AIcon name={iconLeft} size={size === "sm" ? 15 : 16} />}
      {children}
    </button>
  );
}

/** Etiqueta de estado de pedido (8 estados del flujo). */
const TONOS_ESTADO: Record<EstadoPedido, [bg: string, fg: string, label: string]> = {
  pendiente: ["#F1E7D2", "#8A6A26", "Pendiente"],
  confirmado: ["#DFE6EA", "#43545F", "Confirmado"],
  reservado: ["rgba(197,165,114,0.22)", "#8A6A2E", "Reservado"],
  pagado: ["#E4EADF", "#46603F", "Pagado"],
  preparando: ["#DFE6EA", "#43545F", "Preparando"],
  enviado: ["#DFE6EA", "#43545F", "Enviado"],
  entregado: ["var(--beige-200)", "var(--ink-700)", "Entregado"],
  cancelado: ["#EFDED9", "#8A4435", "Cancelado"],
};

export function EstadoPedidoPill({ estado, size = "md" }: { estado: EstadoPedido; size?: "sm" | "md" }) {
  const [bg, fg, label] = TONOS_ESTADO[estado];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: size === "sm" ? "3px 9px" : "5px 11px",
        borderRadius: "var(--radius-pill)",
        background: bg,
        color: fg,
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: size === "sm" ? 11 : 12,
        letterSpacing: "0.02em",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 999, background: fg }} />
      {label}
    </span>
  );
}

/** Etiqueta de estado de cuenta por cobrar. */
const TONOS_CXC: Record<EstadoCxc, [bg: string, fg: string, label: string]> = {
  pendiente: ["#F1E7D2", "#8A6A26", "Pendiente"],
  parcial: ["#DFE6EA", "#43545F", "Parcial"],
  pagado: ["#E4EADF", "#46603F", "Pagado"],
  vencido: ["#EFDED9", "#8A4435", "Vencido"],
};

export function EstadoCxcPill({ estado, size = "md" }: { estado: EstadoCxc; size?: "sm" | "md" }) {
  const [bg, fg, label] = TONOS_CXC[estado];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: size === "sm" ? "3px 9px" : "5px 11px",
        borderRadius: "var(--radius-pill)",
        background: bg,
        color: fg,
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: size === "sm" ? 11 : 12,
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 999, background: fg }} />
      {label}
    </span>
  );
}

/** Etiqueta de tipo de producto: Normal / Promoción / Combo / Destacado. */
export function TypePill({ type }: { type: TipoProducto }) {
  const map: Record<TipoProducto, [string, string, string]> = {
    normal: ["Normal", "var(--beige-200)", "var(--ink-700)"],
    promo: ["Promoción", "#EFDED9", "#8A4435"],
    combo: ["Combo", "rgba(197,165,114,0.22)", "#8A6A2E"],
    destacado: ["Destacado", "rgba(197,165,114,0.22)", "#8A6A2E"],
  };
  const [label, bg, fg] = map[type] ?? map.normal;
  return (
    <span
      style={{
        display: "inline-flex",
        padding: "3px 9px",
        borderRadius: "var(--radius-xs)",
        background: bg,
        color: fg,
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: 10.5,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
      }}
    >
      {label}
    </span>
  );
}
