import { useRef, type CSSProperties, type ReactNode } from "react";
import { SectionHeader } from "../../../design-system/storefront/primitivos";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { useCarruselAutomatico } from "../../../hooks/useCarruselAutomatico";
import { FlechaRedonda } from "./FlechaRedonda";
import { encabezado, filaCarrusel, s, seccion } from "../InicioPage.styles";

/** Las tarjetas repetidas del bucle se pueden tocar, pero el teclado no pasa dos veces por ellas. */
function sacarDelTeclado(li: HTMLLIElement | null) {
  li?.querySelectorAll<HTMLElement>("a, button").forEach((e) => { e.tabIndex = -1; });
}

/**
 * Sección con tarjetas que avanzan solas en bucle. También se desliza con el dedo, con las
 * flechas (tablet y escritorio) o con el teclado. Con pocas tarjetas queda como fila fija.
 */
export function Carrusel({ id, titulo, tarjeta, tarjetas }: { id: string; titulo: string; tarjeta: CSSProperties; tarjetas: Array<{ clave: string; contenido: ReactNode }> }) {
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const fila = useRef<HTMLUListElement>(null);
  // La lista tiene que ser más ancha que la pantalla para que la vuelta no se note
  const bucle = tarjetas.length >= (esMovil ? 3 : 5);
  const { pausado, alternarPausa, moverPagina } = useCarruselAutomatico(fila, tarjetas.length, bucle);

  return (
    <section id={id} className="jyd-aparece" style={seccion(bp)}>
      <SectionHeader
        title={titulo}
        style={encabezado(bp)}
        action={bucle &&
          <div style={s.flechas}>
            <FlechaRedonda icono={pausado ? "play" : "pausa"} etiqueta={`${pausado ? "Reanudar" : "Pausar"} el movimiento de ${titulo}`} onClick={alternarPausa} />
            {!esMovil && <FlechaRedonda icono="anterior" etiqueta={`${titulo}: ver anteriores`} onClick={() => moverPagina(-1)} />}
            {!esMovil && <FlechaRedonda icono="siguiente" etiqueta={`${titulo}: ver más`} onClick={() => moverPagina(1)} />}
          </div>
        }
      />
      <ul ref={fila} className="jyd-fila" aria-label={titulo} style={filaCarrusel(bp)}>
        {tarjetas.map((t) => <li key={t.clave} style={tarjeta}>{t.contenido}</li>)}
        {bucle && tarjetas.map((t) => <li key={`copia-${t.clave}`} ref={sacarDelTeclado} aria-hidden="true" data-copia style={tarjeta}>{t.contenido}</li>)}
      </ul>
    </section>
  );
}

/** Espacio reservado mientras cargan los datos, para que la página no salte. */
export function CarruselCargando({ id, titulo, tarjeta }: { id: string; titulo: string; tarjeta: CSSProperties }) {
  const bp = useBreakpoint();
  return (
    <section id={id} style={seccion(bp)}>
      <SectionHeader title={titulo} style={encabezado(bp)} action={<div style={{ height: 46 }} />} />
      <ul className="jyd-fila" style={filaCarrusel(bp)}>
        {Array.from({ length: 5 }, (_, i) => <li key={i} aria-hidden="true" style={{ ...tarjeta, background: "var(--surface-inset)", borderRadius: "var(--radius-md)" }} />)}
      </ul>
    </section>
  );
}
