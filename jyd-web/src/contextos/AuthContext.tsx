import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase/cliente";
import { usuarioService } from "../servicios/usuarioService";

/**
 * Contexto de autenticación.
 *
 * Qué: expone la sesión, el perfil (rol + nombre) y las acciones de iniciar/cerrar
 *      sesión. Carga el rol desde la tabla `perfiles` para controlar el acceso por rol.
 * Por qué: el RLS exige sesión para escribir, y la UI muestra/oculta secciones
 *          según el rol (administrador / vendedor / operador).
 */
interface ValorAuth {
  sesion: Session | null;
  usuario: User | null;
  rol: string | null;
  nombreCompleto: string | null;
  esAdmin: boolean;
  cargando: boolean;
  iniciarSesion: (correo: string, clave: string) => Promise<{ error: string | null }>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<ValorAuth | undefined>(undefined);

export function ProveedorAuth({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [rol, setRol] = useState<string | null>(null);
  const [nombreCompleto, setNombreCompleto] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    // Carga el perfil (rol + nombre) del usuario de la sesión.
    async function cargarPerfil(s: Session | null) {
      if (!s?.user) {
        if (activo) {
          setRol(null);
          setNombreCompleto(null);
        }
        return;
      }
      try {
        const p = await usuarioService.miPerfil(s.user.id);
        if (activo) {
          setRol(p.rol);
          setNombreCompleto(p.nombreCompleto);
        }
      } catch {
        if (activo) {
          setRol(null);
          setNombreCompleto(null);
        }
      }
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!activo) return;
      setSesion(data.session);
      await cargarPerfil(data.session);
      if (activo) setCargando(false);
    });

    const { data: suscripcion } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSesion(nuevaSesion);
      void cargarPerfil(nuevaSesion); // sin await dentro del callback (recomendación de Supabase)
    });

    return () => {
      activo = false;
      suscripcion.subscription.unsubscribe();
    };
  }, []);

  async function iniciarSesion(correo: string, clave: string): Promise<{ error: string | null }> {
    const { error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
    return { error: error ? error.message : null };
  }

  async function cerrarSesion(): Promise<void> {
    await supabase.auth.signOut();
  }

  return (
    <AuthContext.Provider
      value={{
        sesion,
        usuario: sesion?.user ?? null,
        rol,
        nombreCompleto,
        esAdmin: rol === "administrador",
        cargando,
        iniciarSesion,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): ValorAuth {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <ProveedorAuth>");
  return ctx;
}
