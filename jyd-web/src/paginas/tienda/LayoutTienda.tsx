import { Outlet } from "react-router-dom";
import { AnnounceBar, Header, Footer } from "../../design-system/storefront/Chrome";
import { s } from "./LayoutTienda.styles";

/** Layout público del storefront: barra de aviso + encabezado + contenido + pie. */
export function LayoutTienda() {
  return (
    <div style={s.contenedor}>
      <AnnounceBar />
      <Header />
      <Outlet />
      <Footer />
    </div>
  );
}
