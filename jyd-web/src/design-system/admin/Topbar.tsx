import { AIcon } from "./iconos";
import { useAuth } from "../../contextos/AuthContext";

/**
 * Barra superior del panel (portada del Design System).
 * Muestra el usuario autenticado. El buscador queda visual por ahora (fase futura).
 */
export function Topbar({ esMovil = false, onAbrirMenu }: { esMovil?: boolean; onAbrirMenu?: () => void }) {
  const { usuario, rol, nombreCompleto } = useAuth();
  const correo = usuario?.email ?? "";
  const nombre = nombreCompleto || correo || "Usuario";
  const iniciales = (nombreCompleto || correo).slice(0, 2).toUpperCase() || "JD";
  // Muestra el rol con la primera letra en mayúscula (administrador -> Administrador).
  const rolTexto = rol ? rol.charAt(0).toUpperCase() + rol.slice(1) : "—";

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        gap: esMovil ? 12 : 20,
        padding: esMovil ? "12px 16px" : "18px 32px",
        borderBottom: "1px solid var(--border-subtle)",
        background: "rgba(248,246,242,0.85)",
        backdropFilter: "blur(10px)",
        position: "sticky",
        top: 0,
        zIndex: 20,
      }}
    >
      {/* Botón de menú (solo móvil) para abrir el cajón lateral */}
      {esMovil && (
        <button
          onClick={onAbrirMenu}
          aria-label="Abrir menú"
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: "var(--radius-sm)", border: "1px solid var(--border-default)", background: "var(--surface-card)", color: "var(--ink-800)", cursor: "pointer", flex: "none" }}
        >
          <AIcon name="menu" size={20} />
        </button>
      )}

      {/* Buscador: oculto en móvil para no saturar (es visual por ahora) */}
      {!esMovil && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flex: 1,
            maxWidth: 360,
            padding: "9px 13px",
            background: "var(--surface-card)",
            border: "1px solid var(--border-default)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          <AIcon name="search" size={16} color="var(--text-muted)" />
          <input
            placeholder="Buscar pedidos, productos, clientes…"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontFamily: "var(--font-sans)",
              fontSize: 13.5,
              color: "var(--text-primary)",
            }}
          />
        </div>
      )}
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: esMovil ? 12 : 18 }}>
        <span style={{ position: "relative", cursor: "pointer", color: "var(--ink-700)" }}>
          <AIcon name="bell" size={20} />
          <span
            style={{
              position: "absolute",
              top: -3,
              right: -3,
              width: 8,
              height: 8,
              borderRadius: 999,
              background: "var(--danger-500)",
              border: "2px solid var(--surface-page)",
            }}
          />
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              background: "var(--coffee-600)",
              color: "var(--cream-100)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "var(--font-serif)",
              fontWeight: 600,
              fontSize: 15,
            }}
          >
            {iniciales}
          </div>
          {!esMovil && (
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--text-primary)" }}>
                {nombre}
              </div>
              <div style={{ fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--text-muted)" }}>{rolTexto}</div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
