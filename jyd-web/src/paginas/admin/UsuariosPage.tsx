import { Card, SectionTitle } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useUsuarios, useRoles, useCambiarRol, useCambiarActivoUsuario } from "../../hooks/useUsuarios";

/**
 * Pantalla de Usuarios (solo administrador). Lista al personal y permite cambiar
 * su rol y activarlo/desactivarlo. La creación de usuarios se hace desde el panel
 * de Supabase (o por invitación); aquí se administra rol y estado.
 */
export function UsuariosPage() {
  const { data: usuarios = [], isLoading, isError, error } = useUsuarios();
  const { data: roles = [] } = useRoles();
  const cambiarRol = useCambiarRol();
  const cambiarActivo = useCambiarActivoUsuario();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <SectionTitle sub="Administra el personal del panel: su rol y si puede ingresar.">Usuarios</SectionTitle>

      <Card
        pad={0}
        style={{ overflow: "hidden" }}
      >
        <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: esMovil ? 640 : undefined }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1.4fr 1fr",
            gap: 14,
            padding: "13px 24px",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--surface-inset)",
          }}
        >
          {["Usuario", "Rol", "Estado"].map((h, i) => (
            <span
              key={i}
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 11,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--text-muted)",
                textAlign: i === 2 ? "right" : "left",
              }}
            >
              {h}
            </span>
          ))}
        </div>

        {isLoading && <Estado texto="Cargando usuarios…" />}
        {isError && <Estado texto={`Error: ${(error as Error).message}`} />}
        {!isLoading && !isError && usuarios.length === 0 && <Estado texto="No hay usuarios." />}

        {!isLoading &&
          usuarios.map((u, i) => (
            <div
              key={u.id}
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1.4fr 1fr",
                gap: 14,
                alignItems: "center",
                padding: "14px 24px",
                borderBottom: i < usuarios.length - 1 ? "1px solid var(--border-subtle)" : "none",
                opacity: u.activo ? 1 : 0.5,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 999,
                    background: "var(--coffee-600)",
                    color: "var(--cream-100)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "var(--font-serif)",
                    fontWeight: 600,
                    fontSize: 14,
                    flex: "none",
                  }}
                >
                  {(u.nombreCompleto ?? "?").slice(0, 2).toUpperCase()}
                </span>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>
                  {u.nombreCompleto ?? "Sin nombre"}
                </span>
              </div>

              {/* Cambiar rol */}
              <select
                value={u.rolId ?? ""}
                onChange={(e) => cambiarRol.mutate({ perfilId: u.id, rolId: e.target.value })}
                style={{
                  padding: "8px 11px",
                  border: "1px solid var(--border-default)",
                  borderRadius: "var(--radius-sm)",
                  fontFamily: "var(--font-sans)",
                  fontSize: 13.5,
                  color: "var(--text-primary)",
                  background: "var(--surface-card)",
                  cursor: "pointer",
                  textTransform: "capitalize",
                }}
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre}
                  </option>
                ))}
              </select>

              {/* Activar / desactivar */}
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  onClick={() => cambiarActivo.mutate({ perfilId: u.id, activo: !u.activo })}
                  title={u.activo ? "Desactivar acceso" : "Activar acceso"}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "6px 12px",
                    borderRadius: "var(--radius-pill)",
                    border: "1px solid var(--border-default)",
                    background: u.activo ? "var(--success-100, #E4EADF)" : "var(--surface-inset)",
                    color: u.activo ? "var(--success-600, #46603F)" : "var(--text-muted)",
                    fontFamily: "var(--font-sans)",
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  <AIcon name={u.activo ? "check" : "x"} size={13} />
                  {u.activo ? "Activo" : "Inactivo"}
                </button>
              </div>
            </div>
          ))}
        </div>
        </div>
      </Card>
    </div>
  );
}

function Estado({ texto }: { texto: string }) {
  return (
    <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>
      {texto}
    </div>
  );
}
