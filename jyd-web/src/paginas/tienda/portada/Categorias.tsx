import { Link } from "react-router-dom";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import type { Categoria } from "../../../dominio/modelos/catalogo";
import { fotoCategoria, imagenProvisional } from "./contenido";
import { Carrusel, CarruselCargando } from "./Carrusel";
import { s, tarjetaCategoria } from "../InicioPage.styles";

const TITULO = "Explora por categoría";

/** Carrusel de categorías de licor; cada una abre el catálogo filtrado. */
export function Categorias({ categorias, conteo, cargando }: { categorias: Categoria[]; conteo: Map<string, number>; cargando: boolean }) {
  const bp = useBreakpoint();
  if (cargando) return <CarruselCargando id="categorias" titulo={TITULO} tarjeta={tarjetaCategoria(bp)} />;
  if (categorias.length === 0) return null;
  return (
    <Carrusel
      id="categorias"
      titulo={TITULO}
      tarjeta={tarjetaCategoria(bp)}
      tarjetas={categorias.map((c) => ({ clave: c.id, contenido: <TarjetaCategoria categoria={c} cantidad={conteo.get(c.nombre) ?? 0} /> }))}
    />
  );
}

function TarjetaCategoria({ categoria: c, cantidad }: { categoria: Categoria; cantidad: number }) {
  const foto = fotoCategoria(c.imagenUrl);
  const provisional = imagenProvisional(c.nombre);
  return (
    <Link to={`/catalogo?categoria=${encodeURIComponent(c.nombre)}`} className="jyd-tarjeta jyd-sobre-oscuro" style={s.categoriaEnlace}>
      {/* La imagen es decorativa: el nombre ya está escrito en la tarjeta. */}
      {foto ? (
        <img src={foto} alt="" width={600} height={800} loading="lazy" className="jyd-botella" style={s.categoriaFoto} />
      ) : (
        <>
          <img src={provisional.fondo} alt="" width={480} height={640} loading="lazy" style={s.categoriaCapa} />
          <img src={provisional.botella} alt="" width={600} height={800} loading="lazy" className="jyd-botella" style={s.categoriaCapa} />
        </>
      )}
      <span style={s.categoriaVelo} />
      <span style={s.categoriaTexto}>
        <span style={s.categoriaNombre}>{c.nombre}</span>
        <span style={s.categoriaCantidad}>{cantidad} {cantidad === 1 ? "producto" : "productos"}</span>
      </span>
    </Link>
  );
}
