/**
 * Modelos de dominio de Clientes (CRM).
 *
 * Qué: tipos del cliente del negocio.
 * Por qué: el TELÉFONO es el identificador principal y único (la comunicación es
 *          por WhatsApp). Un cliente puede existir solo con nombre + teléfono.
 */
export interface Cliente {
  id: string;
  nombre: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  notas: string | null;
  creadoEn: string;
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
