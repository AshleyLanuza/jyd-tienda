import { Fragment } from "react";
import { formatearCRC, formatearFecha } from "../utilidades/formato";
import type { Cliente, HistorialCliente } from "../dominio/modelos/cliente";
import { HojaInforme, Par, Total } from "./informe/HojaInforme";
import { TablaAbonos } from "./informe/TablaAbonos";
import { cajaResumen, tabla, td, tenue, th, tituloSeccion } from "./informe/estilos";

/**
 * Estado de cuenta de un cliente: los artículos de todos sus pedidos con saldo pendiente
 * (con la fecha real en que se agregó cada uno) y los abonos hechos a esos pedidos.
 */
export function InformeEstadoCuenta({
  cliente,
  estado,
  listo,
  onCerrar,
}: {
  cliente: Cliente;
  /** Solo los pedidos con saldo pendiente. */
  estado: HistorialCliente;
  /** false mientras se actualizan los datos. */
  listo: boolean;
  onCerrar: () => void;
}) {
  return (
    <HojaInforme
      titulo="Estado de cuenta"
      nombreArchivo={`estado-cuenta-${cliente.nombre.trim().replace(/\s+/g, "-").toLowerCase()}`}
      tituloCompartir={`Estado de cuenta de ${cliente.nombre}`}
      claveMensaje="EstadoCuenta"
      listo={listo}
      onCerrar={onCerrar}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", margin: "14px 0 18px" }}>
        <Par label="Cliente" valor={cliente.nombre} />
        <Par label="Teléfono" valor={cliente.telefono} />
      </div>

      <div style={tituloSeccion}>Artículos</div>
      <table style={tabla}>
        <thead>
          <tr>
            <th style={{ ...th, textAlign: "left" }}>Pedido</th>
            <th style={{ ...th, textAlign: "left" }}>Fecha</th>
            <th style={{ ...th, textAlign: "left" }}>Descripción</th>
            <th style={{ ...th, textAlign: "center" }}>Cant.</th>
            <th style={th}>Precio</th>
            <th style={th}>Total</th>
          </tr>
        </thead>
        <tbody>
          {estado.compras.map((c) => (
            <Fragment key={c.pedidoId}>
              {c.items.map((it) => (
                <tr key={it.id}>
                  <td style={{ ...td, ...celdaPedido }}>{c.numero}</td>
                  <td style={{ ...td, textAlign: "left", whiteSpace: "nowrap" }}>{formatearFecha(it.agregadoEn)}</td>
                  <td style={{ ...td, textAlign: "left" }}>{it.nombre}</td>
                  <td style={{ ...td, textAlign: "center" }}>{it.cantidad}</td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{formatearCRC(it.precioUnitario)}</td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{formatearCRC(it.totalLinea)}</td>
                </tr>
              ))}
              {c.descuento > 0 && (
                <tr>
                  <td style={{ ...td, ...celdaPedido }}>{c.numero}</td>
                  <td colSpan={4} style={{ ...td, textAlign: "left", color: "#8A7F74" }}>Descuento</td>
                  <td style={{ ...td, color: "#8A7F74", whiteSpace: "nowrap" }}>− {formatearCRC(c.descuento)}</td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>

      <TablaAbonos abonos={estado.abonos} />

      <div style={cajaResumen}>
        <Total label="Total de los pedidos" valor={formatearCRC(estado.totalComprado)} />
        <Total label="Total abonado" valor={formatearCRC(estado.totalAbonado)} />
        <Total label="Saldo pendiente" valor={formatearCRC(estado.saldoPendiente)} fuerte />
      </div>
    </HojaInforme>
  );
}

const celdaPedido = { ...tenue, textAlign: "left", fontSize: 11, whiteSpace: "nowrap" } as const;
