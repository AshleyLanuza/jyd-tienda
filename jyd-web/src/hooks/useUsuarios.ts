import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usuarioService } from "../servicios/usuarioService";

/** Hooks del módulo de Acceso (usuarios y roles). */

export function useUsuarios() {
  return useQuery({ queryKey: ["usuarios"], queryFn: () => usuarioService.listar() });
}

export function useRoles() {
  return useQuery({ queryKey: ["roles"], queryFn: () => usuarioService.listarRoles() });
}

export function useCambiarRol() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ perfilId, rolId }: { perfilId: string; rolId: string }) => usuarioService.cambiarRol(perfilId, rolId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usuarios"] }),
  });
}

export function useCambiarActivoUsuario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ perfilId, activo }: { perfilId: string; activo: boolean }) =>
      usuarioService.cambiarActivo(perfilId, activo),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usuarios"] }),
  });
}
