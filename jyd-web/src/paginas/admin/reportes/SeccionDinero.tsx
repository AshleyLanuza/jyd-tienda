import { Card } from "../../../design-system/admin/primitivos";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { formatearCRC } from "../../../utilidades/formato";
import type { DineroMes, VentaPorCondicion } from "../../../dominio/modelos/reporte";
import { Aviso, Kpi, Linea } from "./comunes";
import { COLOR_NEGATIVO, COLOR_POSITIVO, td, th, titulo } from "./utilidades";

/** Dinero que entró en el mes, por dónde entró y cuánto de lo vendido falta por cobrar. */
export function SeccionDinero({ dinero: d, gastos }: { dinero: DineroMes; gastos: number }) {
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const apilado = bp !== "escritorio";

  const total: VentaPorCondicion = {
    pedidos: d.contado.pedidos + d.credito.pedidos,
    vendido: d.contado.vendido + d.credito.vendido,
    cobrado: d.contado.cobrado + d.credito.cobrado,
    porCobrar: d.contado.porCobrar + d.credito.porCobrar,
  };
  const filas: Array<[string, VentaPorCondicion]> = [
    ["Contado", d.contado],
    ["Crédito", d.credito],
    ["Total", total],
  ];

  return (
    <>
      <div>
        <h3 style={titulo}>Dinero del mes</h3>
        <p style={{ margin: "4px 0 0", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>
          Los pagos que entraron este mes, aunque el pedido sea de un mes anterior. No es el saldo del banco: no incluye lo que ya tenías ni resta las compras de mercadería.
        </p>
      </div>

      {d.ventasSinCuenta > 0 && (
        <Aviso>
          <strong>{d.ventasSinCuenta} ventas de este mes no tienen cuenta por cobrar.</strong> No hay registro de sus pagos, así que no aparecen en el dinero recibido. Créala desde el detalle del pedido.
        </Aviso>
      )}
      {d.recibidoCancelados > 0 && (
        <Aviso>
          <strong>{formatearCRC(d.recibidoCancelados)} recibidos este mes son de pedidos cancelados.</strong> No se suman aquí; si no devolviste ese dinero, todavía lo tienes.
        </Aviso>
      )}

      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : bp === "tablet" ? "repeat(2,1fr)" : "repeat(4, 1fr)", gap: 18 }}>
        <Kpi label="Dinero recibido" valor={formatearCRC(d.recibido)} sub="Todos los pagos del mes" icon="coins" color={COLOR_POSITIVO} />
        <Kpi label="Entró al banco" valor={formatearCRC(d.porMetodo.sinpe + d.porMetodo.transferencia)} sub="SINPE y transferencias" icon="coins" />
        <Kpi
          label="Efectivo"
          valor={formatearCRC(d.porMetodo.efectivo)}
          sub={d.porMetodo.otro > 0 ? `Más ${formatearCRC(d.porMetodo.otro)} por otros medios` : "Pagos en efectivo"}
          icon="coins"
        />
        <Kpi
          label="Falta por cobrar"
          valor={formatearCRC(total.porCobrar)}
          sub="De las ventas de este mes, a hoy"
          icon="alert"
          color={total.porCobrar > 0 ? COLOR_NEGATIVO : undefined}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: apilado ? "1fr" : "1fr 1.3fr", gap: 18 }}>
        <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <h3 style={{ ...titulo, marginBottom: 10 }}>De dónde vino el dinero</h3>
          <Linea label="Ventas de contado" valor={d.recibidoContado} />
          <Linea label="Abonos a pedidos de este mes" valor={d.abonosDelMes} />
          <Linea label="Abonos a pedidos de otros meses" valor={d.abonosAnteriores} />
          <Linea label="Dinero recibido" valor={d.recibido} total />
          <Linea label="Gastos del mes" valor={-gastos} />
          <Linea label="Queda después de gastos" valor={d.disponible} total fuerte color={d.disponible >= 0 ? COLOR_POSITIVO : COLOR_NEGATIVO} />
        </Card>

        <Card pad={0}>
          <div style={{ padding: "18px 22px" }}>
            <h3 style={titulo}>Ventas del mes: contado y crédito</h3>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 480, borderCollapse: "collapse", fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--surface-inset)" }}>
                  <th style={{ ...th, textAlign: "left" }}>Tipo</th>
                  <th style={th}>Vendido</th>
                  <th style={th}>Ya cobrado</th>
                  <th style={th}>Por cobrar</th>
                </tr>
              </thead>
              <tbody>
                {filas.map(([nombre, v]) => (
                  <tr key={nombre} style={{ fontWeight: nombre === "Total" ? 600 : 400 }}>
                    <td style={{ ...td, textAlign: "left", color: "var(--text-primary)" }}>
                      {nombre} <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>({v.pedidos})</span>
                    </td>
                    <td style={td}>{formatearCRC(v.vendido)}</td>
                    <td style={{ ...td, color: COLOR_POSITIVO }}>{formatearCRC(v.cobrado)}</td>
                    <td style={{ ...td, color: v.porCobrar > 0 ? COLOR_NEGATIVO : "var(--text-secondary)" }}>{formatearCRC(v.porCobrar)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
