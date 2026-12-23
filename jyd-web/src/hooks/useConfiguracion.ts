import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { configuracionService } from "../servicios/configuracionService";
import type { ClaveConfiguracion } from "../dominio/modelos/configuracion";
import { reemplazarVariables } from "../utilidades/formato";

/** Tabla `configuracion` completa: se consulta una sola vez y la comparten todas las pantallas. */
export function useRegistrosConfiguracion() {
  return useQuery({ queryKey: ["configuracion"], queryFn: () => configuracionService.listar(), staleTime: 5 * 60_000 });
}

/** Recibe la clave y devuelve su valor ("" si no existe o aún está cargando). */
export function useValorConfiguracion(clave: ClaveConfiguracion): string {
  const { data } = useRegistrosConfiguracion();
  return data?.find((r) => r.key === clave)?.value ?? "";
}

/** Nombre y logo de la tienda. */
export function useTienda(): { nombre: string; logoUrl: string } {
  return { nombre: useValorConfiguracion("NombreTienda"), logoUrl: useValorConfiguracion("LogoTienda") };
}

/**
 * Mensaje configurado en `clave`, con @NombreTienda ya reemplazado. Las demás variables
 * se pasan al usarlo: `mensaje({ Producto: "Ron" })` reemplaza @Producto.
 */
export function useMensaje(clave: ClaveConfiguracion): (valores?: Record<string, string>) => string {
  const plantilla = useValorConfiguracion(clave);
  const { nombre } = useTienda();
  return (valores = {}) => reemplazarVariables(plantilla, { NombreTienda: nombre, ...valores });
}

/** Pone el nombre de la tienda en la pestaña del navegador y el logo como ícono. */
export function useIdentidadPagina(seccion?: string) {
  const { nombre, logoUrl } = useTienda();
  useEffect(() => {
    if (nombre) document.title = seccion ? `${nombre} — ${seccion}` : nombre;
  }, [nombre, seccion]);
  useEffect(() => {
    const icono = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!logoUrl || !icono) return;
    icono.removeAttribute("type"); // el ícono original es SVG; el logo puede ser PNG o JPG
    icono.href = logoUrl;
  }, [logoUrl]);
}

export function useGuardarConfiguracion() {
  const qc = useQueryClient();
  return useMutation({
    /** Con `archivo` (logo) se sube la imagen y se guarda su URL como valor. */
    mutationFn: async ({ key, value, archivo }: { key: string; value: string; archivo?: File | null }) =>
      configuracionService.guardar(key, archivo ? await configuracionService.subirLogo(archivo) : value),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["configuracion"] }),
  });
}
