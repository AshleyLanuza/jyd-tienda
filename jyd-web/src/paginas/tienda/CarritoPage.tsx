import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, QuantityStepper, BottleTile } from "../../design-system/storefront/primitivos";
import { useCarrito } from "../../contextos/CarritoContext";
import { useConfiguracion } from "../../hooks/useConfiguracion";
import { formatearCRC, enlaceWhatsApp } from "../../utilidades/formato";

type Pago = "SINPE" | "Transferencia";

/** Carrito + checkout. El pedido se coordina por WhatsApp (ver nota de arquitectura). */
export function CarritoPage() {
  const navegar = useNavigate();
  const { items, setCantidad, quitar, subtotal, vaciar } = useCarrito();
  const { data: config } = useConfiguracion();

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [direccion, setDireccion] = useState("");
  const [pago, setPago] = useState<Pago>("SINPE");

  const envio = subtotal === 0 || subtotal > 50000 ? 0 : 2500;
  const total = subtotal + envio;

  function finalizarPorWhatsApp() {
    if (!nombre.trim() || !telefono.trim()) {
      window.alert("Por favor completa tu nombre y teléfono para coordinar el pedido.");
      return;
    }
    const lineas = items.map((l) => `• ${l.cantidad}× ${l.producto.nombre}${l.producto.presentacion ? ` (${l.producto.presentacion})` : ""} — ${formatearCRC(l.producto.precio * l.cantidad)}`).join("\n");
    const mensaje = [
      "Hola JyD, quiero finalizar este pedido:",
      "",
      lineas,
      "",
      `Subtotal: ${formatearCRC(subtotal)}`,
      `Envío: ${envio === 0 ? "Gratis" : formatearCRC(envio)}`,
      `Total: ${formatearCRC(total)}`,
      "",
      "Mis datos:",
      `Nombre: ${nombre}`,
      `Teléfono: ${telefono}`,
      correo ? `Correo: ${correo}` : "",
      direccion ? `Dirección: ${direccion}` : "",
      `Pago: ${pago}`,
    ]
      .filter(Boolean)
      .join("\n");

    window.open(enlaceWhatsApp(config?.whatsappNumero, mensaje), "_blank");
    vaciar();
    navegar("/confirmacion");
  }

  if (items.length === 0) {
    return (
      <div style={{ maxWidth: "var(--container-narrow)", margin: "0 auto", padding: "120px var(--gutter)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <span style={{ color: "var(--coffee-500)" }}><Icon name="bag" size={40} stroke={1.2} /></span>
        <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 34, margin: 0, color: "var(--text-primary)" }}>Tu carrito está vacío</h1>
        <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, color: "var(--text-secondary)", margin: 0 }}>Descubre nuestra colección de destilados, vinos y combos.</p>
        <Button variant="primary" size="lg" onClick={() => navegar("/catalogo")}>Explorar catálogo</Button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "var(--container-max)", margin: "0 auto", padding: "48px var(--gutter) var(--section-y)" }}>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 42, letterSpacing: "-0.01em", color: "var(--text-primary)", margin: "0 0 36px" }}>Carrito de compras</h1>

      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 40, alignItems: "start" }}>
        {/* Líneas + datos */}
        <div>
          <div style={{ background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", overflow: "hidden" }}>
            {items.map((l, i) => (
              <div key={l.producto.id} style={{ display: "flex", gap: 18, padding: 18, borderBottom: i < items.length - 1 ? "1px solid var(--border-subtle)" : "none", alignItems: "center" }}>
                <div style={{ width: 76, height: 92, borderRadius: "var(--radius-sm)", overflow: "hidden", flex: "none" }}>
                  {l.producto.imagenUrl ? <img src={l.producto.imagenUrl} alt={l.producto.nombre} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <BottleTile initial={l.producto.nombre.charAt(0).toUpperCase()} tone={i} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "var(--font-sans)", fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--text-accent)" }}>{l.producto.categoriaNombre ?? "—"}</div>
                  <div style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 20, color: "var(--text-primary)", marginTop: 2 }}>{l.producto.nombre}</div>
                  <div style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>{[l.producto.presentacion, l.producto.marcaNombre].filter(Boolean).join(" · ") || "—"}</div>
                </div>
                <QuantityStepper size="sm" value={l.cantidad} onChange={(q) => setCantidad(l.producto.id, q)} />
                <div style={{ width: 96, textAlign: "right", fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 18, color: "var(--text-primary)" }}>{formatearCRC(l.producto.precio * l.cantidad)}</div>
                <button aria-label="Quitar" onClick={() => quitar(l.producto.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-faint)" }}><Icon name="x" size={18} /></button>
              </div>
            ))}
          </div>

          {/* Datos de entrega */}
          <div style={{ marginTop: 28 }}>
            <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)", margin: "0 0 18px" }}>Información de entrega</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <Campo label="Nombre completo *" valor={nombre} onChange={setNombre} ph="Ej. María Fernández" />
              <Campo label="Teléfono *" valor={telefono} onChange={setTelefono} ph="8888 8888" />
              <Campo label="Correo" valor={correo} onChange={setCorreo} ph="tu@correo.com" />
              <Campo label="" valor="" onChange={() => {}} oculto />
              <div style={{ gridColumn: "1 / -1" }}>
                <Campo label="Dirección exacta" valor={direccion} onChange={setDireccion} ph="Dirección, señas y referencias" />
              </div>
            </div>

            <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)", margin: "28px 0 16px" }}>Método de pago</h3>
            <div style={{ display: "flex", gap: 12 }}>
              {([["SINPE", "Pago móvil SINPE"], ["Transferencia", "Transferencia bancaria"]] as const).map(([id, label]) => (
                <label key={id} onClick={() => setPago(id)} style={{ flex: 1, display: "flex", alignItems: "center", gap: 12, padding: "16px 18px", borderRadius: "var(--radius-md)", cursor: "pointer", border: `1.5px solid ${pago === id ? "var(--ink-900)" : "var(--border-default)"}`, background: pago === id ? "var(--surface-inset)" : "var(--surface-card)" }}>
                  <span style={{ width: 16, height: 16, borderRadius: 999, border: `1.5px solid ${pago === id ? "var(--coffee-600)" : "var(--border-strong)"}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{pago === id && <span style={{ width: 8, height: 8, borderRadius: 999, background: "var(--coffee-600)" }} />}</span>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Resumen */}
        <aside style={{ position: "sticky", top: 96, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", padding: 26, display: "flex", flexDirection: "column", gap: 16 }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)", margin: 0 }}>Resumen</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 6 }}>
            <Fila k="Subtotal" v={formatearCRC(subtotal)} />
            <Fila k="Envío" v={envio === 0 ? "Gratis" : formatearCRC(envio)} />
          </div>
          <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 16, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)" }}>Total</span>
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 28, color: "var(--text-primary)" }}>{formatearCRC(total)}</span>
          </div>
          <Button variant="gold" size="lg" fullWidth iconLeft={<Icon name="chat" size={17} />} onClick={finalizarPorWhatsApp}>Finalizar por WhatsApp</Button>
          <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center", marginTop: 2 }}>
            <Icon name="shield" size={15} color="var(--text-muted)" />
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>Compra protegida · +18</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Campo({ label, valor, onChange, ph, oculto }: { label: string; valor: string; onChange: (v: string) => void; ph?: string; oculto?: boolean }) {
  if (oculto) return <span />;
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={{ padding: "12px 14px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-sans)", fontSize: 15, outline: "none", background: "var(--surface-card)", color: "var(--text-primary)" }} />
    </label>
  );
}

function Fila({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-secondary)" }}>{k}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{v}</span>
    </div>
  );
}
