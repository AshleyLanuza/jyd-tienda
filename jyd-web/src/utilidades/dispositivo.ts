/** Clasifica el navegador y el origen de una visita en categorías simples (las mismas que acepta la BD). */

/** Primera regla que coincide, o el valor por defecto. */
function clasificar(texto: string, reglas: Array<[RegExp, string]>, defecto: string): string {
  return reglas.find(([patron]) => patron.test(texto))?.[1] ?? defecto;
}

const SISTEMAS: Array<[RegExp, string]> = [
  [/iPhone|iPad|iPod/, "ios"],
  [/Android/, "android"],
  [/Windows/, "windows"],
  [/Macintosh/, "mac"],
  [/Linux|CrOS/, "linux"],
];

// El orden importa: casi todos los navegadores también dicen "Chrome" o "Safari".
const NAVEGADORES: Array<[RegExp, string]> = [
  [/Instagram/, "instagram"],
  [/FBAN|FBAV|FB_IAB/, "facebook"],
  [/TikTok|musical_ly|BytedanceWebview/i, "tiktok"],
  [/SamsungBrowser/, "samsung"],
  [/Edg(e|A|iOS)?\//, "edge"],
  [/OPR\/|OPiOS|OPT\//, "opera"],
  [/Firefox|FxiOS/, "firefox"],
  [/Chrome|CriOS/, "chrome"],
  [/Safari/, "safari"],
];

const ORIGENES: Array<[RegExp, string]> = [
  [/(^|\.)instagram\.com$|^(instagram|ig)$/, "instagram"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$|^(facebook|fb)$/, "facebook"],
  [/(^|\.)(whatsapp\.com|wa\.me)$|^whatsapp$/, "whatsapp"],
  [/(^|\.)tiktok\.com$|^tiktok$/, "tiktok"],
  [/(^|\.)google\.[a-z.]+$|^com\.google\.|^google$/, "google"],
];

export function detectarDispositivo(ua: string, puntosTactiles: number) {
  // El iPad se presenta como una Mac; se distingue porque tiene pantalla táctil.
  const esIpad = /iPad/.test(ua) || (/Macintosh/.test(ua) && puntosTactiles > 1);
  const esTableta = esIpad || (/Android/.test(ua) && !/Mobile/.test(ua));
  return {
    dispositivo: esTableta ? "tableta" : /Mobi|iPhone|iPod|Android/.test(ua) ? "celular" : "computadora",
    sistema: esIpad ? "ios" : clasificar(ua, SISTEMAS, "otro"),
    navegador: clasificar(ua, NAVEGADORES, "otro"),
  };
}

/** De dónde llegó: `?utm_source=` del enlace, la app que lo abrió o la página anterior. */
export function detectarOrigen(url: string, referencia: string, ua: string): string {
  const actual = new URL(url);
  const etiqueta = actual.searchParams.get("utm_source")?.trim().toLowerCase();
  if (etiqueta) return clasificar(etiqueta, ORIGENES, "otro");

  const { navegador } = detectarDispositivo(ua, 0);
  if (["instagram", "facebook", "tiktok"].includes(navegador)) return navegador;

  try {
    const host = new URL(referencia).hostname;
    return host === actual.hostname ? "directo" : clasificar(host, ORIGENES, "otro");
  } catch {
    return "directo"; // sin página anterior
  }
}
