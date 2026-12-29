import { useEffect } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import { AnnounceBar, Header, Footer } from "../../design-system/storefront/Chrome";
import { useIdentidadPagina } from "../../hooks/useConfiguracion";
import { useRegistrarVisita } from "../../hooks/useRegistrarVisita";
import { AvisoEdad } from "../../componentes/AvisoEdad";
import { s } from "./LayoutTienda.styles";
import "./portada/portada.css";

/** Layout público del storefront: barra de aviso + encabezado + contenido + pie. */
export function LayoutTienda() {
  useIdentidadPagina();
  useRegistrarVisita();
  // Al entrar a otra página se empieza desde arriba; con "Atrás" se respeta la posición.
  const { pathname } = useLocation();
  const tipo = useNavigationType();
  useEffect(() => {
    if (tipo !== "POP") window.scrollTo(0, 0);
  }, [pathname, tipo]);
  return (
    <div className="jyd-tienda" style={s.contenedor}>
      <AvisoEdad />
      <AnnounceBar />
      <Header />
      <Outlet />
      <Footer />
    </div>
  );
}
