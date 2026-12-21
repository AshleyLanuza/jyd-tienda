import { useState, type CSSProperties } from "react";
import { Card } from "../../../design-system/admin/primitivos";
import { useReporteInventario } from "../../../hooks/useReportes";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { formatearCRC } from "../../../utilidades/formato";
import type { FilaValorInventario } from "../../../dominio/modelos/reporte";
import { Aviso, Centro, Kpi } from "./comunes";
import { COLOR_COSTO, COLOR_GANANCIA, COLOR_NEGATIVO, COLOR_POSITIVO, chip, td, th, titulo } from "./utilidades";

/**
 * Reportes · Valor del inventario.
 * Cuánto inventario hay disponible, cuánto se invirtió en él (costo de adquisición),
 * cuánto vale a precio de venta y la ganancia si se vende todo.
 */
export function ReporteInventario() {
  const { data, isLoading, isError, error } = useReporteInventario();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const [vista, setVista] = useState<"categoria" | "producto">("categoria");

  if (isLoading) return <Centro texto="Calculando inventario…" />;
  if (isError) return <Centro texto={`Error: ${(error as Error).message}`} />;
  if (!data) return null;

  const { total } = data;
  const filas = vista === "categoria" ? data.porCategoria : data.porProducto;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      {/* Aviso: sin precio de compra el costo cuenta como ₡0 y la ganancia sale inflada */}
      {data.productosSinCosto.length > 0 && (
        <Aviso>
            <strong>
              {data.productosSinCosto.length} de {data.productosConStock} productos no tienen precio de compra registrado.
            </strong>{" "}
            Su costo cuenta como ₡0, así que el monto invertido sale más bajo y la ganancia más alta de lo real. Complétalo en Productos → Editar:{" "}
            {data.productosSinCosto.join(", ")}.
        </Aviso>
      )}

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : bp === "tablet" ? "repeat(2,1fr)" : "repeat(4, 1fr)", gap: 18 }}>
        <Kpi
          label="Inventario disponible"
          valor={`${total.unidades.toLocaleString("es-CR")} uds`}
          sub={`${data.productosConStock} productos${data.unidadesReservadas > 0 ? ` · ${data.unidadesReservadas} uds reservadas aparte` : ""}`}
          icon="boxes"
        />
        <Kpi label="Monto invertido" valor={formatearCRC(total.costo)} sub="Costo de adquirir los artículos" icon="coins" />
        <Kpi label="Valor a precio de venta" valor={formatearCRC(total.venta)} sub="Si se vende todo al precio actual" icon="tag" />
        <Kpi
          label="Ganancia potencial"
          valor={formatearCRC(total.ganancia)}
          sub={`Venta − costo · margen ${data.margen}%`}
          icon="chart"
          color={total.ganancia >= 0 ? COLOR_POSITIVO : COLOR_NEGATIVO}
        />
      </div>

      {/* Composición del valor de venta: costo + ganancia */}
      <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h3 style={titulo}>¿De qué se compone el valor de venta?</h3>
        <BarraComposicion costo={total.costo} ganancia={total.ganancia} />
      </Card>

      {/* Desglose */}
      <Card pad={0}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "18px 22px" }}>
          <h3 style={titulo}>Desglose</h3>
          <div style={{ display: "flex", gap: 6 }}>
            {(["categoria", "producto"] as const).map((v) => (
              <button key={v} onClick={() => setVista(v)} style={chip(vista === v)}>
                {v === "categoria" ? "Por categoría" : "Por producto"}
              </button>
            ))}
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 620, borderCollapse: "collapse", fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "var(--surface-inset)" }}>
                <th style={{ ...th, textAlign: "left" }}>{vista === "categoria" ? "Categoría" : "Producto"}</th>
                <th style={th}>Unidades</th>
                <th style={th}>Invertido</th>
                <th style={th}>Valor venta</th>
                <th style={th}>Ganancia</th>
                <th style={th}>Margen</th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ ...td, textAlign: "center", color: "var(--text-muted)", padding: 32 }}>
                    No hay inventario disponible.
                  </td>
                </tr>
              )}
              {filas.map((f) => (
                <Fila key={f.nombre} f={f} />
              ))}
              {filas.length > 0 && <Fila f={total} fuerte />}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Fila({ f, fuerte = false }: { f: FilaValorInventario; fuerte?: boolean }) {
  const estilo: CSSProperties = fuerte ? { ...td, fontWeight: 700, borderTop: "2px solid var(--border-default)", borderBottom: "none" } : td;
  const margen = f.venta > 0 ? Math.round((f.ganancia / f.venta) * 100) : 0;
  return (
    <tr>
      <td style={{ ...estilo, textAlign: "left", color: "var(--text-primary)" }}>{f.nombre}</td>
      <td style={estilo}>{f.unidades.toLocaleString("es-CR")}</td>
      <td style={estilo}>{formatearCRC(f.costo)}</td>
      <td style={estilo}>{formatearCRC(f.venta)}</td>
      <td style={{ ...estilo, color: f.ganancia >= 0 ? COLOR_POSITIVO : COLOR_NEGATIVO }}>{formatearCRC(f.ganancia)}</td>
      <td style={estilo}>{margen}%</td>
    </tr>
  );
}

/** Barra 100%: qué parte del valor de venta es costo recuperado y qué parte es ganancia. */
function BarraComposicion({ costo, ganancia }: { costo: number; ganancia: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const venta = costo + Math.max(0, ganancia);
  if (venta <= 0) return <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>Sin inventario disponible.</span>;

  const segmentos = [
    { id: "costo", label: "Costo de adquisición", valor: costo, color: COLOR_COSTO },
    { id: "ganancia", label: "Ganancia", valor: Math.max(0, ganancia), color: COLOR_GANANCIA },
  ].filter((s) => s.valor > 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", gap: 2, height: 28 }}>
        {segmentos.map((s, i) => {
          const pct = (s.valor / venta) * 100;
          return (
            <div
              key={s.id}
              onMouseEnter={() => setHover(s.id)}
              onMouseLeave={() => setHover(null)}
              title={`${s.label}: ${formatearCRC(s.valor)} (${Math.round(pct)}%)`}
              style={{
                width: `${pct}%`,
                background: s.color,
                opacity: hover && hover !== s.id ? 0.55 : 1,
                borderRadius: i === 0 ? (segmentos.length === 1 ? 4 : "4px 0 0 4px") : "0 4px 4px 0",
                transition: "opacity var(--t-hover)",
                cursor: "default",
              }}
            />
          );
        })}
      </div>
      {/* Leyenda con valores (la identidad nunca depende solo del color) */}
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>
        {segmentos.map((s) => (
          <span key={s.id} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color }} />
            {s.label}
            <strong style={{ color: "var(--text-primary)" }}>{formatearCRC(s.valor)}</strong>
            <span style={{ color: "var(--text-muted)" }}>{Math.round((s.valor / venta) * 100)}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}



