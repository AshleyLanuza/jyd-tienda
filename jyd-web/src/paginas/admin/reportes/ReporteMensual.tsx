import { useState } from "react";
import { Card } from "../../../design-system/admin/primitivos";
import { useReporteMensual } from "../../../hooks/useReportes";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { formatearCRC } from "../../../utilidades/formato";
import { TIPO_GASTO_LABEL, type TipoGasto } from "../../../dominio/modelos/gasto";
import type { MesHistoria } from "../../../dominio/modelos/reporte";
import { Aviso, Centro, Kpi, SelectorMes } from "./comunes";
import { COLOR_NEGATIVO, COLOR_POSITIVO, td, th, titulo } from "./utilidades";

/**
 * Reporte mensual: ventas − costo de lo vendido − gastos = ganancia neta.
 * Más la evolución de los últimos 6 meses y los productos más vendidos del mes.
 */
export function ReporteMensual() {
  const hoy = new Date();
  const [periodo, setPeriodo] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const { data, isLoading, isError, error } = useReporteMensual(periodo.anio, periodo.mes);
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const apilado = bp !== "escritorio";

  const selector = <SelectorMes anio={periodo.anio} mes={periodo.mes} onCambiar={(anio, mes) => setPeriodo({ anio, mes })} />;

  if (isLoading) return <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>{selector}<Centro texto="Calculando el mes…" /></div>;
  if (isError) return <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>{selector}<Centro texto={`Error: ${(error as Error).message}`} /></div>;
  if (!data) return null;

  const colorNeta = data.gananciaNeta >= 0 ? COLOR_POSITIVO : COLOR_NEGATIVO;

  // Gastos del mes agrupados por tipo
  const gastosPorTipo = Object.entries(
    data.gastosDelMes.reduce<Record<string, number>>((acc, g) => ({ ...acc, [g.tipo]: (acc[g.tipo] ?? 0) + g.monto }), {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {selector}

      {data.lineasSinCosto > 0 && (
        <Aviso>
          <strong>{data.lineasSinCosto} productos vendidos este mes no tienen precio de compra.</strong> Su costo cuenta como ₡0, así que la ganancia sale más alta de lo real. Complétalo en Productos → Editar.
        </Aviso>
      )}

      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : bp === "tablet" ? "repeat(2,1fr)" : "repeat(4, 1fr)", gap: 18 }}>
        <Kpi label="Ventas del mes" valor={formatearCRC(data.ventas)} sub={`${data.pedidos} pedidos pagados o entregados`} icon="coins" />
        <Kpi label="Costo de lo vendido" valor={formatearCRC(data.costoVendido)} sub="Lo que costó adquirir lo vendido" icon="package" />
        <Kpi label="Gastos del mes" valor={formatearCRC(data.gastos)} sub={`${data.gastosDelMes.length} gastos registrados`} icon="alert" />
        <Kpi label="Ganancia neta" valor={formatearCRC(data.gananciaNeta)} sub={`Margen neto ${data.margenNeto}%`} icon="chart" color={colorNeta} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: apilado ? "1fr" : "1fr 1.3fr", gap: 18 }}>
        {/* Estado de resultados */}
        <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <h3 style={{ ...titulo, marginBottom: 10 }}>Resultado del mes</h3>
          <Linea label="Ventas" valor={data.ventas} />
          <Linea label="Costo de lo vendido" valor={-data.costoVendido} />
          <Linea label="Ganancia bruta" valor={data.gananciaBruta} total />
          {gastosPorTipo.length === 0 ? (
            <Linea label="Gastos" valor={0} />
          ) : (
            gastosPorTipo.map(([tipo, monto]) => <Linea key={tipo} label={`Gastos · ${TIPO_GASTO_LABEL[tipo as TipoGasto]}`} valor={-monto} />)
          )}
          <Linea label="Ganancia neta" valor={data.gananciaNeta} total fuerte color={colorNeta} />
        </Card>

        {/* Historia 6 meses */}
        <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={titulo}>Ganancia neta · últimos 6 meses</h3>
          <BarrasNeta datos={data.historia} />
        </Card>
      </div>

      {/* Más vendidos */}
      <Card pad={0}>
        <div style={{ padding: "18px 22px" }}>
          <h3 style={titulo}>Más vendidos del mes</h3>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 520, borderCollapse: "collapse", fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "var(--surface-inset)" }}>
                <th style={{ ...th, textAlign: "left" }}>Producto</th>
                <th style={th}>Unidades</th>
                <th style={th}>Ventas</th>
                <th style={th}>Ganancia</th>
              </tr>
            </thead>
            <tbody>
              {data.masVendidos.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ ...td, textAlign: "center", color: "var(--text-muted)", padding: 32 }}>
                    Sin ventas en este mes.
                  </td>
                </tr>
              )}
              {data.masVendidos.map((p) => (
                <tr key={p.nombre}>
                  <td style={{ ...td, textAlign: "left", color: "var(--text-primary)" }}>{p.nombre}</td>
                  <td style={td}>{p.unidades}</td>
                  <td style={td}>{formatearCRC(p.ventas)}</td>
                  <td style={{ ...td, color: p.ganancia >= 0 ? COLOR_POSITIVO : COLOR_NEGATIVO }}>{formatearCRC(p.ganancia)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Linea({ label, valor, total = false, fuerte = false, color }: { label: string; valor: number; total?: boolean; fuerte?: boolean; color?: string }) {
  const texto = valor < 0 ? `− ${formatearCRC(-valor)}` : formatearCRC(valor);
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        padding: "8px 0",
        borderTop: total ? "1px solid var(--border-default)" : "none",
        fontFamily: fuerte ? "var(--font-serif)" : "var(--font-sans)",
        fontSize: fuerte ? 18 : 14,
        fontWeight: total ? 600 : 400,
        color: "var(--text-primary)",
      }}
    >
      <span style={{ color: total ? "var(--text-primary)" : "var(--text-secondary)" }}>{label}</span>
      <span style={{ color: color ?? (valor < 0 ? "var(--text-secondary)" : "var(--text-primary)"), whiteSpace: "nowrap" }}>{texto}</span>
    </div>
  );
}

/** Barras de ganancia neta por mes; las pérdidas bajan de la línea cero. Tooltip con el detalle. */
function BarrasNeta({ datos }: { datos: MesHistoria[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const alto = 180;
  const max = Math.max(1, ...datos.map((d) => Math.max(0, d.neta)));
  const min = Math.min(0, ...datos.map((d) => d.neta));
  const rango = max - min || 1;
  const cero = (max / rango) * alto; // distancia desde arriba hasta la línea cero

  return (
    <div style={{ position: "relative" }}>
      <div style={{ position: "relative", height: alto, display: "flex", alignItems: "stretch", gap: 10 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: cero, borderTop: "1px solid var(--border-default)" }} />
        {datos.map((d, i) => {
          const h = (Math.abs(d.neta) / rango) * alto;
          const positivo = d.neta >= 0;
          return (
            <div
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ flex: 1, position: "relative", cursor: "default" }}
            >
              <div
                style={{
                  position: "absolute",
                  left: "18%",
                  right: "18%",
                  top: positivo ? cero - h : cero,
                  height: Math.max(h, d.neta !== 0 ? 2 : 0),
                  background: positivo ? "var(--coffee-600)" : COLOR_NEGATIVO,
                  opacity: hover !== null && hover !== i ? 0.5 : 1,
                  borderRadius: positivo ? "4px 4px 0 0" : "0 0 4px 4px",
                  transition: "opacity var(--t-hover)",
                }}
              />
              {hover === i && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "100%",
                    left: "50%",
                    transform: "translateX(-50%)",
                    zIndex: 5,
                    background: "var(--espresso-900)",
                    color: "var(--cream-100)",
                    padding: "8px 10px",
                    borderRadius: 8,
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    lineHeight: 1.6,
                    whiteSpace: "nowrap",
                    pointerEvents: "none",
                  }}
                >
                  <strong style={{ textTransform: "capitalize" }}>{d.mes}</strong>
                  <br />
                  Ventas {formatearCRC(d.ventas)}
                  <br />
                  Costo − {formatearCRC(d.costo)}
                  <br />
                  Gastos − {formatearCRC(d.gastos)}
                  <br />
                  <strong>Neta {formatearCRC(d.neta)}</strong>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        {datos.map((d, i) => (
          <div key={i} style={{ flex: 1, textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 11.5, color: hover === i ? "var(--text-primary)" : "var(--text-muted)", textTransform: "capitalize" }}>
            {d.mes}
            <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{compacto(d.neta)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** ₡229.000 -> "₡229k" para etiquetas bajo las barras. */
function compacto(v: number): string {
  const abs = Math.abs(v);
  const s = abs >= 1_000_000 ? `${(abs / 1_000_000).toFixed(1)}M` : abs >= 1000 ? `${Math.round(abs / 1000)}k` : String(Math.round(abs));
  return `${v < 0 ? "−" : ""}₡${s}`;
}
