import { NavLink } from "react-router-dom";
import { AIcon } from "./iconos";
import { useAuth } from "../../contextos/AuthContext";

/**
 * Barra lateral del panel (portada del Design System).
 * Se adapta a React Router: usa NavLink para marcar la sección activa y conecta
 * "Cerrar sesión" con el contexto de autenticación.
 */
type ItemNav = [ruta: string, icono: string, etiqueta: string];

const ITEMS: ItemNav[] = [
  ["/resumen", "dashboard", "Resumen"],
  ["/productos", "package", "Productos"],
  ["/categorias", "layers", "Categorías"],
  ["/pedidos", "clipboard", "Pedidos"],
  ["/cobros", "coins", "Cobros"],
  ["/inventario", "boxes", "Inventario"],
  ["/clientes", "users", "Clientes"],
  ["/reportes", "chart", "Reportes"],
];

// Secciones visibles solo para administradores.
const ITEMS_ADMIN: ItemNav[] = [["/usuarios", "users", "Usuarios"]];

export function Sidebar() {
  const { cerrarSesion, esAdmin } = useAuth();
  const items: ItemNav[] = esAdmin ? [...ITEMS, ...ITEMS_ADMIN] : ITEMS;

  return (
    <aside
      style={{
        width: 248,
        flex: "none",
        background: "var(--espresso-900)",
        color: "var(--beige-300)",
        display: "flex",
        flexDirection: "column",
        position: "sticky",
        top: 0,
        height: "100vh",
      }}
    >
      <div style={{ padding: "26px 24px 22px", borderBottom: "1px solid var(--border-on-dark)" }}>
        <div style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 27, color: "var(--cream-100)", lineHeight: 1 }}>
          J<span style={{ color: "var(--gold-400)", fontStyle: "italic" }}>y</span>D
        </div>
        <div
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 9,
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "var(--beige-400)",
            marginTop: 5,
          }}
        >
          Panel de administración
        </div>
      </div>

      <nav style={{ padding: "16px 14px", display: "flex", flexDirection: "column", gap: 3, flex: 1 }}>
        {items.map(([ruta, icono, etiqueta]) => (
          <NavLink
            key={ruta}
            to={ruta}
            style={({ isActive }) => ({
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "11px 14px",
              borderRadius: "var(--radius-sm)",
              cursor: "pointer",
              textDecoration: "none",
              color: isActive ? "var(--cream-100)" : "var(--beige-400)",
              background: isActive ? "rgba(197,165,114,0.14)" : "transparent",
              borderLeft: isActive ? "2px solid var(--gold-500)" : "2px solid transparent",
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              transition: "all var(--t-hover)",
            })}
          >
            {({ isActive }) => (
              <>
                <AIcon name={icono} size={18} color={isActive ? "var(--gold-400)" : "var(--beige-400)"} />
                {etiqueta}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: "16px 14px", borderTop: "1px solid var(--border-on-dark)" }}>
        <a
          onClick={() => cerrarSesion()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "11px 14px",
            color: "var(--beige-400)",
            fontFamily: "var(--font-sans)",
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          <AIcon name="logout" size={18} /> Cerrar sesión
        </a>
      </div>
    </aside>
  );
}
