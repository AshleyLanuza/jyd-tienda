/**
 * Modelos de dominio de Cuentas por Cobrar y Pagos.
 *
 * Qué: una cuenta por cobrar representa lo que un cliente debe por un pedido.
 * Por qué: el cliente puede pagar en PARCIALES. El saldo y el estado se
 *          recalculan en la base de datos (trigger) cada vez que se registra un pago.
 */

export type MetodoPago = "sinpe" | "transferencia" | "efectivo" | "otro";
export type EstadoCxc = "pendiente" | "parcial" | "pagado" | "vencido";

export interface CuentaPorCobrar {
  id: string;
  pedidoId: string;
  pedidoNumero: string;
  clienteId: string;
  clienteNombre: string;
  clienteTelefono: string | null;
  montoOriginal: number;
  saldoPendiente: number;
  fechaVencimiento: string | null;
  estado: EstadoCxc;
}

/** Lo que debe un cliente, sumando todos sus pedidos con saldo pendiente. */
export interface ClientePorCobrar {
  clienteId: string;
  nombre: string;
  telefono: string | null;
  pedidos: number;
  total: number;
  saldo: number;
  /** Vencimiento más cercano (o más atrasado) entre sus pedidos. */
  vence: string | null;
  estado: EstadoCxc;
}

export interface Pago {
  id: string;
  monto: number;
  metodo: MetodoPago;
  referencia: string | null;
  pagadoEn: string;
  notas: string | null;
  /** URL del comprobante (SINPE/transferencia). Puede no existir. */
  comprobanteUrl: string | null;
}

export interface PagoFormulario {
  monto: number;
  metodo: MetodoPago;
  referencia: string | null;
  notas: string | null;
}
