import { usePedido } from "../hooks/usePedidos";
import { formatearCRC, formatearFecha } from "../utilidades/formato";
import type { CuentaPorCobrar, Pago } from "../dominio/modelos/cobro";
import { HojaInforme, Par, Total } from "./informe/HojaInforme";
import { METODO_LABEL, cajaResumen, tabla, td, tenue, th, tituloSeccion } from "./informe/estilos";

/**
 * Informe de un solo pedido, mostrado en pantalla.
 *
 * Qué: artículos del pedido + historial de abonos con saldo anterior y saldo nuevo.
 * Por qué: el cliente necesita un comprobante claro de lo que ha pagado y lo que debe;
 *          "Compartir" convierte el informe en imagen PNG para enviarlo por WhatsApp u otra app.
 */
export function InformePedido({ cuenta, pagos, onCerrar }: { cuenta: CuentaPorCobrar; pagos: Pago[]; onCerrar: () => void }) {
  const { data: pedido, isLoading } = usePedido(cuenta.pedidoId);

  // Los abonos llegan del más reciente al más antiguo; el informe los lista en orden cronológico
  // y calcula el saldo antes y después de cada uno partiendo del monto original.
  const cronologicos = [...pagos].sort((a, b) => a.pagadoEn.localeCompare(b.pagadoEn));
  const filas = cronologicos.map((p, i) => {
    const pagadoAntes = cronologicos.slice(0, i).reduce((a, x) => a + x.monto, 0);
    const anterior = cuenta.montoOriginal - pagadoAntes;
    return { pago: p, anterior, nuevo: anterior - p.monto };
  });
  const totalPagado = pagos.reduce((a, p) => a + p.monto, 0);

  return (
    <HojaInforme
      titulo="Detalle de pedido"
      nombreArchivo={`pedido-${cuenta.pedidoNumero}`}
      tituloCompartir={`Detalle de pedido ${cuenta.pedidoNumero}`}
      claveMensaje="ResumenPedido"
      listo={!isLoading}
      onCerrar={onCerrar}
    >
      {/* Datos del pedido */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", margin: "14px 0 18px" }}>
        <Par label="Cliente" valor={cuenta.clienteNombre} />
        <Par label="Pedido" valor={cuenta.pedidoNumero} />
        <Par label="Fecha pedido" valor={pedido ? formatearFecha(pedido.fecha) : "—"} />
        <Par label="Vence" valor={formatearFecha(cuenta.fechaVencimiento)} />
      </div>

      {/* Artículos */}
      <div style={tituloSeccion}>Artículos</div>
      <table style={tabla}>
        <thead>
          <tr>
            <th style={{ ...th, textAlign: "left" }}>Fecha</th>
            <th style={{ ...th, textAlign: "left" }}>Producto</th>
            <th style={{ ...th, textAlign: "center" }}>Cant.</th>
            <th style={th}>Precio</th>
            <th style={th}>Total</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && (
            <tr><td colSpan={5} style={{ ...td, textAlign: "center", color: "#8A7F74" }}>Cargando artículos…</td></tr>
          )}
          {pedido?.items.map((it) => (
            <tr key={it.id}>
              <td style={{ ...td, textAlign: "left", whiteSpace: "nowrap" }}>{formatearFecha(it.agregadoEn)}</td>
              <td style={{ ...td, textAlign: "left" }}>{it.productoNombre}</td>
              <td style={{ ...td, textAlign: "center" }}>{it.cantidad}</td>
              <td style={td}>{formatearCRC(it.precioUnitario)}</td>
              <td style={td}>{formatearCRC(it.totalLinea)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {pedido && pedido.descuento > 0 && (
        <>
          <Total label="Subtotal" valor={formatearCRC(pedido.subtotal)} />
          <Total label="Descuento" valor={`− ${formatearCRC(pedido.descuento)}`} />
        </>
      )}
      <Total label="Total del pedido" valor={formatearCRC(cuenta.montoOriginal)} fuerte />

      {/* Abonos */}
      <div style={{ ...tituloSeccion, marginTop: 20 }}>Abonos realizados</div>
      {filas.length === 0 ? (
        <div style={{ ...tenue, padding: "10px 0" }}>Sin abonos registrados.</div>
      ) : (
        <table style={tabla}>
          <thead>
            <tr>
              <th style={{ ...th, textAlign: "left" }}>Fecha</th>
              <th style={{ ...th, textAlign: "left" }}>Pago</th>
              <th style={th}>Monto</th>
              <th style={th}>Saldo adeudado</th>
              <th style={th}>Saldo nuevo</th>
            </tr>
          </thead>
          <tbody>
            {filas.map(({ pago, anterior, nuevo }) => (
              <tr key={pago.id}>
                <td style={{ ...td, textAlign: "left", whiteSpace: "nowrap" }}>{formatearFecha(pago.pagadoEn)}</td>
                <td style={{ ...td, textAlign: "left" }}>{METODO_LABEL[pago.metodo]}</td>
                <td style={{ ...td, color: "#46603F" }}>{formatearCRC(pago.monto)}</td>
                <td style={td}>{formatearCRC(anterior)}</td>
                <td style={{ ...td, fontWeight: 600 }}>{formatearCRC(nuevo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Resumen final */}
      <div style={cajaResumen}>
        <Total label="Total pagado" valor={formatearCRC(totalPagado)} />
        <Total label="Saldo pendiente" valor={formatearCRC(cuenta.saldoPendiente)} fuerte />
      </div>
    </HojaInforme>
  );
}
