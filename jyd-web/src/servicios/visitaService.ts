import { supabase } from "../lib/supabase/cliente";
import type { ReporteVisitas } from "../dominio/modelos/reporte";
import { detectarDispositivo, detectarOrigen } from "../utilidades/dispositivo";

export type PaginaTienda = "inicio" | "catalogo" | "producto" | "carrito" | "confirmacion";

const CLAVE = "jyd-visitante";
let enMemoria: string | null = null;

const CLAVE_ORIGEN = "jyd-origen";
// Se lee al cargar la app: al navegar dentro de la tienda la dirección cambia y se perdería.
const origenAlCargar = detectarOrigen(location.href, document.referrer, navigator.userAgent);

/** El origen con que se abrió la pestaña; se conserva aunque se recargue la página. */
function origenVisita(): string {
  try {
    const guardado = sessionStorage.getItem(CLAVE_ORIGEN);
    if (guardado) return guardado;
    sessionStorage.setItem(CLAVE_ORIGEN, origenAlCargar);
  } catch {
    // almacenamiento bloqueado: se usa el de esta carga
  }
  return origenAlCargar;
}

/** UUID v4. No usa crypto.randomUUID porque no existe en páginas sin HTTPS ni navegadores viejos. */
function nuevoCodigo(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Código al azar que identifica al navegador (no a la persona). */
function codigoVisitante(): string {
  if (enMemoria) return enMemoria;
  try {
    enMemoria = localStorage.getItem(CLAVE);
    if (!enMemoria) {
      enMemoria = nuevoCodigo();
      localStorage.setItem(CLAVE, enMemoria);
    }
  } catch {
    enMemoria ??= nuevoCodigo(); // almacenamiento bloqueado: dura lo que dure la pestaña
  }
  return enMemoria;
}

/** Servicio de visitas de la tienda. Las reglas de qué se cuenta están en `registrar_visita` (BD). */
export const visitaService = {
  /** Nunca lanza: si falla el conteo, la tienda sigue funcionando igual. */
  async registrar(pagina: PaginaTienda, productoId: string | null): Promise<void> {
    if (import.meta.env.DEV) return; // las pruebas en desarrollo no ensucian el reporte
    if (navigator.webdriver || /bot|crawl|spider/i.test(navigator.userAgent)) return;
    try {
      const { dispositivo, sistema, navegador } = detectarDispositivo(navigator.userAgent, navigator.maxTouchPoints);
      await supabase.rpc("registrar_visita", {
        p_visitante: codigoVisitante(),
        p_pagina: pagina,
        p_producto_id: productoId,
        p_dispositivo: dispositivo,
        p_sistema: sistema,
        p_navegador: navegador,
        p_origen: origenVisita(),
      });
    } catch {
      // sin conexión: esa visita no se cuenta
    }
  },

  /** Periodo [desde, hasta) — YYYY-MM-DD. */
  async reporte(desde: string, hasta: string): Promise<ReporteVisitas> {
    const { data, error } = await supabase.rpc("reporte_visitas", { p_desde: desde, p_hasta: hasta });
    if (error) throw new Error(error.message);
    // Sin el script 20261223060000 la BD aún no devuelve estos grupos.
    return { dispositivos: [], sistemas: [], navegadores: [], origenes: [], ...data } as ReporteVisitas;
  },
};
