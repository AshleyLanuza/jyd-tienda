/** Claves de la tabla `configuracion` que usa la aplicación. */
export type ClaveConfiguracion =
  | "NombreTienda"
  | "LogoTienda"
  | "ContactoWhatsApp"
  | "ConsultaProducto"
  | "ConsultaGeneral"
  | "ResumenPedido"
  | "EstadoCuenta"
  | "HistorialCliente";

/** Fila de la tabla `configuracion`. El valor siempre es texto. */
export interface RegistroConfiguracion {
  key: string;
  value: string;
  descripcion: string | null;
}
