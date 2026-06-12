import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { productoService } from "../servicios/productoService";
import { categoriaService } from "../servicios/categoriaService";
import { marcaService } from "../servicios/marcaService";
import { imagenProductoService } from "../servicios/imagenProductoService";
import type { CategoriaFormulario, ProductoFormulario } from "../dominio/modelos/catalogo";
import { useAuth } from "../contextos/AuthContext";

/**
 * Hooks del Catálogo basados en TanStack Query.
 *
 * Por qué React Query: maneja caché, estados de carga/error y refresco de datos
 * del servidor sin que cada pantalla reinvente esa lógica (DRY). Las pantallas
 * sólo consumen estos hooks; nunca hablan directo con Supabase.
 */

export function useProductos() {
  return useQuery({ queryKey: ["productos"], queryFn: () => productoService.listar() });
}

export function useProducto(id: string | null) {
  return useQuery({
    queryKey: ["producto", id],
    queryFn: () => productoService.obtener(id as string),
    enabled: !!id, // sólo consulta cuando hay id (modo edición)
  });
}

export function useCategorias() {
  return useQuery({ queryKey: ["categorias"], queryFn: () => categoriaService.listar() });
}

/**
 * Categorías que el público debe ver: activas Y con al menos un producto
 * disponible (visible y con stock). Igual que la regla de `v_menu_publico`.
 */
export function useCategoriasDisponibles() {
  const { data: productos = [] } = useProductos();
  const { data: categorias = [] } = useCategorias();
  return useMemo(() => {
    const conDisponibilidad = new Set(
      productos.filter((p) => p.visible && p.stock > 0 && p.categoriaNombre).map((p) => p.categoriaNombre as string),
    );
    return categorias.filter((c) => c.activo && conDisponibilidad.has(c.nombre));
  }, [productos, categorias]);
}

/**
 * Indica si hay promociones publicables: al menos un producto tipo "promo"
 * visible y con stock. Sirve para mostrar la entrada "Promociones" del menú
 * solo cuando realmente existen ofertas (misma regla que las categorías).
 */
export function useHayPromociones() {
  const { data: productos = [] } = useProductos();
  return useMemo(
    () => productos.some((p) => p.tipo === "promo" && p.visible && p.stock > 0),
    [productos],
  );
}

/** Conteo de productos por categoría (para mostrar en la lista). */
export function useConteoProductosPorCategoria() {
  return useQuery({ queryKey: ["categorias-conteo"], queryFn: () => categoriaService.contarProductos() });
}

export function useGuardarCategoria() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ form, imagenUrl }: { form: CategoriaFormulario; imagenUrl: string | null | undefined }) =>
      categoriaService.guardar(form, imagenUrl),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categorias"] }),
  });
}

export function useCambiarActivoCategoria() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) => categoriaService.cambiarActivo(id, activo),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categorias"] }),
  });
}

export function useEliminarCategoria() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => categoriaService.eliminar(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categorias"] });
      qc.invalidateQueries({ queryKey: ["categorias-conteo"] });
    },
  });
}

export function useMarcas() {
  return useQuery({ queryKey: ["marcas"], queryFn: () => marcaService.listar() });
}

export function useGuardarProducto() {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  return useMutation({
    mutationFn: (form: ProductoFormulario) => {
      if (!usuario) throw new Error("Debes iniciar sesión para guardar productos.");
      return productoService.guardar(form, usuario.id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["productos"] });
      qc.invalidateQueries({ queryKey: ["categorias"] });
      qc.invalidateQueries({ queryKey: ["marcas"] });
    },
  });
}

export function useEliminarProducto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productoService.eliminar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["productos"] }),
  });
}

/** Interruptor "Mostrar" desde la lista. */
export function useCambiarVisibilidad() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) => productoService.cambiarVisibilidad(id, visible),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["productos"] }),
  });
}

/** Interruptor "Destacar" desde la lista. */
export function useCambiarDestacado() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, destacado }: { id: string; destacado: boolean }) => productoService.cambiarDestacado(id, destacado),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["productos"] }),
  });
}

/** Imágenes (galería) de un producto en edición. */
export function useImagenesProducto(productoId: string | null) {
  return useQuery({
    queryKey: ["imagenes", productoId],
    queryFn: () => imagenProductoService.listar(productoId as string),
    enabled: !!productoId,
  });
}
