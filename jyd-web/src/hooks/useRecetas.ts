import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { recetaService } from "../servicios/recetaService";
import type { RecetaFormulario } from "../dominio/modelos/receta";

/** Recetas; `data` es null mientras falte ejecutar el script SQL. */
export function useRecetas() {
  return useQuery({ queryKey: ["recetas"], queryFn: () => recetaService.listar() });
}

export function useGuardarReceta() {
  const qc = useQueryClient();
  return useMutation({
    /** Con `archivo` sube primero la foto y guarda su dirección. */
    mutationFn: async ({ receta, archivo }: { receta: RecetaFormulario; archivo: File | null }) =>
      recetaService.guardar(archivo ? { ...receta, imagenUrl: await recetaService.subirImagen(archivo) } : receta),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recetas"] }),
  });
}

export function useEliminarReceta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recetaService.eliminar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recetas"] }),
  });
}
