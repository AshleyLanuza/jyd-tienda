/**
 * Modelos de dominio del módulo de Acceso (usuarios y roles).
 *
 * Qué: tipos para administrar el personal del panel y sus roles.
 * Por qué: el sistema es multi-usuario (administrador / vendedor / operador) y
 *          el acceso a cada sección depende del rol.
 */

export interface Rol {
  id: string;
  nombre: string;
  descripcion: string | null;
}

export interface Usuario {
  id: string;
  nombreCompleto: string | null;
  telefono: string | null;
  activo: boolean;
  rolId: string | null;
  rolNombre: string | null;
}

/** Perfil mínimo de la sesión actual (nombre + rol) para la UI. */
export interface PerfilActual {
  rol: string | null;
  nombreCompleto: string | null;
}
