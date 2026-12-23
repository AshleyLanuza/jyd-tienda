import { useNavigate } from "react-router-dom";
import { Card, SectionTitle } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { usePedidos } from "../../hooks/usePedidos";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";

const COLUMNAS = "1.2fr 1.6fr 1fr 1fr 0.3fr";

/**
 * Pedidos cancelados = pagados por completo (los que ya salieron de Cobros), no los anulados.
 * Los desactivados no salen aquí, igual que en el resto del panel.
 */
export function CanceladosPage() {
  const navegar = useNavigate();
  const { data: pedidos = [], isLoading, isError, error } = usePedidos();
  const items = pedidos.filter((p) => p.activo && p.saldado);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <SectionTitle sub="Pedidos pagados por completo. Selecciona uno para ver su detalle y generar el informe.">Pedidos cancelados</SectionTitle>

      <Card pad={0}>
        <div style={{ overflowX: "auto" }}>
          <div style={{ minWidth: 600 }}>
            <div style={{ display: "grid", gridTemplateColumns: COLUMNAS, gap: 12, padding: "13px 24px", borderBottom: "1px solid var(--border-subtle)", background: "var(--surface-inset)" }}>
              {["Pedido", "Cliente", "Fecha", "Monto", ""].map((h) => (
                <span key={h} style={thStyle}>
                  {h}
                </span>
              ))}
            </div>

            {isLoading && <Vacio texto="Cargando pedidos…" />}
            {isError && <Vacio texto={`Error: ${(error as Error).message}`} />}
            {!isLoading && !isError && items.length === 0 && <Vacio texto="No hay pedidos cancelados." />}

            {items.map((p, i) => (
              <div
                key={p.id}
                onClick={() => navegar(`/cancelados/${p.id}`)}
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
                <span style={{ ...celda, fontWeight: 500, color: "var(--text-primary)" }}>{p.numero}</span>
                <span style={celda}>{p.clienteNombre}</span>
                <span style={celda}>{formatearFecha(p.fecha)}</span>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>{formatearCRC(p.total)}</span>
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
