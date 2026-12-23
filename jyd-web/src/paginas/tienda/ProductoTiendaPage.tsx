import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, IconButton, Badge, QuantityStepper, BottleTile, SectionHeader, ProductCard } from "../../design-system/storefront/primitivos";
import { useProducto, useProductos, useImagenesProducto } from "../../hooks/useCatalogo";
import { useCarrito } from "../../contextos/CarritoContext";
import { useMensaje, useValorConfiguracion } from "../../hooks/useConfiguracion";
import { formatearCRC, enlaceWhatsApp } from "../../utilidades/formato";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import {
  s,
  rotar180,
  grid,
  galeria as estiloGaleria,
  titulo,
  relacionadosGrid,
  accionesSec,
  miniatura,
  imagenPrincipal,
  flechaCarrusel,
  puntoCarrusel,
  textoStock,
  fichaCelda,
  marcoVisor,
  imagenVisor,
  flechaVisor,
  puntoVisor,
} from "./ProductoTiendaPage.styles";

/** Detalle de producto (storefront). Galería de imágenes reales + datos + carrito. */
export function ProductoTiendaPage() {
  const navegar = useNavigate();
  const { id } = useParams<{ id: string }>();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const carrito = useCarrito();
  const contacto = useValorConfiguracion("ContactoWhatsApp");
  const mensajeConsulta = useMensaje("ConsultaProducto");
  const { data: producto, isLoading } = useProducto(id ?? null);
  const { data: imagenes = [] } = useImagenesProducto(id ?? null);
  const { data: todos = [] } = useProductos();

  const [cantidad, setCantidad] = useState(1);
  const [activa, setActiva] = useState(0);
  const [fav, setFav] = useState(false);
  const [visor, setVisor] = useState(false); // lightbox a pantalla completa
  const [zoom, setZoom] = useState(1); // escala de la imagen en el visor
  const [origen, setOrigen] = useState({ x: 50, y: 50 }); // punto de enfoque del zoom (%)
  const touchX = useRef<number | null>(null); // inicio del gesto de deslizar
  const totalRef = useRef(0); // cantidad de imágenes, para el teclado del visor

  // Al cambiar de producto (incluye los "relacionados") reiniciamos el carrusel.
  useEffect(() => {
    setActiva(0);
    setCantidad(1);
  }, [id]);

  // Visor abierto: Escape cierra, flechas navegan y bloqueamos el scroll del fondo.
  useEffect(() => {
    if (!visor) return;
    const onKey = (e: KeyboardEvent) => {
      const n = totalRef.current;
      if (e.key === "Escape") setVisor(false);
      else if (e.key === "ArrowRight") setActiva((a) => (n ? (a + 1) % n : a));
      else if (e.key === "ArrowLeft") setActiva((a) => (n ? (a - 1 + n) % n : a));
    };
    window.addEventListener("keydown", onKey);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previo;
    };
  }, [visor]);

  // Reiniciamos el zoom al cambiar de imagen o al abrir/cerrar el visor.
  useEffect(() => {
    setZoom(1);
    setOrigen({ x: 50, y: 50 });
  }, [activa, visor]);

  if (isLoading) return <Centro texto="Cargando producto…" />;
  if (!producto) return <Centro texto="Producto no encontrado." />;

  const galeria = imagenes.length > 0 ? imagenes.map((i) => i.url) : producto.imagenUrl ? [producto.imagenUrl] : [];
  const total = galeria.length;
  totalRef.current = total; // lo lee el manejador de teclado del visor
  const hayCarrusel = total > 1; // solo tiene sentido con varias imágenes
  // Navegación circular: del último vuelve al primero y viceversa.
  const irA = (i: number) => total > 0 && setActiva(((i % total) + total) % total);
  const siguiente = () => irA(activa + 1);
  const anterior = () => irA(activa - 1);

  // Visor a pantalla completa con zoom (clic alterna 1x / 2.5x; rueda ajusta fino).
  const abrirVisor = () => {
    if (galeria[activa]) setVisor(true);
  };
  const alternarZoom = (e: React.MouseEvent) => {
    e.stopPropagation(); // no cerrar el visor al hacer clic en la imagen
    setZoom((z) => (z > 1 ? 1 : 2.5));
  };
  const moverZoom = (e: React.MouseEvent) => {
    if (zoom <= 1) return; // solo paneamos cuando hay zoom
    const r = e.currentTarget.getBoundingClientRect();
    setOrigen({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };
  const ruedaZoom = (e: React.WheelEvent) => {
    setZoom((z) => Math.min(4, Math.max(1, +(z + (e.deltaY < 0 ? 0.3 : -0.3)).toFixed(2))));
  };
  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 40) (dx < 0 ? siguiente : anterior)(); // umbral de deslizamiento
    touchX.current = null;
  };
  const agotado = producto.stock <= 0;
  const relacionados = todos.filter((x) => x.visible && x.categoriaNombre === producto.categoriaNombre && x.id !== producto.id).slice(0, 4);

  const enlaceConsulta = enlaceWhatsApp(
    contacto,
    mensajeConsulta({
      Producto: producto.presentacion ? `${producto.nombre} (${producto.presentacion})` : producto.nombre,
      Precio: formatearCRC(producto.precio),
    }),
  );

  return (
    <div style={s.pagina}>
      {/* Breadcrumb */}
      <div style={s.breadcrumb}>
        <a onClick={() => navegar("/")} style={s.enlace}>Inicio</a>
        <Icon name="chevR" size={13} />
        <a onClick={() => navegar("/catalogo")} style={s.enlace}>{producto.categoriaNombre ?? "Catálogo"}</a>
        <Icon name="chevR" size={13} />
        <span style={s.breadcrumbActual}>{producto.nombre}</span>
      </div>

      <div style={grid(bp)}>
        {/* Galería / carrusel */}
        <div style={estiloGaleria(bp)}>
          {/* Miniaturas: solo con varias imágenes y fuera de móvil (ahí bastan puntos + deslizar) */}
          {hayCarrusel && bp !== "movil" && (
            <div style={s.miniaturas}>
              {galeria.map((g, i) => (
                <div key={i} onClick={() => setActiva(i)} style={miniatura(activa === i)}>
                  <img src={g} alt="" style={s.miniaturaImg} />
                </div>
              ))}
            </div>
          )}

          {/* Imagen principal con flechas, puntos y deslizamiento táctil */}
          <div style={s.marcoPrincipal} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div onClick={abrirVisor} style={imagenPrincipal(!!galeria[activa], bp)}>
              {galeria[activa] ? <img src={galeria[activa]} alt={producto.nombre} style={s.imagenCover} /> : <BottleTile initial={producto.nombre.charAt(0).toUpperCase()} tone={activa} />}
            </div>

            {/* Pista de "ampliar" sobre la imagen */}
            {galeria[activa] && (
              <span onClick={abrirVisor} title="Ampliar" style={s.pistaAmpliar}>
                <Icon name="search" size={15} />
              </span>
            )}

            {hayCarrusel && (
              <>
                <button aria-label="Imagen anterior" onClick={anterior} style={flechaCarrusel("left")}>
                  <Icon name="chevR" size={18} style={rotar180} />
                </button>
                <button aria-label="Imagen siguiente" onClick={siguiente} style={flechaCarrusel("right")}>
                  <Icon name="chevR" size={18} />
                </button>
                <div style={s.puntos}>
                  {galeria.map((_, i) => (
                    <span key={i} onClick={() => setActiva(i)} style={puntoCarrusel(i === activa)} />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Info */}
        <div style={s.info}>
          <div style={s.filaCategoria}>
            <span style={s.categoriaLabel}>{producto.categoriaNombre}</span>
            {producto.destacado && <Badge tone="gold">Destacado</Badge>}
            {producto.tipo === "promo" && <Badge tone="sale" solid>Promoción</Badge>}
            {producto.tipo === "combo" && <Badge tone="gold">Combo</Badge>}
          </div>
          <h1 style={titulo(bp)}>{producto.nombre}</h1>

          <div style={s.filaStock}>
            <span style={textoStock(agotado)}>● {agotado ? "Agotado" : "En stock"}</span>
          </div>

          <div style={s.filaPrecio}>
            <span style={s.precio}>{formatearCRC(producto.precio)}</span>
            {producto.precioAnterior && <span style={s.precioAnterior}>{formatearCRC(producto.precioAnterior)}</span>}
          </div>

          {producto.descripcion && <p style={s.descripcion}>{producto.descripcion}</p>}

          {/* Ficha */}
          <div style={s.ficha}>
            {([["Marca", producto.marcaNombre ?? "—"], ["Presentación", producto.presentacion ?? "—"], ["Categoría", producto.categoriaNombre ?? "—"], ["Disponibles", `${producto.stock} u.`]] as const).map(([k, v], i) => (
              <div key={k} style={fichaCelda(i)}>
                <div style={s.fichaLabel}>{k}</div>
                <div style={s.fichaValor}>{v}</div>
              </div>
            ))}
          </div>

          {/* Acciones. En móvil: cantidad + favorito arriba y "Añadir" a todo el ancho. */}
          {esMovil ? (
            <div style={s.accionesMovil}>
              <div style={s.accionesFilaMovil}>
                <QuantityStepper value={cantidad} onChange={setCantidad} />
                <IconButton ariaLabel="Favorito" onClick={() => setFav((f) => !f)}><Icon name="heart" fill={fav ? "var(--gold-500)" : "none"} color={fav ? "var(--gold-600)" : "currentColor"} /></IconButton>
              </div>
              <Button variant="primary" size="lg" fullWidth iconLeft={<Icon name="bag" size={17} />} disabled={agotado} onClick={() => carrito.agregar(producto, cantidad)}>
                {agotado ? "Agotado" : "Añadir al carrito"}
              </Button>
            </div>
          ) : (
            <div style={s.acciones}>
              <QuantityStepper value={cantidad} onChange={setCantidad} />
              <Button variant="primary" size="lg" fullWidth iconLeft={<Icon name="bag" size={17} />} disabled={agotado} onClick={() => carrito.agregar(producto, cantidad)} style={s.botonFlex}>
                {agotado ? "Agotado" : "Añadir al carrito"}
              </Button>
              <IconButton ariaLabel="Favorito" onClick={() => setFav((f) => !f)}><Icon name="heart" fill={fav ? "var(--gold-500)" : "none"} color={fav ? "var(--gold-600)" : "currentColor"} /></IconButton>
            </div>
          )}
          <div style={accionesSec(bp)}>
            <Button variant="secondary" size="lg" fullWidth disabled={agotado} onClick={() => { carrito.agregar(producto, cantidad); navegar("/carrito"); }} style={s.botonFlex}>Comprar ahora</Button>
            <a href={enlaceConsulta} target="_blank" rel="noreferrer" style={s.enlaceWhatsApp}>
              <Button variant="gold" size="lg" fullWidth iconLeft={<Icon name="chat" size={17} />}>Consultar por WhatsApp</Button>
            </a>
          </div>
        </div>
      </div>

      {/* Relacionados */}
      {relacionados.length > 0 && (
        <div style={s.relacionados}>
          <SectionHeader eyebrow="También te puede gustar" title="Productos relacionados" style={s.seccionRelacionados} />
          <div style={relacionadosGrid(bp)}>
            {relacionados.map((r, i) => (
              <ProductCard key={r.id} producto={r} tone={i} onAbrir={() => { navegar(`/producto/${r.id}`); window.scrollTo({ top: 0 }); }} onAgregar={() => carrito.agregar(r)} />
            ))}
          </div>
        </div>
      )}

      {/* Visor a pantalla completa con zoom */}
      {visor && galeria[activa] && (
        <div onClick={() => setVisor(false)} style={s.overlay}>
          <button aria-label="Cerrar" onClick={(e) => { e.stopPropagation(); setVisor(false); }} style={s.botonCerrar}>
            <Icon name="x" size={22} color="#fff" />
          </button>

          {hayCarrusel && (
            <button aria-label="Anterior" onClick={(e) => { e.stopPropagation(); anterior(); }} style={flechaVisor("left")}>
              <Icon name="chevR" size={24} color="#fff" style={rotar180} />
            </button>
          )}

          {/* Marco de la imagen: clic alterna zoom, mover panea, rueda ajusta */}
          <div onClick={alternarZoom} onMouseMove={moverZoom} onWheel={ruedaZoom} style={marcoVisor(zoom)}>
            <img src={galeria[activa]} alt={producto.nombre} draggable={false} style={imagenVisor(zoom, origen)} />
          </div>

          {hayCarrusel && (
            <button aria-label="Siguiente" onClick={(e) => { e.stopPropagation(); siguiente(); }} style={flechaVisor("right")}>
              <Icon name="chevR" size={24} color="#fff" />
            </button>
          )}

          {hayCarrusel && (
            <div style={s.puntosVisor}>
              {galeria.map((_, i) => (
                <span key={i} onClick={(e) => { e.stopPropagation(); setActiva(i); }} style={puntoVisor(i === activa)} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Centro({ texto }: { texto: string }) {
  return <div style={s.centro}>{texto}</div>;
}
