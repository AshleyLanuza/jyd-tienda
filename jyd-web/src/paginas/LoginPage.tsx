import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contextos/AuthContext";
import { AdminButton } from "../design-system/admin/primitivos";
import { LogoTienda, NombreTienda } from "../componentes/MarcaTienda";
import { useIdentidadPagina } from "../hooks/useConfiguracion";

/**
 * Pantalla de inicio de sesión (mini-bootstrap de la fase 1).
 * Estética del Design System: lienzo crema, logo de la tienda, tarjeta blanca.
 * En la fase 2 se ampliará el flujo de autenticación (roles, recuperación, etc.).
 */
export function LoginPage() {
  const navegar = useNavigate();
  const { iniciarSesion } = useAuth();
  useIdentidadPagina("Administración");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorMsg(null);
    const { error } = await iniciarSesion(correo.trim(), clave);
    setEnviando(false);
    if (error) {
      setErrorMsg("Correo o contraseña incorrectos.");
      return;
    }
    navegar("/productos");
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--surface-page)",
        padding: 24,
      }}
    >
      <div style={{ width: "100%", maxWidth: 400, display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <LogoTienda
              alto={84}
              sinLogo={
                <div style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 44, color: "var(--text-primary)", lineHeight: 1 }}>
                  <NombreTienda acento="var(--gold-500)" />
                </div>
              }
            />
          </div>
          <div
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 10,
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
              marginTop: 8,
            }}
          >
            Panel de administración
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          style={{
            background: "var(--surface-card)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-card)",
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <span style={labelTxt}>Correo</span>
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="correo@ejemplo.com"
              autoComplete="email"
              required
              style={inputStyle}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <span style={labelTxt}>Contraseña</span>
            <input
              type="password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              style={inputStyle}
            />
          </label>

          {errorMsg && (
            <div
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                color: "var(--danger-500)",
                background: "var(--danger-100, #EFDED9)",
                padding: "9px 12px",
                borderRadius: "var(--radius-sm)",
              }}
            >
              {errorMsg}
            </div>
          )}

          <AdminButton type="submit" disabled={enviando} style={{ width: "100%", marginTop: 4 }}>
            {enviando ? "Ingresando…" : "Iniciar sesión"}
          </AdminButton>
        </form>
      </div>
    </div>
  );
}

const inputStyle = {
  padding: "11px 13px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-sm)",
  fontFamily: "var(--font-sans)",
  fontSize: 14,
  color: "var(--text-primary)",
  background: "var(--surface-card)",
  outline: "none",
} as const;

const labelTxt = {
  fontFamily: "var(--font-sans)",
  fontWeight: 500,
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
} as const;
