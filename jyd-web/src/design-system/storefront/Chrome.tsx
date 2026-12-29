import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./iconos";
import { Button, IconButton } from "./primitivos";
import { useMensaje, useTienda, useValorConfiguracion } from "../../hooks/useConfiguracion";
import { LogoTienda, NombreTienda } from "../../componentes/MarcaTienda";
import { useCategorias, useCategoriasDisponibles, useHayPromociones, useProductos } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import { useFavoritos } from "../../contextos/FavoritosContext";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { enlaceWhatsApp } from "../../utilidades/formato";

/**
 * "Chrome" del storefront (portado del UI kit): barra de aviso, encabezado con
 * menú de categorías, cierre de WhatsApp y pie de página.
 * Navegación adaptada a React Router.
 */

export function AnnounceBar() {
  return (
    <div style={{ background: "var(--espresso-900)", color: "var(--beige-300)", textAlign: "center", padding: "9px 20px", fontFamily: "var(--font-sans)", fontSize: 14, lineHeight: 1.45 }}>
      Envíos a todo Costa Rica en 24–48 h · Pago por SINPE o transferencia · <span style={{ color: "var(--gold-400)" }}>Solo mayores de 18</span>
    </div>
  );
}

/** Marca de la tienda; siempre lleva a la portada. */
export function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" aria-label="Ir al inicio" style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignSelf: "flex-start", minHeight: 44, lineHeight: 1 }}>
      <LogoTienda
        alto={48}
        sobreOscuro={dark}
        sinLogo={
          <>
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 30, letterSpacing: "-0.01em", color: dark ? "var(--cream-100)" : "var(--ink-900)" }}>
              <NombreTienda acento="var(--gold-strong)" />
            </span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: dark ? "var(--beige-400)" : "var(--text-muted)", marginTop: 2 }}>Licorería</span>
          </>
        }
      />
    </Link>
  );
}

export function Header() {
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const { cantidadTotal } = useCarrito();
  const { ids: favoritos } = useFavoritos();
  const categorias = useCategoriasDisponibles();
  const hayPromociones = useHayPromociones();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const [menuOpen, setMenuOpen] = useState(false); // dropdown "Productos" (escritorio)
  const [navOpen, setNavOpen] = useState(false); // panel de navegación (móvil)

  const cerrar = () => {
    setMenuOpen(false);
    setNavOpen(false);
  };

  const linkStyle = (on: boolean) => ({
    fontFamily: "var(--font-sans)",
    display: "inline-flex",
    alignItems: "center",
    minHeight: 44,
    fontSize: 15,
    color: on ? "var(--ink-900)" : "var(--text-secondary)",
    // Subrayado con sombra interior: no cambia el alto del enlace
    boxShadow: on ? "inset 0 -2px 0 var(--gold-500)" : "none",
    whiteSpace: "nowrap" as const,
  });

  return (
    <header style={{ position: "sticky", top: 0, zIndex: 40, background: "var(--surface-page)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "16px var(--gutter)", display: "flex", alignItems: "center", gap: esMovil ? 12 : 28 }}>
        {/* Botón de menú (solo móvil) */}
        {esMovil && (
          <IconButton ariaLabel={navOpen ? "Cerrar menú" : "Abrir menú"} pressed={navOpen} onClick={() => setNavOpen((o) => !o)}>
            <Icon name={navOpen ? "x" : "menu"} />
          </IconButton>
        )}

        <Wordmark />

        {/* Navegación horizontal (escritorio/tablet) */}
        {!esMovil && (
          <nav style={{ display: "flex", gap: 26, marginLeft: 12, alignItems: "center" }}>
            <Link to="/" style={linkStyle(pathname === "/")}>Inicio</Link>
            <div
              style={{ position: "relative" }}
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
              // Teclado: se abre al enfocar el enlace y se cierra al salir del grupo o con Escape
              onFocus={() => setMenuOpen(true)}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setMenuOpen(false); }}
              onKeyDown={(e) => { if (e.key === "Escape") setMenuOpen(false); }}
            >
              <Link to="/catalogo" onClick={cerrar} aria-expanded={menuOpen} style={{ ...linkStyle(pathname.startsWith("/catalogo")), gap: 5 }}>
                Productos <Icon name="chevD" size={13} style={{ transform: menuOpen ? "rotate(180deg)" : "none", transition: "transform var(--t-hover)" }} />
              </Link>
              {menuOpen && (
                // El contenedor externo arranca pegado al enlace (top:100%) y usa
                // paddingTop como "puente" transparente: cubre el hueco hacia el panel
                // para que mover el cursor no dispare onMouseLeave y cierre el menú.
                <div style={{ position: "absolute", top: "100%", left: -16, paddingTop: 10, zIndex: 50 }}>
                  <div style={{ background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-pop)", padding: "20px 24px", minWidth: 240 }}>
                    {/* Solo categorías con productos disponibles */}
                    {categorias.length > 0 ? (
                      <div style={{ display: "grid", gridTemplateColumns: categorias.length > 5 ? "repeat(2, max-content)" : "1fr", gap: "0 44px" }}>
                        {categorias.map((c) => (
                          <Link key={c.id} to={rutaCategoria(c.nombre)} onClick={cerrar} style={{ display: "flex", alignItems: "center", minHeight: 40, fontFamily: "var(--font-sans)", fontSize: 15, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>{c.nombre}</Link>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>Sin categorías disponibles por ahora.</span>
                    )}
                    <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 14, paddingTop: 14 }}>
                      <Link to="/catalogo" onClick={cerrar} style={{ fontFamily: "var(--font-sans)", fontSize: 15, color: "var(--ink-900)", display: "inline-flex", alignItems: "center", minHeight: 40, gap: 5 }}>Ver todo el catálogo <Icon name="chevR" size={13} /></Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
            {/* Solo se muestra cuando hay promociones publicadas (visibles y con stock). */}
            {hayPromociones && (
              <Link to="/catalogo?promos=1" style={linkStyle(false)}>Promociones</Link>
            )}
          </nav>
        )}

        {/* Iconos de acción. La cuenta, en móvil, va dentro del menú. */}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: esMovil ? 0 : 4 }}>
          <IconButton ariaLabel="Buscar" onClick={() => navegar("/catalogo")}><Icon name="search" /></IconButton>
          {!esMovil && <IconButton ariaLabel="Cuenta" onClick={() => navegar("/login")}><Icon name="user" /></IconButton>}
          <IconButton ariaLabel="Favoritos" onClick={() => navegar("/catalogo?favoritos=1")} badge={favoritos.length}><Icon name="heart" /></IconButton>
          <IconButton ariaLabel="Carrito" onClick={() => navegar("/carrito")} badge={cantidadTotal}><Icon name="bag" /></IconButton>
        </div>
      </div>

      {/* Panel de navegación móvil (se despliega bajo la barra) */}
      {esMovil && navOpen && (
        <nav style={{ borderTop: "1px solid var(--border-subtle)", background: "var(--surface-page)", padding: "12px var(--gutter) 20px", display: "flex", flexDirection: "column" }}>
          <Link to="/" onClick={cerrar} style={navMovilLink}>Inicio</Link>

          <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 8, paddingTop: 12 }}>
            {/* "Productos" lleva a TODOS los productos; las categorías filtran. */}
            <Link to="/catalogo" onClick={cerrar} style={{ ...navMovilLink, justifyContent: "space-between" }}>
              Productos <Icon name="chevR" size={15} />
            </Link>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 2 }}>
              {categorias.length > 0 ? (
                categorias.map((c) => (
                  <Link key={c.id} to={rutaCategoria(c.nombre)} onClick={cerrar} style={{ ...navMovilLink, fontSize: 15, color: "var(--text-secondary)", paddingLeft: 12 }}>{c.nombre}</Link>
                ))
              ) : (
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)", padding: "8px 0 8px 12px" }}>Sin categorías disponibles por ahora.</span>
              )}
            </div>
          </div>

          {hayPromociones && (
            <Link to="/catalogo?promos=1" onClick={cerrar} style={{ ...navMovilLink, borderTop: "1px solid var(--border-subtle)", marginTop: 8, paddingTop: 14 }}>Promociones</Link>
          )}
          <Link to="/login" onClick={cerrar} style={{ ...navMovilLink, borderTop: "1px solid var(--border-subtle)", marginTop: 8, paddingTop: 14 }}>Mi cuenta</Link>
        </nav>
      )}
    </header>
  );
}

/** Enlace del panel de navegación móvil. */
const navMovilLink = {
  display: "flex",
  alignItems: "center",
  minHeight: 44,
  fontFamily: "var(--font-sans)",
  fontSize: 16,
  color: "var(--text-primary)",
} as const;

function rutaCategoria(nombre: string): string {
  return `/catalogo?categoria=${encodeURIComponent(nombre)}`;
}

/** Enlace al WhatsApp configurado en el panel, con la consulta general ya escrita ("" si falta). */
function useEnlaceWhatsApp(): string {
  const contacto = useValorConfiguracion("ContactoWhatsApp");
  const mensaje = useMensaje("ConsultaGeneral");
  return contacto ? enlaceWhatsApp(contacto, mensaje()) : "";
}

/** Cierre de la portada: invita a pedir ayuda por WhatsApp. */
export function WhatsAppBand() {
  const enlace = useEnlaceWhatsApp();
  const bp = useBreakpoint();
  return (
    <section className="jyd-sobre-oscuro" style={{ background: "var(--espresso-900)", color: "var(--cream-100)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: `${bp === "movil" ? 52 : 76}px var(--gutter)`, display: "flex", flexDirection: bp === "movil" ? "column" : "row", alignItems: bp === "movil" ? "flex-start" : "center", justifyContent: "space-between", gap: 28 }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: bp === "movil" ? 34 : 42, lineHeight: 1.1, margin: "0 0 10px" }}>¿No sabes cuál elegir?</h2>
          <p style={{ fontFamily: "var(--font-sans)", fontSize: 18, lineHeight: 1.5, color: "var(--beige-300)", margin: 0 }}>Cuéntanos la ocasión y el presupuesto. Te ayudamos por WhatsApp.</p>
        </div>
        {enlace && <Button variant="gold" size="lg" href={enlace} fullWidth={bp === "movil"} iconLeft={<Icon name="chat" size={18} />} style={{ flex: "none", boxShadow: "none" }}>Escribir por WhatsApp</Button>}
      </div>
    </section>
  );
}

/**
 * Pie de página. Solo muestra enlaces con destino real: categorías con productos
 * publicados, promociones (si hay) y WhatsApp.
 */
export function Footer() {
  const { nombre } = useTienda();
  const bp = useBreakpoint();
  const enlace = useEnlaceWhatsApp();
  const hayPromociones = useHayPromociones();
  const { data: productos = [] } = useProductos();
  const { data: categorias = [] } = useCategorias();
  const publicadas = new Set(productos.filter((p) => p.visible).map((p) => p.categoriaNombre));

  const catalogo: Array<[string, string]> = [
    ...categorias.filter((c) => c.activo && publicadas.has(c.nombre)).map((c): [string, string] => [c.nombre, rutaCategoria(c.nombre)]),
    ["Ver todo", "/catalogo"],
  ];
  const tienda: Array<[string, string]> = [
    ["Favoritos", "/catalogo?favoritos=1"],
    ...(hayPromociones ? [["Promociones", "/catalogo?promos=1"] as [string, string]] : []),
    ["Carrito", "/carrito"],
  ];
  const estiloEnlace = { display: "inline-flex", alignItems: "center", minHeight: 44, fontFamily: "var(--font-sans)", fontSize: 15, color: "var(--beige-300)" } as const;
  const columna = (titulo: string, contenido: ReactNode) => (
    <nav aria-label={titulo} style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
      <div style={{ fontFamily: "var(--font-sans)", fontSize: 13, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold-400)", marginBottom: 6 }}>{titulo}</div>
      {contenido}
    </nav>
  );
  const enlaces = (lista: Array<[string, string]>) => lista.map(([texto, ruta]) => <Link key={ruta} to={ruta} style={estiloEnlace}>{texto}</Link>);

  return (
    <footer className="jyd-sobre-oscuro" style={{ background: "var(--espresso-900)", color: "var(--beige-300)", borderTop: "1px solid var(--border-on-dark)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "56px var(--gutter) 36px", display: "grid", gridTemplateColumns: bp === "escritorio" ? "1.6fr 1fr 1fr 1fr" : "1fr 1fr", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, gridColumn: bp === "escritorio" ? "auto" : "1 / -1" }}>
          <Wordmark dark />
          <p style={{ fontFamily: "var(--font-sans)", fontSize: 15, lineHeight: 1.6, color: "var(--beige-400)", maxWidth: 300 }}>
            Licorería boutique en Costa Rica. Destilados y licores para tus mejores momentos.
          </p>
        </div>
        {columna("Catálogo", enlaces(catalogo))}
        {columna("Tienda", enlaces(tienda))}
        {enlace && columna("Ayuda", <a href={enlace} target="_blank" rel="noreferrer" style={estiloEnlace}>Contacto por WhatsApp</a>)}
      </div>
      <div style={{ borderTop: "1px solid var(--border-on-dark)" }}>
        <div style={{ padding: "20px var(--gutter)", maxWidth: "var(--container-max)", margin: "0 auto", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontFamily: "var(--font-sans)", fontSize: 14 }}>
          <span style={{ color: "var(--beige-400)" }}>© {new Date().getFullYear()} {nombre} Licorería · San José, Costa Rica</span>
          <span style={{ color: "var(--gold-400)" }}>Prohibida la venta a menores de 18 años · Bebe con moderación</span>
        </div>
      </div>
    </footer>
  );
}
