import { Outlet } from "react-router-dom";
import { Sidebar } from "../../design-system/admin/Sidebar";
import { Topbar } from "../../design-system/admin/Topbar";

/**
 * Layout del panel de administración: sidebar fijo + topbar + área de contenido.
 * Las páginas hijas se renderizan en <Outlet/> (React Router).
 */
export function LayoutAdmin() {
  return (
    <div style={{ display: "flex", minHeight: "100vh", alignItems: "stretch" }}>
      <Sidebar />
      <div id="main" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Topbar />
        <main style={{ padding: "30px 32px 64px", flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
