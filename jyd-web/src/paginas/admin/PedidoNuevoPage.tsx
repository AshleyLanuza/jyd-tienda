import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useProductos } from "../../hooks/useCatalogo";
import { useClientes } from "../../hooks/useClientes";
import { useCrearPedido } from "../../hooks/usePedidos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { formatearCRC } from "../../utilidades/formato";
import type { Cliente } from "../../dominio/modelos/cliente";
import type { CondicionPago, LineaNueva, OrigenPedido } from "../../dominio/modelos/pedido";
import type { MetodoPago } from "../../dominio/modelos/cobro";

const ORIGENES: Array<[OrigenPedido, string]> = [
  ["whatsapp", "WhatsApp"],
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["web", "Web"],
  ["manual", "Manual / Tienda"],
];

const METODOS: Array<[MetodoPago, string]> = [
  ["sinpe", "SINPE"],
  ["transferencia", "Transferencia"],
  ["efectivo", "Efectivo"],
  ["otro", "Otro"],
];

/**
 * Armador de pedido manual: busca o crea el cliente, agrega productos con
 * cantidades, aplica descuento y permite reservar inventario. Diseño portado.
 */
export function PedidoNuevoPage() {
  const navegar = useNavigate();
  const crear = useCrearPedido();
  const { data: productos = [] } = useProductos();
  const { data: clientes = [] } = useClientes();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const esTablet = bp === "tablet";

  const [modoCliente, setModoCliente] = useState<"buscar" | "nuevo">("buscar");
  const [clienteSel, setClienteSel] = useState<Cliente | null>(null);
  const [clienteNuevo, setClienteNuevo] = useState({ nombre: "", telefono: "" });
  const [qCliente, setQCliente] = useState("");
  const [qProducto, setQProducto] = useState("");
  const [lineas, setLineas] = useState<LineaNueva[]>([]);
  const [origen, setOrigen] = useState<OrigenPedido>("whatsapp");
  const [descuento, setDescuento] = useState(0);
  const [notas, setNotas] = useState("");
  const [reservar, setReservar] = useState(false);
  const [condicion, setCondicion] = useState<CondicionPago>("contado");
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("sinpe");
  const [vencimiento, setVencimiento] = useState("");
  const [abono, setAbono] = useState(0);

  const clientesFiltrados = clientes.filter(
    (c) => c.nombre.toLowerCase().includes(qCliente.toLowerCase()) || c.telefono.includes(qCliente),
  );
  const productosFiltrados = productos
    .filter((p) => p.varianteId && p.nombre.toLowerCase().includes(qProducto.toLowerCase()))
    .slice(0, 6);

  function agregar(productoId: string) {
    const p = productos.find((x) => x.id === productoId);
    if (!p || !p.varianteId) return;
    setLineas((L) => {
      const e = L.find((x) => x.productoId === p.id);
      if (e) return L.map((x) => (x.productoId === p.id ? { ...x, cantidad: x.cantidad + 1 } : x));
      return [...L, { varianteId: p.varianteId!, productoId: p.id, productoNombre: p.nombre, presentacion: p.presentacion, precioUnitario: p.precio, cantidad: 1 }];
    });
    setQProducto("");
  }
  function setCantidad(productoId: string, cantidad: number) {
    setLineas((L) => L.map((x) => (x.productoId === productoId ? { ...x, cantidad: Math.max(1, cantidad) } : x)));
  }
  function setPrecio(productoId: string, precio: number) {
    setLineas((L) => L.map((x) => (x.productoId === productoId ? { ...x, precioUnitario: Math.max(0, precio) } : x)));
  }
  function quitar(productoId: string) {
    setLineas((L) => L.filter((x) => x.productoId !== productoId));
  }

  const subtotal = lineas.reduce((a, l) => a + l.precioUnitario * l.cantidad, 0);
  const total = Math.max(0, subtotal - descuento);

  async function onGuardar() {
    // Validaciones
    if (modoCliente === "buscar" && !clienteSel) return window.alert("Selecciona un cliente.");
    if (modoCliente === "nuevo" && (!clienteNuevo.nombre.trim() || !clienteNuevo.telefono.trim()))
      return window.alert("El cliente nuevo necesita nombre y teléfono.");
    if (lineas.length === 0) return window.alert("Agrega al menos un producto.");
    if (lineas.some((l) => !l.precioUnitario || l.precioUnitario <= 0))
      return window.alert("Todos los productos deben tener un precio mayor a ₡0.");
    if (descuento < 0) return window.alert("El descuento no puede ser negativo.");
    if (descuento > subtotal) return window.alert("El descuento no puede ser mayor que el subtotal.");
    if (condicion === "credito") {
      if (abono < 0) return window.alert("El abono no puede ser negativo.");
      if (abono > total) return window.alert("El abono inicial no puede ser mayor que el total.");
    }
    try {
      await crear.mutateAsync({
        clienteId: modoCliente === "buscar" ? clienteSel!.id : null,
        clienteNuevo: modoCliente === "nuevo" ? clienteNuevo : null,
        origen,
        descuento,
        notas,
        reservar: condicion === "credito" ? reservar : false,
        lineas,
        condicionPago: condicion,
        metodoPago,
        fechaVencimiento: condicion === "credito" && vencimiento ? vencimiento : null,
        abonoInicial: condicion === "credito" ? abono : 0,
      });
      navegar("/pedidos");
    } catch (e) {
      window.alert(`No se pudo crear: ${(e as Error).message}`);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => navegar("/pedidos")} style={botonAtras}>
          <AIcon name="chevL" size={17} />
        </button>
        <SectionTitle sub="Para pedidos por WhatsApp, Instagram, Facebook, teléfono o en tienda.">Nuevo pedido manual</SectionTitle>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: esMovil || esTablet ? "1fr" : "1.7fr 1fr", gap: 18, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Cliente */}
          <Card style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={tituloCard}>Cliente</h3>
              <div style={{ display: "flex", gap: 6, background: "var(--surface-inset)", borderRadius: "var(--radius-pill)", padding: 3 }}>
                {([["buscar", "Buscar existente"], ["nuevo", "Nuevo cliente"]] as const).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setModoCliente(id);
                      setClienteSel(null);
                    }}
                    style={{
                      padding: "6px 13px",
                      borderRadius: "var(--radius-pill)",
                      border: "none",
                      background: modoCliente === id ? "var(--coffee-700)" : "transparent",
                      color: modoCliente === id ? "var(--cream-100)" : "var(--ink-700)",
                      fontFamily: "var(--font-sans)",
                      fontSize: 12.5,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {modoCliente === "buscar" ? (
              clienteSel ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "var(--surface-inset)", borderRadius: "var(--radius-sm)" }}>
                  <div>
                    <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>{clienteSel.nombre}</div>
                    <div style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>{clienteSel.telefono}</div>
                  </div>
                  <button onClick={() => setClienteSel(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                    <AIcon name="x" size={17} />
                  </button>
                </div>
              ) : (
                <div>
                  <BuscadorInput valor={qCliente} onChange={setQCliente} ph="Buscar por nombre o teléfono" />
                  {qCliente && (
                    <div style={{ marginTop: 8, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                      {clientesFiltrados.length ? (
                        clientesFiltrados.slice(0, 6).map((c) => (
                          <div
                            key={c.id}
                            onClick={() => {
                              setClienteSel(c);
                              setQCliente("");
                            }}
                            style={{ padding: "11px 14px", cursor: "pointer", borderBottom: "1px solid var(--border-subtle)" }}
                          >
                            <div style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{c.nombre}</div>
                            <div style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>{c.telefono}</div>
                          </div>
                        ))
                      ) : (
                        <div style={{ padding: "12px 14px", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>
                          Sin coincidencias. Usa “Nuevo cliente”.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : "1fr 1fr", gap: 14 }}>
                <CampoMini label="Nombre completo" valor={clienteNuevo.nombre} onChange={(v) => setClienteNuevo((c) => ({ ...c, nombre: v }))} ph="Ej. María Fernández" />
                <CampoMini label="Teléfono" valor={clienteNuevo.telefono} onChange={(v) => setClienteNuevo((c) => ({ ...c, telefono: v }))} ph="8888 8888" />
              </div>
            )}
          </Card>

          {/* Productos */}
          <Card style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h3 style={tituloCard}>Productos</h3>
            <div>
              <BuscadorInput valor={qProducto} onChange={setQProducto} ph="Agregar producto al pedido" />
              {qProducto && (
                <div style={{ marginTop: 8, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                  {productosFiltrados.map((p) => (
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
                  <div key={l.productoId} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderBottom: i < lineas.length - 1 ? "1px solid var(--border-subtle)" : "none" }}>
                    <span style={{ flex: 1, fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>
                      {l.productoNombre}
                      {l.presentacion ? <span style={{ color: "var(--text-muted)", fontSize: 12.5 }}> · {l.presentacion}</span> : null}
                    </span>
                    <div style={{ display: "inline-flex", alignItems: "center", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                      <button onClick={() => setCantidad(l.productoId, l.cantidad - 1)} style={botonQty}>
                        <AIcon name="minus" size={14} />
                      </button>
                      <span style={{ minWidth: 30, textAlign: "center", fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14 }}>{l.cantidad}</span>
                      <button onClick={() => setCantidad(l.productoId, l.cantidad + 1)} style={botonQty}>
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
                              onChange={(e) => setPrecio(l.productoId, Number(e.target.value) || 0)}
                              style={{ width: 90, height: 32, border: "none", outline: "none", background: "transparent", textAlign: "right", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}
                            />
                          </div>
                          {modificado && (
                            <button
                              onClick={() => setPrecio(l.productoId, precioLista)}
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
                    <button onClick={() => quitar(l.productoId)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-faint)" }}>
                      <AIcon name="trash" size={16} />
                    </button>
                  </div>
                ))}
              </div>
              </div>
            )}
          </Card>

          {/* Notas */}
          <Card style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h3 style={tituloCard}>Notas internas</h3>
            <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} placeholder="Ej. Entrega el viernes después de las 5 pm." style={{ ...inputStyle, resize: "vertical" }} />
          </Card>
        </div>

        {/* Resumen */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18, position: esMovil || esTablet ? "static" : "sticky", top: 88 }}>
          <Card style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h3 style={tituloCard}>Detalle del pedido</h3>
            <label style={campoCol}>
              <span style={labelTxt}>Canal de venta</span>
              <select value={origen} onChange={(e) => setOrigen(e.target.value as OrigenPedido)} style={{ ...inputStyle, cursor: "pointer" }}>
                {ORIGENES.map(([id, l]) => (
                  <option key={id} value={id}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label style={campoCol}>
              <span style={labelTxt}>Descuento (₡)</span>
              <input type="number" min={0} value={descuento === 0 ? "" : descuento} onChange={(e) => setDescuento(Number(e.target.value) || 0)} style={inputStyle} />
            </label>

            <div style={{ display: "flex", flexDirection: "column", gap: 9, paddingTop: 6, borderTop: "1px solid var(--border-subtle)" }}>
              <Fila k="Subtotal" v={formatearCRC(subtotal)} />
              <Fila k="Descuento" v={"− " + formatearCRC(descuento)} />
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid var(--border-subtle)" }}>
                <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>Total</span>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)" }}>{formatearCRC(total)}</span>
              </div>
            </div>

            {/* Condición de pago */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 8, borderTop: "1px solid var(--border-subtle)" }}>
              <span style={labelTxt}>Condición de pago</span>
              <div style={{ display: "flex", gap: 8 }}>
                {([["contado", "Contado"], ["credito", "Por cobrar"]] as const).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setCondicion(id)}
                    style={{
                      flex: 1,
                      padding: "9px 0",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid " + (condicion === id ? "var(--coffee-700)" : "var(--border-default)"),
                      background: condicion === id ? "var(--coffee-700)" : "transparent",
                      color: condicion === id ? "var(--cream-100)" : "var(--ink-700)",
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label style={campoCol}>
                <span style={labelTxt}>{condicion === "contado" ? "Método de pago" : "Método del abono"}</span>
                <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value as MetodoPago)} style={{ ...inputStyle, cursor: "pointer" }}>
                  {METODOS.map(([id, l]) => (
                    <option key={id} value={id}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              {condicion === "credito" && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : "1fr 1fr", gap: 12 }}>
                    <label style={campoCol}>
                      <span style={labelTxt}>Vence</span>
                      <input type="date" value={vencimiento} onChange={(e) => setVencimiento(e.target.value)} style={inputStyle} />
                    </label>
                    <label style={campoCol}>
                      <span style={labelTxt}>Abono inicial (₡)</span>
                      <input type="number" min={0} value={abono === 0 ? "" : abono} onChange={(e) => setAbono(Number(e.target.value) || 0)} style={inputStyle} />
                    </label>
                  </div>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                    <input type="checkbox" checked={reservar} onChange={(e) => setReservar(e.target.checked)} style={{ marginTop: 3 }} />
                    <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>
                      Reservar inventario (recomendado para pagos SINPE pendientes)
                    </span>
                  </label>
                </>
              )}
            </div>

            <AdminButton iconLeft="check" onClick={onGuardar} disabled={crear.isPending} style={{ width: "100%" }}>
              {crear.isPending ? "Guardando…" : "Guardar pedido"}
            </AdminButton>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---- auxiliares ---- */
function BuscadorInput({ valor, onChange, ph }: { valor: string; onChange: (v: string) => void; ph: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 13px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)" }}>
      <AIcon name="search" size={16} color="var(--text-muted)" />
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }} />
    </div>
  );
}

function CampoMini({ label, valor, onChange, ph }: { label: string; valor: string; onChange: (v: string) => void; ph?: string }) {
  return (
    <label style={campoCol}>
      <span style={labelTxt}>{label}</span>
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={inputStyle} />
    </label>
  );
}

function Fila({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{k}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-primary)" }}>{v}</span>
    </div>
  );
}

const campoCol = { display: "flex", flexDirection: "column", gap: 7 } as const;
const botonAtras = {
  width: 36,
  height: 36,
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--border-default)",
  background: "var(--surface-card)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
} as const;
const botonQty = { width: 30, height: 32, border: "none", background: "transparent", cursor: "pointer", color: "var(--ink-700)" } as const;
const tituloCard = { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 18, margin: 0, color: "var(--text-primary)" } as const;
const inputStyle = {
  padding: "11px 13px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-sm)",
  fontFamily: "var(--font-sans)",
  fontSize: 14,
  color: "var(--text-primary)",
  background: "var(--surface-card)",
  outline: "none",
} as const;
const labelTxt = {
  fontFamily: "var(--font-sans)",
  fontWeight: 500,
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
} as const;
