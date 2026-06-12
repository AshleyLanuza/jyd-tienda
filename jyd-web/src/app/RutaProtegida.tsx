import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../contextos/AuthContext";

/**
 * Guarda de rutas: exige sesión iniciada para acceder al panel.
 * Mientras se resuelve la sesión muestra un estado de carga; sin sesión redirige
 * al login. Esto cubre el requisito del RLS (escribir requiere autenticación).
 */
export function RutaProtegida() {
  const { sesion, cargando } = useAuth();

  if (cargando) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "var(--font-sans)",
          color: "var(--text-muted)",
          background: "var(--surface-page)",
        }}
      >
        Cargando…
      </div>
    );
  }

  if (!sesion) return <Navigate to="/login" replace />;
  return <Outlet />;
}
