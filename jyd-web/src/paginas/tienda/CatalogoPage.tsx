import { useMemo, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, Eyebrow, Tag, ProductCard } from "../../design-system/storefront/primitivos";
import { useProductos, useCategorias } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import { useFavoritos } from "../../contextos/FavoritosContext";
import { PRESUPUESTOS, enPresupuesto } from "../../dominio/presupuestos";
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

const ORDENES = ["Destacados", "Precio ↑", "Precio ↓"] as const;

/**
 * Catálogo público con filtros. Productos desde Supabase (solo visibles).
 *
 * Categoría, presupuesto, stock, promociones y favoritos viven en la URL: así otras
 * páginas pueden enlazar un filtro y el botón "Atrás" lo respeta.
 */
export function CatalogoPage() {
  const navegar = useNavigate();
  const carrito = useCarrito();
  const bp = useBreakpoint();
  const { esFavorito } = useFavoritos();
  const [params, setParams] = useSearchParams();
  const cat = params.get("categoria") ?? "Todas";
  const presupuesto = PRESUPUESTOS.find((p) => p.id === params.get("presupuesto")) ?? null;
  const soloStock = params.get("stock") === "1";
  const soloPromos = params.get("promos") === "1";
  const soloFavoritos = params.get("favoritos") === "1";

  /** Cambia un filtro de la URL conservando los demás; null lo quita. */
  function filtrar(clave: string, valor: string | null) {
    const nuevos = new URLSearchParams(params);
    if (valor === null) nuevos.delete(clave);
    else nuevos.set(clave, valor);
    setParams(nuevos, { replace: true, preventScrollReset: true });
  }

  const { data: productos = [], isPending } = useProductos();
  const { data: categorias = [] } = useCategorias();

  const [marca, setMarca] = useState("Todas");
  const [query, setQuery] = useState("");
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
    if (soloFavoritos && !esFavorito(p.id)) return false;
    if (presupuesto && !enPresupuesto(p, presupuesto)) return false;
    return true;
  });
  if (orden === "Precio ↑") items = [...items].sort((a, b) => a.precio - b.precio);
  if (orden === "Precio ↓") items = [...items].sort((a, b) => b.precio - a.precio);
  if (orden === "Destacados") items = [...items].sort((a, b) => Number(b.destacado) - Number(a.destacado));
  // Con cualquier orden, los agotados van al final (el sort es estable y conserva lo anterior).
  items = [...items].sort((a, b) => Number(a.stock <= 0) - Number(b.stock <= 0));

  const hayFiltros = params.size > 0 || marca !== "Todas" || query !== "";
  function limpiar() {
    setParams({}, { replace: true, preventScrollReset: true });
    setMarca("Todas");
    setQuery("");
  }

  return (
    <div style={s.pagina}>
      <div style={s.encabezado}>
        <Eyebrow>Catálogo</Eyebrow>
        <h1 style={titulo(bp)}>{soloFavoritos ? "Tus favoritos" : cat !== "Todas" ? cat : "Toda la colección"}</h1>
      </div>

      <div style={grid(bp)}>
        {/* Filtros */}
        <aside style={filtros(bp)}>
          <div style={s.busqueda}>
            <Icon name="search" size={17} color="var(--text-muted)" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar productos" aria-label="Buscar productos" style={s.busquedaInput} />
          </div>

          <Grupo title="Categoría">
            <div style={s.listaCategorias}>
              {cats.map((c) => (
                <button key={c} type="button" className="jyd-plano" aria-pressed={cat === c} onClick={() => filtrar("categoria", c === "Todas" ? null : c)} style={categoriaFila(cat === c)}>
                  <span style={categoriaRadio(cat === c)}>{cat === c && <span style={s.radioPunto} />}</span>
                  <span style={categoriaTexto(cat === c)}>{c}</span>
                </button>
              ))}
            </div>
          </Grupo>

          <Grupo title="Marca">
            <select aria-label="Marca" value={marca} onChange={(e) => setMarca(e.target.value)} style={s.selectMarca}>
              {marcas.map((b) => <option key={b}>{b}</option>)}
            </select>
          </Grupo>

          <Grupo title="Precio">
            <div style={s.rangos}>
              {PRESUPUESTOS.map((p) => <Tag key={p.id} selected={presupuesto === p} onClick={() => filtrar("presupuesto", presupuesto === p ? null : p.id)}>{p.etiqueta}</Tag>)}
            </div>
          </Grupo>

          <Grupo title="Disponibilidad">
            <CheckRow label="Solo en stock" checked={soloStock} onClick={() => filtrar("stock", soloStock ? null : "1")} />
            <CheckRow label="Promociones y combos" checked={soloPromos} onClick={() => filtrar("promos", soloPromos ? null : "1")} />
            <CheckRow label="Mis favoritos" checked={soloFavoritos} onClick={() => filtrar("favoritos", soloFavoritos ? null : "1")} />
          </Grupo>
          {hayFiltros && <Button variant="secondary" onClick={limpiar}>Quitar filtros</Button>}
        </aside>

        {/* Grilla */}
        <div>
          <div style={s.barraOrden}>
            <span role="status" style={s.conteo}>{items.length} {items.length === 1 ? "producto" : "productos"}</span>
            <div style={s.ordenes}>
              {ORDENES.map((o) => <Tag key={o} selected={orden === o} onClick={() => setOrden(o)}>{o}</Tag>)}
            </div>
          </div>
          {isPending ? (
            <div style={s.vacio}>Cargando productos…</div>
          ) : items.length === 0 ? (
            <div style={s.vacio}>{soloFavoritos ? "Aún no tienes favoritos con estos filtros. Toca el corazón de un producto para guardarlo." : "No se encontraron productos."}</div>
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
    <button type="button" className="jyd-plano" aria-pressed={checked} onClick={onClick} style={s.checkFila}>
      <span style={checkCasilla(checked)}>{checked && <Icon name="check" size={11} stroke={2.4} />}</span>
      <span style={checkTexto(checked)}>{label}</span>
    </button>
  );
}
