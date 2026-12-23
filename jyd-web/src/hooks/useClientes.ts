import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clienteService } from "../servicios/clienteService";
import type { ClienteFormulario } from "../dominio/modelos/cliente";

/** Hooks del módulo de Clientes. */

export function useClientes() {
  return useQuery({ queryKey: ["clientes"], queryFn: () => clienteService.listar() });
}

/** Compras y abonos del cliente. Siempre se vuelve a consultar al abrir el informe. */
export function useHistorialCliente(clienteId: string) {
  return useQuery({
    queryKey: ["historial-cliente", clienteId],
    queryFn: () => clienteService.historial(clienteId),
    staleTime: 0,
  });
}

/** Estado de cuenta del cliente: solo sus pedidos con saldo pendiente y los abonos a esos pedidos. */
export function useEstadoCuentaCliente(clienteId: string) {
  return useQuery({
    queryKey: ["historial-cliente", clienteId, "pendientes"],
    queryFn: () => clienteService.historial(clienteId, true),
    staleTime: 0,
  });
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
