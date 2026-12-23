import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reporteInventarioService } from "../servicios/reporteInventarioService";
import { reporteMensualService } from "../servicios/reporteMensualService";
import { visitaService } from "../servicios/visitaService";
import { gastoService } from "../servicios/gastoService";
import type { GastoFormulario } from "../dominio/modelos/gasto";
import { useAuth } from "../contextos/AuthContext";

/** Hooks del módulo de Reportes (inventario, mensual, gastos y visitas). */

export function useReporteInventario() {
  return useQuery({ queryKey: ["reporte-inventario"], queryFn: () => reporteInventarioService.cargar() });
}

/** mes: 0-11 */
export function useReporteMensual(anio: number, mes: number) {
  return useQuery({ queryKey: ["reporte-mensual", anio, mes], queryFn: () => reporteMensualService.cargar(anio, mes) });
}

/** Visitas de la tienda en [desde, hasta) — YYYY-MM-DD. */
export function useReporteVisitas(desde: string, hasta: string) {
  return useQuery({ queryKey: ["reporte-visitas", desde, hasta], queryFn: () => visitaService.reporte(desde, hasta) });
}

/** Gastos con fecha en [desde, hasta) — YYYY-MM-DD. */
export function useGastos(desde: string, hasta: string) {
  return useQuery({ queryKey: ["gastos", desde, hasta], queryFn: () => gastoService.listar(desde, hasta) });
}

function invalidarGastos(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["gastos"] });
  qc.invalidateQueries({ queryKey: ["reporte-mensual"] });
}

export function useGuardarGasto() {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  return useMutation({
    mutationFn: ({ form, id, archivo }: { form: GastoFormulario; id?: string | null; archivo?: File | null }) => {
      if (!usuario) throw new Error("Debes iniciar sesión.");
      return gastoService.guardar(form, usuario.id, id, archivo);
    },
    onSuccess: () => invalidarGastos(qc),
  });
}

export function useEliminarGasto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gastoService.eliminar(id),
    onSuccess: () => invalidarGastos(qc),
  });
}
