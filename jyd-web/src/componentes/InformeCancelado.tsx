import { formatearCRC, formatearFecha } from "../utilidades/formato";
import type { Pago } from "../dominio/modelos/cobro";
import type { PedidoDetalle } from "../dominio/modelos/pedido";
import { HojaInforme, Par, Total } from "./informe/HojaInforme";
import { METODO_LABEL, cajaResumen, tabla, td, th, tituloSeccion } from "./informe/estilos";

/**
 * Informe de un pedido cancelado (pagado por completo). Se comparte igual que el de Cobros,
 * con el mensaje de agradecimiento.
 */
export function InformeCancelado({
  pedido,
  abonos,
  listo,
  onCerrar,
}: {
  pedido: PedidoDetalle;
  /** En orden cronológico. */
  abonos: Pago[];
  /** false mientras se actualizan los datos. */
  listo: boolean;
  onCerrar: () => void;
}) {
  return (
    <HojaInforme
      titulo="Pedido cancelado"
      nombreArchivo={`pedido-cancelado-${pedido.numero}`}
      tituloCompartir={`Pedido cancelado ${pedido.numero}`}
      listo={listo}
      onCerrar={onCerrar}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", margin: "14px 0 18px" }}>
        <Par label="Cliente" valor={pedido.clienteNombre} />
        <Par label="Teléfono" valor={pedido.clienteTelefono ?? "—"} />
        <Par label="Pedido" valor={pedido.numero} />
        <Par label="Fecha pedido" valor={formatearFecha(pedido.fecha)} />
      </div>

      <div style={tituloSeccion}>Artículos</div>
      <table style={tabla}>
        <thead>
          <tr>
            <th style={{ ...th, textAlign: "left" }}>Fecha</th>
            <th style={{ ...th, textAlign: "left" }}>Descripción</th>
            <th style={{ ...th, textAlign: "center" }}>Cant.</th>
            <th style={th}>Precio</th>
            <th style={th}>Total</th>
          </tr>
        </thead>
        <tbody>
          {pedido.items.map((it) => (
            <tr key={it.id}>
              <td style={{ ...td, textAlign: "left", whiteSpace: "nowrap" }}>{formatearFecha(it.agregadoEn)}</td>
              <td style={{ ...td, textAlign: "left" }}>
                {it.productoNombre}
                {it.presentacion && ` · ${it.presentacion}`}
              </td>
              <td style={{ ...td, textAlign: "center" }}>{it.cantidad}</td>
              <td style={{ ...td, whiteSpace: "nowrap" }}>{formatearCRC(it.precioUnitario)}</td>
              <td style={{ ...td, whiteSpace: "nowrap" }}>{formatearCRC(it.totalLinea)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {abonos.length > 0 && (
        <>
          <div style={{ ...tituloSeccion, marginTop: 20 }}>Abonos realizados</div>
          <table style={tabla}>
            <thead>
              <tr>
                <th style={{ ...th, textAlign: "left" }}>Fecha</th>
                <th style={{ ...th, textAlign: "left" }}>Pago</th>
                <th style={th}>Monto</th>
              </tr>
            </thead>
            <tbody>
              {abonos.map((a) => (
                <tr key={a.id}>
                  <td style={{ ...td, textAlign: "left", whiteSpace: "nowrap" }}>{formatearFecha(a.pagadoEn)}</td>
                  <td style={{ ...td, textAlign: "left", overflowWrap: "anywhere" }}>
                    {METODO_LABEL[a.metodo]}
                    {a.referencia && ` · Ref. ${a.referencia}`}
                  </td>
                  <td style={{ ...td, color: "#46603F" }}>{formatearCRC(a.monto)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <div style={cajaResumen}>
        {pedido.descuento > 0 && (
          <>
            <Total label="Subtotal" valor={formatearCRC(pedido.subtotal)} />
            <Total label="Descuento" valor={`− ${formatearCRC(pedido.descuento)}`} />
          </>
        )}
        <Total label="Total del pedido" valor={formatearCRC(pedido.total)} />
        {abonos.length > 0 && <Total label="Total abonado" valor={formatearCRC(abonos.reduce((a, x) => a + x.monto, 0))} />}
        <Total label="Saldo pendiente" valor={formatearCRC(0)} fuerte />
      </div>
    </HojaInforme>
  );
}
