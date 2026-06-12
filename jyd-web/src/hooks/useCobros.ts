import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cobroService } from "../servicios/cobroService";
import type { PagoFormulario } from "../dominio/modelos/cobro";
import { useAuth } from "../contextos/AuthContext";

/** Hooks del módulo de Cuentas por Cobrar y Pagos. */

export function useCuentasPorCobrar() {
  return useQuery({ queryKey: ["cuentas"], queryFn: () => cobroService.listarCuentas() });
}

export function useCuentaPorPedido(pedidoId: string | null) {
  return useQuery({
    queryKey: ["cuenta-pedido", pedidoId],
    queryFn: () => cobroService.obtenerPorPedido(pedidoId as string),
    enabled: !!pedidoId,
  });
}

export function useCuenta(id: string | null) {
  return useQuery({
    queryKey: ["cuenta", id],
    queryFn: () => cobroService.obtener(id as string),
    enabled: !!id,
  });
}

export function usePagos(cuentaId: string | null) {
  return useQuery({
    queryKey: ["pagos", cuentaId],
    queryFn: () => cobroService.listarPagos(cuentaId as string),
    enabled: !!cuentaId,
  });
}

export function useCrearCuenta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pedidoId, fechaVencimiento }: { pedidoId: string; fechaVencimiento: string | null }) =>
      cobroService.crearParaPedido(pedidoId, fechaVencimiento),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["cuentas"] });
      qc.invalidateQueries({ queryKey: ["cuenta-pedido", vars.pedidoId] });
    },
  });
}

export function useRegistrarPago() {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  return useMutation({
    mutationFn: ({ cuentaId, form, archivo }: { cuentaId: string; form: PagoFormulario; archivo?: File | null }) => {
      if (!usuario) throw new Error("Debes iniciar sesión.");
      return cobroService.registrarPago(cuentaId, form, usuario.id, archivo);
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["cuentas"] });
      qc.invalidateQueries({ queryKey: ["pagos", vars.cuentaId] });
      qc.invalidateQueries({ queryKey: ["cuenta-pedido"] });
      qc.invalidateQueries({ queryKey: ["cuenta", vars.cuentaId] });
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["pedido"] });
    },
  });
}
