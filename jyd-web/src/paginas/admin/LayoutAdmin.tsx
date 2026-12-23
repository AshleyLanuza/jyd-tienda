import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "../../design-system/admin/Sidebar";
import { Topbar } from "../../design-system/admin/Topbar";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useIdentidadPagina } from "../../hooks/useConfiguracion";

/**
 * Layout del panel de administración: sidebar + topbar + área de contenido.
 * En móvil el sidebar se vuelve un cajón (drawer) que se abre desde la topbar.
 * Las páginas hijas se renderizan en <Outlet/> (React Router).
 */
export function LayoutAdmin() {
  const esMovil = useBreakpoint() === "movil";
  const [menuAbierto, setMenuAbierto] = useState(false);
  useIdentidadPagina("Administración");

  return (
    <div style={{ display: "flex", minHeight: "100vh", alignItems: "stretch" }}>
      <Sidebar esMovil={esMovil} abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />
      <div id="main" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Topbar esMovil={esMovil} onAbrirMenu={() => setMenuAbierto(true)} />
        <main style={{ padding: esMovil ? "20px 16px 48px" : "30px 32px 64px", flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
