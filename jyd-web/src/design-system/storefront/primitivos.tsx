import { useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./iconos";
import { formatearCRC } from "../../utilidades/formato";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useAvisoAgregado } from "../../hooks/useAvisoAgregado";
import { useEnlaceConsulta } from "../../hooks/useEnlaceConsulta";
import { useFavoritos } from "../../contextos/FavoritosContext";
import { esPorEncargo } from "../../dominio/perfumes";
import type { Producto } from "../../dominio/modelos/catalogo";

/**
 * Primitivos visuales del storefront (portados 1:1 del UI kit del Design System).
 * Conservan estilos y tokens; sólo se tiparon y se adaptaron al modelo de dominio.
 */

type VarianteBoton = "primary" | "secondary" | "ghost" | "gold" | "onDark";

export function Button({
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  iconLeft,
  iconRight,
  disabled,
  onClick,
  href,
  style = {},
}: {
  children: ReactNode;
  variant?: VarianteBoton;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  /** Si se indica, es un enlace: ruta de la tienda ("/…"), sección ("#…") o sitio externo ("https://…"). */
  href?: string;
  style?: CSSProperties;
}) {
  const sizes = {
    sm: { p: "9px 18px", fs: 11, gap: 8, ib: 15 },
    md: { p: "13px 26px", fs: 12, gap: 10, ib: 17 },
    lg: { p: "17px 34px", fs: 13, gap: 11, ib: 18 },
  } as const;
  const s = sizes[size];
  const V: Record<VarianteBoton, CSSProperties> = {
    primary: { background: "var(--coffee-700)", color: "var(--cream-100)", border: "1px solid var(--coffee-700)", boxShadow: "var(--shadow-sm)" },
    secondary: { background: "transparent", color: "var(--ink-900)", border: "1px solid var(--border-strong)" },
    ghost: { background: "transparent", color: "var(--coffee-600)", border: "1px solid transparent" },
    gold: { background: "var(--gold-500)", color: "var(--ink-900)", border: "1px solid var(--gold-500)", boxShadow: "var(--shadow-gold)" },
    onDark: { background: "var(--cream-100)", color: "var(--ink-900)", border: "1px solid var(--cream-100)" },
  };
  const ico = (n: ReactNode) => (n ? <span style={{ display: "inline-flex", width: s.ib, height: s.ib, alignItems: "center", justifyContent: "center" }}>{n}</span> : null);
  const estilo: CSSProperties = {
        display: fullWidth ? "flex" : "inline-flex",
        width: fullWidth ? "100%" : "auto",
        alignItems: "center",
        justifyContent: "center",
        gap: s.gap,
        minHeight: 44, // tamaño táctil mínimo
        padding: s.p,
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: s.fs,
        letterSpacing: "0.09em",
        textTransform: "uppercase",
        lineHeight: 1,
        borderRadius: "var(--radius-sm)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
        whiteSpace: "nowrap",
        transition: "background var(--t-hover), transform var(--dur-fast) var(--ease-out)",
        ...V[variant],
        ...style,
  };
  const contenido = (
    <>
      {ico(iconLeft)}
      <span>{children}</span>
      {ico(iconRight)}
    </>
  );
  if (href?.startsWith("/")) return <Link to={href} style={estilo}>{contenido}</Link>;
  if (href?.startsWith("#")) return <a href={href} style={estilo}>{contenido}</a>;
  if (href) return <a href={href} target="_blank" rel="noreferrer" style={estilo}>{contenido}</a>;
  return <button type="button" onClick={onClick} disabled={disabled} style={estilo}>{contenido}</button>;
}

export function IconButton({
  children,
  ariaLabel,
  onClick,
  badge,
  pressed,
  size = "md",
}: {
  children: ReactNode;
  ariaLabel: string;
  onClick?: () => void;
  badge?: number;
  /** Para botones de encendido/apagado (favorito). */
  pressed?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const box = { sm: 44, md: 44, lg: 48 }[size];
  return (
    <button
      type="button"
      aria-label={badge ? `${ariaLabel} (${badge})` : ariaLabel}
      aria-pressed={pressed}
      onClick={onClick}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--overlay-hover)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", width: box, height: box, borderRadius: "var(--radius-sm)", cursor: "pointer", color: "var(--ink-800)", background: "transparent", border: "1px solid transparent", transition: "background var(--t-hover)" }}
    >
      {children}
      {badge != null && badge > 0 && (
        <span style={{ position: "absolute", top: 2, right: 2, minWidth: 16, height: 16, padding: "0 4px", borderRadius: 999, background: "var(--ink-900)", color: "var(--cream-100)", fontSize: 10, fontWeight: 600, fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", justifyContent: "center" }}>{badge}</span>
      )}
    </button>
  );
}

type TonoBadge = "neutral" | "gold" | "sale" | "success" | "warning";
export function Badge({ children, tone = "neutral", solid = false }: { children: ReactNode; tone?: TonoBadge; solid?: boolean }) {
  const T: Record<TonoBadge, { fg: string; bg: string; sb: string; sf: string }> = {
    neutral: { fg: "var(--ink-700)", bg: "var(--beige-200)", sb: "var(--ink-800)", sf: "var(--cream-100)" },
    gold: { fg: "var(--gold-600)", bg: "rgba(197,165,114,0.16)", sb: "var(--gold-500)", sf: "var(--ink-900)" },
    sale: { fg: "var(--danger-500)", bg: "var(--danger-100)", sb: "var(--danger-500)", sf: "var(--cream-100)" },
    success: { fg: "var(--success-500)", bg: "var(--success-100)", sb: "var(--success-500)", sf: "var(--cream-100)" },
    warning: { fg: "var(--warning-500)", bg: "var(--warning-100)", sb: "var(--warning-500)", sf: "var(--cream-100)" },
  };
  const t = T[tone];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", lineHeight: 1, borderRadius: "var(--radius-xs)", background: solid ? t.sb : t.bg, color: solid ? t.sf : t.fg }}>
      {children}
    </span>
  );
}

/** Chip seleccionable (filtros, orden). */
export function Tag({ children, selected = false, onClick }: { children: ReactNode; selected?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        minHeight: 44,
        padding: "8px 16px",
        fontFamily: "var(--font-sans)",
        fontSize: 13,
        lineHeight: 1,
        borderRadius: "var(--radius-pill)",
        cursor: "pointer",
        transition: "all var(--t-hover)",
        background: selected ? "var(--coffee-700)" : "transparent",
        color: selected ? "var(--cream-100)" : "var(--ink-700)",
        border: `1px solid ${selected ? "var(--coffee-700)" : "var(--border-default)"}`,
      }}
    >
      {children}
    </button>
  );
}

export function Eyebrow({ children, color = "var(--text-accent)" }: { children: ReactNode; color?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 12, letterSpacing: "0.22em", textTransform: "uppercase", color, whiteSpace: "nowrap" }}>{children}</span>
      <span style={{ width: 32, height: 1.5, background: "var(--gold-500)" }} />
    </div>
  );
}

export function SectionHeader({ eyebrow, title, align = "left", action, style = {} }: { eyebrow?: string; title?: string; align?: "left" | "center"; action?: ReactNode; style?: CSSProperties }) {
  const c = align === "center";
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 32, flexWrap: "wrap", ...style }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: c ? "center" : "flex-start", textAlign: c ? "center" : "left", margin: c ? "0 auto" : 0 }}>
        {eyebrow && <div style={{ alignSelf: c ? "center" : "flex-start" }}><Eyebrow>{eyebrow}</Eyebrow></div>}
        {title && <h2 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "var(--fs-h1)", lineHeight: 1.14, letterSpacing: "-0.01em", color: "var(--text-primary)", margin: 0 }}>{title}</h2>}
      </div>
      {action && <div style={{ flex: "none" }}>{action}</div>}
    </div>
  );
}

/** Selector de cantidad (− valor +). */
export function QuantityStepper({ value = 1, min = 1, max = 99, onChange, size = "md" }: { value?: number; min?: number; max?: number; onChange?: (n: number) => void; size?: "sm" | "md" }) {
  const h = 44; // tamaño táctil mínimo; "sm" solo angosta el número
  const set = (n: number) => onChange?.(Math.max(min, Math.min(max, n)));
  const btn: CSSProperties = { width: h, height: h, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", cursor: "pointer", fontSize: 18, color: "var(--ink-800)", fontFamily: "var(--font-sans)" };
  return (
    <div style={{ display: "inline-flex", alignItems: "center", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", background: "var(--surface-card)", overflow: "hidden" }}>
      <button type="button" aria-label="Quitar una unidad" style={btn} onClick={() => set(value - 1)}>−</button>
      <span style={{ minWidth: size === "sm" ? 28 : 34, height: h, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 15, borderLeft: "1px solid var(--border-subtle)", borderRight: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}>{value}</span>
      <button type="button" aria-label="Agregar una unidad" style={btn} onClick={() => set(value + 1)}>+</button>
    </div>
  );
}

/** Placeholder cálido tipo "botella" (cuando no hay fotografía real). */
export function BottleTile({ initial, tone = 0, zoom = false }: { initial: string; tone?: number; zoom?: boolean }) {
  const tones = [
    "linear-gradient(165deg,#EFE8DD,#E2D6C4)",
    "linear-gradient(165deg,#E8DED1,#D8C7AE)",
    "linear-gradient(165deg,#F1ECE3,#E5DAC8)",
    "linear-gradient(165deg,#E7DBCA,#D2BE9F)",
  ];
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: tones[tone % tones.length], display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <div style={{ width: "30%", height: "62%", borderRadius: "8px 8px 14px 14px", background: "linear-gradient(180deg, rgba(26,22,16,0.10), rgba(26,22,16,0.22))", boxShadow: "0 18px 40px rgba(26,22,16,0.18)", display: "flex", flexDirection: "column", alignItems: "center", transition: "transform var(--dur-slow) var(--ease-out)", transform: zoom ? "scale(1.05)" : "scale(1)" }}>
        <div style={{ width: "34%", height: "20%", background: "rgba(26,22,16,0.28)", borderRadius: "3px 3px 0 0", marginTop: -12 }} />
        <div style={{ marginTop: "34%", width: "70%", height: "30%", background: "var(--cream-100)", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 0 0 1px rgba(26,22,16,0.06)" }}>
          <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--coffee-600)" }}>{initial}</span>
        </div>
      </div>
    </div>
  );
}

/** Insignia de tipo/estado del producto para el storefront. */
function badgeProducto(p: Producto) {
  if (p.destacado) return <Badge tone="gold">Destacado</Badge>;
  if (p.tipo === "promo") return <Badge tone="sale" solid>Promoción</Badge>;
  if (p.tipo === "combo") return <Badge tone="gold">Combo</Badge>;
  return null;
}

/** Botón de la tarjeta: café para comprar o encargar, claro cuando está agotado. */
function botonTarjeta(agotado: boolean): CSSProperties {
  return { flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 44, padding: "9px 16px", borderRadius: "var(--radius-sm)", background: agotado ? "var(--surface-inset)" : "var(--coffee-700)", color: agotado ? "var(--ink-800)" : "var(--cream-100)", border: `1px solid ${agotado ? "var(--border-default)" : "var(--coffee-700)"}`, fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap" };
}

/** Tarjeta de producto (adaptada al modelo de dominio `Producto`). */
export function ProductCard({ producto, tone = 0, onAbrir, onAgregar }: { producto: Producto; tone?: number; onAbrir?: () => void; onAgregar?: () => void }) {
  const [h, setH] = useState(false);
  const { esFavorito, alternar } = useFavoritos();
  const fav = esFavorito(producto.id);
  const { agregado, avisar } = useAvisoAgregado();
  const encargo = esPorEncargo(producto);
  const agotado = producto.stock <= 0 && !encargo;
  const enlaceConsulta = useEnlaceConsulta()(producto);
  // En móvil las tarjetas van a 2 columnas (~150px): compactamos padding, tipografía
  // y apilamos el precio sobre un botón "Añadir" a todo el ancho para que no se aprieten.
  const esMovil = useBreakpoint() === "movil";
  return (
    <div
      className="jyd-tarjeta"
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      onClick={onAbrir}
      style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "var(--surface-card)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-subtle)", boxShadow: h ? "var(--shadow-card)" : "var(--shadow-xs)", overflow: "hidden", cursor: "pointer", transition: "box-shadow var(--t-hover)" }}
    >
      <div style={{ position: "relative", aspectRatio: "4 / 5", overflow: "hidden" }}>
        {producto.imagenUrl ? (
          // 12 px más alta que su marco: al subir 10 px no deja ver el fondo
          <img src={producto.imagenUrl} alt="" width={400} height={500} loading="lazy" className="jyd-botella" style={{ width: "100%", height: "calc(100% + 12px)", objectFit: "cover" }} />
        ) : (
          <BottleTile initial={producto.nombre.charAt(0).toUpperCase()} tone={tone} zoom={false} />
        )}
        <div style={{ position: "absolute", top: 12, left: 12, display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
          {badgeProducto(producto)}
          {agotado && <Badge tone="neutral" solid>Agotado</Badge>}
          {encargo && <Badge tone="neutral">Por encargo</Badge>}
        </div>
        {agotado && <div style={{ position: "absolute", inset: 0, background: "rgba(248,246,242,0.42)" }} />}
        <button
          type="button"
          aria-label={`Favorito: ${producto.nombre}`}
          aria-pressed={fav}
          onClick={(e) => { e.stopPropagation(); alternar(producto.id); }}
          style={{ position: "absolute", top: 8, right: 8, width: 44, height: 44, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "rgba(248,246,242,0.86)", backdropFilter: "blur(4px)", border: "1px solid var(--border-subtle)", cursor: "pointer", color: fav ? "var(--gold-600)" : "var(--ink-500)" }}
        >
          <Icon name="heart" size={18} fill={fav ? "var(--gold-500)" : "none"} />
        </button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: esMovil ? 6 : 8, padding: esMovil ? "13px 13px 15px" : "18px 18px 20px" }}>
        <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-accent)" }}>
          {[producto.categoriaNombre, producto.presentacion].filter(Boolean).join(" · ") || "—"}
        </span>
        <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: esMovil ? 18 : 22, lineHeight: 1.18, color: "var(--text-primary)", margin: 0 }}>
          <Link to={`/producto/${producto.id}`} onClick={(e) => e.stopPropagation()}>{producto.nombre}</Link>
        </h3>
        <div style={{ display: "flex", flexDirection: esMovil ? "column" : "row", alignItems: esMovil ? "stretch" : "center", justifyContent: "space-between", gap: esMovil ? 10 : 10, flexWrap: "wrap", marginTop: "auto", paddingTop: 6 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, minWidth: 0 }}>
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: esMovil ? 17 : 20, color: "var(--text-primary)" }}>{formatearCRC(producto.precio)}</span>
            {producto.precioAnterior && <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-faint)", textDecoration: "line-through" }}>{formatearCRC(producto.precioAnterior)}</span>}
          </div>
          {encargo ? (
            <a href={enlaceConsulta || undefined} target="_blank" rel="noreferrer" aria-label={`Encargar ${producto.nombre} por WhatsApp`} onClick={(e) => e.stopPropagation()} style={botonTarjeta(false)}>Encargar</a>
          ) : (
          <button
            type="button"
            aria-label={agotado ? `Guardar ${producto.nombre} en favoritos` : `Añadir ${producto.nombre} al carrito`}
            onClick={(e) => { e.stopPropagation(); if (agotado) alternar(producto.id); else { onAgregar?.(); avisar(); } }}
            style={botonTarjeta(agotado)}
          >
            {agotado && <Icon name="heart" size={15} fill={fav ? "var(--gold-500)" : "none"} />}
            <span aria-live="polite">{agotado ? (fav ? "Guardado" : "Guardar") : agregado ? "Añadido" : "Añadir"}</span>
          </button>
          )}
        </div>
      </div>
    </div>
  );
}
