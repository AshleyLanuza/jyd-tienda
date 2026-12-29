import { useEffect, useRef, useState } from "react";

/** Confirma por un momento (1,8 s) que se añadió algo al carrito. */
export function useAvisoAgregado(): { agregado: boolean; avisar: () => void } {
  const [agregado, setAgregado] = useState(false);
  const temporizador = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(temporizador.current), []);
  function avisar() {
    window.clearTimeout(temporizador.current);
    setAgregado(true);
    temporizador.current = window.setTimeout(() => setAgregado(false), 1800);
  }
  return { agregado, avisar };
}
