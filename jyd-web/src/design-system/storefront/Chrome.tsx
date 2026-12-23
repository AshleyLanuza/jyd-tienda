import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./iconos";
import { Button, IconButton } from "./primitivos";
import { useMensaje, useTienda, useValorConfiguracion } from "../../hooks/useConfiguracion";
import { LogoTienda, NombreTienda } from "../../componentes/MarcaTienda";
import { useCategoriasDisponibles, useHayPromociones } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import { useBreakpoint } from "../../hooks/useBreakpoint";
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
      <LogoTienda
        alto={48}
        sobreOscuro={dark}
        sinLogo={
          <>
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 30, letterSpacing: "-0.01em", color: dark ? "var(--cream-100)" : "var(--ink-900)" }}>
              <NombreTienda acento="var(--gold-strong)" />
            </span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 8.5, letterSpacing: "0.34em", textTransform: "uppercase", color: dark ? "var(--beige-400)" : "var(--text-muted)", marginTop: 2 }}>Licorería</span>
          </>
        }
      />
    </div>
  );
}

export function Header() {
  const navegar = useNavigate();
  const { cantidadTotal } = useCarrito();
  const categorias = useCategoriasDisponibles();
  const hayPromociones = useHayPromociones();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const [menuOpen, setMenuOpen] = useState(false); // dropdown "Productos" (escritorio)
  const [navOpen, setNavOpen] = useState(false); // panel de navegación (móvil)

  // Si la pantalla crece y deja de ser móvil, cerramos el panel para no dejarlo colgado.
  useEffect(() => {
    if (!esMovil) setNavOpen(false);
  }, [esMovil]);

  const irCatalogo = (categoria?: string) => {
    setMenuOpen(false);
    setNavOpen(false);
    navegar(categoria ? `/catalogo?categoria=${encodeURIComponent(categoria)}` : "/catalogo");
  };
  const ir = (ruta: string) => {
    setNavOpen(false);
    navegar(ruta);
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
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "16px var(--gutter)", display: "flex", alignItems: "center", gap: esMovil ? 12 : 28 }}>
        {/* Botón de menú (solo móvil) */}
        {esMovil && (
          <IconButton ariaLabel="Menú" onClick={() => setNavOpen((o) => !o)}>
            <Icon name={navOpen ? "x" : "menu"} />
          </IconButton>
        )}

        <Wordmark onClick={() => navegar("/")} />

        {/* Navegación horizontal (escritorio/tablet) */}
        {!esMovil && (
          <nav style={{ display: "flex", gap: 26, marginLeft: 12, alignItems: "center" }}>
            <a onClick={() => navegar("/")} style={linkStyle(true)}>Inicio</a>
            <div style={{ position: "relative" }} onMouseEnter={() => setMenuOpen(true)} onMouseLeave={() => setMenuOpen(false)}>
              <a onClick={() => irCatalogo()} style={{ ...linkStyle(false), display: "inline-flex", alignItems: "center", gap: 5 }}>
                Productos <Icon name="chevD" size={13} style={{ transform: menuOpen ? "rotate(180deg)" : "none", transition: "transform var(--t-hover)" }} />
              </a>
              {menuOpen && (
                // El contenedor externo arranca pegado al enlace (top:100%) y usa
                // paddingTop como "puente" transparente: cubre el hueco hacia el panel
                // para que mover el cursor no dispare onMouseLeave y cierre el menú.
                <div style={{ position: "absolute", top: "100%", left: -16, paddingTop: 10, zIndex: 50 }}>
                  <div style={{ background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-pop)", padding: "20px 24px", minWidth: 240 }}>
                    {/* Solo categorías con productos disponibles */}
                    {categorias.length > 0 ? (
                      <div style={{ display: "grid", gridTemplateColumns: categorias.length > 5 ? "repeat(2, max-content)" : "1fr", gap: "8px 44px" }}>
                        {categorias.map((c) => (
                          <a key={c.id} onClick={() => irCatalogo(c.nombre)} style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)", cursor: "pointer", whiteSpace: "nowrap" }}>{c.nombre}</a>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>Sin categorías disponibles por ahora.</span>
                    )}
                    <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 14, paddingTop: 14 }}>
                      <a onClick={() => irCatalogo()} style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--ink-900)", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>Ver todo el catálogo <Icon name="chevR" size={13} /></a>
                    </div>
                  </div>
                </div>
              )}
            </div>
            {/* Solo se muestra cuando hay promociones publicadas (visibles y con stock). */}
            {hayPromociones && (
              <a onClick={() => irCatalogo()} style={linkStyle(false)}>Promociones</a>
            )}
          </nav>
        )}

        {/* Iconos de acción. En móvil dejamos solo buscar + carrito para no saturar. */}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 4 }}>
          <IconButton ariaLabel="Buscar" onClick={() => navegar("/catalogo")}><Icon name="search" /></IconButton>
          {!esMovil && <IconButton ariaLabel="Cuenta" onClick={() => navegar("/login")}><Icon name="user" /></IconButton>}
          {!esMovil && <IconButton ariaLabel="Favoritos" onClick={() => navegar("/catalogo")}><Icon name="heart" /></IconButton>}
          <IconButton ariaLabel="Carrito" onClick={() => navegar("/carrito")} badge={cantidadTotal}><Icon name="bag" /></IconButton>
        </div>
      </div>

      {/* Panel de navegación móvil (se despliega bajo la barra) */}
      {esMovil && navOpen && (
        <nav style={{ borderTop: "1px solid var(--border-subtle)", background: "var(--surface-page)", padding: "12px var(--gutter) 20px", display: "flex", flexDirection: "column" }}>
          <a onClick={() => ir("/")} style={navMovilLink}>Inicio</a>

          <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 8, paddingTop: 12 }}>
            {/* "Productos" lleva a TODOS los productos; las categorías filtran. */}
            <a onClick={() => irCatalogo()} style={{ ...navMovilLink, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              Productos <Icon name="chevR" size={15} />
            </a>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 2 }}>
              {categorias.length > 0 ? (
                categorias.map((c) => (
                  <a key={c.id} onClick={() => irCatalogo(c.nombre)} style={{ ...navMovilLink, fontSize: 14, color: "var(--text-secondary)", paddingLeft: 12 }}>{c.nombre}</a>
                ))
              ) : (
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)", padding: "8px 0 8px 12px" }}>Sin categorías disponibles por ahora.</span>
              )}
            </div>
          </div>

          {hayPromociones && (
            <a onClick={() => irCatalogo()} style={{ ...navMovilLink, borderTop: "1px solid var(--border-subtle)", marginTop: 8, paddingTop: 14 }}>Promociones</a>
          )}
          <a onClick={() => ir("/login")} style={{ ...navMovilLink, borderTop: "1px solid var(--border-subtle)", marginTop: 8, paddingTop: 14 }}>Mi cuenta</a>
        </nav>
      )}
    </header>
  );
}

/** Enlace del panel de navegación móvil. */
const navMovilLink = {
  fontFamily: "var(--font-sans)",
  fontSize: 15,
  color: "var(--text-primary)",
  cursor: "pointer",
  padding: "10px 0",
} as const;

export function TrustBar() {
  const bp = useBreakpoint();
  const columnas = bp === "escritorio" ? 4 : 2; // 4 en escritorio, 2 en tablet/móvil
  const items: Array<[string, string, string]> = [
    ["truck", "Entrega segura", "Despacho en 24–48 h"],
    ["shield", "Productos seleccionados", "Etiquetas originales"],
    ["headphones", "Atención personalizada", "Asesoría por WhatsApp"],
    ["card", "Pagos confiables", "SINPE y transferencia"],
  ];
  return (
    <section style={{ background: "linear-gradient(170deg, var(--beige-300), var(--beige-400))", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "36px var(--gutter)", display: "grid", gridTemplateColumns: `repeat(${columnas}, 1fr)`, gap: 28 }}>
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
  const contacto = useValorConfiguracion("ContactoWhatsApp");
  const mensaje = useMensaje("ConsultaGeneral");
  const bp = useBreakpoint();
  const enlace = enlaceWhatsApp(contacto, mensaje());
  return (
    <section style={{ background: "var(--espresso-900)", color: "var(--cream-100)" }}>
      <div style={{ maxWidth: "var(--container-narrow)", margin: "0 auto", padding: "var(--section-y-tight) var(--gutter)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <span style={{ color: "var(--gold-400)" }}><Icon name="chat" size={30} stroke={1.4} /></span>
        <h2 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: bp === "movil" ? 28 : 38, lineHeight: 1.12, margin: 0 }}>¿Buscas algo especial para una ocasión?</h2>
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
  const { nombre } = useTienda();
  const bp = useBreakpoint();
  // 4 columnas en escritorio; 2 en tablet/móvil para que no se aprieten.
  const columnasFooter = bp === "escritorio" ? "1.4fr 1fr 1fr 1fr" : "1fr 1fr";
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
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "var(--section-y-tight) var(--gutter) 40px", display: "grid", gridTemplateColumns: columnasFooter, gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Wordmark dark />
          <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 14, lineHeight: 1.6, color: "var(--beige-400)", maxWidth: 280 }}>
            Licorería boutique de destilados, vinos y accesorios premium. Curaduría para tus mejores momentos.
          </p>
        </div>
        {col("Catálogo", ["Whisky", "Ron", "Vinos", "Tequila", "Ginebra"])}
        {col(nombre, ["Sobre nosotros", "Combos especiales", "Promociones", "Tarjetas de regalo"])}
        {col("Ayuda", ["Envíos y entregas", "Métodos de pago", "Contacto", "WhatsApp"])}
      </div>
      <div style={{ borderTop: "1px solid var(--border-on-dark)", padding: "20px var(--gutter)", maxWidth: "var(--container-max)", margin: "0 auto", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-faint)" }}>© 2026 {nombre} Licorería · San José, Costa Rica</span>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--gold-400)", letterSpacing: "0.06em" }}>Prohibida la venta a menores de 18 años · Bebe con moderación</span>
      </div>
    </footer>
  );
}
