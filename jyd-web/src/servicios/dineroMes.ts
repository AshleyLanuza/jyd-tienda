import { NOTA_PAGO_CONTADO } from "../dominio/modelos/pedido";
import type { DineroMes, PagoRegistrado, VentaPorCondicion } from "../dominio/modelos/reporte";

/**
 * Dinero del mes: separa lo VENDIDO de lo RECIBIDO.
 *
 *  - Vendido: total de las ventas del mes (fecha del pedido), se hayan cobrado o no.
 *  - Recibido: pagos con fecha dentro del mes, sin importar de cuándo es el pedido.
 *
 * Un pedido es de contado si tiene el pago automático de contado; si no, es a crédito.
 */

export interface VentaDelMes {
  total: number;
  /** null = el pedido no tiene cuenta por cobrar (no hay registro de sus pagos). */
  saldo: number | null;
  /** Notas de los pagos del pedido. */
  notasPagos: Array<string | null>;
  pagado: boolean;
}

export type PagoDelMes = Pick<PagoRegistrado, "monto" | "metodo" | "notas" | "pedidoDelMes" | "cancelado">;

export function calcularDinero(ventas: VentaDelMes[], pagos: PagoDelMes[], gastos: number): DineroMes {
  const contado: VentaPorCondicion = { pedidos: 0, vendido: 0, cobrado: 0, porCobrar: 0 };
  const credito: VentaPorCondicion = { pedidos: 0, vendido: 0, cobrado: 0, porCobrar: 0 };
  let ventasSinCuenta = 0;

  for (const v of ventas) {
    const grupo = v.notasPagos.includes(NOTA_PAGO_CONTADO) ? contado : credito;
    // Sin cuenta por cobrar solo queda guiarse por el estado del pedido.
    const porCobrar = v.saldo ?? (v.pagado ? 0 : v.total);
    if (v.saldo === null) ventasSinCuenta += 1;
    grupo.pedidos += 1;
    grupo.vendido += v.total;
    grupo.porCobrar += porCobrar;
    grupo.cobrado += v.total - porCobrar;
  }

  const d: DineroMes = {
    contado,
    credito,
    recibido: 0,
    recibidoContado: 0,
    abonosDelMes: 0,
    abonosAnteriores: 0,
    porMetodo: { sinpe: 0, transferencia: 0, efectivo: 0, otro: 0 },
    disponible: 0,
    ventasSinCuenta,
    recibidoCancelados: 0,
  };
  for (const p of pagos) {
    if (p.cancelado) {
      d.recibidoCancelados += p.monto;
      continue;
    }
    d.recibido += p.monto;
    d.porMetodo[p.metodo] += p.monto;
    if (p.notas === NOTA_PAGO_CONTADO) d.recibidoContado += p.monto;
    else if (p.pedidoDelMes) d.abonosDelMes += p.monto;
    else d.abonosAnteriores += p.monto;
  }
  d.disponible = d.recibido - gastos;
  return d;
}
