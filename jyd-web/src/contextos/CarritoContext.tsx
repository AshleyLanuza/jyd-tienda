import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Producto } from "../dominio/modelos/catalogo";

/**
 * Contexto del carrito de compras (storefront).
 *
 * Qué: mantiene las líneas del carrito y persiste en localStorage para que no se
 *      pierdan al recargar. Guarda una "foto" del producto (precio incluido).
 * Por qué: el carrito es estado de cliente; no necesita servidor hasta el checkout.
 */
export interface LineaCarrito {
  producto: Producto;
  cantidad: number;
}

interface ValorCarrito {
  items: LineaCarrito[];
  agregar: (producto: Producto, cantidad?: number) => void;
  quitar: (productoId: string) => void;
  setCantidad: (productoId: string, cantidad: number) => void;
  vaciar: () => void;
  cantidadTotal: number;
  subtotal: number;
}

const CarritoContext = createContext<ValorCarrito | undefined>(undefined);
const CLAVE = "jyd_carrito";

export function ProveedorCarrito({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<LineaCarrito[]>(() => {
    try {
      const guardado = localStorage.getItem(CLAVE);
      return guardado ? (JSON.parse(guardado) as LineaCarrito[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(items));
  }, [items]);

  function agregar(producto: Producto, cantidad = 1) {
    setItems((prev) => {
      const existe = prev.find((l) => l.producto.id === producto.id);
      if (existe) return prev.map((l) => (l.producto.id === producto.id ? { ...l, cantidad: l.cantidad + cantidad } : l));
      return [...prev, { producto, cantidad }];
    });
  }
  function quitar(productoId: string) {
    setItems((prev) => prev.filter((l) => l.producto.id !== productoId));
  }
  function setCantidad(productoId: string, cantidad: number) {
    setItems((prev) => prev.map((l) => (l.producto.id === productoId ? { ...l, cantidad: Math.max(1, cantidad) } : l)));
  }
  function vaciar() {
    setItems([]);
  }

  const cantidadTotal = useMemo(() => items.reduce((a, l) => a + l.cantidad, 0), [items]);
  const subtotal = useMemo(() => items.reduce((a, l) => a + l.producto.precio * l.cantidad, 0), [items]);

  return (
    <CarritoContext.Provider value={{ items, agregar, quitar, setCantidad, vaciar, cantidadTotal, subtotal }}>
      {children}
    </CarritoContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCarrito(): ValorCarrito {
  const ctx = useContext(CarritoContext);
  if (!ctx) throw new Error("useCarrito debe usarse dentro de <ProveedorCarrito>");
  return ctx;
}
