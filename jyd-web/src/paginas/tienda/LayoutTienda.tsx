import { Outlet } from "react-router-dom";
import { AnnounceBar, Header, Footer } from "../../design-system/storefront/Chrome";

/** Layout público del storefront: barra de aviso + encabezado + contenido + pie. */
export function LayoutTienda() {
  return (
    <div style={{ background: "var(--surface-page)", minHeight: "100vh" }}>
      <AnnounceBar />
      <Header />
      <Outlet />
      <Footer />
    </div>
  );
}
