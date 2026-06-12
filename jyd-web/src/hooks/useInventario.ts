import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { inventarioService } from "../servicios/inventarioService";
import type { MovimientoFormulario } from "../dominio/modelos/inventario";
import { useAuth } from "../contextos/AuthContext";

/** Hooks del módulo de Inventario. */

export function useMovimientos() {
  return useQuery({ queryKey: ["movimientos"], queryFn: () => inventarioService.listarMovimientos() });
}

export function useRegistrarMovimiento() {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  return useMutation({
    mutationFn: (form: MovimientoFormulario) => {
      if (!usuario) throw new Error("Debes iniciar sesión.");
      return inventarioService.registrar(form, usuario.id);
    },
    onSuccess: () => {
      // El movimiento cambia el stock: refrescamos movimientos y productos.
      qc.invalidateQueries({ queryKey: ["movimientos"] });
      qc.invalidateQueries({ queryKey: ["productos"] });
    },
  });
}
