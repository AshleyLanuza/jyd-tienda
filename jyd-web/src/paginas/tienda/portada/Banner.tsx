import { useRef, useState } from "react";
import { Button } from "../../../design-system/storefront/primitivos";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { LAMINAS } from "./contenido";
import { FlechaRedonda } from "./FlechaRedonda";
import { s, laminaTexto, laminaImagen, laminaTitulo, bannerControles } from "../InicioPage.styles";

/**
 * Banner con láminas. No avanza solo: cambia con las flechas o deslizando el dedo.
 * Todas las láminas ocupan la misma celda, así el alto no salta al cambiar.
 */
export function Banner() {
  const bp = useBreakpoint();
  const [actual, setActual] = useState(0);
  const inicioToque = useRef<number | null>(null);
  const total = LAMINAS.length;
  const mover = (paso: number) => setActual((i) => (i + paso + total) % total);

  return (
    <section
      className="jyd-sobre-oscuro"
      aria-roledescription="carrusel"
      aria-label="Destacados de la tienda"
      style={s.banner}
      onTouchStart={(e) => { inicioToque.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (inicioToque.current === null) return;
        const dx = e.changedTouches[0].clientX - inicioToque.current;
        if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1);
        inicioToque.current = null;
      }}
    >
      <div style={s.laminas}>
        {LAMINAS.map((l, i) => {
          const Titulo = i === 0 ? "h1" : "h2";
          return (
            <div key={l.titulo} role="group" aria-roledescription="lámina" aria-label={`${i + 1} de ${total}`} className="jyd-lamina" data-activa={i === actual} style={s.lamina}>
              <img
                src={l.imagen}
                alt={l.alt}
                width={900}
                height={1350}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                style={{ ...laminaImagen(bp), objectPosition: l.encuadre }}
              />
              <div style={s.laminaContenedor}>
                <div style={laminaTexto(bp)}>
                  <span style={s.laminaEtiqueta}>{l.etiqueta}</span>
                  <Titulo style={laminaTitulo(bp)}>{l.titulo}</Titulo>
                  <p style={s.laminaParrafo}>{l.texto}</p>
                  <Button variant="gold" size="lg" fullWidth={bp === "movil"} href={l.destino} style={s.laminaBoton}>{l.boton}</Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={bannerControles(bp)}>
        <FlechaRedonda icono="anterior" etiqueta="Lámina anterior" oscura onClick={() => mover(-1)} />
        <FlechaRedonda icono="siguiente" etiqueta="Lámina siguiente" oscura onClick={() => mover(1)} />
        <span aria-live="polite" style={s.bannerIndicador}>{actual + 1} de {total}</span>
      </div>
    </section>
  );
}
