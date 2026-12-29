import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Favoritos del cliente (storefront).
 *
 * Qué: guarda los ids de los productos marcados con el corazón.
 * Por qué: igual que el carrito, es estado del cliente; vive en localStorage y no
 *          necesita servidor. Solo se guarda el id para mostrar siempre el precio actual.
 */
interface ValorFavoritos {
  ids: string[];
  esFavorito: (productoId: string) => boolean;
  alternar: (productoId: string) => void;
}

const FavoritosContext = createContext<ValorFavoritos | undefined>(undefined);
const CLAVE = "jyd_favoritos";

function leer(): string[] {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(guardado) ? guardado.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function ProveedorFavoritos({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(leer);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(ids));
    } catch {
      // Sin almacenamiento (modo privado estricto) los favoritos duran solo la visita.
    }
  }, [ids]);

  const valor = useMemo<ValorFavoritos>(
    () => ({
      ids,
      esFavorito: (id) => ids.includes(id),
      alternar: (id) => setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    }),
    [ids],
  );
  return <FavoritosContext.Provider value={valor}>{children}</FavoritosContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFavoritos(): ValorFavoritos {
  const ctx = useContext(FavoritosContext);
  if (!ctx) throw new Error("useFavoritos debe usarse dentro de <ProveedorFavoritos>");
  return ctx;
}
