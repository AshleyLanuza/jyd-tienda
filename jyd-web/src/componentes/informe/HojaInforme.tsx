import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { toBlob } from "html-to-image";
import { AdminButton } from "../../design-system/admin/primitivos";
import { useMensaje, useValorConfiguracion } from "../../hooks/useConfiguracion";
import type { ClaveConfiguracion } from "../../dominio/modelos/configuracion";
import { LogoTienda, NombreTienda } from "../MarcaTienda";
import { contactoVisible, formatearFecha } from "../../utilidades/formato";
import { AGRADECIMIENTO, etiqueta, tenue } from "./estilos";

// Safari en iPhone no genera imágenes de más de ~16,7 millones de píxeles.
const MAX_PIXELES = 16_000_000;

/**
 * Ventana con una "hoja" de informe (encabezado de la empresa + contenido) y los
 * botones Cerrar / Compartir. "Compartir" convierte la hoja en imagen PNG y la envía
 * por WhatsApp u otra app junto con el mensaje configurado en `claveMensaje`, o con el
 * agradecimiento del pie si no se indica una clave.
 */
export function HojaInforme({
  titulo,
  nombreArchivo,
  tituloCompartir,
  claveMensaje,
  listo,
  onCerrar,
  children,
}: {
  titulo: string;
  /** Sin extensión. */
  nombreArchivo: string;
  tituloCompartir: string;
  /** Clave de la tabla `configuracion` con el texto que acompaña la imagen. Sin clave: el agradecimiento. */
  claveMensaje?: ClaveConfiguracion;
  /** false mientras cargan los datos: no se puede compartir una hoja incompleta. */
  listo: boolean;
  onCerrar: () => void;
  children: ReactNode;
}) {
  const contacto = contactoVisible(useValorConfiguracion("ContactoWhatsApp"));
  const hojaRef = useRef<HTMLDivElement>(null);
  const configurado = useMensaje(claveMensaje ?? "EstadoCuenta")();
  const mensaje = claveMensaje ? configurado : AGRADECIMIENTO;
  const [compartiendo, setCompartiendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function compartir() {
    const nodo = hojaRef.current;
    if (!nodo) return;
    setCompartiendo(true);
    setAviso(null);
    try {
      // El mensaje también se copia: algunas apps descartan el texto cuando reciben una imagen.
      const copiado = mensaje !== "" && (await copiarTexto(mensaje));

      // Doble resolución, salvo en hojas muy largas que superarían el límite del navegador.
      const pixelRatio = Math.min(2, Math.sqrt(MAX_PIXELES / (nodo.offsetWidth * nodo.offsetHeight)));
      const blob = await toBlob(nodo, { pixelRatio, backgroundColor: "#FFFFFF", cacheBust: true });
      if (!blob) throw new Error("No se pudo generar la imagen.");
      const archivo = new File([blob], `${nombreArchivo}.png`, { type: "image/png" });

      // En celulares abre el menú nativo de compartir (WhatsApp, etc.); si no se puede, descarga la imagen.
      const contenido: ShareData = { files: [archivo], title: tituloCompartir, ...(mensaje ? { text: mensaje } : {}) };
      if (navigator.canShare?.(contenido)) {
        await navigator.share(contenido);
        if (copiado) setAviso("Si la app no incluyó el mensaje, pégalo: ya está copiado.");
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = archivo.name;
        a.click();
        URL.revokeObjectURL(url);
        setAviso(copiado ? "Imagen descargada y mensaje copiado: pégalo al enviarla." : "Imagen descargada.");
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
        <div style={{ overflow: "auto", flex: 1, padding: 4 }}>
          {/* Esta "hoja" es exactamente lo que se exporta como imagen */}
          <div ref={hojaRef} style={hoja}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, borderBottom: "2px solid #3B2A20", paddingBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <LogoTienda alto={52} />
                <div>
                  <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "#3B2A20" }}>
                    <NombreTienda />
                  </div>
                  {contacto && <div style={tenue}>WhatsApp {contacto}</div>}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ ...etiqueta, color: "#3B2A20" }}>{titulo}</div>
                <div style={tenue}>Emitido {formatearFecha(new Date().toISOString())}</div>
              </div>
            </div>

            {children}

            <div style={{ ...tenue, textAlign: "center", marginTop: 16 }}>{AGRADECIMIENTO}</div>
          </div>
        </div>

        {(aviso || mensaje) && (
          <div role="status" style={{ ...tenue, paddingTop: 12, whiteSpace: "pre-line" }}>
            {aviso ?? `Mensaje: ${mensaje}`}
          </div>
        )}
        <div style={{ display: "flex", gap: 10, paddingTop: 14 }}>
          <AdminButton variant="secondary" onClick={onCerrar} style={{ flex: 1 }}>
            Cerrar
          </AdminButton>
          <AdminButton iconLeft="share" onClick={compartir} disabled={compartiendo || !listo} style={{ flex: 1 }}>
            {compartiendo ? "Generando…" : "Compartir"}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}

/** Copia al portapapeles; devuelve false si el navegador no lo permite. */
async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

export function Par({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <div style={etiqueta}>{label}</div>
      <div style={{ fontSize: 13.5, color: "#1A1A1A" }}>{valor}</div>
    </div>
  );
}

export function Total({ label, valor, fuerte = false }: { label: string; valor: string; fuerte?: boolean }) {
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
  // En celulares la hoja se desplaza hacia los lados: así la imagen compartida sale completa.
  minWidth: 540,
  boxSizing: "border-box",
  background: "#FFFFFF",
  padding: "24px 22px",
  fontFamily: "var(--font-sans)",
  color: "#1A1A1A",
  border: "1px solid #E8E1D6",
  borderRadius: 6,
};
