import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { AdminButton } from "../design-system/admin/primitivos";
import { AIcon } from "../design-system/admin/iconos";
import { usePagos, useRegistrarPago } from "../hooks/useCobros";
import { formatearCRC, formatearFecha } from "../utilidades/formato";
import type { MetodoPago } from "../dominio/modelos/cobro";

const METODOS: Array<[MetodoPago, string]> = [
  ["sinpe", "SINPE"],
  ["transferencia", "Transferencia"],
  ["efectivo", "Efectivo"],
  ["otro", "Otro"],
];
const METODO_LABEL: Record<MetodoPago, string> = {
  sinpe: "SINPE",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  otro: "Otro",
};

/**
 * Modal de una cuenta por cobrar: registra pagos (si hay saldo) y SIEMPRE muestra
 * el historial de abonos de esa cuenta (con su comprobante). Reutilizable desde
 * Cobros y desde el detalle del pedido.
 */
export function ModalPago({ cuentaId, saldo, aviso, onCerrar }: { cuentaId: string; saldo: number; aviso?: string; onCerrar: () => void }) {
  const { data: pagos = [] } = usePagos(cuentaId);
  const registrar = useRegistrarPago();
  const [monto, setMonto] = useState<number>(saldo);
  const [metodo, setMetodo] = useState<MetodoPago>("sinpe");
  const [referencia, setReferencia] = useState("");
  const [notas, setNotas] = useState("");
  const inputArchivo = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);

  const haySaldo = saldo > 0;

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCerrar]);

  function onElegirComprobante(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setArchivo(file);
    setVistaPrevia(URL.createObjectURL(file));
  }

  async function onRegistrar() {
    if (monto <= 0) return window.alert("El monto debe ser mayor que cero.");
    if (monto > saldo && !window.confirm("El monto es mayor que el saldo pendiente. ¿Continuar?")) return;
    try {
      await registrar.mutateAsync({ cuentaId, form: { monto, metodo, referencia, notas }, archivo });
      onCerrar();
    } catch (e) {
      window.alert(`No se pudo registrar: ${(e as Error).message}`);
    }
  }

  const totalPagado = pagos.reduce((a, p) => a + p.monto, 0);

  return (
    <div onClick={onCerrar} style={overlay}>
      <div onClick={(e) => e.stopPropagation()} style={caja}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, margin: 0, color: "var(--text-primary)" }}>
            {haySaldo ? "Registrar pago" : "Pagos de la cuenta"}
          </h3>
          <button onClick={onCerrar} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <AIcon name="x" size={18} />
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", background: "var(--surface-inset)", borderRadius: "var(--radius-sm)" }}>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>{haySaldo ? "Saldo pendiente" : "Cuenta saldada"}</span>
          <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 16, color: haySaldo ? "var(--text-primary)" : "var(--success-600, #46603F)" }}>
            {formatearCRC(saldo)}
          </span>
        </div>

        {aviso && <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>{aviso}</span>}

        {/* Formulario solo si hay saldo */}
        {haySaldo && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <label style={campoCol}>
                <span style={labelTxt}>Monto (₡)</span>
                <input type="number" min={1} value={monto === 0 ? "" : monto} onChange={(e) => setMonto(Number(e.target.value) || 0)} style={inputStyle} />
              </label>
              <label style={campoCol}>
                <span style={labelTxt}>Método</span>
                <select value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPago)} style={{ ...inputStyle, cursor: "pointer" }}>
                  {METODOS.map(([id, l]) => (
                    <option key={id} value={id}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label style={campoCol}>
              <span style={labelTxt}>Referencia (comprobante SINPE / transferencia)</span>
              <input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="N.º de confirmación" style={inputStyle} />
            </label>
            <label style={campoCol}>
              <span style={labelTxt}>Notas</span>
              <input value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Opcional" style={inputStyle} />
            </label>

            {/* Comprobante opcional */}
            <div style={campoCol}>
              <span style={labelTxt}>Comprobante (opcional)</span>
              <input ref={inputArchivo} type="file" accept="image/*" onChange={onElegirComprobante} style={{ display: "none" }} />
              <div
                onClick={() => inputArchivo.current?.click()}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "1.5px dashed var(--border-strong)", borderRadius: "var(--radius-sm)", cursor: "pointer", color: "var(--text-muted)", background: "var(--surface-inset)" }}
              >
                {vistaPrevia ? (
                  <>
                    <img src={vistaPrevia} alt="" style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 6 }} />
                    <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>{archivo?.name}</span>
                  </>
                ) : (
                  <>
                    <AIcon name="image" size={18} />
                    <span style={{ fontFamily: "var(--font-sans)", fontSize: 13 }}>Adjuntar foto del comprobante</span>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* Historial de abonos (siempre) */}
        {pagos.length > 0 && (
          <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={labelTxt}>Historial de abonos</span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>Total pagado: {formatearCRC(totalPagado)}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 200, overflowY: "auto" }}>
              {pagos.map((p) => (
                <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)", minWidth: 0 }}>
                    {formatearFecha(p.pagadoEn)} · {METODO_LABEL[p.metodo]}
                    {p.referencia ? ` · ${p.referencia}` : ""}
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 10, flex: "none" }}>
                    {p.comprobanteUrl && (
                      <a href={p.comprobanteUrl} target="_blank" rel="noreferrer" title="Ver comprobante" style={{ display: "inline-flex", color: "var(--coffee-700)" }}>
                        <AIcon name="image" size={15} />
                      </a>
                    )}
                    <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 14, color: "var(--success-600, #46603F)" }}>{formatearCRC(p.monto)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {pagos.length === 0 && !haySaldo && (
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>Sin abonos registrados.</span>
        )}

        <div style={{ display: "flex", gap: 12 }}>
          <AdminButton variant="secondary" onClick={onCerrar} style={{ flex: 1 }}>
            Cerrar
          </AdminButton>
          {haySaldo && (
            <AdminButton iconLeft="check" onClick={onRegistrar} disabled={registrar.isPending} style={{ flex: 1 }}>
              {registrar.isPending ? "Registrando…" : "Registrar pago"}
            </AdminButton>
          )}
        </div>
      </div>
    </div>
  );
}

const overlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(26,26,26,0.45)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 50,
  padding: 24,
} as const;
const caja = {
  width: "100%",
  maxWidth: 460,
  background: "var(--surface-card)",
  borderRadius: "var(--radius-md)",
  boxShadow: "var(--shadow-pop, var(--shadow-card))",
  padding: 26,
  display: "flex",
  flexDirection: "column",
  gap: 16,
  maxHeight: "90vh",
  overflowY: "auto",
} as const;
const campoCol = { display: "flex", flexDirection: "column", gap: 7 } as const;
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
