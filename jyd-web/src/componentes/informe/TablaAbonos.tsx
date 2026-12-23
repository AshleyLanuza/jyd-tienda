import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import type { AbonoCliente } from "../../dominio/modelos/cliente";
import { METODO_LABEL, tabla, td, tenue, th, tituloSeccion } from "./estilos";

/** Abonos de un cliente dentro de un informe, con el saldo del pedido antes y después de cada uno. */
export function TablaAbonos({ abonos }: { abonos: AbonoCliente[] }) {
  return (
    <>
      <div style={{ ...tituloSeccion, marginTop: 20 }}>Abonos realizados</div>
      {abonos.length === 0 ? (
        <div style={{ ...tenue, padding: "10px 0" }}>Sin abonos registrados.</div>
      ) : (
        <>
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
              {abonos.map((a) => (
                <tr key={a.id}>
                  <td style={{ ...td, textAlign: "left" }}>
                    <div style={{ whiteSpace: "nowrap" }}>{formatearFecha(a.fecha)}</div>
                    <div style={{ ...tenue, fontSize: 10.5 }}>{a.pedidoNumero}</div>
                  </td>
                  <td style={{ ...td, textAlign: "left" }}>
                    {METODO_LABEL[a.metodo]}
                    {a.referencia && <div style={{ ...tenue, fontSize: 10.5, overflowWrap: "anywhere" }}>Ref. {a.referencia}</div>}
                  </td>
                  <td style={{ ...td, color: "#46603F" }}>{formatearCRC(a.monto)}</td>
                  <td style={td}>{formatearCRC(a.saldoAnterior)}</td>
                  <td style={{ ...td, fontWeight: 600 }}>{formatearCRC(a.saldoNuevo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ ...tenue, fontSize: 10.5, marginTop: 6 }}>Los saldos de cada abono corresponden a su pedido.</div>
        </>
      )}
    </>
  );
}
