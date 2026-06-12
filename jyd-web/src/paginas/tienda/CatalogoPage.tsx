import { useMemo, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Eyebrow, Tag, ProductCard } from "../../design-system/storefront/primitivos";
import { useProductos, useCategorias } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";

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
  const [params] = useSearchParams();
  const categoriaUrl = params.get("categoria") ?? "Todas";

  const { data: productos = [] } = useProductos();
  const { data: categorias = [] } = useCategorias();

  const [cat, setCat] = useState(categoriaUrl);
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
    <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "48px var(--gutter) var(--section-y)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 36 }}>
        <Eyebrow>Catálogo</Eyebrow>
        <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 42, letterSpacing: "-0.01em", color: "var(--text-primary)", margin: 0 }}>Toda la colección</h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "248px 1fr", gap: 40, alignItems: "start" }}>
        {/* Filtros */}
        <aside style={{ display: "flex", flexDirection: "column", gap: 26, position: "sticky", top: 96 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: "var(--surface-card)", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)" }}>
            <Icon name="search" size={17} color="var(--text-muted)" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar productos" style={{ flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }} />
          </div>

          <Grupo title="Categoría">
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {cats.map((c) => (
                <label key={c} onClick={() => setCat(c)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 8px", borderRadius: "var(--radius-sm)", cursor: "pointer", background: cat === c ? "var(--surface-inset)" : "transparent" }}>
                  <span style={{ width: 14, height: 14, borderRadius: 999, border: `1.5px solid ${cat === c ? "var(--coffee-600)" : "var(--border-strong)"}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{cat === c && <span style={{ width: 7, height: 7, borderRadius: 999, background: "var(--coffee-600)" }} />}</span>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: cat === c ? "var(--text-primary)" : "var(--text-secondary)" }}>{c}</span>
                </label>
              ))}
            </div>
          </Grupo>

          <Grupo title="Marca">
            <select value={marca} onChange={(e) => setMarca(e.target.value)} style={{ padding: "11px 12px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)", background: "var(--surface-card)", outline: "none", cursor: "pointer" }}>
              {marcas.map((b) => <option key={b}>{b}</option>)}
            </select>
          </Grupo>

          <Grupo title="Precio">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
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
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22, paddingBottom: 16, borderBottom: "1px solid var(--border-subtle)" }}>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>{items.length} productos</span>
            <div style={{ display: "flex", gap: 8 }}>
              {ORDENES.map((s) => <Tag key={s} selected={orden === s} onClick={() => setOrden(s)}>{s}</Tag>)}
            </div>
          </div>
          {items.length === 0 ? (
            <div style={{ padding: "80px 0", textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-sans)" }}>No se encontraron productos.</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22 }}>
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
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--text-muted)" }}>{title}</div>
      {children}
    </div>
  );
}

function CheckRow({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return (
    <label onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, padding: "5px 0", cursor: "pointer" }}>
      <span style={{ width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${checked ? "var(--coffee-600)" : "var(--border-strong)"}`, background: checked ? "var(--coffee-600)" : "transparent", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--cream-100)" }}>{checked && <Icon name="check" size={11} stroke={2.4} />}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: checked ? "var(--text-primary)" : "var(--text-secondary)" }}>{label}</span>
    </label>
  );
}
