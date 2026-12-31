import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { pedidoService } from "../servicios/pedidoService";
import type { EstadoPedido, PedidoEdicion, PedidoNuevo } from "../dominio/modelos/pedido";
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
      qc.invalidateQueries({ queryKey: ["reporte-mensual"] });
    },
  });
}

/** Consultas que dependen de un pedido: su cobro, el stock y los reportes. */
const CLAVES_AFECTADAS = [
  "pedidos",
  "pedido",
  "cuentas",
  "historial-cliente",
  "cuenta-pedido",
  "pagos",
  "productos",
  "movimientos",
  "dashboard",
  "reporte-mensual",
  "reporte-inventario",
];

function invalidarPedido(qc: ReturnType<typeof useQueryClient>) {
  return Promise.all(CLAVES_AFECTADAS.map((clave) => qc.invalidateQueries({ queryKey: [clave] })));
}

export function useEditarPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (edicion: PedidoEdicion) => pedidoService.editar(edicion),
    // Se espera la recarga para que el detalle no muestre datos viejos al volver.
    onSuccess: () => invalidarPedido(qc),
  });
}

export function useCambiarActivoPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) => pedidoService.cambiarActivo(id, activo),
    onSuccess: () => invalidarPedido(qc),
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
    onSuccess: () => void invalidarPedido(qc),
  });
}
