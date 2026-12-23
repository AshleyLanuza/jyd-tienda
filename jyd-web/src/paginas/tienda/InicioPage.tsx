import { useNavigate } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, Eyebrow, SectionHeader, ProductCard, CategoryCard } from "../../design-system/storefront/primitivos";
import { TrustBar, WhatsAppBand } from "../../design-system/storefront/Chrome";
import { useProductos, useCategoriasDisponibles, useConteoProductosPorCategoria } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import { useBreakpoint, type Breakpoint } from "../../hooks/useBreakpoint";
import type { Producto } from "../../dominio/modelos/catalogo";
import { NombreTienda } from "../../componentes/MarcaTienda";
import {
  s,
  gridCategorias,
  gridDestacados,
  gridPromos,
  gridTestimonios,
  heroGrid,
  heroColumna,
  heroTitulo,
  heroEstadisticas,
  heroVisual,
  heroBotellaHueco,
  heroBotellaCuerpo,
  promoCard,
  promoEyebrow,
  promoTitulo,
  promoSubtitulo,
  promoEnlace,
} from "./InicioPage.styles";

/**
 * Página de inicio de la tienda (storefront). Es la primera que carga en "/".
 * Diseño portado 1:1 del UI kit; categorías y destacados vienen de Supabase.
 */
export function InicioPage() {
  const navegar = useNavigate();
  const bp = useBreakpoint();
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
      <Hero bp={bp} onComprar={() => irCatalogo()} />

      {/* Categorías */}
      {categoriasActivas.length > 0 && (
        <section style={s.seccion}>
          <SectionHeader eyebrow="Categorías" title="Explora por categoría" align="center" style={s.encabezadoCentrado} />
          <div style={gridCategorias(bp)}>
            {categoriasActivas.map((c, i) => (
              <CategoryCard key={c.id} label={c.nombre} count={conteo[c.id] ?? 0} tone={i} imagenUrl={c.imagenUrl} onClick={() => irCatalogo(c.nombre)} />
            ))}
          </div>
        </section>
      )}

      {/* Selección de la casa */}
      {seleccion.length > 0 && (
        <section style={s.seccion}>
          <SectionHeader
            eyebrow="Lo más vendido"
            title="Selección de la casa"
            action={<Button variant="ghost" iconRight={<Icon name="chevR" size={16} />} onClick={() => irCatalogo()}>Ver todo</Button>}
            style={s.encabezadoSeleccion}
          />
          <div style={gridDestacados(bp)}>
            {seleccion.map((p: Producto, i) => (
              <ProductCard key={p.id} producto={p} tone={i} onAbrir={() => navegar(`/producto/${p.id}`)} onAgregar={() => carrito.agregar(p)} />
            ))}
          </div>
        </section>
      )}

      <PromoSection bp={bp} onVer={() => irCatalogo()} />

      <div style={s.separadorSeccion}>
        <TrustBar />
      </div>

      <Testimonials bp={bp} />

      <div style={s.separadorSeccion}>
        <WhatsAppBand />
      </div>
    </div>
  );
}

/* ---- Hero ---- */
function Hero({ bp, onComprar }: { bp: Breakpoint; onComprar: () => void }) {
  return (
    <section style={s.heroSeccion}>
      <div style={heroGrid(bp)}>
        <div style={heroColumna(bp)}>
          <Eyebrow>Licorería boutique · Costa Rica</Eyebrow>
          <h1 style={heroTitulo(bp)}>
            Descubre experiencias que <span style={s.heroTituloItalica}>merecen</span> ser celebradas.
          </h1>
          <p style={s.heroParrafo}>
            Whiskies, vinos, destilados premium y accesorios para tus mejores momentos.
          </p>
          <div style={s.heroBotones}>
            <Button variant="primary" size="lg" onClick={onComprar} iconRight={<Icon name="arrowR" size={17} />}>Comprar ahora</Button>
            <Button variant="secondary" size="lg" onClick={onComprar}>Ver promociones</Button>
          </div>
          <div style={heroEstadisticas(bp)}>
            {([["+1.200", "Etiquetas curadas"], ["24–48 h", "Entrega segura"], ["4.9★", "Valoración"]] as const).map(([n, l]) => (
              <div key={l}>
                <div style={s.heroEstadisticaNumero}>{n}</div>
                <div style={s.heroEstadisticaLabel}>{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={heroVisual(bp)}>
          <div style={s.heroBandeja}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={heroBotellaHueco(i)}>
                <div style={heroBotellaCuerpo(i)}>
                  <div style={s.heroBotellaCuello} />
                  <div style={s.heroBotellaEtiqueta}>
                    <span style={s.heroBotellaTexto}><NombreTienda /></span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={s.heroPie}>Colección de la casa</div>
        </div>
      </div>
    </section>
  );
}

/* ---- Promociones (visual) ---- */
function PromoSection({ bp, onVer }: { bp: Breakpoint; onVer: () => void }) {
  const cards = [
    { eyebrow: "Promoción semanal", title: "2×1 en vinos seleccionados", sub: "Reserva Malbec, Cabernet y más", tone: "linear-gradient(150deg,#4A3826,#261C13)", dark: true },
    { eyebrow: "Combo especial", title: "Kit Cóctel Margarita", sub: "Tequila + Triple Sec + accesorios", tone: "linear-gradient(150deg,#E8DED1,#D2BE9F)", dark: false },
    { eyebrow: "Temporada", title: "Sets de regalo premium", sub: "Presentaciones de lujo listas para obsequiar", tone: "linear-gradient(150deg,#EFE8DD,#DDCDB4)", dark: false },
  ];
  return (
    <section style={s.seccion}>
      <SectionHeader eyebrow="Promociones" title="Ofertas de la semana" style={s.encabezadoPromos} />
      <div style={gridPromos(bp)}>
        {cards.map((c, i) => (
          <div key={i} onClick={onVer} style={promoCard(c.tone)}>
            <div style={s.promoContenido}>
              <span style={promoEyebrow(c.dark)}>{c.eyebrow}</span>
              <h3 style={promoTitulo(c.dark)}>{c.title}</h3>
              <p style={promoSubtitulo(c.dark)}>{c.sub}</p>
              <span style={promoEnlace(c.dark)}>Ver oferta <Icon name="arrowR" size={14} /></span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---- Testimonios (visual) ---- */
function Testimonials({ bp }: { bp: Breakpoint }) {
  const t = [
    { q: "La curaduría es impecable. Encontré un whisky que no conseguía en ningún lado y llegó perfectamente embalado.", n: "María F.", c: "San José" },
    { q: "Atención de primera por WhatsApp. Me armaron un combo para un aniversario y quedó espectacular.", n: "Andrés R.", c: "Heredia" },
    { q: "Precios justos y entrega puntual. Se siente como comprar en una boutique, no en un supermercado.", n: "Daniela S.", c: "Escazú" },
  ];
  return (
    <section style={s.seccion}>
      <SectionHeader eyebrow="Testimonios" title="Lo que dicen nuestros clientes" align="center" style={s.encabezadoTestimonios} />
      <div style={gridTestimonios(bp)}>
        {t.map((x, i) => (
          <div key={i} style={s.testimonioCard}>
            <span style={s.testimonioEstrellas}>
              {[0, 1, 2, 3, 4].map((e) => (
                <Icon key={e} name="star" size={14} fill="var(--gold-500)" color="var(--gold-600)" stroke={1.3} />
              ))}
            </span>
            <p style={s.testimonioCita}>“{x.q}”</p>
            <div style={s.testimonioPie}>
              <span style={s.testimonioNombre}>{x.n}</span>
              <span style={s.testimonioCiudad}>{x.c}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
