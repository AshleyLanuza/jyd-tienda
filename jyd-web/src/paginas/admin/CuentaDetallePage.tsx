import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, SectionTitle, AdminButton, EstadoCxcPill } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useCuenta, usePagos } from "../../hooks/useCobros";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { ModalPago } from "../../componentes/ModalPago";
import { InformeCuenta } from "../../componentes/InformeCuenta";
import { formatearCRC, formatearFecha } from "../../utilidades/formato";
import type { MetodoPago } from "../../dominio/modelos/cobro";

const METODO_LABEL: Record<MetodoPago, string> = {
  sinpe: "SINPE",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  otro: "Otro",
};

/**
 * Detalle de una cuenta por cobrar: resumen + lista completa de abonos con su
 * comprobante en imagen. Aquí se ve "todo": montos, métodos, referencias y fotos.
 */
export function CuentaDetallePage() {
  const navegar = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: cuenta, isLoading } = useCuenta(id ?? null);
  const { data: pagos = [] } = usePagos(id ?? null);
  const [pagoAbierto, setPagoAbierto] = useState(false);
  const [informeAbierto, setInformeAbierto] = useState(false);
  const bp = useBreakpoint();
  const esMovil = bp === "movil";

  if (isLoading) return <Vacio texto="Cargando cuenta…" />;
  if (!cuenta) return <Vacio texto="Cuenta no encontrada." />;

  const totalPagado = pagos.reduce((a, p) => a + p.monto, 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => navegar("/cobros")} style={botonAtras}>
          <AIcon name="chevL" size={17} />
        </button>
        <SectionTitle sub={`Pedido ${cuenta.pedidoNumero} · ${cuenta.clienteNombre}`}>Cuenta por cobrar</SectionTitle>
        <div style={{ marginLeft: "auto" }}>
          <EstadoCxcPill estado={cuenta.estado} />
        </div>
      </div>

      {/* Resumen */}
      <div style={{ display: "grid", gridTemplateColumns: bp === "escritorio" ? "repeat(4, 1fr)" : bp === "tablet" ? "repeat(2, 1fr)" : "1fr", gap: 18 }}>
        <Resumen label="Monto original" valor={formatearCRC(cuenta.montoOriginal)} />
        <Resumen label="Total pagado" valor={formatearCRC(totalPagado)} color="var(--success-600, #46603F)" />
        <Resumen label="Saldo pendiente" valor={formatearCRC(cuenta.saldoPendiente)} color={cuenta.saldoPendiente > 0 ? "var(--text-primary)" : "var(--success-600, #46603F)"} />
        <Resumen label="Vence" valor={formatearFecha(cuenta.fechaVencimiento)} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 20, margin: 0, color: "var(--text-primary)" }}>
          Abonos ({pagos.length})
        </h3>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <AdminButton variant="secondary" iconLeft="whatsapp" onClick={() => navegar(`/pedidos/${cuenta.pedidoId}`)}>
            Ver pedido
          </AdminButton>
          <AdminButton variant="secondary" iconLeft="printer" onClick={() => setInformeAbierto(true)}>
            Imprimir informe
          </AdminButton>
          {cuenta.saldoPendiente > 0 && (
            <AdminButton iconLeft="coins" onClick={() => setPagoAbierto(true)}>
              Registrar pago
            </AdminButton>
          )}
        </div>
      </div>

      {/* Lista de abonos con comprobante en imagen */}
      {pagos.length === 0 ? (
        <Card style={{ textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-sans)", fontSize: 14, padding: "40px 24px" }}>
          Sin abonos registrados todavía.
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {pagos.map((p) => (
            <Card key={p.id} style={{ display: "flex", flexDirection: esMovil ? "column" : "row", gap: 18, alignItems: esMovil ? "flex-start" : "stretch" }}>
              {/* Comprobante (imagen) */}
              {p.comprobanteUrl ? (
                <a href={p.comprobanteUrl} target="_blank" rel="noreferrer" style={{ flex: "none" }} title="Ver comprobante en grande">
                  <img
                    src={p.comprobanteUrl}
                    alt="Comprobante"
                    style={{ width: 96, height: 96, objectFit: "cover", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-default)" }}
                  />
                </a>
              ) : (
                <div style={{ width: 96, height: 96, flex: "none", borderRadius: "var(--radius-sm)", border: "1.5px dashed var(--border-default)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, color: "var(--text-faint)" }}>
                  <AIcon name="image" size={22} />
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 10.5 }}>Sin comprobante</span>
                </div>
              )}

              {/* Datos del abono */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 20, color: "var(--text-primary)" }}>{formatearCRC(p.monto)}</span>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--coffee-700)", background: "var(--surface-inset)", padding: "3px 10px", borderRadius: 999 }}>
                    {METODO_LABEL[p.metodo]}
                  </span>
                </div>
                <Dato label="Fecha" valor={formatearFecha(p.pagadoEn)} />
                {p.referencia && <Dato label="Referencia" valor={p.referencia} />}
                {p.notas && <Dato label="Notas" valor={p.notas} />}
              </div>
            </Card>
          ))}
        </div>
      )}

      {informeAbierto && <InformeCuenta cuenta={cuenta} pagos={pagos} onCerrar={() => setInformeAbierto(false)} />}

      {pagoAbierto && (
        <ModalPago cuentaId={cuenta.id} saldo={cuenta.saldoPendiente} onCerrar={() => setPagoAbierto(false)} />
      )}
    </div>
  );
}

function Resumen({ label, valor, color = "var(--text-primary)" }: { label: string; valor: string; color?: string }) {
  return (
    <Card pad={20} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color, lineHeight: 1 }}>{valor}</span>
    </Card>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)", minWidth: 80 }}>{label}</span>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>{valor}</span>
    </div>
  );
}

function Vacio({ texto }: { texto: string }) {
  return <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{texto}</div>;
}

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
