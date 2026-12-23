import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionTitle, AdminButton, EstadoPedidoPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { BotonActivoPedido } from "../../componentes/pedido/BotonActivoPedido";
import { usePedidos } from "../../hooks/usePedidos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import type { EstadoPedido, OrigenPedido } from "../../dominio/modelos/pedido";

export const ORIGEN_LABEL: Record<OrigenPedido, string> = {
  web: "Web",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  manual: "Manual",
};

type Filtro = EstadoPedido | "all" | "desactivados";

const FILTROS: Array<[Filtro, string]> = [
  ["all", "Todos"],
  ["pendiente", "Pendiente"],
  ["confirmado", "Confirmado"],
  ["reservado", "Reservado"],
  ["pagado", "Pagado"],
  ["preparando", "Preparando"],
  ["enviado", "Enviado"],
  ["entregado", "Entregado"],
  ["cancelado", "Cancelado"],
  ["desactivados", "Desactivados"],
];

/** Lista de pedidos con filtro por estado. Los desactivados solo salen en su propio filtro. */
export function PedidosPage() {
  const navegar = useNavigate();
  const [filtro, setFiltro] = useState<Filtro>("all");
  const { data: pedidos = [], isLoading, isError, error } = usePedidos();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";

  const items = pedidos.filter((p) =>
    filtro === "desactivados" ? !p.activo : p.activo && (filtro === "all" || p.estado === filtro),
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div
        style={{
          display: "flex",
          alignItems: esMovil ? "stretch" : "flex-end",
          justifyContent: "space-between",
          flexDirection: esMovil ? "column" : "row",
          gap: esMovil ? 14 : 0,
        }}
      >
        <SectionTitle sub="Pedidos web y manuales (WhatsApp, Instagram, Facebook, teléfono, tienda).">Pedidos</SectionTitle>
        <AdminButton iconLeft="plus" onClick={() => navegar("/pedidos/nuevo")} style={esMovil ? { width: "100%", justifyContent: "center" } : undefined}>
          Crear pedido manual
        </AdminButton>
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
          <div style={{ minWidth: 820 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 1.4fr 1fr 0.6fr 1.1fr 1fr 0.6fr",
            gap: 12,
            padding: "13px 24px",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--surface-inset)",
          }}
        >
          {["Pedido", "Cliente", "Canal", "Items", "Estado", "Total", ""].map((h, i) => (
            <span key={i} style={thStyle}>
              {h}
            </span>
          ))}
        </div>

        {isLoading && <Vacio texto="Cargando pedidos…" />}
        {isError && <Vacio texto={`Error: ${(error as Error).message}`} />}
        {!isLoading && !isError && items.length === 0 && (
          <Vacio texto={filtro === "desactivados" ? "No hay pedidos desactivados." : "No hay pedidos. Crea el primero con “Crear pedido manual”."} />
        )}

        {!isLoading &&
          items.map((o, i) => (
            <div
              key={o.id}
              onClick={() => navegar(`/pedidos/${o.id}`)}
              style={{
                display: "grid",
                gridTemplateColumns: "1.2fr 1.4fr 1fr 0.6fr 1.1fr 1fr 0.6fr",
                gap: 12,
                alignItems: "center",
                padding: "15px 24px",
                borderBottom: i < items.length - 1 ? "1px solid var(--border-subtle)" : "none",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--overlay-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13, color: "var(--text-primary)" }}>{o.numero}</span>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, color: "var(--text-muted)" }}>{formatearFecha(o.fecha)}</span>
              </div>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{o.clienteNombre}</span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>{ORIGEN_LABEL[o.origen]}</span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{o.cantidadItems}</span>
              <EstadoPedidoPill estado={o.estado} size="sm" />
              <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>{formatearCRC(o.total)}</span>
              <span style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, color: "var(--text-faint)" }}>
                <BotonActivoPedido pedido={o} compacto />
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

const thStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
} as const;

function Vacio({ texto }: { texto: string }) {
  return (
    <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>
      {texto}
    </div>
  );
}
