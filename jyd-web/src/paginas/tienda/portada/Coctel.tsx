import { Link } from "react-router-dom";
import { Button } from "../../../design-system/storefront/primitivos";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { useAvisoAgregado } from "../../../hooks/useAvisoAgregado";
import { useRecetas } from "../../../hooks/useRecetas";
import { useCarrito } from "../../../contextos/CarritoContext";
import { formatearCRC } from "../../../utilidades/formato";
import { normalizar } from "../../../dominio/perfumes";
import type { Producto } from "../../../dominio/modelos/catalogo";
import { COCTEL } from "./contenido";
import { s, seccion, coctelGrid, coctelTexto, coctelImagen, coctelTitulo } from "../InicioPage.styles";

/**
 * Cóctel de la semana: la receta marcada en el panel (Recetas). Mientras no exista la
 * tabla en la base de datos se usa la de contenido.ts. No se muestra si no hay receta de
 * la semana o si ninguno de sus licores está disponible.
 */
export function Coctel({ publicados, cargando }: { publicados: Producto[]; cargando: boolean }) {
  const bp = useBreakpoint();
  const carrito = useCarrito();
  const { agregado, avisar } = useAvisoAgregado();
  const { data: recetas, isPending } = useRecetas();
  if (cargando || isPending) return <section aria-hidden="true" style={seccion(bp)}><div style={{ ...coctelGrid(bp), minHeight: 460 }} /></section>;

  const receta = recetas ? recetas.find((r) => r.esSemana) : COCTEL;
  if (!receta) return null;

  const ingredientes = receta.ingredientes.map((i) => ({
    ...i,
    // La receta de respaldo no conoce el id: ahí el producto se busca por nombre.
    producto: publicados.find((p) => (i.productoId ? p.id === i.productoId : !recetas && normalizar(p.nombre) === normalizar(i.nombre))),
  }));
  const licores = [...new Map(ingredientes.flatMap((i) => (i.producto ? [[i.producto.id, i.producto] as const] : []))).values()];
  const disponibles = licores.filter((p) => p.stock > 0);
  if (disponibles.length === 0) return null;
  const total = disponibles.reduce((suma, p) => suma + p.precio, 0);
  const imagen = receta.imagenUrl ?? (normalizar(receta.nombre) === normalizar(COCTEL.nombre) ? COCTEL.imagenUrl : null);
  const textoBoton = disponibles.length === 1 ? "Añadir la botella" : `Añadir las ${disponibles.length} botellas`;

  return (
    <section id="coctel" className="jyd-aparece" style={seccion(bp)}>
      <div style={imagen ? coctelGrid(bp) : { ...coctelGrid(bp), gridTemplateColumns: "1fr" }}>
        {imagen && <img src={imagen} alt={`Cóctel ${receta.nombre}`} width={1100} height={733} loading="lazy" style={coctelImagen(bp)} />}
        <div style={coctelTexto(bp)}>
          <h2 style={coctelTitulo(bp)}>Cóctel de la semana: {receta.nombre.charAt(0).toLowerCase() + receta.nombre.slice(1)}</h2>
          <ul style={s.coctelIngredientes}>
            {ingredientes.map((i, n) => (
              <li key={n} style={s.coctelIngrediente}>
                <span>
                  {i.cantidad && `${i.cantidad} · `}
                  {i.producto ? <Link to={`/producto/${i.producto.id}`} style={s.coctelEnlace}>{i.producto.nombre}</Link> : i.nombre}
                </span>
                {i.producto && <span style={s.coctelPresentacion}>{i.producto.stock > 0 ? formatearCRC(i.producto.precio) : "Agotado"}</span>}
              </li>
            ))}
          </ul>
          <p style={s.coctelReceta}>{receta.preparacion}</p>
          <div style={s.coctelCompra}>
            <Button size="lg" fullWidth={bp === "movil"} onClick={() => { disponibles.forEach((p) => carrito.agregar(p)); avisar(); }}>
              <span aria-live="polite">{agregado ? "Añadido al carrito" : textoBoton}</span>
            </Button>
            <span style={s.coctelPrecio}>
              {formatearCRC(total)}
              {disponibles.length === 1 && disponibles[0].presentacion && <span style={s.coctelPresentacion}> · {disponibles[0].presentacion}</span>}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
