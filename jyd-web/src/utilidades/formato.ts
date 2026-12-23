/**
 * Utilidades de formato de la aplicación.
 *
 * Qué: formatea valores para mostrarlos en la UI con la convención de Costa Rica.
 * Por qué: centralizar el formato evita inconsistencias (₡, separadores) repartidas por las pantallas.
 */

/** Formatea un número como colones costarricenses: 18500 -> "₡18.500". */
export function formatearCRC(valor: number | null | undefined): string {
  const numero = Number(valor ?? 0);
  return "₡" + numero.toLocaleString("es-CR");
}

/** Formatea una fecha ISO a formato corto local: "9 jun 2026". */
export function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return "—";
  // Una fecha sin hora ("2026-12-30") se interpreta en hora local; si no, JS la toma
  // como UTC y en Costa Rica se mostraría el día anterior.
  const fecha = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso);
  return fecha.toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Interpreta el contacto configurado, que puede ser un número ("8888 8888") o un link.
 * De los links de WhatsApp con teléfono (wa.me/506…, api.whatsapp.com/send?phone=…) extrae
 * el número; cualquier otro link se conserva tal cual.
 */
function interpretarContacto(contacto: string): { numero: string; link: string | null } {
  const texto = contacto.trim();
  const esLink = /^https?:\/\//i.test(texto) || /^[\w-]+(\.[\w-]+)+\//.test(texto);
  if (!esLink) return { numero: texto.replace(/\D/g, ""), link: null };
  const link = /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
  try {
    const url = new URL(link);
    const telefono = url.hostname === "wa.me" ? (/^\/\+?(\d+)\/?$/.exec(url.pathname)?.[1] ?? "") : /(^|\.)whatsapp\.com$/.test(url.hostname) ? (url.searchParams.get("phone") ?? "") : "";
    return { numero: telefono.replace(/\D/g, ""), link };
  } catch {
    return { numero: "", link: null };
  }
}

/**
 * Enlace para escribir al contacto (número o link) con un mensaje ya redactado.
 * Si el número parece local de Costa Rica (8 dígitos), antepone el código 506.
 */
export function enlaceWhatsApp(contacto: string, mensaje?: string): string {
  const { numero, link } = interpretarContacto(contacto);
  if (!numero && link) return link; // otro tipo de link: no admite mensaje
  const base = `https://wa.me/${numero.length > 0 && numero.length <= 8 ? "506" + numero : numero}`;
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base;
}

/** false si el contacto es un link al que no se le puede agregar un mensaje (p. ej. wa.me/message/…). */
export function contactoAdmiteMensaje(contacto: string): boolean {
  return interpretarContacto(contacto).numero !== "";
}

/** Contacto tal como se imprime en los informes: el número, o el link sin "https://". */
export function contactoVisible(contacto: string): string {
  const { numero, link } = interpretarContacto(contacto);
  return link ? numero || link.replace(/^https?:\/\//i, "") : contacto.trim();
}

/**
 * Reemplaza las variables de un mensaje (@NombreTienda, @Producto…) por sus valores.
 * No distingue mayúsculas; lo que no sea una variable conocida se deja igual.
 */
export function reemplazarVariables(plantilla: string, valores: Record<string, string>): string {
  const porNombre = new Map(Object.entries(valores).map(([k, v]) => [k.toLowerCase(), v]));
  return plantilla.replace(/@(\w+)/g, (original, nombre: string) => porNombre.get(nombre.toLowerCase()) ?? original);
}

/** Saludo inicial de los mensajes que el cliente envía a la tienda. */
export function saludoTienda(nombreTienda: string): string {
  return nombreTienda ? `Hola ${nombreTienda}` : "Hola";
}

/**
 * Genera un SKU legible y razonablemente único a partir del nombre del producto.
 * Por qué: el SKU es obligatorio y único en la base de datos, pero el formulario del
 * diseño no lo pide; lo derivamos automáticamente cuando el usuario no lo define.
 */
export function generarSku(nombre: string): string {
  const base = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // quita marcas diacríticas (tildes)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 16);
  const sufijo = Date.now().toString(36).toUpperCase().slice(-4);
  return `${base || "PROD"}-${sufijo}`;
}
