import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionTitle, AdminButton, EstadoCxcPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useCuentasPorCobrar } from "../../hooks/useCobros";
import { ModalPago } from "../../componentes/ModalPago";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import type { CuentaPorCobrar, EstadoCxc } from "../../dominio/modelos/cobro";

const FILTROS: Array<[EstadoCxc | "all", string]> = [
  ["all", "Todas"],
  ["pendiente", "Pendientes"],
  ["parcial", "Parciales"],
  ["vencido", "Vencidas"],
  ["pagado", "Pagadas"],
];

/** Pantalla de Cuentas por Cobrar: saldos, vencimientos y registro de pagos. */
export function CobrosPage() {
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const navegar = useNavigate();
  const { data: cuentas = [], isLoading, isError, error } = useCuentasPorCobrar();
  const [filtro, setFiltro] = useState<EstadoCxc | "all">("all");
  const [pagar, setPagar] = useState<CuentaPorCobrar | null>(null);

  const items = cuentas.filter((c) => filtro === "all" || c.estado === filtro);

  const totales = useMemo(() => {
    const porCobrar = cuentas.filter((c) => c.estado !== "pagado").reduce((a, c) => a + c.saldoPendiente, 0);
    const vencidas = cuentas.filter((c) => c.estado === "vencido").length;
    const pendientes = cuentas.filter((c) => c.estado !== "pagado").length;
    return { porCobrar, vencidas, pendientes };
  }, [cuentas]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <SectionTitle sub="Saldos de clientes, pagos parciales y vencimientos.">Cuentas por cobrar</SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : bp === "tablet" ? "repeat(2, 1fr)" : "repeat(3, 1fr)", gap: 18 }}>
        <Kpi label="Total por cobrar" valor={formatearCRC(totales.porCobrar)} icon="coins" />
        <Kpi label="Cuentas pendientes" valor={String(totales.pendientes)} icon="clipboard" />
        <Kpi label="Vencidas" valor={String(totales.vencidas)} icon="alert" />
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
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 1.4fr 1fr 1fr 1fr 1.1fr 1fr",
            gap: 12,
            padding: "13px 24px",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--surface-inset)",
          }}
        >
          {["Pedido", "Cliente", "Monto", "Saldo", "Vence", "Estado", "Acción"].map((h, i) => (
            <span key={i} style={{ ...thStyle, textAlign: i === 6 ? "right" : "left" }}>
              {h}
            </span>
          ))}
        </div>

        {isLoading && <Vacio texto="Cargando cuentas…" />}
        {isError && <Vacio texto={`Error: ${(error as Error).message}`} />}
        {!isLoading && !isError && items.length === 0 && (
          <Vacio texto="No hay cuentas por cobrar. Se generan desde el detalle de un pedido." />
        )}

        {!isLoading &&
          items.map((c, i) => (
            <div
              key={c.id}
              onClick={() => navegar(`/cobros/${c.id}`)}
              style={{
                display: "grid",
                gridTemplateColumns: "1.1fr 1.4fr 1fr 1fr 1fr 1.1fr 1fr",
                gap: 12,
                alignItems: "center",
                padding: "15px 24px",
                borderBottom: i < items.length - 1 ? "1px solid var(--border-subtle)" : "none",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--overlay-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  navegar(`/pedidos/${c.pedidoId}`);
                }}
                style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--coffee-700)", cursor: "pointer" }}
              >
                {c.pedidoNumero}
              </span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{c.clienteNombre}</span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{formatearCRC(c.montoOriginal)}</span>
              <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: c.saldoPendiente > 0 ? "var(--text-primary)" : "var(--success-600, #46603F)" }}>
                {formatearCRC(c.saldoPendiente)}
              </span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>{formatearFecha(c.fechaVencimiento)}</span>
              <EstadoCxcPill estado={c.estado} size="sm" />
              <div style={{ display: "flex", justifyContent: "flex-end" }} onClick={(e) => e.stopPropagation()}>
                <AdminButton
                  size="sm"
                  variant={c.estado !== "pagado" ? "primary" : "secondary"}
                  iconLeft={c.estado !== "pagado" ? "coins" : "clipboard"}
                  onClick={() => setPagar(c)}
                >
                  {c.estado !== "pagado" ? "Pago" : "Ver"}
                </AdminButton>
              </div>
            </div>
          ))}
        </div>
       </div>
      </Card>

      {pagar && <ModalPago cuentaId={pagar.id} saldo={pagar.saldoPendiente} onCerrar={() => setPagar(null)} />}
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
