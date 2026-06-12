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
  return new Date(iso).toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Construye un enlace de WhatsApp (wa.me) a partir de un número.
 * Si el número parece local de Costa Rica (8 dígitos), antepone el código 506.
 */
export function enlaceWhatsApp(numero: string | null | undefined, mensaje?: string): string {
  let digitos = (numero ?? "").replace(/\D/g, "");
  if (digitos.length > 0 && digitos.length <= 8) digitos = "506" + digitos;
  const base = `https://wa.me/${digitos}`;
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base;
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
