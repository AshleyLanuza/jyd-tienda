import { useState } from "react";
import { AIcon } from "../../design-system/admin/iconos";
import { useProductos } from "../../hooks/useCatalogo";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import type { LineaNueva } from "../../dominio/modelos/pedido";
import { BuscadorInput } from "./comunes";
import { botonQty } from "./constantes";

/** Productos del pedido: buscar y agregar, cambiar cantidad y precio, o quitar. */
export function EditorLineas({ lineas, onCambiar }: { lineas: LineaNueva[]; onCambiar: (lineas: LineaNueva[]) => void }) {
  const { data: productos = [] } = useProductos();
  const esMovil = useBreakpoint() === "movil";
  const [busqueda, setBusqueda] = useState("");
  const filtrados = productos
    .filter((p) => p.varianteId && p.nombre.toLowerCase().includes(busqueda.toLowerCase()))
    .slice(0, 6);

  function agregar(productoId: string) {
    const p = productos.find((x) => x.id === productoId);
    if (!p || !p.varianteId) return;
    // Una línea ya guardada no se toca: lo que se agrega hoy va aparte, con su propia fecha.
    const existente = lineas.findIndex((x) => x.varianteId === p.varianteId && !x.itemId);
    if (existente >= 0) setCantidad(existente, lineas[existente].cantidad + 1);
    else
      onCambiar([
        ...lineas,
        { varianteId: p.varianteId, productoId: p.id, productoNombre: p.nombre, presentacion: p.presentacion, precioUnitario: p.precio, cantidad: 1 },
      ]);
    setBusqueda("");
  }
  function modificar(indice: number, cambio: Partial<LineaNueva>) {
    onCambiar(lineas.map((l, i) => (i === indice ? { ...l, ...cambio } : l)));
  }
  const setCantidad = (indice: number, cantidad: number) => modificar(indice, { cantidad: Math.max(1, cantidad) });
  const setPrecio = (indice: number, precio: number) => modificar(indice, { precioUnitario: Math.max(0, precio) });
  const quitar = (indice: number) => onCambiar(lineas.filter((_, i) => i !== indice));

  return (
    <>
      <div>
        <BuscadorInput valor={busqueda} onChange={setBusqueda} ph="Agregar producto al pedido" />
        {busqueda && (
          <div style={{ marginTop: 8, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
            {filtrados.map((p) => (
              <div
                key={p.id}
                onClick={() => agregar(p.id)}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--border-subtle)" }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-primary)" }}>{p.nombre}</span>
                    {p.presentacion && (
                      <span style={{ fontFamily: "var(--font-sans)", fontSize: 10.5, color: "var(--coffee-700)", background: "var(--surface-inset)", padding: "2px 7px", borderRadius: 999, whiteSpace: "nowrap" }}>
                        {p.presentacion}
                      </span>
                    )}
                  </div>
                  <div style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, color: "var(--text-muted)" }}>
                    {[p.marcaNombre, p.categoriaNombre].filter(Boolean).join(" · ") || "—"}
                  </div>
                </div>
                <span style={{ display: "flex", gap: 12, alignItems: "center", flex: "none" }}>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: p.stock === 0 ? "var(--danger-500)" : "var(--text-muted)" }}>{p.stock} u.</span>
                  <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 14, color: "var(--text-primary)" }}>{formatearCRC(p.precio)}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {lineas.length === 0 ? (
        <div style={{ padding: 24, textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-muted)", border: "1.5px dashed var(--border-default)", borderRadius: "var(--radius-sm)" }}>
          Busca y agrega productos al pedido.
        </div>
      ) : (
        <div style={{ overflowX: esMovil ? "auto" : "visible" }}>
        <div style={{ border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", overflow: "hidden", minWidth: esMovil ? 540 : undefined }}>
          {lineas.map((l, i) => (
            <div key={l.itemId ?? l.varianteId} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderBottom: i < lineas.length - 1 ? "1px solid var(--border-subtle)" : "none" }}>
              <span style={{ flex: 1, fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>
                {l.productoNombre}
                {l.presentacion ? <span style={{ color: "var(--text-muted)", fontSize: 12.5 }}> · {l.presentacion}</span> : null}
                {l.agregadoEn && <span style={{ display: "block", color: "var(--text-muted)", fontSize: 12 }}>Agregado {formatearFecha(l.agregadoEn)}</span>}
              </span>
              <div style={{ display: "inline-flex", alignItems: "center", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                <button onClick={() => setCantidad(i, l.cantidad - 1)} style={botonQty}>
                  <AIcon name="minus" size={14} />
                </button>
                <span style={{ minWidth: 30, textAlign: "center", fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14 }}>{l.cantidad}</span>
                <button onClick={() => setCantidad(i, l.cantidad + 1)} style={botonQty}>
                  <AIcon name="plus" size={14} />
                </button>
              </div>
              {(() => {
                const precioLista = productos.find((p) => p.id === l.productoId)?.precio ?? l.precioUnitario;
                const modificado = l.precioUnitario !== precioLista;
                return (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 4, border: "1px solid " + (modificado ? "var(--gold-400)" : "var(--border-default)"), borderRadius: "var(--radius-sm)", padding: "0 8px" }}>
                      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>₡</span>
                      <input
                        type="number"
                        min={0}
                        title="Precio unitario de venta"
                        value={l.precioUnitario === 0 ? "" : l.precioUnitario}
                        onChange={(e) => setPrecio(i, Number(e.target.value) || 0)}
                        style={{ width: 90, height: 32, border: "none", outline: "none", background: "transparent", textAlign: "right", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}
                      />
                    </div>
                    {modificado && (
                      <button
                        onClick={() => setPrecio(i, precioLista)}
                        title="Restaurar precio de lista"
                        style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--text-muted)", textDecoration: "line-through" }}
                      >
                        Lista: {formatearCRC(precioLista)}
                      </button>
                    )}
                  </div>
                );
              })()}
              <span style={{ minWidth: 84, textAlign: "right", fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>{formatearCRC(l.precioUnitario * l.cantidad)}</span>
              <button onClick={() => quitar(i)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-faint)" }}>
                <AIcon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
        </div>
      )}
    </>
  );
}
