import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, SectionTitle, AdminButton, EstadoCxcPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useClientes, useEstadoCuentaCliente } from "../../hooks/useClientes";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { ModalPago } from "../../componentes/ModalPago";
import { InformeEstadoCuenta } from "../../componentes/InformeEstadoCuenta";
import { METODO_LABEL } from "../../componentes/informe/estilos";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import type { AbonoCliente, CompraCliente } from "../../dominio/modelos/cliente";

/**
 * Cobro de un cliente: todos sus pedidos con saldo pendiente (artículos con la fecha en
 * que se agregaron, total, abonado y saldo) y los abonos hechos a esos pedidos.
 */
export function CobroClientePage() {
  const navegar = useNavigate();
  const { clienteId = "" } = useParams<{ clienteId: string }>();
  const { data: clientes, isLoading: cargandoClientes, error: errorClientes } = useClientes();
  const { data: estado, isLoading, isFetching, error } = useEstadoCuentaCliente(clienteId);
  const [pagar, setPagar] = useState<CompraCliente | null>(null);
  const [informeAbierto, setInformeAbierto] = useState(false);
  const bp = useBreakpoint();

  const cliente = clientes?.find((c) => c.id === clienteId);
  const falla = (errorClientes ?? error) as Error | null;
  if (isLoading || cargandoClientes) return <Vacio>Cargando cuenta…</Vacio>;
  if (falla) return <Vacio>Error: {falla.message}</Vacio>;
  if (!cliente || !estado) return <Vacio>Cliente no encontrado.</Vacio>;

  const abonos = [...estado.abonos].reverse(); // del más reciente al más antiguo

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={() => navegar("/cobros")} aria-label="Volver a cobros" style={botonAtras}>
          <AIcon name="chevL" size={17} />
        </button>
        <SectionTitle sub={cliente.telefono}>{cliente.nombre}</SectionTitle>
        {estado.compras.length > 0 && (
          <div style={{ marginLeft: "auto" }}>
            <AdminButton iconLeft="printer" onClick={() => setInformeAbierto(true)}>
              Imprimir informe
            </AdminButton>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: bp === "movil" ? "1fr" : "repeat(3, 1fr)", gap: 18 }}>
        <Resumen label="Total de los pedidos" valor={formatearCRC(estado.totalComprado)} />
        <Resumen label="Total abonado" valor={formatearCRC(estado.totalAbonado)} color="var(--success-600, #46603F)" />
        <Resumen label="Saldo pendiente" valor={formatearCRC(estado.saldoPendiente)} />
      </div>

      <h3 style={subtitulo}>Pedidos con saldo ({estado.compras.length})</h3>
      {estado.compras.length === 0 && <Card style={tarjetaVacia}>Este cliente no tiene pedidos con saldo pendiente.</Card>}
      {estado.compras.map((c) => (
        <TarjetaPedido key={c.pedidoId} compra={c} onVer={() => navegar(`/pedidos/${c.pedidoId}`)} onPagar={() => setPagar(c)} />
      ))}

      {estado.compras.length > 0 && (
        <>
          <h3 style={subtitulo}>Abonos ({abonos.length})</h3>
          {abonos.length === 0 && <Card style={tarjetaVacia}>Sin abonos registrados todavía.</Card>}
          {abonos.map((a) => (
            <TarjetaAbono key={a.id} abono={a} />
          ))}
        </>
      )}

      {informeAbierto && <InformeEstadoCuenta cliente={cliente} estado={estado} listo={!isFetching} onCerrar={() => setInformeAbierto(false)} />}
      {pagar?.cuenta && <ModalPago cuentaId={pagar.cuenta.id} saldo={pagar.saldo} onCerrar={() => setPagar(null)} />}
    </div>
  );
}

function TarjetaPedido({ compra: c, onVer, onPagar }: { compra: CompraCliente; onVer: () => void; onPagar: () => void }) {
  return (
    <Card pad={0}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "16px 24px", borderBottom: "1px solid var(--border-subtle)" }}>
        <div>
          <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14.5, color: "var(--text-primary)" }}>{c.numero}</div>
          <div style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>
            {formatearFecha(c.fecha)}
            {c.cuenta?.vence && ` · Vence ${formatearFecha(c.cuenta.vence)}`}
          </div>
        </div>
        {c.cuenta && <EstadoCxcPill estado={c.cuenta.estado} size="sm" />}
        <div style={{ marginLeft: "auto", display: "flex", gap: 10, flexWrap: "wrap" }}>
          <AdminButton variant="secondary" size="sm" iconLeft="clipboard" onClick={onVer}>
            Ver pedido
          </AdminButton>
          <AdminButton size="sm" iconLeft="coins" onClick={onPagar}>
            Registrar pago
          </AdminButton>
        </div>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse", fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>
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
            {c.items.map((it) => (
              <tr key={it.id}>
                <td style={{ ...celda, paddingLeft: 24, whiteSpace: "nowrap" }}>{formatearFecha(it.agregadoEn)}</td>
                <td style={{ ...celda, color: "var(--text-primary)" }}>{it.nombre}</td>
                <td style={{ ...celda, textAlign: "center" }}>{it.cantidad}</td>
                <td style={{ ...celda, textAlign: "right" }}>{formatearCRC(it.precioUnitario)}</td>
                <td style={{ ...celda, textAlign: "right", paddingRight: 24 }}>{formatearCRC(it.totalLinea)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px 24px", flexWrap: "wrap", padding: "14px 24px" }}>
        {c.descuento > 0 && <Monto label="Descuento" valor={`− ${formatearCRC(c.descuento)}`} />}
        <Monto label="Total" valor={formatearCRC(c.total)} />
        <Monto label="Abonado" valor={formatearCRC(c.total - c.saldo)} />
        <Monto label="Saldo" valor={formatearCRC(c.saldo)} fuerte />
      </div>
    </Card>
  );
}

function TarjetaAbono({ abono: a }: { abono: AbonoCliente }) {
  return (
    <Card style={{ display: "flex", gap: 18 }}>
      {a.comprobanteUrl ? (
        <a href={a.comprobanteUrl} target="_blank" rel="noreferrer" style={{ flex: "none" }} title="Ver comprobante en grande">
          <img src={a.comprobanteUrl} alt="Comprobante" style={{ width: 96, height: 96, objectFit: "cover", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-default)" }} />
        </a>
      ) : (
        <div style={{ width: 96, height: 96, flex: "none", borderRadius: "var(--radius-sm)", border: "1.5px dashed var(--border-default)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, color: "var(--text-faint)" }}>
          <AIcon name="image" size={22} />
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 10.5, textAlign: "center" }}>Sin comprobante</span>
        </div>
      )}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 20, color: "var(--text-primary)" }}>{formatearCRC(a.monto)}</span>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--coffee-700)", background: "var(--surface-inset)", padding: "3px 10px", borderRadius: 999 }}>
            {METODO_LABEL[a.metodo]}
          </span>
        </div>
        <Dato label="Pedido" valor={a.pedidoNumero} />
        <Dato label="Fecha" valor={formatearFecha(a.fecha)} />
        {a.referencia && <Dato label="Referencia" valor={a.referencia} />}
        {a.notas && <Dato label="Notas" valor={a.notas} />}
      </div>
    </Card>
  );
}

function Resumen({ label, valor, color = "var(--text-primary)" }: { label: string; valor: string; color?: string }) {
  return (
    <Card pad={20} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color, lineHeight: 1 }}>{valor}</span>
    </Card>
  );
}

function Monto({ label, valor, fuerte = false }: { label: string; valor: string; fuerte?: boolean }) {
  return (
    <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: fuerte ? "var(--text-primary)" : "var(--text-muted)", fontWeight: fuerte ? 600 : 400 }}>
      {label} {valor}
    </span>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)", minWidth: 80 }}>{label}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)", overflowWrap: "anywhere" }}>{valor}</span>
    </div>
  );
}

function Vacio({ children }: { children: ReactNode }) {
  return <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{children}</div>;
}

const subtitulo = { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 20, margin: 0, color: "var(--text-primary)" } as const;
const tarjetaVacia = { textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-sans)", fontSize: 14, padding: "40px 24px" } as const;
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
