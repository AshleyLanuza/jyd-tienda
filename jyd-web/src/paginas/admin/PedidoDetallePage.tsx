import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, SectionTitle, AdminButton, EstadoPedidoPill, EstadoCxcPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { usePedido, useCambiarEstadoPedido } from "../../hooks/usePedidos";
import { useCuentaPorPedido, useCrearCuenta, usePagos } from "../../hooks/useCobros";
import { ModalPago } from "../../componentes/ModalPago";
import { InformePedido } from "../../componentes/InformePedido";
import { BotonActivoPedido } from "../../componentes/pedido/BotonActivoPedido";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import { ORIGEN_LABEL } from "../../componentes/pedido/constantes";
import type { EstadoPedido } from "../../dominio/modelos/pedido";

// Flujo lineal (sin "cancelado", que es una acción aparte).
const FLUJO: EstadoPedido[] = ["pendiente", "confirmado", "reservado", "pagado", "preparando", "enviado", "entregado"];
const ETIQUETA: Record<EstadoPedido, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  reservado: "Reservado",
  pagado: "Pagado",
  preparando: "Preparando",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/** Detalle del pedido: productos, totales, cliente y flujo de 8 estados. */
export function PedidoDetallePage() {
  const navegar = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: pedido, isLoading } = usePedido(id ?? null);
  const cambiarEstado = useCambiarEstadoPedido();
  const { data: cuenta } = useCuentaPorPedido(id ?? null);
  const crearCuenta = useCrearCuenta();
  const { data: pagos } = usePagos(cuenta?.id ?? null);
  const [pagoAbierto, setPagoAbierto] = useState(false);
  const [avisoPago, setAvisoPago] = useState<string>();
  const [informeAbierto, setInformeAbierto] = useState(false);
  const bp = useBreakpoint();
  const esEscritorio = bp === "escritorio";

  if (isLoading) return <Vacio texto="Cargando pedido…" />;
  if (!pedido) return <Vacio texto="Pedido no encontrado." />;

  const idxActual = FLUJO.indexOf(pedido.estado);
  const telefonoWhatsApp = pedido.clienteTelefono?.replace(/\D/g, "");

  const pagadoConSaldo = pedido.activo && pedido.estado === "pagado" && !!cuenta && cuenta.saldoPendiente > 0;

  function cambiar(estado: EstadoPedido) {
    // Con saldo pendiente no basta cambiar el estado: se pide el pago, que lo pasa a Pagado.
    if (estado === "pagado" && cuenta && cuenta.saldoPendiente > 0) {
      setAvisoPago("Para marcarlo como Pagado, registra el pago del saldo.");
      setPagoAbierto(true);
      return;
    }
    if (estado === "entregado") {
      if (!window.confirm("Marcar como entregado descontará el stock de los productos. ¿Continuar?")) return;
    }
    if (estado === "cancelado") {
      if (!window.confirm("¿Cancelar el pedido? Se liberarán las reservas de inventario.")) return;
    }
    cambiarEstado.mutate(
      { id: pedido!.id, estado },
      { onError: (e) => window.alert(`No se pudo cambiar el estado: ${(e as Error).message}`) },
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => navegar("/pedidos")} style={botonAtras}>
          <AIcon name="chevL" size={17} />
        </button>
        <SectionTitle sub={`${formatearFecha(pedido.fecha)} · ${ORIGEN_LABEL[pedido.origen]}`}>{pedido.numero}</SectionTitle>
        <div style={{ marginLeft: "auto" }}>
          <EstadoPedidoPill estado={pedido.estado} />
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {pedido.activo && cuenta && pagos && (
          <AdminButton size="sm" iconLeft="share" onClick={() => setInformeAbierto(true)}>
            Compartir
          </AdminButton>
        )}
        {pedido.activo && pedido.estado !== "cancelado" && (
          <AdminButton variant="secondary" size="sm" iconLeft="edit" onClick={() => navegar(`/pedidos/${pedido.id}/editar`)}>
            Editar
          </AdminButton>
        )}
        <BotonActivoPedido pedido={pedido} />
      </div>

      {!pedido.activo && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderRadius: "var(--radius-sm)", background: "#EFDED9", color: "#8A4435", fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
          <AIcon name="eyeOff" size={16} style={{ flex: "none" }} />
          Pedido desactivado: no suma en ventas, cobros ni reportes. Actívalo para poder modificarlo.
        </div>
      )}

      {pagadoConSaldo && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "12px 16px", borderRadius: "var(--radius-sm)", background: "#EFDED9", color: "#8A4435", fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
          <AIcon name="alert" size={16} style={{ flex: "none" }} />
          <span style={{ flex: "1 1 240px" }}>Dice Pagado, pero falta registrar {formatearCRC(cuenta.saldoPendiente)}. Por eso sigue apareciendo en Cobros.</span>
          <AdminButton size="sm" iconLeft="coins" onClick={() => setPagoAbierto(true)}>
            Registrar pago
          </AdminButton>
        </div>
      )}

      {/* Flujo de estados */}
      <Card>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 8 }}>
          <h3 style={tituloCard}>Flujo del pedido</h3>
          {pedido.estado === "reservado" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--gold-600)", background: "rgba(197,165,114,0.16)", padding: "5px 12px", borderRadius: 999 }}>
              <AIcon name="tag" size={13} /> Inventario reservado hasta confirmar el pago
            </span>
          )}
        </div>

        {/* Stepper */}
        <div style={{ display: "flex", alignItems: "center", gap: 0, flexWrap: "wrap" }}>
          {FLUJO.map((s, i) => {
            const hecho = i <= idxActual && idxActual >= 0;
            return (
              <div key={s} style={{ display: "flex", alignItems: "center" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, width: 86 }}>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 999,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: hecho ? "var(--coffee-700)" : "var(--surface-inset)",
                      color: hecho ? "var(--cream-100)" : "var(--text-muted)",
                      border: "1px solid " + (hecho ? "var(--coffee-700)" : "var(--border-default)"),
                    }}
                  >
                    {hecho ? <AIcon name="check" size={15} /> : <span style={{ fontFamily: "var(--font-sans)", fontSize: 12 }}>{i + 1}</span>}
                  </span>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, color: hecho ? "var(--text-primary)" : "var(--text-muted)", textAlign: "center" }}>{ETIQUETA[s]}</span>
                </div>
                {i < FLUJO.length - 1 && <span style={{ width: 26, height: 2, background: i < idxActual ? "var(--coffee-700)" : "var(--border-default)", marginTop: -22 }} />}
              </div>
            );
          })}
        </div>

        {/* Cambiar estado */}
        <div style={{ display: "flex", gap: 8, marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--border-subtle)", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>Cambiar estado:</span>
          {(Object.keys(ETIQUETA) as EstadoPedido[]).map((s) => (
            <button
              key={s}
              onClick={() => cambiar(s)}
              disabled={!pedido.activo || cambiarEstado.isPending || s === pedido.estado}
              style={{
                padding: "6px 12px",
                borderRadius: "var(--radius-pill)",
                border: "1px solid " + (s === pedido.estado ? "var(--coffee-700)" : "var(--border-default)"),
                background: s === pedido.estado ? "var(--coffee-700)" : "transparent",
                color: s === pedido.estado ? "var(--cream-100)" : "var(--text-secondary)",
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                cursor: s === pedido.estado || !pedido.activo ? "default" : "pointer",
                opacity: pedido.activo ? 1 : 0.55,
              }}
            >
              {ETIQUETA[s]}
            </button>
          ))}
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: esEscritorio ? "1.6fr 1fr" : "1fr", gap: 18, alignItems: "start" }}>
        {/* Productos */}
        <Card pad={0}>
          <h3 style={{ ...tituloCard, padding: "20px 24px", borderBottom: "1px solid var(--border-subtle)" }}>Productos</h3>
          {pedido.items.map((l, i) => (
            <div key={l.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 24px", borderBottom: i < pedido.items.length - 1 ? "1px solid var(--border-subtle)" : "none" }}>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>
                {l.productoNombre}
                <span style={{ display: "block", fontSize: 12, color: "var(--text-muted)" }}>Agregado {formatearFecha(l.agregadoEn)}</span>
              </span>
              <span style={{ display: "flex", gap: 24, alignItems: "center" }}>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>x{l.cantidad}</span>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)", minWidth: 84, textAlign: "right" }}>{formatearCRC(l.totalLinea)}</span>
              </span>
            </div>
          ))}
          <div style={{ padding: "18px 24px", display: "flex", flexDirection: "column", gap: 8 }}>
            <Fila k="Subtotal" v={formatearCRC(pedido.subtotal)} />
            <Fila k="Descuento" v={"− " + formatearCRC(pedido.descuento)} />
            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 10, borderTop: "1px solid var(--border-subtle)" }}>
              <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>Total</span>
              <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 20, color: "var(--text-primary)" }}>{formatearCRC(pedido.total)}</span>
            </div>
          </div>
        </Card>

        {/* Cliente */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h3 style={tituloCard}>Cliente</h3>
            <KV k="Nombre" v={pedido.clienteNombre} />
            <KV k="Teléfono" v={pedido.clienteTelefono ?? "—"} />
            <KV k="Canal" v={ORIGEN_LABEL[pedido.origen]} />
            {pedido.notas && <KV k="Notas" v={pedido.notas} />}
          </Card>

          {/* Cobro: cuenta por cobrar + pagos (no aplica si el pedido está desactivado) */}
          {pedido.activo && <Card style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={tituloCard}>Cobro</h3>
              {cuenta && <EstadoCxcPill estado={cuenta.estado} size="sm" />}
            </div>
            {cuenta ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>Saldo pendiente</span>
                  <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 16, color: cuenta.saldoPendiente > 0 ? "var(--text-primary)" : "var(--success-600, #46603F)" }}>
                    {formatearCRC(cuenta.saldoPendiente)}
                  </span>
                </div>
                <AdminButton
                  variant={cuenta.estado !== "pagado" ? "primary" : "secondary"}
                  iconLeft="coins"
                  onClick={() => setPagoAbierto(true)}
                  style={{ width: "100%" }}
                >
                  {cuenta.estado !== "pagado" ? "Registrar pago" : "Ver pagos"}
                </AdminButton>
              </>
            ) : (
              <>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>
                  Este pedido aún no tiene cuenta por cobrar.
                </span>
                <AdminButton
                  variant="secondary"
                  iconLeft="coins"
                  disabled={crearCuenta.isPending}
                  onClick={() =>
                    crearCuenta.mutate(
                      { pedidoId: pedido!.id, fechaVencimiento: null },
                      { onError: (e) => window.alert((e as Error).message) },
                    )
                  }
                  style={{ width: "100%" }}
                >
                  {crearCuenta.isPending ? "Generando…" : "Generar cuenta por cobrar"}
                </AdminButton>
              </>
            )}
          </Card>}

          {telefonoWhatsApp && (
            <a href={`https://wa.me/${telefonoWhatsApp}`} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
              <AdminButton variant="gold" iconLeft="whatsapp" style={{ width: "100%" }}>
                Escribir por WhatsApp
              </AdminButton>
            </a>
          )}
        </div>
      </div>

      {informeAbierto && cuenta && pagos && <InformePedido cuenta={cuenta} pagos={pagos} onCerrar={() => setInformeAbierto(false)} />}
      {pagoAbierto && cuenta && (
        <ModalPago
          cuentaId={cuenta.id}
          saldo={cuenta.saldoPendiente}
          aviso={avisoPago}
          onCerrar={() => {
            setPagoAbierto(false);
            setAvisoPago(undefined);
          }}
        />
      )}
    </div>
  );
}

function Fila({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{k}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-primary)" }}>{v}</span>
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>{k}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{v}</span>
    </div>
  );
}

function Vacio({ texto }: { texto: string }) {
  return <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{texto}</div>;
}

const tituloCard = { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 18, margin: 0, color: "var(--text-primary)" } as const;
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
