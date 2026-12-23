import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, SectionTitle, AdminButton, EstadoCxcPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { InformeCancelado } from "../../componentes/InformeCancelado";
import { METODO_LABEL } from "../../componentes/informe/estilos";
import { useCuentaPorPedido, usePagos } from "../../hooks/useCobros";
import { usePedido } from "../../hooks/usePedidos";
import { estaSaldado } from "../../servicios/pedidoService";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";

/** Detalle de un pedido cancelado, es decir, pagado por completo (solo lectura), con el botón para generar su informe. */
export function CanceladoDetallePage() {
  const navegar = useNavigate();
  const { id = "" } = useParams<{ id: string }>();
  const pedidoQ = usePedido(id);
  const cuentaQ = useCuentaPorPedido(id);
  const pagosQ = usePagos(cuentaQ.data?.id ?? null);
  const [informeAbierto, setInformeAbierto] = useState(false);

  const falla = (pedidoQ.error ?? cuentaQ.error ?? pagosQ.error) as Error | null;
  if (falla) return <Vacio>Error: {falla.message}</Vacio>;
  // `isLoading` de los pagos es false si el pedido no tiene cuenta: en ese caso no hay abonos.
  if (pedidoQ.isLoading || cuentaQ.isLoading || pagosQ.isLoading) return <Vacio>Cargando pedido…</Vacio>;
  const pedido = pedidoQ.data;
  if (!pedido) return <Vacio>Pedido no encontrado.</Vacio>;
  if (!pedido.activo) return <Vacio>Este pedido está desactivado.</Vacio>;
  if (!estaSaldado(pedido.estado, cuentaQ.data?.saldoPendiente)) return <Vacio>Este pedido todavía tiene saldo pendiente.</Vacio>;

  const abonos = [...(pagosQ.data ?? [])].sort((a, b) => a.pagadoEn.localeCompare(b.pagadoEn));
  const actualizando = pedidoQ.isFetching || cuentaQ.isFetching || pagosQ.isFetching;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={() => navegar("/cancelados")} aria-label="Volver a cancelados" style={botonAtras}>
          <AIcon name="chevL" size={17} />
        </button>
        <SectionTitle sub={formatearFecha(pedido.fecha)}>{pedido.numero}</SectionTitle>
        <EstadoCxcPill estado="pagado" />
        <div style={{ marginLeft: "auto", display: "flex", gap: 10, flexWrap: "wrap" }}>
          <AdminButton variant="secondary" iconLeft="clipboard" onClick={() => navegar(`/pedidos/${pedido.id}`)}>
            Ver pedido
          </AdminButton>
          <AdminButton iconLeft="printer" onClick={() => setInformeAbierto(true)}>
            Generar informe
          </AdminButton>
        </div>
      </div>

      <Card style={{ display: "flex", gap: "14px 40px", flexWrap: "wrap" }}>
        <Dato label="Cliente" valor={pedido.clienteNombre} />
        <Dato label="Teléfono" valor={pedido.clienteTelefono ?? "—"} />
        <Dato label="Fecha del pedido" valor={formatearFecha(pedido.fecha)} />
        {pedido.notas && <Dato label="Notas" valor={pedido.notas} />}
      </Card>

      <Card pad={0}>
        <h3 style={tituloCard}>Artículos</h3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tabla, minWidth: 560 }}>
            <thead>
              <tr>
                <th style={{ ...celdaTitulo, paddingLeft: 24 }}>Agregado</th>
                <th style={celdaTitulo}>Artículo</th>
                <th style={{ ...celdaTitulo, textAlign: "center" }}>Cant.</th>
                <th style={{ ...celdaTitulo, textAlign: "right" }}>Precio</th>
                <th style={{ ...celdaTitulo, textAlign: "right", paddingRight: 24 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {pedido.items.map((it) => (
                <tr key={it.id}>
                  <td style={{ ...celda, paddingLeft: 24, whiteSpace: "nowrap" }}>{formatearFecha(it.agregadoEn)}</td>
                  <td style={{ ...celda, color: "var(--text-primary)" }}>
                    {it.productoNombre}
                    {it.presentacion && ` · ${it.presentacion}`}
                  </td>
                  <td style={{ ...celda, textAlign: "center" }}>{it.cantidad}</td>
                  <td style={{ ...celda, textAlign: "right" }}>{formatearCRC(it.precioUnitario)}</td>
                  <td style={{ ...celda, textAlign: "right", paddingRight: 24 }}>{formatearCRC(it.totalLinea)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px 24px", flexWrap: "wrap", padding: "14px 24px", fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-muted)" }}>
          {pedido.descuento > 0 && (
            <>
              <span>Subtotal {formatearCRC(pedido.subtotal)}</span>
              <span>Descuento − {formatearCRC(pedido.descuento)}</span>
            </>
          )}
          <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Total {formatearCRC(pedido.total)}</span>
        </div>
      </Card>

      {abonos.length > 0 && (
        <Card pad={0}>
          <h3 style={tituloCard}>Abonos recibidos</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ ...tabla, minWidth: 420 }}>
              <thead>
                <tr>
                  <th style={{ ...celdaTitulo, paddingLeft: 24 }}>Fecha</th>
                  <th style={celdaTitulo}>Pago</th>
                  <th style={celdaTitulo}>Referencia</th>
                  <th style={{ ...celdaTitulo, textAlign: "right", paddingRight: 24 }}>Monto</th>
                </tr>
              </thead>
              <tbody>
                {abonos.map((a) => (
                  <tr key={a.id}>
                    <td style={{ ...celda, paddingLeft: 24, whiteSpace: "nowrap" }}>{formatearFecha(a.pagadoEn)}</td>
                    <td style={celda}>{METODO_LABEL[a.metodo]}</td>
                    <td style={{ ...celda, overflowWrap: "anywhere" }}>{a.referencia ?? "—"}</td>
                    <td style={{ ...celda, textAlign: "right", paddingRight: 24, color: "var(--text-primary)" }}>{formatearCRC(a.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {informeAbierto && <InformeCancelado pedido={pedido} abonos={abonos} listo={!actualizando} onCerrar={() => setInformeAbierto(false)} />}
    </div>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)", overflowWrap: "anywhere" }}>{valor}</span>
    </div>
  );
}

function Vacio({ children }: { children: ReactNode }) {
  return <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{children}</div>;
}

const tituloCard = { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 18, margin: 0, padding: "18px 24px 10px", color: "var(--text-primary)" } as const;
const tabla = { width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" } as const;
const celdaTitulo = { padding: "10px 8px", textAlign: "left", fontWeight: 400, fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", borderBottom: "1px solid var(--border-subtle)" } as const;
const celda = { padding: "11px 8px", borderBottom: "1px solid var(--border-subtle)" } as const;
const botonAtras = {
  width: 36,
  height: 36,
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--border-default)",
  background: "var(--surface-card)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
} as const;
