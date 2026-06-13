import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Eyebrow, Tag, ProductCard } from "../../design-system/storefront/primitivos";
import { useProductos, useCategorias } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import {
  s,
  titulo,
  grid,
  filtros,
  productos as estiloProductos,
  categoriaFila,
  categoriaRadio,
  categoriaTexto,
  checkCasilla,
  checkTexto,
} from "./CatalogoPage.styles";

const RANGOS: Record<string, [number, number]> = {
  "< ₡15k": [0, 15000],
  "₡15k–30k": [15000, 30000],
  "₡30k–60k": [30000, 60000],
  "> ₡60k": [60000, Infinity],
};
const ORDENES = ["Destacados", "Precio ↑", "Precio ↓"] as const;

/** Catálogo público con filtros. Productos desde Supabase (solo visibles). */
export function CatalogoPage() {
  const navegar = useNavigate();
  const carrito = useCarrito();
  const bp = useBreakpoint();
  const [params] = useSearchParams();
  const categoriaUrl = params.get("categoria") ?? "Todas";

  const { data: productos = [] } = useProductos();
  const { data: categorias = [] } = useCategorias();

  const [cat, setCat] = useState(categoriaUrl);
  // Si el usuario ya esta en el catalogo y elige otra categoria desde el menu,
  // la URL cambia pero el componente no se remonta; sincronizamos el filtro con
  // el parametro para que "Ron", "Whisky", etc. carguen de una.
  useEffect(() => {
    setCat(categoriaUrl);
  }, [categoriaUrl]);
  const [marca, setMarca] = useState("Todas");
  const [query, setQuery] = useState("");
  const [rango, setRango] = useState<string | null>(null);
  const [soloStock, setSoloStock] = useState(false);
  const [soloPromos, setSoloPromos] = useState(false);
  const [orden, setOrden] = useState<(typeof ORDENES)[number]>("Destacados");

  const visibles = useMemo(() => productos.filter((p) => p.visible), [productos]);
  const marcas = useMemo(() => ["Todas", ...Array.from(new Set(visibles.map((p) => p.marcaNombre).filter(Boolean) as string[]))], [visibles]);
  const cats = ["Todas", ...categorias.filter((c) => c.activo).map((c) => c.nombre)];

  let items = visibles.filter((p) => {
    if (cat !== "Todas" && p.categoriaNombre !== cat) return false;
    if (marca !== "Todas" && p.marcaNombre !== marca) return false;
    if (!p.nombre.toLowerCase().includes(query.toLowerCase())) return false;
    if (soloStock && p.stock <= 0) return false;
    if (soloPromos && p.tipo !== "promo" && p.tipo !== "combo") return false;
    if (rango) {
      const [lo, hi] = RANGOS[rango];
      if (p.precio < lo || p.precio >= hi) return false;
    }
    return true;
  });
  if (orden === "Precio ↑") items = [...items].sort((a, b) => a.precio - b.precio);
  if (orden === "Precio ↓") items = [...items].sort((a, b) => b.precio - a.precio);
  if (orden === "Destacados") items = [...items].sort((a, b) => Number(b.destacado) - Number(a.destacado));

  return (
    <div style={s.pagina}>
      <div style={s.encabezado}>
        <Eyebrow>Catálogo</Eyebrow>
        <h1 style={titulo(bp)}>Toda la colección</h1>
      </div>

      <div style={grid(bp)}>
        {/* Filtros */}
        <aside style={filtros(bp)}>
          <div style={s.busqueda}>
            <Icon name="search" size={17} color="var(--text-muted)" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar productos" style={s.busquedaInput} />
          </div>

          <Grupo title="Categoría">
            <div style={s.listaCategorias}>
              {cats.map((c) => (
                <label key={c} onClick={() => setCat(c)} style={categoriaFila(cat === c)}>
                  <span style={categoriaRadio(cat === c)}>{cat === c && <span style={s.radioPunto} />}</span>
                  <span style={categoriaTexto(cat === c)}>{c}</span>
                </label>
              ))}
            </div>
          </Grupo>

          <Grupo title="Marca">
            <select value={marca} onChange={(e) => setMarca(e.target.value)} style={s.selectMarca}>
              {marcas.map((b) => <option key={b}>{b}</option>)}
            </select>
          </Grupo>

          <Grupo title="Precio">
            <div style={s.rangos}>
              {Object.keys(RANGOS).map((r) => <Tag key={r} selected={rango === r} onClick={() => setRango(rango === r ? null : r)}>{r}</Tag>)}
            </div>
          </Grupo>

          <Grupo title="Disponibilidad">
            <CheckRow label="Solo en stock" checked={soloStock} onClick={() => setSoloStock(!soloStock)} />
            <CheckRow label="Promociones y combos" checked={soloPromos} onClick={() => setSoloPromos(!soloPromos)} />
          </Grupo>
        </aside>

        {/* Grilla */}
        <div>
          <div style={s.barraOrden}>
            <span style={s.conteo}>{items.length} productos</span>
            <div style={s.ordenes}>
              {ORDENES.map((o) => <Tag key={o} selected={orden === o} onClick={() => setOrden(o)}>{o}</Tag>)}
            </div>
          </div>
          {items.length === 0 ? (
            <div style={s.vacio}>No se encontraron productos.</div>
          ) : (
            <div style={estiloProductos(bp)}>
              {items.map((p, i) => (
                <ProductCard key={p.id} producto={p} tone={i} onAbrir={() => navegar(`/producto/${p.id}`)} onAgregar={() => carrito.agregar(p)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Grupo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={s.grupo}>
      <div style={s.grupoTitulo}>{title}</div>
      {children}
    </div>
  );
}

function CheckRow({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return (
    <label onClick={onClick} style={s.checkFila}>
      <span style={checkCasilla(checked)}>{checked && <Icon name="check" size={11} stroke={2.4} />}</span>
      <span style={checkTexto(checked)}>{label}</span>
    </label>
  );
}
