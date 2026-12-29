import type { Producto } from "./modelos/catalogo";

/**
 * Tramos de precio de la tienda. Los comparten "Regalos por presupuesto" (portada) y
 * el filtro de precio del catálogo, para que ambos muestren siempre lo mismo.
 */
export interface Presupuesto {
  /** Valor que viaja en la URL: /catalogo?presupuesto=<id> */
  id: string;
  etiqueta: string;
  /** Precio mínimo SIN incluir (el monto exacto pertenece al tramo anterior). */
  desde: number;
  /** Precio máximo incluido. */
  hasta: number;
}

/** En las etiquetas, \u00a0 es un espacio que no permite partir el monto en dos líneas. */
export const PRESUPUESTOS: Presupuesto[] = [
  { id: "hasta-10000", etiqueta: "Hasta ₡10\u00a0000", desde: -1, hasta: 10000 },
  { id: "10000-15000", etiqueta: "₡10\u00a0000 a ₡15\u00a0000", desde: 10000, hasta: 15000 },
  { id: "mas-15000", etiqueta: "Más de ₡15\u00a0000", desde: 15000, hasta: Infinity },
];

export function enPresupuesto(producto: Producto, presupuesto: Presupuesto): boolean {
  return producto.precio > presupuesto.desde && producto.precio <= presupuesto.hasta;
}
