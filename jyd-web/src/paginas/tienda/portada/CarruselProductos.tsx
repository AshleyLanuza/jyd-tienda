import { useNavigate } from "react-router-dom";
import { ProductCard } from "../../../design-system/storefront/primitivos";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { useCarrito } from "../../../contextos/CarritoContext";
import type { Producto } from "../../../dominio/modelos/catalogo";
import { Carrusel, CarruselCargando } from "./Carrusel";
import { tarjetaProducto } from "../InicioPage.styles";

/** Carrusel de productos con su botón de compra. */
export function CarruselProductos({ id, titulo, productos, cargando }: { id: string; titulo: string; productos: Producto[]; cargando: boolean }) {
  const bp = useBreakpoint();
  const navegar = useNavigate();
  const carrito = useCarrito();
  if (cargando) return <CarruselCargando id={id} titulo={titulo} tarjeta={{ ...tarjetaProducto(bp), minHeight: 460 }} />;
  if (productos.length === 0) return null;
  return (
    <Carrusel
      id={id}
      titulo={titulo}
      tarjeta={tarjetaProducto(bp)}
      tarjetas={productos.map((p, i) => ({
        clave: p.id,
        contenido: <ProductCard producto={p} tone={i} onAbrir={() => navegar(`/producto/${p.id}`)} onAgregar={() => carrito.agregar(p)} />,
      }))}
    />
  );
}
