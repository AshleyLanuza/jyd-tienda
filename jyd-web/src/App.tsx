import { Navigate, Route, Routes } from "react-router-dom";
import { RutaProtegida } from "./app/RutaProtegida";
import { RutaAdmin } from "./app/RutaAdmin";
import { LayoutAdmin } from "./paginas/admin/LayoutAdmin";
import { LoginPage } from "./paginas/LoginPage";
import { ProductosPage } from "./paginas/admin/ProductosPage";
import { ProductoEditarPage } from "./paginas/admin/ProductoEditarPage";
import { CategoriasPage } from "./paginas/admin/CategoriasPage";
import { RecetasPage } from "./paginas/admin/RecetasPage";
import { ClientesPage } from "./paginas/admin/ClientesPage";
import { InventarioPage } from "./paginas/admin/InventarioPage";
import { PedidosPage } from "./paginas/admin/PedidosPage";
import { PedidoNuevoPage } from "./paginas/admin/PedidoNuevoPage";
import { PedidoEditarPage } from "./paginas/admin/PedidoEditarPage";
import { PedidoDetallePage } from "./paginas/admin/PedidoDetallePage";
import { CanceladosPage } from "./paginas/admin/CanceladosPage";
import { CanceladoDetallePage } from "./paginas/admin/CanceladoDetallePage";
import { CobrosPage } from "./paginas/admin/CobrosPage";
import { CobroClientePage } from "./paginas/admin/CobroClientePage";
import { ResumenPage } from "./paginas/admin/ResumenPage";
import { ConfiguracionPage } from "./paginas/admin/ConfiguracionPage";
import { UsuariosPage } from "./paginas/admin/UsuariosPage";
import { ReportesPage } from "./paginas/admin/reportes/ReportesPage";
import { LayoutTienda } from "./paginas/tienda/LayoutTienda";
import { InicioPage } from "./paginas/tienda/InicioPage";
import { CatalogoPage } from "./paginas/tienda/CatalogoPage";
import { ProductoTiendaPage } from "./paginas/tienda/ProductoTiendaPage";
import { CarritoPage } from "./paginas/tienda/CarritoPage";
import { ConfirmacionPage } from "./paginas/tienda/ConfirmacionPage";

/**
 * Mapa de rutas de la aplicación.
 *  - /login                  -> inicio de sesión (público)
 *  - resto                   -> protegido; dentro del LayoutAdmin
 *  - Fase 1 implementada: Productos. Otras secciones son marcadores "Próximamente".
 */
export default function App() {
  return (
    <Routes>
      {/* Tienda pública (storefront). La home carga primero en "/". */}
      <Route element={<LayoutTienda />}>
        <Route index element={<InicioPage />} />
        <Route path="/catalogo" element={<CatalogoPage />} />
        <Route path="/producto/:id" element={<ProductoTiendaPage />} />
        <Route path="/carrito" element={<CarritoPage />} />
        <Route path="/confirmacion" element={<ConfirmacionPage />} />
      </Route>

      <Route path="/login" element={<LoginPage />} />

      {/* Panel de administración (protegido) */}
      <Route element={<RutaProtegida />}>
        <Route element={<LayoutAdmin />}>
          <Route path="/productos" element={<ProductosPage />} />
          <Route path="/productos/nuevo" element={<ProductoEditarPage />} />
          <Route path="/productos/:id/editar" element={<ProductoEditarPage />} />
          <Route path="/categorias" element={<CategoriasPage />} />
          <Route path="/recetas" element={<RecetasPage />} />
          <Route path="/pedidos" element={<PedidosPage />} />
          <Route path="/pedidos/nuevo" element={<PedidoNuevoPage />} />
          <Route path="/pedidos/:id" element={<PedidoDetallePage />} />
          <Route path="/pedidos/:id/editar" element={<PedidoEditarPage />} />
          <Route path="/cancelados" element={<CanceladosPage />} />
          <Route path="/cancelados/:id" element={<CanceladoDetallePage />} />
          <Route path="/cobros" element={<CobrosPage />} />
          <Route path="/cobros/:clienteId" element={<CobroClientePage />} />

          <Route path="/resumen" element={<ResumenPage />} />

          {/* Secciones de fases futuras */}
          <Route path="/inventario" element={<InventarioPage />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/reportes" element={<ReportesPage />} />
          <Route path="/configuracion" element={<ConfiguracionPage />} />

          {/* Solo administradores */}
          <Route element={<RutaAdmin />}>
            <Route path="/usuarios" element={<UsuariosPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
