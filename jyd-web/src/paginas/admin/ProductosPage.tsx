import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionTitle, AdminButton, TypePill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import {
  useProductos,
  useEliminarProducto,
  useCambiarVisibilidad,
  useCambiarDestacado,
} from "../../hooks/useCatalogo";
import { formatearCRC } from "../../utilidades/formato";
import type { TipoProducto } from "../../dominio/modelos/catalogo";

/** Umbral para marcar stock bajo (mismo criterio que el mockup del diseño). */
const UMBRAL_STOCK_BAJO = 6;

const FILTROS: Array<[TipoProducto | "all", string]> = [
  ["all", "Todos"],
  ["normal", "Normales"],
  ["promo", "Promociones"],
  ["combo", "Combos"],
  ["destacado", "Destacados"],
];

/**
 * Pantalla de Productos (módulo unificado). Lista los productos desde Supabase con
 * filtros, búsqueda y acciones rápidas en la fila: Mostrar (👁) y Destacar (⭐),
 * que se controlan con un clic sin entrar a editar. Diseño portado del UI kit.
 */
export function ProductosPage() {
  const navegar = useNavigate();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const [filtro, setFiltro] = useState<TipoProducto | "all">("all");
  const [q, setQ] = useState("");
  const { data: productos = [], isLoading, isError, error } = useProductos();
  const eliminar = useEliminarProducto();
  const cambiarVisibilidad = useCambiarVisibilidad();
  const cambiarDestacado = useCambiarDestacado();

  const items = productos.filter((p) => {
    // "Destacados" filtra por el interruptor; el resto por el tipo del producto.
    const coincide = filtro === "all" ? true : filtro === "destacado" ? p.destacado : p.tipo === filtro;
    return coincide && p.nombre.toLowerCase().includes(q.toLowerCase());
  });

  // Solo mostramos los filtros de tipo que realmente existen entre los productos
  // ("Todos" siempre; "Destacados" solo si hay alguno marcado).
  const tiposPresentes = new Set(productos.map((p) => p.tipo));
  const hayDestacados = productos.some((p) => p.destacado);
  const filtrosVisibles = FILTROS.filter(([id]) =>
    id === "all" ? true : id === "destacado" ? hayDestacados : tiposPresentes.has(id as TipoProducto),
  );

  function onEliminar(id: string, nombre: string) {
    if (window.confirm(`¿Eliminar el producto "${nombre}"? Se conservará su historial de inventario.`)) {
      eliminar.mutate(id);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div
        style={{
          display: "flex",
          alignItems: esMovil ? "stretch" : "flex-end",
          justifyContent: "space-between",
          flexDirection: esMovil ? "column" : "row",
          flexWrap: "wrap",
          gap: esMovil ? 14 : 0,
        }}
      >
        <SectionTitle sub="Un solo módulo. Controla con un clic si cada producto se muestra y si se destaca.">
          Productos
        </SectionTitle>
        <AdminButton
          iconLeft="plus"
          onClick={() => navegar("/productos/nuevo")}
          style={esMovil ? { width: "100%" } : undefined}
        >
          Nuevo producto
        </AdminButton>
      </div>

      <Card pad={0}>
        {/* Filtros + búsqueda */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "16px 20px",
            borderBottom: "1px solid var(--border-subtle)",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {filtrosVisibles.map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFiltro(id)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "var(--radius-pill)",
                  border: "1px solid " + (filtro === id ? "var(--coffee-700)" : "var(--border-default)"),
                  background: filtro === id ? "var(--coffee-700)" : "transparent",
                  color: filtro === id ? "var(--cream-100)" : "var(--ink-700)",
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  cursor: "pointer",
                  transition: "all var(--t-hover)",
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div
            style={{
              marginLeft: esMovil ? 0 : "auto",
              width: esMovil ? "100%" : undefined,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 12px",
              background: "var(--surface-page-alt)",
              border: "1px solid var(--border-default)",
              borderRadius: "var(--radius-sm)",
              minWidth: esMovil ? 0 : 220,
            }}
          >
            <AIcon name="search" size={15} color="var(--text-muted)" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar producto"
              style={{
                flex: 1,
                border: "none",
                outline: "none",
                background: "transparent",
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                color: "var(--text-primary)",
              }}
            />
          </div>
        </div>

        {/* Contenedor con scroll horizontal: en móvil la tabla mantiene su ancho
            natural (minWidth) y se desplaza; en escritorio el minWidth no afecta. */}
        <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: esMovil ? 820 : undefined }}>
        {/* Encabezados de tabla */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2.4fr 1fr 1.1fr 0.9fr 0.9fr 1.1fr",
            gap: 14,
            padding: "13px 24px",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--surface-inset)",
          }}
        >
          {["Producto", "Categoría", "Tipo", "Precio", "Stock", "Acciones"].map((h, i) => (
            <span
              key={i}
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 11,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--text-muted)",
                textAlign: i === 5 ? "right" : "left",
              }}
            >
              {h}
            </span>
          ))}
        </div>

        {/* Estados de carga / error / vacío */}
        {isLoading && <EstadoTabla texto="Cargando productos…" />}
        {isError && <EstadoTabla texto={`Error: ${(error as Error).message}`} />}
        {!isLoading && !isError && items.length === 0 && (
          <EstadoTabla texto="No hay productos. Crea el primero con “Nuevo producto”." />
        )}

        {/* Filas */}
        {!isLoading &&
          !isError &&
          items.map((p, i) => (
            <div
              key={p.id}
              style={{
                display: "grid",
                gridTemplateColumns: "2.4fr 1fr 1.1fr 0.9fr 0.9fr 1.1fr",
                gap: 14,
                alignItems: "center",
                padding: "14px 24px",
                borderBottom: i < items.length - 1 ? "1px solid var(--border-subtle)" : "none",
                opacity: p.visible ? 1 : 0.5, // fila atenuada si está oculto
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
                <span
                  style={{
                    width: 40,
                    height: 48,
                    borderRadius: "var(--radius-sm)",
                    flex: "none",
                    overflow: "hidden",
                    background: "linear-gradient(165deg, var(--beige-200), var(--beige-400))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "var(--font-serif)",
                    fontWeight: 600,
                    fontSize: 15,
                    color: "var(--coffee-600)",
                  }}
                >
                  {p.imagenUrl ? (
                    <img src={p.imagenUrl} alt={p.nombre} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    p.nombre.charAt(0).toUpperCase()
                  )}
                </span>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>
                      {p.nombre}
                    </span>
                    {p.destacado && (
                      <AIcon name="star" size={13} color="var(--gold-600)" fill="var(--gold-500)" />
                    )}
                  </div>
                  <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>
                    {p.marcaNombre ?? "—"}
                    {p.presentacion ? ` · ${p.presentacion}` : ""}
                  </div>
                </div>
              </div>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>
                {p.categoriaNombre ?? "—"}
              </span>
              <span>
                <TypePill type={p.tipo} />
              </span>
              <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>
                {formatearCRC(p.precio)}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 999,
                    background:
                      p.stock === 0
                        ? "var(--danger-500)"
                        : p.stock <= UMBRAL_STOCK_BAJO
                          ? "var(--warning-500)"
                          : "var(--success-500)",
                  }}
                />
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-primary)" }}>{p.stock}</span>
              </span>

              {/* Acciones rápidas: Mostrar · Destacar · Editar · Eliminar */}
              <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                <BotonAccion
                  titulo={p.visible ? "Ocultar de la tienda" : "Mostrar en la tienda"}
                  onClick={() => cambiarVisibilidad.mutate({ id: p.id, visible: !p.visible })}
                  activo={p.visible}
                >
                  <AIcon name={p.visible ? "eye" : "eyeOff"} size={15} color={p.visible ? "var(--coffee-700)" : "var(--text-muted)"} />
                </BotonAccion>
                <BotonAccion
                  titulo={p.destacado ? "Quitar de destacados" : "Destacar producto"}
                  onClick={() => cambiarDestacado.mutate({ id: p.id, destacado: !p.destacado })}
                  activo={p.destacado}
                >
                  <AIcon
                    name="star"
                    size={15}
                    color={p.destacado ? "var(--gold-600)" : "var(--text-muted)"}
                    fill={p.destacado ? "var(--gold-500)" : "none"}
                  />
                </BotonAccion>
                <BotonAccion titulo="Editar" onClick={() => navegar(`/productos/${p.id}/editar`)}>
                  <AIcon name="edit" size={15} color="var(--ink-700)" />
                </BotonAccion>
                <BotonAccion titulo="Eliminar" onClick={() => onEliminar(p.id, p.nombre)}>
                  <AIcon name="trash" size={15} color="var(--danger-500)" />
                </BotonAccion>
              </div>
            </div>
          ))}
        </div>
        </div>
      </Card>
    </div>
  );
}

function EstadoTabla({ texto }: { texto: string }) {
  return (
    <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>
      {texto}
    </div>
  );
}

function BotonAccion({
  children,
  titulo,
  onClick,
  activo = false,
}: {
  children: ReactNode;
  titulo: string;
  onClick: () => void;
  activo?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={titulo}
      aria-label={titulo}
      style={{
        width: 32,
        height: 32,
        borderRadius: "var(--radius-sm)",
        border: "1px solid " + (activo ? "var(--coffee-300, var(--border-strong))" : "var(--border-default)"),
        background: activo ? "var(--surface-inset)" : "var(--surface-card)",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </button>
  );
}
