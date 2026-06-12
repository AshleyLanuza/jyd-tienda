import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, IconButton, Badge, QuantityStepper, BottleTile, SectionHeader, ProductCard } from "../../design-system/storefront/primitivos";
import { useProducto, useProductos, useImagenesProducto } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import { useConfiguracion } from "../../hooks/useConfiguracion";
import { formatearCRC, enlaceWhatsApp } from "../../utilidades/formato";

/** Detalle de producto (storefront). Galería de imágenes reales + datos + carrito. */
export function ProductoTiendaPage() {
  const navegar = useNavigate();
  const { id } = useParams<{ id: string }>();
  const carrito = useCarrito();
  const { data: config } = useConfiguracion();
  const { data: producto, isLoading } = useProducto(id ?? null);
  const { data: imagenes = [] } = useImagenesProducto(id ?? null);
  const { data: todos = [] } = useProductos();

  const [cantidad, setCantidad] = useState(1);
  const [activa, setActiva] = useState(0);
  const [fav, setFav] = useState(false);

  if (isLoading) return <Centro texto="Cargando producto…" />;
  if (!producto) return <Centro texto="Producto no encontrado." />;

  const galeria = imagenes.length > 0 ? imagenes.map((i) => i.url) : producto.imagenUrl ? [producto.imagenUrl] : [];
  const agotado = producto.stock <= 0;
  const relacionados = todos.filter((x) => x.visible && x.categoriaNombre === producto.categoriaNombre && x.id !== producto.id).slice(0, 4);

  const mensajeWhatsApp = enlaceWhatsApp(config?.whatsappNumero, `Hola JyD, me interesa el producto "${producto.nombre}"${producto.presentacion ? ` (${producto.presentacion})` : ""} — ${formatearCRC(producto.precio)}.`);

  return (
    <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "32px var(--gutter) var(--section-y)" }}>
      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)", marginBottom: 28 }}>
        <a onClick={() => navegar("/")} style={{ cursor: "pointer" }}>Inicio</a>
        <Icon name="chevR" size={13} />
        <a onClick={() => navegar("/catalogo")} style={{ cursor: "pointer" }}>{producto.categoriaNombre ?? "Catálogo"}</a>
        <Icon name="chevR" size={13} />
        <span style={{ color: "var(--text-secondary)" }}>{producto.nombre}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "start" }}>
        {/* Galería */}
        <div style={{ display: "flex", gap: 16, position: "sticky", top: 96 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {(galeria.length > 0 ? galeria : [0, 1, 2, 3]).slice(0, 4).map((g, i) => (
              <div key={i} onClick={() => setActiva(i)} style={{ width: 64, height: 80, borderRadius: "var(--radius-sm)", overflow: "hidden", cursor: "pointer", border: `1px solid ${activa === i ? "var(--gold-500)" : "var(--border-subtle)"}` }}>
                {typeof g === "string" ? <img src={g} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <BottleTile initial={producto.nombre.charAt(0).toUpperCase()} tone={i} />}
              </div>
            ))}
          </div>
          <div style={{ flex: 1, aspectRatio: "4/5", borderRadius: "var(--radius-lg)", overflow: "hidden", border: "1px solid var(--border-subtle)", boxShadow: "var(--shadow-card)" }}>
            {galeria[activa] ? <img src={galeria[activa]} alt={producto.nombre} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <BottleTile initial={producto.nombre.charAt(0).toUpperCase()} tone={activa} />}
          </div>
        </div>

        {/* Info */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--text-accent)" }}>{producto.categoriaNombre}</span>
            {producto.destacado && <Badge tone="gold">Destacado</Badge>}
            {producto.tipo === "promo" && <Badge tone="sale" solid>Promoción</Badge>}
            {producto.tipo === "combo" && <Badge tone="gold">Combo</Badge>}
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 40, lineHeight: 1.1, letterSpacing: "-0.01em", color: "var(--text-primary)", margin: 0 }}>{producto.nombre}</h1>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: agotado ? "var(--danger-500)" : "var(--success-500)" }}>● {agotado ? "Agotado" : "En stock"}</span>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 34, color: "var(--text-primary)" }}>{formatearCRC(producto.precio)}</span>
            {producto.precioAnterior && <span style={{ fontFamily: "var(--font-sans)", fontSize: 16, color: "var(--text-faint)", textDecoration: "line-through" }}>{formatearCRC(producto.precioAnterior)}</span>}
          </div>

          {producto.descripcion && (
            <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 16, lineHeight: 1.7, color: "var(--text-secondary)", margin: 0 }}>{producto.descripcion}</p>
          )}

          {/* Ficha */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden", background: "var(--surface-card)" }}>
            {([["Marca", producto.marcaNombre ?? "—"], ["Presentación", producto.presentacion ?? "—"], ["Categoría", producto.categoriaNombre ?? "—"], ["Disponibles", `${producto.stock} u.`]] as const).map(([k, v], i) => (
              <div key={k} style={{ padding: "14px 18px", borderBottom: i < 2 ? "1px solid var(--border-subtle)" : "none", borderRight: i % 2 === 0 ? "1px solid var(--border-subtle)" : "none" }}>
                <div style={{ fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)" }}>{k}</div>
                <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 17, color: "var(--text-primary)", marginTop: 3 }}>{v}</div>
              </div>
            ))}
          </div>

          {/* Acciones */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 4 }}>
            <QuantityStepper value={cantidad} onChange={setCantidad} />
            <Button variant="primary" size="lg" fullWidth iconLeft={<Icon name="bag" size={17} />} disabled={agotado} onClick={() => carrito.agregar(producto, cantidad)} style={{ flex: 1 }}>
              {agotado ? "Agotado" : "Añadir al carrito"}
            </Button>
            <IconButton ariaLabel="Favorito" onClick={() => setFav((f) => !f)}><Icon name="heart" fill={fav ? "var(--gold-500)" : "none"} color={fav ? "var(--gold-600)" : "currentColor"} /></IconButton>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <Button variant="secondary" size="lg" fullWidth disabled={agotado} onClick={() => { carrito.agregar(producto, cantidad); navegar("/carrito"); }} style={{ flex: 1 }}>Comprar ahora</Button>
            <a href={mensajeWhatsApp} target="_blank" rel="noreferrer" style={{ flex: 1, textDecoration: "none" }}>
              <Button variant="gold" size="lg" fullWidth iconLeft={<Icon name="chat" size={17} />}>Consultar por WhatsApp</Button>
            </a>
          </div>
        </div>
      </div>

      {/* Relacionados */}
      {relacionados.length > 0 && (
        <div style={{ marginTop: "var(--section-y)" }}>
          <SectionHeader eyebrow="También te puede gustar" title="Productos relacionados" style={{ marginBottom: 36 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22 }}>
            {relacionados.map((r, i) => (
              <ProductCard key={r.id} producto={r} tone={i} onAbrir={() => { navegar(`/producto/${r.id}`); window.scrollTo({ top: 0 }); }} onAgregar={() => carrito.agregar(r)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Centro({ texto }: { texto: string }) {
  return <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "120px var(--gutter)", textAlign: "center", fontFamily: "var(--font-sans)", color: "var(--text-muted)" }}>{texto}</div>;
}
