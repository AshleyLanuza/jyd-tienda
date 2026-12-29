import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionTitle, EstadoPedidoPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useDashboard } from "../../hooks/useDashboard";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useAuth } from "../../contextos/AuthContext";
import { formatearCRC } from "../../utilidades/formato";
import type { PuntoMes, SegmentoCanal } from "../../dominio/modelos/dashboard";

/**
 * Resumen (dashboard). Cada métrica lleva un ícono ⓘ que explica qué muestra y
 * cómo se calcula. Los datos vienen de dashboardService (pedidos, cuentas, etc.).
 */
export function ResumenPage() {
  const navegar = useNavigate();
  const { nombreCompleto } = useAuth();
  const { data, isLoading, isError, error } = useDashboard();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const apilado = bp !== "escritorio"; // movil + tablet: grillas de 2 columnas pasan a 1

  if (isLoading) return <Centro texto="Cargando resumen…" />;
  if (isError) return <Centro texto={`Error: ${(error as Error).message}`} />;
  if (!data) return null;

  const saludo = nombreCompleto ? nombreCompleto.split(" ")[0] : "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      <SectionTitle sub="Resumen del negocio · datos en vivo">{saludo ? `Hola, ${saludo}` : "Resumen"}</SectionTitle>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : bp === "tablet" ? "repeat(2,1fr)" : "repeat(3, 1fr)", gap: 18 }}>
        <Kpi
          label="Ventas del mes"
          valor={formatearCRC(data.ventasMes)}
          icon="coins"
          info="Suma del total de los pedidos en estado Pagado o Entregado cuya fecha cae en el mes actual."
        />
        <Kpi
          label="Pedidos del mes"
          valor={String(data.pedidosMes)}
          icon="clipboard"
          info="Cantidad de pedidos creados este mes (no incluye los cancelados)."
        />
        <Kpi
          label="Ticket promedio"
          valor={formatearCRC(data.ticketPromedio)}
          icon="tag"
          info="Ventas del mes ÷ número de pedidos pagados o entregados del mes."
        />
        <Kpi
          label="Clientes nuevos"
          valor={String(data.clientesNuevosMes)}
          icon="users"
          info="Clientes registrados durante el mes actual."
        />
        <Kpi
          label="Total por cobrar"
          valor={formatearCRC(data.totalPorCobrar)}
          icon="coins"
          info="Suma de los saldos pendientes de todas las cuentas por cobrar que no están saldadas."
        />
        <Kpi
          label="Productos con stock bajo"
          valor={String(data.productosStockBajo)}
          icon="alert"
          info="Productos con 6 unidades o menos disponibles."
        />
        <Kpi
          label="Valor del inventario"
          valor={formatearCRC(data.valorInventario)}
          icon="boxes"
          info="Cuánto te costó el stock disponible: suma de (precio de costo × unidades en stock) de cada producto."
        />
        <Kpi
          label="Ganancia potencial"
          valor={formatearCRC(data.gananciaPotencial)}
          icon="coins"
          info="Ganancia estimada si vendes todo el stock actual al precio vigente: suma de (precio − costo) × unidades en stock."
        />
        <Kpi
          label="Margen promedio"
          valor={`${data.margenPromedio}%`}
          icon="tag"
          info="Margen sobre el valor de venta del inventario: ganancia potencial ÷ (precio de venta × unidades en stock)."
        />
      </div>

      {/* Gráficos */}
      <div style={{ display: "grid", gridTemplateColumns: apilado ? "1fr" : "1.6fr 1fr", gap: 18 }}>
        <Card>
          <Encabezado titulo="Ventas por mes" info="Total de ventas (pedidos Pagados o Entregados) por mes, en los últimos 6 meses." />
          <BarChart datos={data.ventasPorMes} />
        </Card>
        <Card>
          <Encabezado titulo="Pedidos por canal" info="Número de pedidos según su canal de origen (Web, WhatsApp, Instagram, Facebook, Manual). Excluye cancelados." />
          {data.pedidosPorCanal.length === 0 ? (
            <Vacio texto="Sin pedidos aún." />
          ) : (
            <Donut segmentos={data.pedidosPorCanal} />
          )}
        </Card>
      </div>

      {/* Listas */}
      <div style={{ display: "grid", gridTemplateColumns: apilado ? "1fr" : "1.6fr 1fr", gap: 18 }}>
        <Card pad={0}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid var(--border-subtle)" }}>
            <Encabezado titulo="Pedidos recientes" info="Los últimos 5 pedidos registrados, del más nuevo al más antiguo." sinMargen />
            <a onClick={() => navegar("/pedidos")} style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--coffee-700)", cursor: "pointer" }}>
              Ver todos
            </a>
          </div>
          {data.pedidosRecientes.length === 0 ? (
            <Vacio texto="Sin pedidos." />
          ) : (
            data.pedidosRecientes.map((o, i) => (
              <div
                key={o.id}
                onClick={() => navegar(`/pedidos/${o.id}`)}
                style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr auto auto" : "1.1fr 1.4fr 1.1fr 0.9fr", gap: 12, alignItems: "center", padding: "14px 24px", borderBottom: i < data.pedidosRecientes.length - 1 ? "1px solid var(--border-subtle)" : "none", cursor: "pointer" }}
              >
                <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--text-primary)" }}>{o.numero}</span>
                {!esMovil && <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{o.cliente}</span>}
                <EstadoPedidoPill estado={o.estado} size="sm" />
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)", textAlign: "right" }}>{formatearCRC(o.total)}</span>
              </div>
            ))
          )}
        </Card>

        <Card pad={0}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "20px 24px", borderBottom: "1px solid var(--border-subtle)" }}>
            <AIcon name="alert" size={18} color="var(--warning-500)" />
            <Encabezado titulo="Stock bajo" info="Productos con 6 unidades o menos, ordenados del más crítico al menos." sinMargen />
          </div>
          {data.stockBajo.length === 0 ? (
            <Vacio texto="Todo con stock saludable." />
          ) : (
            data.stockBajo.map((p, i) => (
              <div key={p.nombre} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 24px", borderBottom: i < data.stockBajo.length - 1 ? "1px solid var(--border-subtle)" : "none" }}>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{p.nombre}</span>
                <span style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 13, color: p.stock === 0 ? "var(--danger-500)" : "var(--warning-500)" }}>{p.stock} u.</span>
              </div>
            ))
          )}
        </Card>
      </div>

      {/* Más vendidos */}
      <Card pad={0}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border-subtle)" }}>
          <Encabezado titulo="Productos más vendidos" info="Productos ordenados por unidades vendidas (suma de cantidades en pedidos no cancelados). Ingresos = suma de las líneas de esos pedidos." sinMargen />
        </div>
        {data.masVendidos.length === 0 ? (
          <Vacio texto="Aún no hay ventas registradas." />
        ) : (
          data.masVendidos.map((b, i) => {
            const max = Math.max(...data.masVendidos.map((x) => x.ingresos), 1);
            return (
              <div key={b.nombre} style={{ display: "grid", gridTemplateColumns: esMovil ? "26px 1fr auto" : "26px 1.6fr 2fr 1fr", gap: 16, alignItems: "center", padding: "16px 24px", borderBottom: i < data.masVendidos.length - 1 ? "1px solid var(--border-subtle)" : "none" }}>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 17, color: "var(--text-faint)" }}>{i + 1}</span>
                <div>
                  <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>{b.nombre}</div>
                  <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>{b.unidades} u. vendidas</div>
                </div>
                {!esMovil && (
                  <div style={{ height: 8, background: "var(--surface-inset)", borderRadius: 999, overflow: "hidden" }}>
                    <div style={{ width: `${(b.ingresos / max) * 100}%`, height: "100%", background: "linear-gradient(90deg, var(--coffee-500), var(--gold-500))", borderRadius: 999 }} />
                  </div>
                )}
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)", textAlign: "right" }}>{formatearCRC(b.ingresos)}</span>
              </div>
            );
          })
        )}
      </Card>
    </div>
  );
}

/* ---- Ícono de info con tooltip ---- */
function InfoTip({ texto }: { texto: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <span
      style={{ position: "relative", display: "inline-flex", cursor: "help" }}
      onMouseEnter={() => setAbierto(true)}
      onMouseLeave={() => setAbierto(false)}
    >
      <AIcon name="info" size={14} color="var(--text-muted)" />
      {abierto && (
        <span
          style={{
            position: "absolute",
            top: "150%",
            right: 0,
            zIndex: 40,
            width: 250,
            background: "var(--espresso-900)",
            color: "var(--cream-100)",
            padding: "10px 12px",
            borderRadius: 8,
            fontFamily: "var(--font-sans)",
            fontSize: 12,
            lineHeight: 1.5,
            boxShadow: "var(--shadow-pop, var(--shadow-card))",
          }}
        >
          {texto}
        </span>
      )}
    </span>
  );
}

function Kpi({ label, valor, icon, info }: { label: string; valor: string; icon: string; info: string }) {
  return (
    <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
          {label}
          <InfoTip texto={info} />
        </span>
        <span style={{ width: 34, height: 34, borderRadius: "var(--radius-sm)", background: "var(--surface-inset)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--coffee-600)" }}>
          <AIcon name={icon} size={18} />
        </span>
      </div>
      <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 30, color: "var(--text-primary)", lineHeight: 1 }}>{valor}</div>
    </Card>
  );
}

function Encabezado({ titulo, info, sinMargen = false }: { titulo: string; info: string; sinMargen?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: sinMargen ? 0 : 12 }}>
      <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 19, color: "var(--text-primary)", margin: 0 }}>{titulo}</h3>
      <InfoTip texto={info} />
    </div>
  );
}

/* ---- Gráfico de barras (ventas por mes) ---- */
function BarChart({ datos, height = 220 }: { datos: PuntoMes[]; height?: number }) {
  const max = Math.max(...datos.map((d) => d.valor), 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 16, height, paddingTop: 10 }}>
      {datos.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, height: "100%", justifyContent: "flex-end" }}>
          <div
            title={formatearCRC(d.valor)}
            style={{
              width: "100%",
              maxWidth: 46,
              height: `${(d.valor / max) * 100}%`,
              minHeight: 2,
              background: i === datos.length - 1 ? "var(--coffee-600)" : "linear-gradient(180deg, var(--beige-400), var(--beige-500))",
              borderRadius: "var(--radius-sm) var(--radius-sm) 0 0",
              transition: "height var(--dur-slow, .5s) var(--ease-out)",
            }}
          />
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, color: "var(--text-muted)" }}>{d.mes}</span>
        </div>
      ))}
    </div>
  );
}

/* ---- Dona (pedidos por canal) ---- */
function Donut({ segmentos, size = 150 }: { segmentos: SegmentoCanal[]; size?: number }) {
  const total = segmentos.reduce((a, s) => a + s.valor, 0) || 1;
  const stops = segmentos
    .map((s, i) => {
      const previo = segmentos.slice(0, i).reduce((a, x) => a + x.valor, 0);
      const ini = (previo / total) * 100;
      const fin = ((previo + s.valor) / total) * 100;
      return `${s.color} ${ini}% ${fin}%`;
    })
    .join(", ");
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
      <div style={{ width: size, height: size, borderRadius: "50%", background: `conic-gradient(${stops})`, flex: "none", position: "relative" }}>
        <div style={{ position: "absolute", inset: 18, borderRadius: "50%", background: "var(--surface-card)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 24, color: "var(--text-primary)" }}>{total}</span>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 10.5, color: "var(--text-muted)" }}>pedidos</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {segmentos.map((s) => (
          <div key={s.canal} style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <span style={{ width: 11, height: 11, borderRadius: 3, background: s.color }} />
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)", minWidth: 80 }}>{s.canal}</span>
            <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--text-primary)" }}>{s.valor}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Centro({ texto }: { texto: string }) {
  return <div style={{ padding: "60px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{texto}</div>;
}
function Vacio({ texto }: { texto: string }) {
  return <div style={{ padding: "32px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-muted)" }}>{texto}</div>;
}
