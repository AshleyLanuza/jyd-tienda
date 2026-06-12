import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clienteService } from "../servicios/clienteService";
import type { ClienteFormulario } from "../dominio/modelos/cliente";

/** Hooks del módulo de Clientes. */

export function useClientes() {
  return useQuery({ queryKey: ["clientes"], queryFn: () => clienteService.listar() });
}

export function useGuardarCliente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: ClienteFormulario) => clienteService.guardar(form),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clientes"] }),
  });
}

export function useEliminarCliente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => clienteService.eliminar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clientes"] }),
  });
}
