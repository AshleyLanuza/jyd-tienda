import { Outlet } from "react-router-dom";
import { AnnounceBar, Header, Footer } from "../../design-system/storefront/Chrome";
import { useIdentidadPagina } from "../../hooks/useConfiguracion";
import { useRegistrarVisita } from "../../hooks/useRegistrarVisita";
import { s } from "./LayoutTienda.styles";

/** Layout público del storefront: barra de aviso + encabezado + contenido + pie. */
export function LayoutTienda() {
  useIdentidadPagina();
  useRegistrarVisita();
  return (
    <div style={s.contenedor}>
      <AnnounceBar />
      <Header />
      <Outlet />
      <Footer />
    </div>
  );
}
