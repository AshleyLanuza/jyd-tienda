import type { Producto } from "./modelos/catalogo";

/** Minúsculas y sin tildes, para comparar nombres escritos de distintas formas. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function esPerfume(categoria: string | null): boolean {
  return normalizar(categoria ?? "").startsWith("perfume");
}

/** Los perfumes sin stock no están "agotados": se consiguen por encargo. */
export function esPorEncargo(producto: Producto): boolean {
  return producto.stock <= 0 && esPerfume(producto.categoriaNombre);
}
