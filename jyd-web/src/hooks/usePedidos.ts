import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { pedidoService } from "../servicios/pedidoService";
import type { EstadoPedido, PedidoNuevo } from "../dominio/modelos/pedido";
import { useAuth } from "../contextos/AuthContext";

/** Hooks del módulo de Pedidos. */

export function usePedidos() {
  return useQuery({ queryKey: ["pedidos"], queryFn: () => pedidoService.listar() });
}

export function usePedido(id: string | null) {
  return useQuery({
    queryKey: ["pedido", id],
    queryFn: () => pedidoService.obtener(id as string),
    enabled: !!id,
  });
}

export function useCrearPedido() {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  return useMutation({
    mutationFn: (nuevo: PedidoNuevo) => {
      if (!usuario) throw new Error("Debes iniciar sesión.");
      return pedidoService.crear(nuevo, usuario.id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["productos"] }); // las reservas afectan disponibilidad
      qc.invalidateQueries({ queryKey: ["clientes"] });
      qc.invalidateQueries({ queryKey: ["cuentas"] }); // se crea la cuenta por cobrar
    },
  });
}

export function useCambiarEstadoPedido() {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  return useMutation({
    mutationFn: ({ id, estado }: { id: string; estado: EstadoPedido }) => {
      if (!usuario) throw new Error("Debes iniciar sesión.");
      return pedidoService.cambiarEstado(id, estado, usuario.id);
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["pedido", vars.id] });
      qc.invalidateQueries({ queryKey: ["productos"] });
      qc.invalidateQueries({ queryKey: ["movimientos"] });
    },
  });
}
