import { useMemo } from "react";
import { WhatsAppBand } from "../../design-system/storefront/Chrome";
import { useCategorias, useProductos } from "../../hooks/useCatalogo";
import type { Producto } from "../../dominio/modelos/catalogo";
import { Banner } from "./portada/Banner";
import { Categorias } from "./portada/Categorias";
import { CarruselProductos } from "./portada/CarruselProductos";
import { Regalos } from "./portada/Regalos";
import { Coctel } from "./portada/Coctel";
import { CintaMarcas } from "./portada/CintaMarcas";
import { esPerfume } from "../../dominio/perfumes";

const MAXIMO_SELECCION = 8;

/**
 * Selección de la casa: primero los destacados del panel; si faltan, se completa
 * tomando un producto de cada categoría por vuelta, para que haya variedad.
 */
function elegirSeleccion(disponibles: Producto[]): Producto[] {
  const elegidos = disponibles.filter((p) => p.destacado);
  const porCategoria = new Map<string, Producto[]>();
  for (const p of disponibles.filter((x) => !x.destacado)) {
    const clave = p.categoriaNombre ?? "";
    porCategoria.set(clave, [...(porCategoria.get(clave) ?? []), p]);
  }
  const grupos = [...porCategoria.values()];
  for (let vuelta = 0; grupos.some((g) => g.length > vuelta); vuelta++) {
    for (const g of grupos) if (g[vuelta]) elegidos.push(g[vuelta]);
  }
  return elegidos.slice(0, MAXIMO_SELECCION);
}

/**
 * Portada de la tienda ("/"). Todo lo que muestra (cantidades, precios, marcas) sale de
 * Supabase; los textos e imágenes editables están en portada/contenido.ts.
 */
export function InicioPage() {
  const { data: productos = [], isPending: cargandoProductos } = useProductos();
  const { data: categorias = [], isPending: cargandoCategorias } = useCategorias();

  const { publicados, perfumes, disponibles, seleccion, conteo, marcas } = useMemo(() => {
    const publicados = productos.filter((p) => p.visible && !esPerfume(p.categoriaNombre));
    // Los perfumes salen siempre, en su propia franja: sin stock se venden por encargo.
    const perfumes = productos.filter((p) => p.visible && esPerfume(p.categoriaNombre)).sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
    const disponibles = publicados.filter((p) => p.stock > 0);
    // Mismo criterio que el catálogo (productos publicados), para que las cantidades coincidan.
    const conteo = new Map<string, number>();
    for (const p of publicados) if (p.categoriaNombre) conteo.set(p.categoriaNombre, (conteo.get(p.categoriaNombre) ?? 0) + 1);
    const marcas = [...new Set(disponibles.map((p) => p.marcaNombre).filter((m): m is string => !!m))];
    return { publicados, perfumes, disponibles, seleccion: elegirSeleccion(disponibles), conteo, marcas };
  }, [productos]);

  const deLicor = categorias.filter((c) => c.activo && conteo.has(c.nombre));

  return (
    <main>
      <Banner />
      <Categorias categorias={deLicor} conteo={conteo} cargando={cargandoProductos || cargandoCategorias} />
      <CarruselProductos id="seleccion" titulo="Selección de la casa" productos={seleccion} cargando={cargandoProductos} />
      <Regalos disponibles={disponibles} cargando={cargandoProductos} />
      <CarruselProductos id="perfumes" titulo="Perfumes" productos={perfumes} cargando={false} />
      <Coctel publicados={publicados} cargando={cargandoProductos} />
      <CintaMarcas marcas={marcas} />
      <WhatsAppBand />
    </main>
  );
}
