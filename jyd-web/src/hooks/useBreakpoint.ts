import { useEffect, useState } from "react";

/**
 * Detección de tamaño de pantalla para layouts responsive.
 *
 * Por qué por JS: el storefront usa estilos inline (objetos CSSProperties), que no
 * admiten media queries. Este hook expone el breakpoint actual para que las
 * funciones de estilo elijan la grilla/medidas correctas según el ancho.
 *
 * Límites: movil < 640px · tablet 640–1023px · escritorio >= 1024px.
 */

export type Breakpoint = "movil" | "tablet" | "escritorio";

function calcular(ancho: number): Breakpoint {
  if (ancho < 640) return "movil";
  if (ancho < 1024) return "tablet";
  return "escritorio";
}

/** Breakpoint actual; se actualiza al redimensionar la ventana. */
export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>(() =>
    typeof window === "undefined" ? "escritorio" : calcular(window.innerWidth),
  );
  useEffect(() => {
    const alRedimensionar = () => setBp(calcular(window.innerWidth));
    window.addEventListener("resize", alRedimensionar);
    alRedimensionar(); // sincroniza por si el ancho cambió antes de montar
    return () => window.removeEventListener("resize", alRedimensionar);
  }, []);
  return bp;
}

/** Atajo: ¿estamos en móvil (< 640px)? */
export function useEsMovil(): boolean {
  return useBreakpoint() === "movil";
}
