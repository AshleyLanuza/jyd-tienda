import { useEffect, useMemo, useState } from "react";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useProductos } from "../../hooks/useCatalogo";
import { useMovimientos, useRegistrarMovimiento } from "../../hooks/useInventario";
import { formatearFecha } from "../../utilidades/formato";
import type { Producto } from "../../dominio/modelos/catalogo";
import type { TipoMovimiento } from "../../dominio/modelos/inventario";

const UMBRAL_STOCK_BAJO = 6;

const ETIQUETA_TIPO: Record<TipoMovimiento, string> = {
  compra: "Compra",
  venta: "Venta",
  ajuste: "Ajuste",
  devolucion: "Devolución",
  entrada_manual: "Entrada manual",
};

/**
 * Pantalla de Inventario. Resume existencias, permite registrar movimientos
 * (entrada / salida / ajuste) y muestra el historial auditable + el stock por
 * producto. Cada movimiento actualiza el stock por trigger en la base de datos.
 */
export function InventarioPage() {
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const { data: productos = [] } = useProductos();
  const { data: movimientos = [], isLoading } = useMovimientos();
  const [tab, setTab] = useState<"historial" | "stock">("historial");
  const [modal, setModal] = useState<null | TipoMovimiento>(null);

  const totales = useMemo(() => {
    const enStock = productos.reduce((a, p) => a + p.stock, 0);
    const reservadas = productos.reduce((a, p) => a + p.reservado, 0);
    const bajos = productos.filter((p) => p.stock <= UMBRAL_STOCK_BAJO);
    return { enStock, reservadas, bajos };
  }, [productos]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <SectionTitle sub="Entradas, salidas, ajustes e historial. El stock nunca cambia sin un movimiento.">
          Inventario
        </SectionTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <AdminButton variant="secondary" iconLeft="arrowDown" onClick={() => setModal("entrada_manual")}>
            Entrada
          </AdminButton>
          <AdminButton variant="secondary" iconLeft="arrowUp" onClick={() => setModal("venta")}>
            Salida
          </AdminButton>
          <AdminButton iconLeft="edit" onClick={() => setModal("ajuste")}>
            Ajuste
          </AdminButton>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : bp === "tablet" ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: 18 }}>
        <Kpi label="Unidades en stock" valor={totales.enStock} icon="boxes" />
        <Kpi label="Reservadas" valor={totales.reservadas} icon="tag" />
        <Kpi label="Productos con stock bajo" valor={totales.bajos.length} icon="alert" />
        <Kpi label="Movimientos registrados" valor={movimientos.length} icon="clipboard" />
      </div>

      {/* Alerta de stock bajo */}
      {totales.bajos.length > 0 && (
        <Card
          pad={0}
          style={{ borderColor: "var(--warning-500)", borderWidth: 1, borderStyle: "solid", background: "var(--warning-100)" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 22px", flexWrap: "wrap" }}>
            <AIcon name="alert" size={20} color="var(--warning-500)" />
            <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "#7A5E22" }}>
              Stock bajo:
            </span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "#7A5E22" }}>
              {totales.bajos.map((p) => `${p.nombre} (${p.stock})`).join(" · ")}
            </span>
          </div>
        </Card>
      )}

      <Card pad={0}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, padding: "14px 24px", borderBottom: "1px solid var(--border-subtle)" }}>
          {([["historial", "Historial de movimientos"], ["stock", "Stock por producto"]] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                padding: "8px 16px",
                borderRadius: "var(--radius-sm)",
                border: "none",
                background: tab === id ? "var(--surface-inset)" : "transparent",
                color: tab === id ? "var(--text-primary)" : "var(--text-muted)",
                fontFamily: "var(--font-sans)",
                fontWeight: 500,
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "historial" ? (
          <Historial movimientos={movimientos} cargando={isLoading} esMovil={esMovil} />
        ) : (
          <StockPorProducto productos={productos} esMovil={esMovil} />
        )}
      </Card>

      {modal && <ModalMovimiento tipoInicial={modal} productos={productos} onCerrar={() => setModal(null)} />}
    </div>
  );
}

/* ---- Historial ---- */
function Historial({ movimientos, cargando, esMovil }: { movimientos: ReturnType<typeof useMovimientos>["data"]; cargando: boolean; esMovil: boolean }) {
  const lista = movimientos ?? [];
  return (
    <div style={{ overflowX: "auto" }}>
     <div style={{ minWidth: esMovil ? 820 : undefined }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 2fr 0.8fr 2fr 1fr",
          gap: 14,
          padding: "13px 24px",
          borderBottom: "1px solid var(--border-subtle)",
          background: "var(--surface-inset)",
        }}
      >
        {["Fecha", "Producto", "Cantidad", "Motivo", "Responsable"].map((h) => (
          <span key={h} style={thStyle}>
            {h}
          </span>
        ))}
      </div>
      {cargando && <Vacio texto="Cargando movimientos…" />}
      {!cargando && lista.length === 0 && <Vacio texto="Sin movimientos todavía." />}
      {lista.map((m, i) => {
        const entra = m.cantidad > 0;
        const color = m.tipo === "ajuste" ? "var(--info-500)" : entra ? "var(--success-500)" : "var(--danger-500)";
        const icono = m.tipo === "ajuste" ? "edit" : entra ? "arrowDown" : "arrowUp";
        return (
          <div
            key={m.id}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 2fr 0.8fr 2fr 1fr",
              gap: 14,
              alignItems: "center",
              padding: "14px 24px",
              borderBottom: i < lista.length - 1 ? "1px solid var(--border-subtle)" : "none",
            }}
          >
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>{formatearFecha(m.fecha)}</span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{m.productoNombre}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 14, color }}>
              <AIcon name={icono} size={14} color={color} />
              {m.cantidad > 0 ? "+" : ""}
              {m.cantidad}
            </span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>
              {ETIQUETA_TIPO[m.tipo]}
              {m.notas ? ` · ${m.notas}` : ""}
            </span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>{m.responsable}</span>
          </div>
        );
      })}
     </div>
    </div>
  );
}

/* ---- Stock por producto ---- */
function StockPorProducto({ productos, esMovil }: { productos: Producto[]; esMovil: boolean }) {
  return (
    <div style={{ overflowX: "auto" }}>
     <div style={{ minWidth: esMovil ? 640 : undefined }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2.5fr 1fr 1fr 1fr",
          gap: 14,
          padding: "13px 24px",
          borderBottom: "1px solid var(--border-subtle)",
          background: "var(--surface-inset)",
        }}
      >
        {["Producto", "Disponible", "Reservado", "Estado"].map((h) => (
          <span key={h} style={thStyle}>
            {h}
          </span>
        ))}
      </div>
      {productos.length === 0 && <Vacio texto="No hay productos." />}
      {productos.map((p, i) => {
        const estado =
          p.stock === 0
            ? ["Agotado", "var(--danger-500)"]
            : p.stock <= UMBRAL_STOCK_BAJO
              ? ["Stock bajo", "var(--warning-500)"]
              : ["Disponible", "var(--success-500)"];
        return (
          <div
            key={p.id}
            style={{
              display: "grid",
              gridTemplateColumns: "2.5fr 1fr 1fr 1fr",
              gap: 14,
              alignItems: "center",
              padding: "14px 24px",
              borderBottom: i < productos.length - 1 ? "1px solid var(--border-subtle)" : "none",
            }}
          >
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{p.nombre}</span>
            <span style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 14, color: "var(--text-primary)" }}>{p.stock}</span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: p.reservado > 0 ? "var(--gold-600)" : "var(--text-muted)" }}>
              {p.reservado}
            </span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: estado[1] }}>{estado[0]}</span>
          </div>
        );
      })}
     </div>
    </div>
  );
}

/* ---- Modal registrar movimiento ---- */
const TIPOS_MOV: Array<{ id: TipoMovimiento; label: string; signo: 1 | -1 | 0 }> = [
  { id: "compra", label: "Compra (entrada)", signo: 1 },
  { id: "entrada_manual", label: "Entrada manual", signo: 1 },
  { id: "devolucion", label: "Devolución (entrada)", signo: 1 },
  { id: "venta", label: "Venta (salida)", signo: -1 },
  { id: "ajuste", label: "Ajuste (±)", signo: 0 },
];

function ModalMovimiento({
  tipoInicial,
  productos,
  onCerrar,
}: {
  tipoInicial: TipoMovimiento;
  productos: Producto[];
  onCerrar: () => void;
}) {
  const registrar = useRegistrarMovimiento();
  const [productoId, setProductoId] = useState("");
  const [tipo, setTipo] = useState<TipoMovimiento>(tipoInicial);
  const [cantidad, setCantidad] = useState(0);
  const [direccion, setDireccion] = useState<"sumar" | "restar">("sumar");
  const [notas, setNotas] = useState("");

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCerrar]);

  const producto = productos.find((p) => p.id === productoId) ?? null;
  const config = TIPOS_MOV.find((t) => t.id === tipo)!;
  const signo = config.signo === 0 ? (direccion === "restar" ? -1 : 1) : config.signo;
  const cantidadFinal = signo * Math.abs(cantidad);

  async function onGuardar() {
    if (!producto || !producto.varianteId) return window.alert("Selecciona un producto.");
    if (cantidad <= 0) return window.alert("La cantidad debe ser mayor que cero.");
    // Aviso si el stock quedaría negativo.
    if (cantidadFinal < 0 && Math.abs(cantidadFinal) > producto.stock) {
      const ok = window.confirm(
        `El stock de "${producto.nombre}" quedaría negativo (${producto.stock} → ${producto.stock + cantidadFinal}). ¿Continuar?`,
      );
      if (!ok) return;
    }
    try {
      await registrar.mutateAsync({ varianteId: producto.varianteId, tipo, cantidad: cantidadFinal, notas });
      onCerrar();
    } catch (e) {
      window.alert(`No se pudo registrar: ${(e as Error).message}`);
    }
  }

  return (
    <div onClick={onCerrar} style={overlay}>
      <div onClick={(e) => e.stopPropagation()} style={cajaModal}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, margin: 0, color: "var(--text-primary)" }}>
            Registrar movimiento
          </h3>
          <button onClick={onCerrar} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <AIcon name="x" size={18} />
          </button>
        </div>

        <label style={campoCol}>
          <span style={labelTxt}>Producto</span>
          <select value={productoId} onChange={(e) => setProductoId(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
            <option value="">Selecciona un producto…</option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} (stock: {p.stock})
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14 }}>
          <label style={campoCol}>
            <span style={labelTxt}>Tipo de movimiento</span>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimiento)} style={{ ...inputStyle, cursor: "pointer" }}>
              {TIPOS_MOV.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label style={campoCol}>
            <span style={labelTxt}>Cantidad</span>
            <input
              type="number"
              min={1}
              value={cantidad === 0 ? "" : cantidad}
              onChange={(e) => setCantidad(Number(e.target.value) || 0)}
              style={inputStyle}
            />
          </label>
        </div>

        {/* Dirección solo para ajuste */}
        {config.signo === 0 && (
          <div style={{ display: "flex", gap: 8 }}>
            {(["sumar", "restar"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDireccion(d)}
                style={{
                  flex: 1,
                  padding: "9px 0",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid " + (direccion === d ? "var(--coffee-700)" : "var(--border-default)"),
                  background: direccion === d ? "var(--coffee-700)" : "transparent",
                  color: direccion === d ? "var(--cream-100)" : "var(--ink-700)",
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                {d === "sumar" ? "Sumar (+)" : "Restar (−)"}
              </button>
            ))}
          </div>
        )}

        <label style={campoCol}>
          <span style={labelTxt}>Motivo / notas</span>
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={2}
            placeholder="Ej. Compra a proveedor, merma, conteo físico…"
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </label>

        {/* Resumen del efecto */}
        {producto && cantidad > 0 && (
          <div style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>
            Resultado: <strong>{producto.stock}</strong> → <strong>{producto.stock + cantidadFinal}</strong> unidades
          </div>
        )}

        <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
          <AdminButton variant="secondary" onClick={onCerrar} style={{ flex: 1 }}>
            Cancelar
          </AdminButton>
          <AdminButton iconLeft="check" onClick={onGuardar} disabled={registrar.isPending} style={{ flex: 1 }}>
            {registrar.isPending ? "Registrando…" : "Registrar"}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}

/* ---- Auxiliares ---- */
function Kpi({ label, valor, icon }: { label: string; valor: number; icon: string }) {
  return (
    <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
          {label}
        </span>
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: "var(--radius-sm)",
            background: "var(--surface-inset)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--coffee-600)",
          }}
        >
          <AIcon name={icon} size={18} />
        </span>
      </div>
      <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 32, color: "var(--text-primary)", lineHeight: 1 }}>
        {valor}
      </div>
    </Card>
  );
}

function Vacio({ texto }: { texto: string }) {
  return (
    <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>
      {texto}
    </div>
  );
}

const thStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
} as const;

const overlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(26,26,26,0.45)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 50,
  padding: 24,
} as const;

const cajaModal = {
  width: "100%",
  maxWidth: 480,
  background: "var(--surface-card)",
  borderRadius: "var(--radius-md)",
  boxShadow: "var(--shadow-pop, var(--shadow-card))",
  padding: 26,
  display: "flex",
  flexDirection: "column",
  gap: 16,
} as const;

const campoCol = { display: "flex", flexDirection: "column", gap: 7 } as const;

const inputStyle = {
  padding: "11px 13px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-sm)",
  fontFamily: "var(--font-sans)",
  fontSize: 14,
  color: "var(--text-primary)",
  background: "var(--surface-card)",
  outline: "none",
} as const;

const labelTxt = {
  fontFamily: "var(--font-sans)",
  fontWeight: 500,
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
} as const;
