import { useQuery } from "@tanstack/react-query";
import { configuracionService } from "../servicios/configuracionService";

/** Configuración de la empresa (número de WhatsApp, etc.). */
export function useConfiguracion() {
  return useQuery({ queryKey: ["configuracion"], queryFn: () => configuracionService.obtener(), staleTime: 5 * 60_000 });
}
