/**
 * Modelos de Gastos operativos (gasolina, viáticos, etc.).
 * Por qué: estos gastos se restan de la ganancia del mes en que ocurren.
 */

export type TipoGasto = "gasolina" | "viaticos" | "hospedaje" | "peajes" | "envio" | "otro";

export const TIPO_GASTO_LABEL: Record<TipoGasto, string> = {
  gasolina: "Gasolina",
  viaticos: "Viáticos",
  hospedaje: "Hospedaje",
  peajes: "Peajes / parqueo",
  envio: "Envío",
  otro: "Otro",
};

export interface Gasto {
  id: string;
  fecha: string; // YYYY-MM-DD
  tipo: TipoGasto;
  monto: number;
  descripcion: string | null;
  comprobanteUrl: string | null;
}

export interface GastoFormulario {
  fecha: string;
  tipo: TipoGasto;
  monto: number;
  descripcion: string | null;
}
