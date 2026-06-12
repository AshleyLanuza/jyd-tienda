import { supabase } from "../lib/supabase/cliente";
import type { PerfilActual, Rol, Usuario } from "../dominio/modelos/acceso";

/**
 * Servicio de Usuarios y Roles.
 *
 * Nota: los usuarios (auth.users) se crean desde el panel de Supabase o por
 * invitación; aquí se administran su ROL y su estado (activo). El correo no es
 * accesible desde el cliente, así que se muestra el nombre del perfil (que el
 * trigger inicializa con el correo si no hay nombre).
 */

// La relación "rol:roles(...)" puede venir como objeto o arreglo según el inferidor.
type RolIncrustado = { id: string; nombre: string } | { id: string; nombre: string }[] | null;
function normalizarRol(rol: RolIncrustado): { id: string; nombre: string } | null {
  if (!rol) return null;
  return Array.isArray(rol) ? (rol[0] ?? null) : rol;
}

export const usuarioService = {
  /** Perfil (rol + nombre) del usuario autenticado, para la sesión. */
  async miPerfil(userId: string): Promise<PerfilActual> {
    const { data, error } = await supabase
      .from("perfiles")
      .select("nombre_completo, rol:roles ( nombre )")
      .eq("id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return { rol: null, nombreCompleto: null };
    const rol = normalizarRol(data.rol as RolIncrustado);
    return { rol: rol?.nombre ?? null, nombreCompleto: data.nombre_completo ?? null };
  },

  async listar(): Promise<Usuario[]> {
    const { data, error } = await supabase
      .from("perfiles")
      .select("id, nombre_completo, telefono, activo, rol:roles ( id, nombre )")
      .order("nombre_completo", { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<{
      id: string;
      nombre_completo: string | null;
      telefono: string | null;
      activo: boolean;
      rol: RolIncrustado;
    }>).map((f) => {
      const rol = normalizarRol(f.rol);
      return {
        id: f.id,
        nombreCompleto: f.nombre_completo,
        telefono: f.telefono,
        activo: f.activo,
        rolId: rol?.id ?? null,
        rolNombre: rol?.nombre ?? null,
      };
    });
  },

  async listarRoles(): Promise<Rol[]> {
    const { data, error } = await supabase.from("roles").select("id, nombre, descripcion").order("nombre");
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async cambiarRol(perfilId: string, rolId: string): Promise<void> {
    const { error } = await supabase.from("perfiles").update({ rol_id: rolId }).eq("id", perfilId);
    if (error) throw new Error(error.message);
  },

  async cambiarActivo(perfilId: string, activo: boolean): Promise<void> {
    const { error } = await supabase.from("perfiles").update({ activo }).eq("id", perfilId);
    if (error) throw new Error(error.message);
  },
};
