import { useState } from "react";
import { AIcon } from "../../design-system/admin/iconos";
import { useClientes } from "../../hooks/useClientes";
import type { Cliente } from "../../dominio/modelos/cliente";
import { BuscadorInput } from "./comunes";

export type ClienteElegido = Pick<Cliente, "id" | "nombre" | "telefono">;

/** Busca un cliente existente por nombre o teléfono y muestra el elegido (la X permite cambiarlo). */
export function SelectorCliente({
  cliente,
  onCambiar,
  textoVacio = "Sin coincidencias. Usa “Nuevo cliente”.",
}: {
  cliente: ClienteElegido | null;
  onCambiar: (c: ClienteElegido | null) => void;
  textoVacio?: string;
}) {
  const { data: clientes = [] } = useClientes();
  const [busqueda, setBusqueda] = useState("");
  const filtrados = clientes.filter(
    (c) => c.nombre.toLowerCase().includes(busqueda.toLowerCase()) || c.telefono.includes(busqueda),
  );

  if (cliente) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "var(--surface-inset)", borderRadius: "var(--radius-sm)" }}>
        <div>
          <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>{cliente.nombre}</div>
          <div style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>{cliente.telefono}</div>
        </div>
        <button onClick={() => onCambiar(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
          <AIcon name="x" size={17} />
        </button>
      </div>
    );
  }

  return (
    <div>
      <BuscadorInput valor={busqueda} onChange={setBusqueda} ph="Buscar por nombre o teléfono" />
      {busqueda && (
        <div style={{ marginTop: 8, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
          {filtrados.length ? (
            filtrados.slice(0, 6).map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  onCambiar(c);
                  setBusqueda("");
                }}
                style={{ padding: "11px 14px", cursor: "pointer", borderBottom: "1px solid var(--border-subtle)" }}
              >
                <div style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{c.nombre}</div>
                <div style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>{c.telefono}</div>
              </div>
            ))
          ) : (
            <div style={{ padding: "12px 14px", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>
              {textoVacio}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
