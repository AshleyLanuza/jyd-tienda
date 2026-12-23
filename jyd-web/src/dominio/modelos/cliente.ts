/**
 * Modelos de dominio de Clientes (CRM).
 *
 * Qué: tipos del cliente del negocio.
 * Por qué: el TELÉFONO es el identificador principal y único (la comunicación es
 *          por WhatsApp). Un cliente puede existir solo con nombre + teléfono.
 */
import type { EstadoCxc, MetodoPago } from "./cobro";

export interface Cliente {
  id: string;
  nombre: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  notas: string | null;
  creadoEn: string;
}

/** Pedido dentro del historial del cliente: qué llevó, cuándo y cuánto debe de él. */
export interface CompraCliente {
  pedidoId: string;
  numero: string;
  fecha: string;
  descuento: number;
  total: number;
  saldo: number;
  /** null = el pedido no tiene cuenta por cobrar. */
  cuenta: { id: string; estado: EstadoCxc; vence: string | null } | null;
  /** En el orden en que se agregaron; `agregadoEn` lo fija la base de datos. */
  items: Array<{ id: string; nombre: string; cantidad: number; precioUnitario: number; totalLinea: number; agregadoEn: string }>;
}

export interface AbonoCliente {
  id: string;
  pedidoNumero: string;
  fecha: string;
  metodo: MetodoPago;
  referencia: string | null;
  notas: string | null;
  /** Solo se consulta en el estado de cuenta (Cobros). */
  comprobanteUrl: string | null;
  monto: number;
  /** Saldo de ese pedido antes y después del abono. */
  saldoAnterior: number;
  saldoNuevo: number;
}

/** Historial completo de un cliente (sin pedidos cancelados), en orden cronológico. */
export interface HistorialCliente {
  compras: CompraCliente[];
  abonos: AbonoCliente[];
  totalComprado: number;
  totalAbonado: number;
  saldoPendiente: number;
}

/** Datos del formulario de cliente. */
export interface ClienteFormulario {
  id: string | null;
  nombre: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  notas: string | null;
}
