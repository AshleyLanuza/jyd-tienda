import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useCrearPedido } from "../../hooks/usePedidos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { SelectorCliente, type ClienteElegido } from "../../componentes/pedido/SelectorCliente";
import { EditorLineas } from "../../componentes/pedido/EditorLineas";
import { Fila } from "../../componentes/pedido/comunes";
import { ORIGENES, botonAtras, campoCol, inputStyle, labelTxt, tituloCard } from "../../componentes/pedido/constantes";
import { formatearCRC } from "../../utilidades/formato";
import type { CondicionPago, LineaNueva, OrigenPedido } from "../../dominio/modelos/pedido";
import type { MetodoPago } from "../../dominio/modelos/cobro";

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
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const esTablet = bp === "tablet";

  const [modoCliente, setModoCliente] = useState<"buscar" | "nuevo">("buscar");
  const [clienteSel, setClienteSel] = useState<ClienteElegido | null>(null);
  const [clienteNuevo, setClienteNuevo] = useState({ nombre: "", telefono: "" });
  const [lineas, setLineas] = useState<LineaNueva[]>([]);
  const [origen, setOrigen] = useState<OrigenPedido>("whatsapp");
  const [descuento, setDescuento] = useState(0);
  const [notas, setNotas] = useState("");
  const [reservar, setReservar] = useState(false);
  const [condicion, setCondicion] = useState<CondicionPago>("contado");
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("sinpe");
  const [vencimiento, setVencimiento] = useState("");
  const [abono, setAbono] = useState(0);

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
              <SelectorCliente cliente={clienteSel} onCambiar={setClienteSel} />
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
            <EditorLineas lineas={lineas} onCambiar={setLineas} />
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
function CampoMini({ label, valor, onChange, ph }: { label: string; valor: string; onChange: (v: string) => void; ph?: string }) {
  return (
    <label style={campoCol}>
      <span style={labelTxt}>{label}</span>
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={inputStyle} />
    </label>
  );
}
