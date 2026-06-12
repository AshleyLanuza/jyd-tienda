import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../contextos/AuthContext";

/**
 * Guarda de rutas solo-administrador. Las secciones sensibles (Usuarios y, más
 * adelante, Configuración) quedan restringidas: si el rol no es administrador,
 * redirige a Productos. Refuerza en la UI lo que el RLS ya protege en la base.
 */
export function RutaAdmin() {
  const { esAdmin, cargando } = useAuth();
  if (cargando) return null;
  if (!esAdmin) return <Navigate to="/productos" replace />;
  return <Outlet />;
}
