import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, QuantityStepper, BottleTile } from "../../design-system/storefront/primitivos";
import { useCarrito } from "../../contextos/CarritoContext";
import { useTienda, useValorConfiguracion } from "../../hooks/useConfiguracion";
import { formatearCRC, enlaceWhatsApp, saludoTienda } from "../../utilidades/formato";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { s, titulo as estiloTitulo, grid as estiloGrid, camposGrid as estiloCamposGrid, lineaCarrito, opcionPago, radioPago } from "./CarritoPage.styles";

type Pago = "SINPE" | "Transferencia";

/** Carrito + checkout. El pedido se coordina por WhatsApp (ver nota de arquitectura). */
export function CarritoPage() {
  const navegar = useNavigate();
  const bp = useBreakpoint();
  const { items, setCantidad, quitar, subtotal, vaciar } = useCarrito();
  const contacto = useValorConfiguracion("ContactoWhatsApp");
  const { nombre: nombreTienda } = useTienda();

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
      `${saludoTienda(nombreTienda)}, quiero finalizar este pedido:`,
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

    window.open(enlaceWhatsApp(contacto, mensaje), "_blank");
    vaciar();
    navegar("/confirmacion");
  }

  if (items.length === 0) {
    return (
      <div style={s.vacio}>
        <span style={s.vacioIcono}><Icon name="bag" size={40} stroke={1.2} /></span>
        <h1 style={s.vacioTitulo}>Tu carrito está vacío</h1>
        <p style={s.vacioTexto}>Descubre nuestra colección de destilados, vinos y combos.</p>
        <Button variant="primary" size="lg" onClick={() => navegar("/catalogo")}>Explorar catálogo</Button>
      </div>
    );
  }

  return (
    <div style={s.pagina}>
      <h1 style={estiloTitulo(bp)}>Carrito de compras</h1>

      <div style={estiloGrid(bp)}>
        {/* Líneas + datos */}
        <div>
          <div style={s.lista}>
            {items.map((l, i) => (
              <div key={l.producto.id} style={lineaCarrito(i === items.length - 1, bp)}>
                <div style={s.lineaImagen}>
                  {l.producto.imagenUrl ? <img src={l.producto.imagenUrl} alt={l.producto.nombre} style={s.imagenCover} /> : <BottleTile initial={l.producto.nombre.charAt(0).toUpperCase()} tone={i} />}
                </div>
                <div style={s.lineaInfo}>
                  <div style={s.lineaCategoria}>{l.producto.categoriaNombre ?? "—"}</div>
                  <div style={s.lineaNombre}>{l.producto.nombre}</div>
                  <div style={s.lineaMeta}>{[l.producto.presentacion, l.producto.marcaNombre].filter(Boolean).join(" · ") || "—"}</div>
                </div>
                <QuantityStepper size="sm" value={l.cantidad} onChange={(q) => setCantidad(l.producto.id, q)} />
                <div style={s.lineaPrecio}>{formatearCRC(l.producto.precio * l.cantidad)}</div>
                <button aria-label={`Quitar ${l.producto.nombre} del carrito`} onClick={() => quitar(l.producto.id)} style={s.botonQuitar}><Icon name="x" size={18} /></button>
              </div>
            ))}
          </div>

          {/* Datos de entrega */}
          <div style={s.datos}>
            <h3 style={s.subtitulo}>Información de entrega</h3>
            <div style={estiloCamposGrid(bp)}>
              <Campo label="Nombre completo *" valor={nombre} onChange={setNombre} ph="Ej. María Fernández" />
              <Campo label="Teléfono *" valor={telefono} onChange={setTelefono} ph="8888 8888" />
              <Campo label="Correo" valor={correo} onChange={setCorreo} ph="tu@correo.com" />
              <Campo label="" valor="" onChange={() => {}} oculto />
              <div style={s.campoAncho}>
                <Campo label="Dirección exacta" valor={direccion} onChange={setDireccion} ph="Dirección, señas y referencias" />
              </div>
            </div>

            <h3 style={s.subtituloPago}>Método de pago</h3>
            <div style={s.opcionesPago}>
              {([["SINPE", "Pago móvil SINPE"], ["Transferencia", "Transferencia bancaria"]] as const).map(([id, label]) => (
                <label key={id} onClick={() => setPago(id)} style={opcionPago(pago === id)}>
                  <span style={radioPago(pago === id)}>{pago === id && <span style={s.radioPuntoInterno} />}</span>
                  <span style={s.pagoLabel}>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Resumen */}
        <aside style={s.resumen}>
          <h3 style={s.resumenTitulo}>Resumen</h3>
          <div style={s.resumenFilas}>
            <Fila k="Subtotal" v={formatearCRC(subtotal)} />
            <Fila k="Envío" v={envio === 0 ? "Gratis" : formatearCRC(envio)} />
          </div>
          <div style={s.resumenTotal}>
            <span style={s.totalLabel}>Total</span>
            <span style={s.totalValor}>{formatearCRC(total)}</span>
          </div>
          <Button variant="gold" size="lg" fullWidth iconLeft={<Icon name="chat" size={17} />} onClick={finalizarPorWhatsApp}>Finalizar por WhatsApp</Button>
          <div style={s.proteccion}>
            <Icon name="shield" size={15} color="var(--text-muted)" />
            <span style={s.proteccionTexto}>Compra protegida · +18</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Campo({ label, valor, onChange, ph, oculto }: { label: string; valor: string; onChange: (v: string) => void; ph?: string; oculto?: boolean }) {
  if (oculto) return <span />;
  return (
    <label style={s.campo}>
      <span style={s.campoLabel}>{label}</span>
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={s.campoInput} />
    </label>
  );
}

function Fila({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div style={s.fila}>
      <span style={s.filaClave}>{k}</span>
      <span style={s.filaValor}>{v}</span>
    </div>
  );
}
