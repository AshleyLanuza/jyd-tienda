import laminaBrindis from "../../../assets/portada/lamina-brindis.webp";
import laminaDecantador from "../../../assets/portada/lamina-decantador.webp";
import laminaRegalo from "../../../assets/portada/lamina-regalo.webp";
import coctelCocoPina from "../../../assets/portada/coctel-coco-pina.webp";
import whiskeyFondo from "../../../assets/portada/categoria-whiskey-fondo.webp";
import whiskeyBotella from "../../../assets/portada/categoria-whiskey-botella.webp";
import ronFondo from "../../../assets/portada/categoria-ron-fondo.webp";
import ronBotella from "../../../assets/portada/categoria-ron-botella.webp";
import tequilaFondo from "../../../assets/portada/categoria-tequila-fondo.webp";
import tequilaBotella from "../../../assets/portada/categoria-tequila-botella.webp";
import vodkaFondo from "../../../assets/portada/categoria-vodka-fondo.webp";
import vodkaBotella from "../../../assets/portada/categoria-vodka-botella.webp";
import licoresFondo from "../../../assets/portada/categoria-licores-fondo.webp";
import licoresBotella from "../../../assets/portada/categoria-licores-botella.webp";
import type { Receta } from "../../../dominio/modelos/receta";
import { normalizar } from "../../../dominio/perfumes";

/**
 * CONTENIDO EDITABLE DE LA PORTADA (textos e imágenes).
 *
 * Para cambiar una foto: copia el archivo nuevo en src/assets/portada/ y cambia la
 * ruta en el import de arriba. Láminas: foto vertical de ~900×1350 px, en WebP.
 */

export interface Lamina {
  etiqueta: string;
  titulo: string;
  texto: string;
  boton: string;
  /** Ruta de la tienda ("/catalogo") o sección de la portada ("#regalos"). */
  destino: string;
  imagen: string;
  alt: string;
  /** Qué parte de la foto se conserva al recortarla (object-position). */
  encuadre: string;
}

export const LAMINAS: Lamina[] = [
  {
    etiqueta: "Fin de Año",
    titulo: "Brinda con JyD",
    texto: "Whiskies, rones y licores listos para tu mesa de celebración.",
    boton: "Comprar para Fin de Año",
    destino: "/catalogo?stock=1",
    imagen: laminaBrindis,
    alt: "Dos copas servidas para brindar, con luces doradas al fondo",
    encuadre: "50% 62%",
  },
  {
    etiqueta: "Selección de la casa",
    titulo: "Experiencias que merecen ser celebradas",
    texto: "Destilados elegidos para tus mejores momentos.",
    boton: "Ver la selección",
    destino: "#seleccion",
    imagen: laminaDecantador,
    alt: "Decantador de cristal tallado con whisky junto a un vaso servido",
    encuadre: "50% 46%",
  },
  {
    etiqueta: "Regalos",
    titulo: "Regala una buena botella",
    texto: "Opciones para cada presupuesto.",
    boton: "Buscar un regalo",
    destino: "#regalos",
    imagen: laminaRegalo,
    alt: "Canasta de regalo con una botella, envuelta con un lazo dorado",
    encuadre: "50% 50%",
  },
];

/**
 * Cóctel de respaldo: solo se usa mientras la base de datos no tenga la tabla de recetas.
 * Después se administra en el panel, en Recetas.
 */
export const COCTEL: Omit<Receta, "id"> = {
  nombre: "Coco y piña",
  preparacion: "Mezcla todo con mucho hielo y sírvelo en vaso corto, con una rodaja de limón.",
  imagenUrl: coctelCocoPina,
  esSemana: true,
  ingredientes: [
    { productoId: null, nombre: "Flor de Caña Coco", cantidad: "60 ml" },
    { productoId: null, nombre: "Jugo de piña", cantidad: "120 ml" },
    { productoId: null, nombre: "Hielo", cantidad: "" },
    { productoId: null, nombre: "Limón", cantidad: "1 rodaja" },
  ],
};

/** Ilustración en dos capas: el fondo queda quieto y la botella sube al pasar el mouse. */
export interface ImagenCategoria {
  fondo: string;
  botella: string;
}

const LICORES: ImagenCategoria = { fondo: licoresFondo, botella: licoresBotella };
const PROVISIONALES: Record<string, ImagenCategoria> = {
  whiskey: { fondo: whiskeyFondo, botella: whiskeyBotella },
  ron: { fondo: ronFondo, botella: ronBotella },
  tequila: { fondo: tequilaFondo, botella: tequilaBotella },
  vodka: { fondo: vodkaFondo, botella: vodkaBotella },
};

/** Imagen provisional de una categoría que todavía no tiene foto propia. */
export function imagenProvisional(nombre: string): ImagenCategoria {
  return PROVISIONALES[normalizar(nombre)] ?? LICORES;
}

/**
 * Imágenes subidas por error que la portada no debe mostrar. Hoy: la captura de un quiz
 * que tiene Whiskey. Se corrige en el panel (Categorías > Whiskey > editar); al subir la
 * foto correcta la dirección cambia y la portada la usa sola.
 */
const IMAGENES_ERRONEAS = ["1781236927985-ocjax8.jpeg"];

export function fotoCategoria(url: string | null): string | null {
  return url && !IMAGENES_ERRONEAS.some((archivo) => url.endsWith(archivo)) ? url : null;
}
