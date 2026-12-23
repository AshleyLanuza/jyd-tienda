import { Fragment } from "react";
import { useHistorialCliente } from "../hooks/useClientes";
import { formatearCRC, formatearFecha } from "../utilidades/formato";
import type { Cliente } from "../dominio/modelos/cliente";
import { HojaInforme, Par, Total } from "./informe/HojaInforme";
import { TablaAbonos } from "./informe/TablaAbonos";
import { cajaResumen, tabla, td, tenue, th, tituloSeccion } from "./informe/estilos";

/**
 * Informe de un cliente: todos los artículos que ha llevado (agrupados por pedido, con
 * su fecha) y todos los abonos que ha hecho, con el saldo pendiente general.
 */
export function InformeCliente({ cliente, onCerrar }: { cliente: Cliente; onCerrar: () => void }) {
  const { data, isFetching, error } = useHistorialCliente(cliente.id);
  // Mientras se consulta no se muestran datos guardados de una apertura anterior.
  const historial = isFetching || error ? null : data;

  return (
    <HojaInforme
      titulo="Compras y abonos"
      nombreArchivo={`historial-${cliente.nombre.trim().replace(/\s+/g, "-").toLowerCase()}`}
      tituloCompartir={`Compras y abonos de ${cliente.nombre}`}
      claveMensaje="HistorialCliente"
      listo={!!historial}
      onCerrar={onCerrar}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", margin: "14px 0 18px" }}>
        <Par label="Cliente" valor={cliente.nombre} />
        <Par label="Teléfono" valor={cliente.telefono} />
      </div>

      {!historial ? (
        <div style={{ ...tenue, textAlign: "center", padding: "24px 0" }}>{error && !isFetching ? `Error: ${(error as Error).message}` : "Cargando historial…"}</div>
      ) : (
        <>
          <div style={tituloSeccion}>Artículos que ha llevado</div>
          {historial.compras.length === 0 ? (
            <div style={{ ...tenue, padding: "10px 0" }}>Sin compras registradas.</div>
          ) : (
            <table style={tabla}>
              <thead>
                <tr>
                  <th style={{ ...th, textAlign: "left" }}>Producto</th>
                  <th style={{ ...th, textAlign: "center" }}>Cant.</th>
                  <th style={th}>Precio</th>
                  <th style={th}>Total</th>
                </tr>
              </thead>
              <tbody>
                {historial.compras.map((c) => (
                  <Fragment key={c.pedidoId}>
                    <tr style={{ background: "#F6F1E8" }}>
                      <td colSpan={3} style={{ ...td, textAlign: "left" }}>
                        <strong style={{ fontWeight: 600, color: "#3B2A20" }}>{formatearFecha(c.fecha)}</strong>
                        <span style={{ ...tenue, fontSize: 11 }}> · {c.numero}</span>
                      </td>
                      <td style={{ ...td, fontWeight: 600 }}>{formatearCRC(c.total)}</td>
                    </tr>
                    {c.items.map((it) => (
                      <tr key={it.id}>
                        <td style={{ ...td, textAlign: "left" }}>
                          {it.nombre}
                          {/* Se agregó después, al editar el pedido */}
                          {formatearFecha(it.agregadoEn) !== formatearFecha(c.fecha) && <div style={{ ...tenue, fontSize: 10.5 }}>Agregado {formatearFecha(it.agregadoEn)}</div>}
                        </td>
                        <td style={{ ...td, textAlign: "center" }}>{it.cantidad}</td>
                        <td style={td}>{formatearCRC(it.precioUnitario)}</td>
                        <td style={td}>{formatearCRC(it.totalLinea)}</td>
                      </tr>
                    ))}
                    {c.descuento > 0 && (
                      <tr>
                        <td colSpan={3} style={{ ...td, textAlign: "left", color: "#8A7F74" }}>Descuento</td>
                        <td style={{ ...td, color: "#8A7F74" }}>− {formatearCRC(c.descuento)}</td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}

          <TablaAbonos abonos={historial.abonos} />

          <div style={cajaResumen}>
            <Total label="Total comprado" valor={formatearCRC(historial.totalComprado)} />
            <Total label="Total abonado" valor={formatearCRC(historial.totalAbonado)} />
            <Total label="Saldo pendiente" valor={formatearCRC(historial.saldoPendiente)} fuerte />
          </div>
        </>
      )}
    </HojaInforme>
  );
}
