import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ProveedorAuth } from "./contextos/AuthContext";
import { ProveedorCarrito } from "./contextos/CarritoContext";
import { ProveedorFavoritos } from "./contextos/FavoritosContext";
import App from "./App";
import "./design-system/styles.css";

/**
 * Punto de entrada. Orden de proveedores:
 *  QueryClient (caché de datos) -> Router -> Auth -> App.
 */
const clienteQuery = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={clienteQuery}>
      <BrowserRouter>
        <ProveedorAuth>
          <ProveedorCarrito>
            <ProveedorFavoritos>
              <App />
            </ProveedorFavoritos>
          </ProveedorCarrito>
        </ProveedorAuth>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
