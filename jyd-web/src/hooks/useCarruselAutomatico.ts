import { useEffect, useRef, useState, type RefObject } from "react";

const CADA_MS = 3500;
/** Tras tocar, deslizar o usar las flechas espera esto antes de volver a avanzar solo. */
const ESPERA_TRAS_USO_MS = 7000;

const sinMovimiento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Carrusel que avanza solo, una tarjeta a la vez, sobre el desplazamiento nativo.
 *
 * Con `bucle` la lista está repetida dos veces: al pasar a la copia se resta el largo de
 * una vuelta (no se nota, porque se ve lo mismo) y así nunca llega a un final.
 * Se detiene con el mouse encima, con el foco del teclado dentro, tras tocarlo, fuera de
 * la pantalla, con el botón de pausa y si el sistema pide menos movimiento.
 */
export function useCarruselAutomatico(fila: RefObject<HTMLUListElement | null>, cantidad: number, bucle: boolean) {
  const [pausado, setPausado] = useState(sinMovimiento);
  const esperarHasta = useRef(0);

  function mover(tarjetas: number) {
    const el = fila.current;
    if (!el || el.children.length < 2) return;
    const [a, b] = el.children as unknown as HTMLElement[];
    const paso = b.offsetLeft - a.offsetLeft;
    const vuelta = paso * cantidad;
    if (bucle) {
      if (el.scrollLeft >= vuelta - 1) el.scrollBy({ left: -vuelta, behavior: "instant" });
      if (tarjetas < 0 && el.scrollLeft < -tarjetas * paso) el.scrollBy({ left: vuelta, behavior: "instant" });
    }
    const destino = (Math.round(el.scrollLeft / paso) + tarjetas) * paso;
    el.scrollTo({ left: destino, behavior: sinMovimiento() ? "auto" : "smooth" });
  }

  // El intervalo usa siempre la última versión de `mover` sin reiniciarse en cada render
  const avanzar = useRef(mover);
  useEffect(() => {
    avanzar.current = mover;
  });

  useEffect(() => {
    const el = fila.current;
    if (!el || !bucle || pausado) return;
    let visible = false;
    const observador = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.4 });
    observador.observe(el);
    const usar = () => { esperarHasta.current = Date.now() + ESPERA_TRAS_USO_MS; };
    const eventos = ["pointerdown", "touchmove", "wheel"] as const;
    eventos.forEach((n) => el.addEventListener(n, usar, { passive: true }));
    const reloj = window.setInterval(() => {
      const enUso = el.matches(":hover") && window.matchMedia("(hover: hover)").matches;
      if (visible && !document.hidden && !enUso && !el.querySelector(":focus-visible") && Date.now() >= esperarHasta.current) avanzar.current(1);
    }, CADA_MS);
    return () => {
      window.clearInterval(reloj);
      observador.disconnect();
      eventos.forEach((n) => el.removeEventListener(n, usar));
    };
  }, [fila, bucle, pausado]);

  return {
    pausado,
    alternarPausa: () => setPausado((p) => !p),
    /** Flechas: avanza las tarjetas que caben, menos una para no perder el hilo. */
    moverPagina(sentido: 1 | -1) {
      const el = fila.current;
      if (!el?.firstElementChild) return;
      esperarHasta.current = Date.now() + ESPERA_TRAS_USO_MS;
      mover(sentido * Math.max(1, Math.floor(el.clientWidth / el.firstElementChild.clientWidth) - 1));
    },
  };
}
