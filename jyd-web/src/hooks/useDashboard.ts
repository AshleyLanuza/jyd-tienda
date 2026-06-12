import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "../servicios/dashboardService";

/** Hook del Resumen (dashboard). Recalcula al invalidar pedidos/cuentas/productos. */
export function useDashboard() {
  return useQuery({ queryKey: ["dashboard"], queryFn: () => dashboardService.cargar() });
}
