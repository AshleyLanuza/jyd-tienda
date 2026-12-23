import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../contextos/AuthContext";
import { visitaService, type PaginaTienda } from "../servicios/visitaService";

const PAGINAS: Record<string, PaginaTienda> = {
  "": "inicio",
  catalogo: "catalogo",
  producto: "producto",
  carrito: "carrito",
  confirmacion: "confirmacion",
};

/** Registra cada página de la tienda que se abre. No cuenta al personal con sesión iniciada. */
export function useRegistrarVisita() {
  const { pathname } = useLocation();
  const { usuario, cargando } = useAuth();
  const esPersonal = !!usuario;

  useEffect(() => {
    if (cargando || esPersonal) return;
    const [, seccion = "", id] = pathname.split("/");
    const pagina = PAGINAS[seccion];
    if (pagina) void visitaService.registrar(pagina, pagina === "producto" ? (id ?? null) : null);
  }, [pathname, cargando, esPersonal]);
}
