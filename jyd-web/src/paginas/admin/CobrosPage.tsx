import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionTitle, EstadoCxcPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useClientesPorCobrar } from "../../hooks/useCobros";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import type { EstadoCxc } from "../../dominio/modelos/cobro";

const FILTROS: Array<[EstadoCxc | "all", string]> = [
  ["all", "Todos"],
  ["pendiente", "Pendientes"],
  ["parcial", "Parciales"],
  ["vencido", "Vencidos"],
];
const COLUMNAS = "1.8fr 0.8fr 1fr 1fr 1fr 1fr 1.1fr 0.3fr";

/** Cuentas por cobrar por cliente: cada fila suma sus pedidos con saldo pendiente. */
export function CobrosPage() {
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const navegar = useNavigate();
  const { data: clientes = [], isLoading, isError, error } = useClientesPorCobrar();
  const [filtro, setFiltro] = useState<EstadoCxc | "all">("all");

  const items = clientes.filter((c) => filtro === "all" || c.estado === filtro);

  const totales = useMemo(
    () => ({
      porCobrar: clientes.reduce((a, c) => a + c.saldo, 0),
      vencidos: clientes.filter((c) => c.estado === "vencido").length,
    }),
    [clientes],
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <SectionTitle sub="Clientes con saldo pendiente. Los pedidos ya pagados no se muestran.">Cuentas por cobrar</SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : bp === "tablet" ? "repeat(2, 1fr)" : "repeat(3, 1fr)", gap: 18 }}>
        <Kpi label="Total por cobrar" valor={formatearCRC(totales.porCobrar)} icon="coins" />
        <Kpi label="Clientes con saldo" valor={String(clientes.length)} icon="users" />
        <Kpi label="Clientes vencidos" valor={String(totales.vencidos)} icon="alert" />
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {FILTROS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFiltro(id)}
            style={{
              padding: "7px 13px",
              borderRadius: "var(--radius-pill)",
              border: "1px solid " + (filtro === id ? "var(--coffee-700)" : "var(--border-default)"),
              background: filtro === id ? "var(--surface-inset)" : "transparent",
              color: filtro === id ? "var(--text-primary)" : "var(--text-muted)",
              fontFamily: "var(--font-sans)",
              fontSize: 12.5,
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <Card pad={0}>
        <div style={{ overflowX: "auto" }}>
          <div style={{ minWidth: esMovil ? 880 : undefined }}>
            <div style={{ display: "grid", gridTemplateColumns: COLUMNAS, gap: 12, padding: "13px 24px", borderBottom: "1px solid var(--border-subtle)", background: "var(--surface-inset)" }}>
              {["Cliente", "Pedidos", "Total", "Abonado", "Saldo", "Vence", "Estado", ""].map((h) => (
                <span key={h} style={thStyle}>
                  {h}
                </span>
              ))}
            </div>

            {isLoading && <Vacio texto="Cargando clientes…" />}
            {isError && <Vacio texto={`Error: ${(error as Error).message}`} />}
            {!isLoading && !isError && items.length === 0 && (
              <Vacio texto={filtro === "all" ? "Ningún cliente tiene saldo pendiente." : "No hay clientes con este filtro."} />
            )}

            {items.map((c, i) => (
              <div
                key={c.clienteId}
                onClick={() => navegar(`/cobros/${c.clienteId}`)}
                style={{
                  display: "grid",
                  gridTemplateColumns: COLUMNAS,
                  gap: 12,
                  alignItems: "center",
                  padding: "15px 24px",
                  borderBottom: i < items.length - 1 ? "1px solid var(--border-subtle)" : "none",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--overlay-hover)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div>
                  <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>{c.nombre}</div>
                  <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>{c.telefono ?? "—"}</div>
                </div>
                <span style={celda}>{c.pedidos}</span>
                <span style={celda}>{formatearCRC(c.total)}</span>
                <span style={celda}>{formatearCRC(c.total - c.saldo)}</span>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>{formatearCRC(c.saldo)}</span>
                <span style={{ ...celda, fontSize: 13, color: "var(--text-muted)" }}>{formatearFecha(c.vence)}</span>
                <EstadoCxcPill estado={c.estado} size="sm" />
                <span style={{ textAlign: "right", color: "var(--text-faint)" }}>
                  <AIcon name="chevR" size={16} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

function Kpi({ label, valor, icon }: { label: string; valor: string; icon: string }) {
  return (
    <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
        <span style={{ width: 34, height: 34, borderRadius: "var(--radius-sm)", background: "var(--surface-inset)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--coffee-600)" }}>
          <AIcon name={icon} size={18} />
        </span>
      </div>
      <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 28, color: "var(--text-primary)", lineHeight: 1 }}>{valor}</div>
    </Card>
  );
}

const celda = { fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" } as const;
const thStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
} as const;

function Vacio({ texto }: { texto: string }) {
  return <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{texto}</div>;
}
