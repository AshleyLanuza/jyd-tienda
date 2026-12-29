import type { Producto } from "../dominio/modelos/catalogo";
import { enlaceWhatsApp, formatearCRC } from "../utilidades/formato";
import { useMensaje, useValorConfiguracion } from "./useConfiguracion";

/** Enlace de WhatsApp con la consulta sobre un producto ya escrita ("" si no hay contacto). */
export function useEnlaceConsulta(): (producto: Producto) => string {
  const contacto = useValorConfiguracion("ContactoWhatsApp");
  const mensaje = useMensaje("ConsultaProducto");
  return (p) =>
    contacto
      ? enlaceWhatsApp(contacto, mensaje({ Producto: p.presentacion ? `${p.nombre} (${p.presentacion})` : p.nombre, Precio: formatearCRC(p.precio) }))
      : "";
}
