import { useState, type CSSProperties } from "react";
import { NavLink } from "react-router-dom";
import { AIcon } from "./iconos";
import { useAuth } from "../../contextos/AuthContext";
import { LogoTienda, NombreTienda } from "../../componentes/MarcaTienda";

/**
 * Barra lateral del panel (portada del Design System).
 * Se adapta a React Router: usa NavLink para marcar la sección activa y conecta
 * "Cerrar sesión" con el contexto de autenticación. En móvil funciona como cajón
 * (drawer): fijo fuera de pantalla y se desliza al abrirse, con fondo oscuro.
 */
type ItemNav = [ruta: string, icono: string, etiqueta: string];

const ITEMS: ItemNav[] = [
  ["/resumen", "dashboard", "Resumen"],
  ["/productos", "package", "Productos"],
  ["/categorias", "layers", "Categorías"],
  ["/recetas", "copa", "Recetas"],
  ["/pedidos", "clipboard", "Pedidos"],
  ["/cancelados", "check", "Cancelados"],
  ["/cobros", "coins", "Cobros"],
  ["/inventario", "boxes", "Inventario"],
  ["/clientes", "users", "Clientes"],
  ["/reportes", "chart", "Reportes"],
  ["/configuracion", "settings", "Configuración"],
];

// Secciones visibles solo para administradores.
const ITEMS_ADMIN: ItemNav[] = [["/usuarios", "users", "Usuarios"]];

export function Sidebar({ esMovil = false, abierto = false, onCerrar }: { esMovil?: boolean; abierto?: boolean; onCerrar?: () => void }) {
  const { cerrarSesion, esAdmin } = useAuth();
  const items: ItemNav[] = esAdmin ? [...ITEMS, ...ITEMS_ADMIN] : ITEMS;

  // En escritorio: pegado en el flujo. En móvil: fijo y deslizable (fuera de flujo).
  const aside: CSSProperties = esMovil
    ? {
        width: 264,
        background: "var(--espresso-900)",
        color: "var(--beige-300)",
        display: "flex",
        flexDirection: "column",
        position: "fixed",
        top: 0,
        left: 0,
        height: "100vh",
        zIndex: 60,
        transform: abierto ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 0.24s var(--ease-out, ease-out)",
        borderTopRightRadius: 18,
        borderBottomRightRadius: 18,
        boxShadow: abierto ? "0 20px 60px rgba(0,0,0,0.45)" : "none",
      }
    : {
        width: 248,
        flex: "none",
        background: "var(--espresso-900)",
        color: "var(--beige-300)",
        display: "flex",
        flexDirection: "column",
        position: "sticky",
        top: 0,
        height: "100vh",
      };

  return (
    <>
      {/* Fondo oscuro (solo móvil, con el cajón abierto) */}
      {esMovil && abierto && <div onClick={onCerrar} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)", zIndex: 55 }} />}

      <aside style={aside}>
        <div style={{ padding: "24px 22px 20px", borderBottom: "1px solid var(--border-on-dark)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <LogoTienda
              alto={48}
              sobreOscuro
              sinLogo={
                <div style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 27, color: "var(--cream-100)", lineHeight: 1 }}>
                  <NombreTienda acento="var(--gold-400)" />
                </div>
              }
            />
            <div style={{ fontFamily: "var(--font-sans)", fontSize: 9, letterSpacing: "0.3em", textTransform: "uppercase", color: "var(--beige-400)", marginTop: 5 }}>
              Panel de administración
            </div>
          </div>
          {/* Cerrar el cajón (solo móvil) */}
          {esMovil && (
            <button
              onClick={onCerrar}
              aria-label="Cerrar menú"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 999, border: "1px solid var(--border-on-dark)", background: "rgba(255,255,255,0.04)", color: "var(--beige-300)", cursor: "pointer", flex: "none" }}
            >
              <AIcon name="x" size={18} />
            </button>
          )}
        </div>

        <nav style={{ padding: "14px 12px", display: "flex", flexDirection: "column", gap: 2, flex: 1, overflowY: "auto" }}>
          {items.map(([ruta, icono, etiqueta]) => (
            <ItemLateral key={ruta} ruta={ruta} icono={icono} etiqueta={etiqueta} onClick={onCerrar} />
          ))}
        </nav>

        <div style={{ padding: "12px", borderTop: "1px solid var(--border-on-dark)" }}>
          <BotonCerrarSesion onClick={() => cerrarSesion()} />
        </div>
      </aside>
    </>
  );
}

/** Ítem de navegación con estado activo y hover (el kit no tenía hover). */
function ItemLateral({ ruta, icono, etiqueta, onClick }: { ruta: string; icono: string; etiqueta: string; onClick?: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <NavLink
      to={ruta}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={({ isActive }) => ({
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "11px 13px",
        borderRadius: "var(--radius-sm)",
        cursor: "pointer",
        textDecoration: "none",
        color: isActive || hover ? "var(--cream-100)" : "var(--beige-400)",
        // Activo: fondo dorado tenue. Hover (no activo): realce sutil.
        background: isActive ? "rgba(197,165,114,0.18)" : hover ? "rgba(255,255,255,0.05)" : "transparent",
        boxShadow: isActive ? "inset 3px 0 0 var(--gold-500)" : "none",
        fontFamily: "var(--font-sans)",
        fontSize: 14,
        fontWeight: isActive ? 500 : 400,
        transition: "background var(--t-hover), color var(--t-hover)",
      })}
    >
      {({ isActive }) => (
        <>
          <AIcon name={icono} size={18} color={isActive ? "var(--gold-400)" : "var(--beige-400)"} />
          {etiqueta}
        </>
      )}
    </NavLink>
  );
}

function BotonCerrarSesion({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <a
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "11px 13px",
        borderRadius: "var(--radius-sm)",
        background: hover ? "rgba(255,255,255,0.05)" : "transparent",
        color: hover ? "var(--cream-100)" : "var(--beige-400)",
        fontFamily: "var(--font-sans)",
        fontSize: 14,
        cursor: "pointer",
        transition: "background var(--t-hover), color var(--t-hover)",
      }}
    >
      <AIcon name="logout" size={18} /> Cerrar sesión
    </a>
  );
}
