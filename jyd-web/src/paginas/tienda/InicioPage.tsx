import { useNavigate } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, Eyebrow, SectionHeader, ProductCard, CategoryCard } from "../../design-system/storefront/primitivos";
import { TrustBar, WhatsAppBand } from "../../design-system/storefront/Chrome";
import { useProductos, useCategoriasDisponibles, useConteoProductosPorCategoria } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import type { Producto } from "../../dominio/modelos/catalogo";

/**
 * Página de inicio de la tienda (storefront). Es la primera que carga en "/".
 * Diseño portado 1:1 del UI kit; categorías y destacados vienen de Supabase.
 */
export function InicioPage() {
  const navegar = useNavigate();
  const carrito = useCarrito();
  const { data: productos = [] } = useProductos();
  const categoriasDisp = useCategoriasDisponibles();
  const { data: conteo = {} } = useConteoProductosPorCategoria();

  const disponibles = productos.filter((p) => p.visible && p.stock > 0);
  const destacados = disponibles.filter((p) => p.destacado);
  // Si no hay destacados, mostramos los disponibles para no dejar la sección vacía.
  const seleccion = (destacados.length > 0 ? destacados : disponibles).slice(0, 8);
  // Solo categorías con productos disponibles.
  const categoriasActivas = categoriasDisp.slice(0, 8);

  const irCatalogo = (categoria?: string) => navegar(categoria ? `/catalogo?categoria=${encodeURIComponent(categoria)}` : "/catalogo");

  return (
    <div>
      <Hero onComprar={() => irCatalogo()} />

      {/* Categorías */}
      {categoriasActivas.length > 0 && (
        <section style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "var(--section-y) var(--gutter) 0" }}>
          <SectionHeader eyebrow="Categorías" title="Explora por categoría" align="center" style={{ marginBottom: 44 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20 }}>
            {categoriasActivas.map((c, i) => (
              <CategoryCard key={c.id} label={c.nombre} count={conteo[c.id] ?? 0} tone={i} imagenUrl={c.imagenUrl} onClick={() => irCatalogo(c.nombre)} />
            ))}
          </div>
        </section>
      )}

      {/* Selección de la casa */}
      {seleccion.length > 0 && (
        <section style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "var(--section-y) var(--gutter) 0" }}>
          <SectionHeader
            eyebrow="Lo más vendido"
            title="Selección de la casa"
            action={<Button variant="ghost" iconRight={<Icon name="chevR" size={16} />} onClick={() => irCatalogo()}>Ver todo</Button>}
            style={{ marginBottom: 40 }}
          />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24 }}>
            {seleccion.map((p: Producto, i) => (
              <ProductCard key={p.id} producto={p} tone={i} onAbrir={() => navegar(`/producto/${p.id}`)} onAgregar={() => carrito.agregar(p)} />
            ))}
          </div>
        </section>
      )}

      <PromoSection onVer={() => irCatalogo()} />

      <div style={{ marginTop: "var(--section-y)" }}>
        <TrustBar />
      </div>

      <Testimonials />

      <div style={{ marginTop: "var(--section-y)" }}>
        <WhatsAppBand />
      </div>
    </div>
  );
}

/* ---- Hero ---- */
function Hero({ onComprar }: { onComprar: () => void }) {
  return (
    <section style={{ background: "var(--surface-page)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "0 var(--gutter)", display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 48, alignItems: "center", minHeight: 560 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 26, padding: "64px 0" }}>
          <Eyebrow>Licorería boutique · Costa Rica</Eyebrow>
          <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 64, lineHeight: 1.04, letterSpacing: "-0.02em", color: "var(--text-primary)", margin: 0 }}>
            Descubre experiencias que <span style={{ fontStyle: "italic", color: "var(--coffee-600)" }}>merecen</span> ser celebradas.
          </h1>
          <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 19, lineHeight: 1.6, color: "var(--text-secondary)", maxWidth: 460, margin: 0 }}>
            Whiskies, vinos, destilados premium y accesorios para tus mejores momentos.
          </p>
          <div style={{ display: "flex", gap: 14, marginTop: 6 }}>
            <Button variant="primary" size="lg" onClick={onComprar} iconRight={<Icon name="arrowR" size={17} />}>Comprar ahora</Button>
            <Button variant="secondary" size="lg" onClick={onComprar}>Ver promociones</Button>
          </div>
          <div style={{ display: "flex", gap: 30, marginTop: 14 }}>
            {([["+1.200", "Etiquetas curadas"], ["24–48 h", "Entrega segura"], ["4.9★", "Valoración"]] as const).map(([n, l]) => (
              <div key={l}>
                <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 24, color: "var(--text-primary)" }}>{n}</div>
                <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.04em", color: "var(--text-muted)" }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ position: "relative", height: 480, borderRadius: "var(--radius-lg)", overflow: "hidden", background: "linear-gradient(150deg,#3A2C1E,#241811)", boxShadow: "var(--shadow-pop)" }}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 90, height: 280 + (i === 1 ? 40 : 0), alignSelf: i === 1 ? "center" : "flex-end", marginBottom: i === 1 ? 0 : 40 }}>
                <div style={{ width: "100%", height: "100%", borderRadius: "10px 10px 16px 16px", background: i === 1 ? "linear-gradient(180deg,#6E5A43,#3D2E1F)" : "linear-gradient(180deg,#4A4036,#241D14)", boxShadow: "0 30px 60px rgba(0,0,0,0.45)", display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 26, height: 44, background: "rgba(0,0,0,0.4)", borderRadius: "3px 3px 0 0", marginTop: -22 }} />
                  <div style={{ marginTop: "55%", width: "72%", height: "28%", background: "var(--cream-100)", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)" }}>
                    <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 16, color: "var(--coffee-700)" }}>JyD</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 22, bottom: 20, color: "var(--beige-400)", fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase" }}>Colección de la casa</div>
        </div>
      </div>
    </section>
  );
}

/* ---- Promociones (visual) ---- */
function PromoSection({ onVer }: { onVer: () => void }) {
  const cards = [
    { eyebrow: "Promoción semanal", title: "2×1 en vinos seleccionados", sub: "Reserva Malbec, Cabernet y más", tone: "linear-gradient(150deg,#4A3826,#261C13)", dark: true },
    { eyebrow: "Combo especial", title: "Kit Cóctel Margarita", sub: "Tequila + Triple Sec + accesorios", tone: "linear-gradient(150deg,#E8DED1,#D2BE9F)", dark: false },
    { eyebrow: "Temporada", title: "Sets de regalo premium", sub: "Presentaciones de lujo listas para obsequiar", tone: "linear-gradient(150deg,#EFE8DD,#DDCDB4)", dark: false },
  ];
  return (
    <section style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "var(--section-y) var(--gutter) 0" }}>
      <SectionHeader eyebrow="Promociones" title="Ofertas de la semana" style={{ marginBottom: 40 }} />
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", gap: 20 }}>
        {cards.map((c, i) => (
          <div key={i} onClick={onVer} style={{ position: "relative", minHeight: 320, borderRadius: "var(--radius-md)", overflow: "hidden", padding: 30, background: c.tone, cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "flex-end", boxShadow: "var(--shadow-card)" }}>
            <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 12 }}>
              <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: c.dark ? "var(--gold-400)" : "var(--coffee-600)" }}>{c.eyebrow}</span>
              <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 27, lineHeight: 1.14, margin: 0, color: c.dark ? "var(--cream-100)" : "var(--ink-900)" }}>{c.title}</h3>
              <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 14, margin: 0, color: c.dark ? "var(--beige-400)" : "var(--ink-700)" }}>{c.sub}</p>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: c.dark ? "var(--cream-100)" : "var(--ink-900)", display: "inline-flex", alignItems: "center", gap: 6, marginTop: 4 }}>Ver oferta <Icon name="arrowR" size={14} /></span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---- Testimonios (visual) ---- */
function Testimonials() {
  const t = [
    { q: "La curaduría es impecable. Encontré un whisky que no conseguía en ningún lado y llegó perfectamente embalado.", n: "María F.", c: "San José" },
    { q: "Atención de primera por WhatsApp. Me armaron un combo para un aniversario y quedó espectacular.", n: "Andrés R.", c: "Heredia" },
    { q: "Precios justos y entrega puntual. Se siente como comprar en una boutique, no en un supermercado.", n: "Daniela S.", c: "Escazú" },
  ];
  return (
    <section style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "var(--section-y) var(--gutter) 0" }}>
      <SectionHeader eyebrow="Testimonios" title="Lo que dicen nuestros clientes" align="center" style={{ marginBottom: 44 }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
        {t.map((x, i) => (
          <div key={i} style={{ background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", padding: 30, display: "flex", flexDirection: "column", gap: 18 }}>
            <span style={{ display: "inline-flex", gap: 2 }}>
              {[0, 1, 2, 3, 4].map((s) => (
                <Icon key={s} name="star" size={14} fill="var(--gold-500)" color="var(--gold-600)" stroke={1.3} />
              ))}
            </span>
            <p style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 19, lineHeight: 1.45, color: "var(--text-primary)", margin: 0 }}>“{x.q}”</p>
            <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--text-primary)" }}>{x.n}</span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>{x.c}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
