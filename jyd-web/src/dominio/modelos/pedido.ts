/**
 * Modelos de dominio de Pedidos.
 *
 * Qué: tipos del pedido, sus líneas y los datos para crearlo.
 * Por qué: el pedido conecta cliente + productos + inventario (reservas) + (a
 *          futuro) cuentas por cobrar. Las líneas guardan el precio como SNAPSHOT
 *          para que cambios futuros de precio no alteren el historial.
 */
import type { MetodoPago } from "./cobro";

export type EstadoPedido =
  | "pendiente"
  | "confirmado"
  | "reservado"
  | "pagado"
  | "preparando"
  | "enviado"
  | "entregado"
  | "cancelado";

export type OrigenPedido = "web" | "whatsapp" | "instagram" | "facebook" | "manual";

/** Condición de pago del pedido: contado (paga ya) o crédito (cuenta por cobrar). */
export type CondicionPago = "contado" | "credito";

/** Fila de la lista de pedidos. */
export interface PedidoLista {
  id: string;
  numero: string;
  clienteNombre: string;
  origen: OrigenPedido;
  fecha: string;
  estado: EstadoPedido;
  total: number;
  cantidadItems: number;
}

export interface PedidoItem {
  id: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  totalLinea: number;
}

/** Detalle completo del pedido. */
export interface PedidoDetalle {
  id: string;
  numero: string;
  clienteNombre: string;
  clienteTelefono: string | null;
  origen: OrigenPedido;
  fecha: string;
  estado: EstadoPedido;
  subtotal: number;
  descuento: number;
  total: number;
  notas: string | null;
  items: PedidoItem[];
}

/** Línea en construcción dentro del armador de pedido manual. */
export interface LineaNueva {
  varianteId: string;
  productoId: string;
  productoNombre: string;
  presentacion: string | null;
  precioUnitario: number;
  cantidad: number;
}

/** Datos para crear un pedido manual. */
export interface PedidoNuevo {
  clienteId: string | null;
  clienteNuevo: { nombre: string; telefono: string } | null;
  origen: OrigenPedido;
  descuento: number;
  notas: string | null;
  reservar: boolean;
  lineas: LineaNueva[];

  // Condición de pago (se decide al crear, como en Lume)
  condicionPago: CondicionPago;
  metodoPago: MetodoPago; // método del pago de contado o del abono
  fechaVencimiento: string | null; // solo crédito
  abonoInicial: number; // solo crédito (0 = sin abono)
}
