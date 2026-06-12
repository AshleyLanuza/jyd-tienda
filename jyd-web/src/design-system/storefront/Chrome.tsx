import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./iconos";
import { Button, IconButton } from "./primitivos";
import { useConfiguracion } from "../../hooks/useConfiguracion";
import { useCarrito } from "../../contextos/CarritoContext";
import { enlaceWhatsApp } from "../../utilidades/formato";

/**
 * "Chrome" del storefront (portado del UI kit): barra de aviso, encabezado con
 * menú de categorías, barras de confianza/WhatsApp y pie de página.
 * Navegación adaptada a React Router.
 */

export function AnnounceBar() {
  return (
    <div style={{ background: "var(--espresso-900)", color: "var(--beige-300)", textAlign: "center", padding: "9px 20px", fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.08em" }}>
      Envío seguro en todo Costa Rica · Atención personalizada por WhatsApp · <span style={{ color: "var(--gold-400)" }}>+18 · Bebe con moderación</span>
    </div>
  );
}

export function Wordmark({ onClick, dark = false }: { onClick?: () => void; dark?: boolean }) {
  return (
    <div onClick={onClick} style={{ cursor: "pointer", display: "flex", flexDirection: "column", lineHeight: 1 }}>
      <span style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 30, letterSpacing: "-0.01em", color: dark ? "var(--cream-100)" : "var(--ink-900)" }}>
        J<span style={{ color: "var(--gold-strong)", fontStyle: "italic" }}>y</span>D
      </span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 8.5, letterSpacing: "0.34em", textTransform: "uppercase", color: dark ? "var(--beige-400)" : "var(--text-muted)", marginTop: 2 }}>Licorería</span>
    </div>
  );
}

const CAT_GROUPS: Array<{ group: string; items: string[] }> = [
  { group: "Destilados", items: ["Whisky", "Ron", "Tequila", "Vodka", "Ginebra"] },
  { group: "Vinos", items: ["Vinos"] },
  { group: "Cócteles", items: ["Licores para cócteles"] },
  { group: "Especiales", items: ["Combos especiales"] },
];

export function Header() {
  const navegar = useNavigate();
  const { cantidadTotal } = useCarrito();
  const [menuOpen, setMenuOpen] = useState(false);

  const irCatalogo = (categoria?: string) => {
    setMenuOpen(false);
    navegar(categoria ? `/catalogo?categoria=${encodeURIComponent(categoria)}` : "/catalogo");
  };

  const linkStyle = (on: boolean) => ({
    fontFamily: "var(--font-sans)",
    fontSize: 13,
    letterSpacing: "0.04em",
    color: on ? "var(--ink-900)" : "var(--text-secondary)",
    cursor: "pointer",
    paddingBottom: 4,
    borderBottom: on ? "1.5px solid var(--gold-500)" : "1.5px solid transparent",
    whiteSpace: "nowrap" as const,
  });

  return (
    <header style={{ position: "sticky", top: 0, zIndex: 40, background: "var(--surface-page)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "16px var(--gutter)", display: "flex", alignItems: "center", gap: 28 }}>
        <Wordmark onClick={() => navegar("/")} />
        <nav style={{ display: "flex", gap: 26, marginLeft: 12, alignItems: "center" }}>
          <a onClick={() => navegar("/")} style={linkStyle(true)}>Inicio</a>
          <div style={{ position: "relative" }} onMouseEnter={() => setMenuOpen(true)} onMouseLeave={() => setMenuOpen(false)}>
            <a onClick={() => irCatalogo()} style={{ ...linkStyle(false), display: "inline-flex", alignItems: "center", gap: 5 }}>
              Productos <Icon name="chevD" size={13} style={{ transform: menuOpen ? "rotate(180deg)" : "none", transition: "transform var(--t-hover)" }} />
            </a>
            {menuOpen && (
              <div style={{ position: "absolute", top: "100%", left: -16, marginTop: 10, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-pop)", padding: "22px 26px", display: "grid", gridTemplateColumns: "repeat(4, max-content)", gap: "8px 44px", zIndex: 50 }}>
                {CAT_GROUPS.map((g) => (
                  <div key={g.group} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <span style={{ fontFamily: "var(--font-sans)", fontSize: 10.5, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold-600)" }}>{g.group}</span>
                    {g.items.map((c) => (
                      <a key={c} onClick={() => irCatalogo(c)} style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)", cursor: "pointer", whiteSpace: "nowrap" }}>{c}</a>
                    ))}
                  </div>
                ))}
                <div style={{ gridColumn: "1 / -1", borderTop: "1px solid var(--border-subtle)", marginTop: 6, paddingTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <a onClick={() => irCatalogo()} style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--ink-900)", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>Ver todo el catálogo <Icon name="chevR" size={13} /></a>
                  <a onClick={() => irCatalogo()} style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--coffee-700)", cursor: "pointer" }}>Promociones y combos</a>
                </div>
              </div>
            )}
          </div>
          <a onClick={() => irCatalogo()} style={linkStyle(false)}>Promociones</a>
        </nav>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 4 }}>
          <IconButton ariaLabel="Buscar" onClick={() => navegar("/catalogo")}><Icon name="search" /></IconButton>
          <IconButton ariaLabel="Cuenta" onClick={() => navegar("/login")}><Icon name="user" /></IconButton>
          <IconButton ariaLabel="Favoritos" onClick={() => navegar("/catalogo")}><Icon name="heart" /></IconButton>
          <IconButton ariaLabel="Carrito" onClick={() => navegar("/carrito")} badge={cantidadTotal}><Icon name="bag" /></IconButton>
        </div>
      </div>
    </header>
  );
}

export function TrustBar() {
  const items: Array<[string, string, string]> = [
    ["truck", "Entrega segura", "Despacho en 24–48 h"],
    ["shield", "Productos seleccionados", "Etiquetas originales"],
    ["headphones", "Atención personalizada", "Asesoría por WhatsApp"],
    ["card", "Pagos confiables", "SINPE y transferencia"],
  ];
  return (
    <section style={{ background: "linear-gradient(170deg, var(--beige-300), var(--beige-400))", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "36px var(--gutter)", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 28 }}>
        {items.map(([ic, t, s]) => (
          <div key={t} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            <span style={{ flex: "none", color: "var(--coffee-600)", marginTop: 2 }}><Icon name={ic} size={26} stroke={1.4} /></span>
            <div>
              <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 17, color: "var(--text-primary)" }}>{t}</div>
              <div style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>{s}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function WhatsAppBand() {
  const { data: config } = useConfiguracion();
  const enlace = enlaceWhatsApp(config?.whatsappNumero, "Hola JyD, quisiera asesoría para una compra.");
  return (
    <section style={{ background: "var(--espresso-900)", color: "var(--cream-100)" }}>
      <div style={{ maxWidth: "var(--container-narrow)", margin: "0 auto", padding: "var(--section-y-tight) var(--gutter)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <span style={{ color: "var(--gold-400)" }}><Icon name="chat" size={30} stroke={1.4} /></span>
        <h2 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 38, lineHeight: 1.12, margin: 0 }}>¿Buscas algo especial para una ocasión?</h2>
        <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 17, color: "var(--beige-400)", maxWidth: 520, margin: 0 }}>
          Nuestro equipo te ayuda a elegir la etiqueta perfecta, armar combos y coordinar tu entrega. Escríbenos directo por WhatsApp.
        </p>
        <a href={enlace} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
          <Button variant="gold" size="lg" iconLeft={<Icon name="chat" size={18} />}>Comprar por WhatsApp</Button>
        </a>
      </div>
    </section>
  );
}

export function Footer() {
  const navegar = useNavigate();
  const col = (title: string, items: string[]) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold-400)" }}>{title}</div>
      {items.map((i) => (
        <a key={i} onClick={() => navegar("/catalogo")} style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--beige-400)", cursor: "pointer" }}>{i}</a>
      ))}
    </div>
  );
  return (
    <footer style={{ background: "var(--espresso-900)", color: "var(--beige-300)", borderTop: "1px solid var(--border-on-dark)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "var(--section-y-tight) var(--gutter) 40px", display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Wordmark dark />
          <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 14, lineHeight: 1.6, color: "var(--beige-400)", maxWidth: 280 }}>
            Licorería boutique de destilados, vinos y accesorios premium. Curaduría para tus mejores momentos.
          </p>
        </div>
        {col("Catálogo", ["Whisky", "Ron", "Vinos", "Tequila", "Ginebra"])}
        {col("JyD", ["Sobre nosotros", "Combos especiales", "Promociones", "Tarjetas de regalo"])}
        {col("Ayuda", ["Envíos y entregas", "Métodos de pago", "Contacto", "WhatsApp"])}
      </div>
      <div style={{ borderTop: "1px solid var(--border-on-dark)", padding: "20px var(--gutter)", maxWidth: "var(--container-max)", margin: "0 auto", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-faint)" }}>© 2026 JyD Licorería · San José, Costa Rica</span>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--gold-400)", letterSpacing: "0.06em" }}>Prohibida la venta a menores de 18 años · Bebe con moderación</span>
      </div>
    </footer>
  );
}
