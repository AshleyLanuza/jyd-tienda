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
  /** true = pagado por completo (su cuenta por cobrar no tiene saldo). */
  saldado: boolean;
  /** false = desactivado (p. ej. una prueba): no suma en ventas, cobros ni reportes. */
  activo: boolean;
}

export interface PedidoItem {
  id: string;
  varianteId: string;
  productoId: string;
  productoNombre: string;
  presentacion: string | null;
  cantidad: number;
  precioUnitario: number;
  totalLinea: number;
  /** Cuándo se agregó al pedido (lo fija la base de datos y no cambia). */
  agregadoEn: string;
}

/** Detalle completo del pedido. */
export interface PedidoDetalle {
  id: string;
  numero: string;
  clienteId: string;
  clienteNombre: string;
  clienteTelefono: string | null;
  origen: OrigenPedido;
  fecha: string;
  estado: EstadoPedido;
  activo: boolean;
  subtotal: number;
  descuento: number;
  total: number;
  notas: string | null;
  items: PedidoItem[];
}

/** Línea en construcción dentro del armador (pedido nuevo o en edición). */
export interface LineaNueva {
  /** Id de la línea ya guardada (solo al editar); sin valor = línea nueva. */
  itemId?: string;
  /** Cuándo se agregó la línea ya guardada. */
  agregadoEn?: string;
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

/** Nota con la que se registra el pago automático de una venta de contado. */
export const NOTA_PAGO_CONTADO = "Pago de contado";

/** Datos para editar un pedido existente. */
export interface PedidoEdicion {
  id: string;
  clienteId: string;
  origen: OrigenPedido;
  fecha: string; // ISO
  descuento: number;
  notas: string | null;
  fechaVencimiento: string | null; // YYYY-MM-DD
  lineas: LineaNueva[];
  /** Venta de contado: el pago automático pasa a ser igual al nuevo total. */
  ajustarPagoContado: boolean;
}
