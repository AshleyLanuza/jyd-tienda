import { useRef, useState, type CSSProperties } from "react";
import { toBlob } from "html-to-image";
import { AdminButton } from "../design-system/admin/primitivos";
import { usePedido } from "../hooks/usePedidos";
import { useConfiguracion } from "../hooks/useConfiguracion";
import { formatearCRC, formatearFecha } from "../utilidades/formato";
import type { CuentaPorCobrar, MetodoPago, Pago } from "../dominio/modelos/cobro";

const METODO_LABEL: Record<MetodoPago, string> = {
  sinpe: "SINPE",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  otro: "Otro",
};

/**
 * Informe (estado de cuenta) de una cuenta por cobrar, mostrado en pantalla.
 *
 * Qué: artículos del pedido + historial de abonos con saldo anterior y saldo nuevo.
 * Por qué: el cliente necesita un comprobante claro de lo que ha pagado y lo que debe;
 *          "Compartir" convierte el informe en imagen PNG para enviarlo por WhatsApp u otra app.
 */
export function InformeCuenta({ cuenta, pagos, onCerrar }: { cuenta: CuentaPorCobrar; pagos: Pago[]; onCerrar: () => void }) {
  const { data: pedido, isLoading } = usePedido(cuenta.pedidoId);
  const { data: config } = useConfiguracion();
  const hojaRef = useRef<HTMLDivElement>(null);
  const [compartiendo, setCompartiendo] = useState(false);

  // Los abonos llegan del más reciente al más antiguo; el informe los lista en orden cronológico
  // y calcula el saldo antes y después de cada uno partiendo del monto original.
  const cronologicos = [...pagos].sort((a, b) => a.pagadoEn.localeCompare(b.pagadoEn));
  const filas = cronologicos.map((p, i) => {
    const pagadoAntes = cronologicos.slice(0, i).reduce((a, x) => a + x.monto, 0);
    const anterior = cuenta.montoOriginal - pagadoAntes;
    return { pago: p, anterior, nuevo: anterior - p.monto };
  });
  const totalPagado = pagos.reduce((a, p) => a + p.monto, 0);

  async function compartir() {
    if (!hojaRef.current) return;
    setCompartiendo(true);
    try {
      const blob = await toBlob(hojaRef.current, { pixelRatio: 2, backgroundColor: "#FFFFFF", cacheBust: true });
      if (!blob) throw new Error("No se pudo generar la imagen.");
      const archivo = new File([blob], `estado-cuenta-${cuenta.pedidoNumero}.png`, { type: "image/png" });

      // En celulares abre el menú nativo de compartir (WhatsApp, etc.); si no se puede, descarga la imagen.
      if (navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({ files: [archivo], title: `Estado de cuenta ${cuenta.pedidoNumero}` });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = archivo.name;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") alert((e as Error).message);
    } finally {
      setCompartiendo(false);
    }
  }

  return (
    <div style={overlay} onClick={onCerrar}>
      <div style={contenedor} onClick={(e) => e.stopPropagation()}>
        <div style={{ overflowY: "auto", flex: 1, padding: 4 }}>
          {/* Esta "hoja" es exactamente lo que se exporta como imagen */}
          <div ref={hojaRef} style={hoja}>
            {/* Encabezado */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, borderBottom: "2px solid #3B2A20", paddingBottom: 14 }}>
              <div>
                <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "#3B2A20" }}>{config?.nombreEmpresa ?? "J&D"}</div>
                {config?.whatsappNumero && <div style={tenue}>WhatsApp {config.whatsappNumero}</div>}
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ ...etiqueta, color: "#3B2A20" }}>Estado de cuenta</div>
                <div style={tenue}>Emitido {formatearFecha(new Date().toISOString())}</div>
              </div>
            </div>

            {/* Datos del pedido */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", margin: "14px 0 18px" }}>
              <Par label="Cliente" valor={cuenta.clienteNombre} />
              <Par label="Pedido" valor={cuenta.pedidoNumero} />
              <Par label="Fecha pedido" valor={pedido ? formatearFecha(pedido.fecha) : "—"} />
              <Par label="Vence" valor={formatearFecha(cuenta.fechaVencimiento)} />
            </div>

            {/* Artículos */}
            <div style={tituloSeccion}>Artículos</div>
            <table style={tabla}>
              <thead>
                <tr>
                  <th style={{ ...th, textAlign: "left" }}>Producto</th>
                  <th style={{ ...th, textAlign: "center" }}>Cant.</th>
                  <th style={th}>Precio</th>
                  <th style={th}>Total</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr><td colSpan={4} style={{ ...td, textAlign: "center", color: "#8A7F74" }}>Cargando artículos…</td></tr>
                )}
                {pedido?.items.map((it) => (
                  <tr key={it.id}>
                    <td style={{ ...td, textAlign: "left" }}>{it.productoNombre}</td>
                    <td style={{ ...td, textAlign: "center" }}>{it.cantidad}</td>
                    <td style={td}>{formatearCRC(it.precioUnitario)}</td>
                    <td style={td}>{formatearCRC(it.totalLinea)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pedido && pedido.descuento > 0 && (
              <>
                <Total label="Subtotal" valor={formatearCRC(pedido.subtotal)} />
                <Total label="Descuento" valor={`− ${formatearCRC(pedido.descuento)}`} />
              </>
            )}
            <Total label="Total del pedido" valor={formatearCRC(cuenta.montoOriginal)} fuerte />

            {/* Abonos */}
            <div style={{ ...tituloSeccion, marginTop: 20 }}>Abonos realizados</div>
            {filas.length === 0 ? (
              <div style={{ ...tenue, padding: "10px 0" }}>Sin abonos registrados.</div>
            ) : (
              <table style={tabla}>
                <thead>
                  <tr>
                    <th style={{ ...th, textAlign: "left" }}>Fecha</th>
                    <th style={{ ...th, textAlign: "left" }}>Pago</th>
                    <th style={th}>Monto</th>
                    <th style={th}>Saldo adeudado</th>
                    <th style={th}>Saldo nuevo</th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map(({ pago, anterior, nuevo }) => (
                    <tr key={pago.id}>
                      <td style={{ ...td, textAlign: "left", whiteSpace: "nowrap" }}>{formatearFecha(pago.pagadoEn)}</td>
                      <td style={{ ...td, textAlign: "left" }}>{METODO_LABEL[pago.metodo]}</td>
                      <td style={{ ...td, color: "#46603F" }}>{formatearCRC(pago.monto)}</td>
                      <td style={td}>{formatearCRC(anterior)}</td>
                      <td style={{ ...td, fontWeight: 600 }}>{formatearCRC(nuevo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Resumen final */}
            <div style={{ marginTop: 18, background: "#F6F1E8", borderRadius: 8, padding: "12px 14px" }}>
              <Total label="Total pagado" valor={formatearCRC(totalPagado)} />
              <Total label="Saldo pendiente" valor={formatearCRC(cuenta.saldoPendiente)} fuerte />
            </div>

            <div style={{ ...tenue, textAlign: "center", marginTop: 16 }}>Gracias por su preferencia</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, paddingTop: 14 }}>
          <AdminButton variant="secondary" onClick={onCerrar} style={{ flex: 1 }}>
            Cerrar
          </AdminButton>
          <AdminButton iconLeft="share" onClick={compartir} disabled={compartiendo || isLoading} style={{ flex: 1 }}>
            {compartiendo ? "Generando…" : "Compartir"}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}

function Par({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <div style={etiqueta}>{label}</div>
      <div style={{ fontSize: 13.5, color: "#1A1A1A" }}>{valor}</div>
    </div>
  );
}

function Total({ label, valor, fuerte = false }: { label: string; valor: string; fuerte?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 6px", fontSize: fuerte ? 15 : 13, fontWeight: fuerte ? 700 : 400, color: "#1A1A1A" }}>
      <span>{label}</span>
      <span>{valor}</span>
    </div>
  );
}

const overlay: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(26,26,26,0.45)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 50,
  padding: 16,
};
const contenedor: CSSProperties = {
  width: "100%",
  maxWidth: 640,
  maxHeight: "100%",
  background: "var(--surface-card)",
  borderRadius: "var(--radius-md)",
  boxShadow: "var(--shadow-pop, var(--shadow-card))",
  padding: 18,
  display: "flex",
  flexDirection: "column",
};
const hoja: CSSProperties = {
  background: "#FFFFFF",
  padding: "24px 22px",
  fontFamily: "var(--font-sans)",
  color: "#1A1A1A",
  border: "1px solid #E8E1D6",
  borderRadius: 6,
};
const etiqueta: CSSProperties = { fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: "#8A7F74" };
const tenue: CSSProperties = { fontSize: 12, color: "#8A7F74" };
const tituloSeccion: CSSProperties = { ...etiqueta, color: "#3B2A20", fontWeight: 600, marginBottom: 6 };
const tabla: CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 12.5 };
const th: CSSProperties = { textAlign: "right", padding: "6px", borderBottom: "1px solid #D9CFC0", fontWeight: 600, fontSize: 11, color: "#5A4E44" };
const td: CSSProperties = { textAlign: "right", padding: "7px 6px", borderBottom: "1px solid #F0EBE3" };
