import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AdminButton, Card } from "../../../design-system/admin/primitivos";
import { AIcon } from "../../../design-system/admin/iconos";
import { useEliminarGasto, useGastos, useGuardarGasto } from "../../../hooks/useReportes";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { formatearCRC } from "../../../utilidades/formato";
import { TIPO_GASTO_LABEL, type Gasto, type TipoGasto } from "../../../dominio/modelos/gasto";
import { Centro, Kpi, SelectorMes } from "./comunes";
import { fechaCorta, rangoMes, titulo } from "./utilidades";

const TIPOS = Object.entries(TIPO_GASTO_LABEL) as Array<[TipoGasto, string]>;

/**
 * Reporte de gastos: registro y lista de gastos operativos (gasolina, viáticos…) por mes.
 * Estos montos se restan de la ganancia en el Reporte mensual.
 */
export function ReporteGastos() {
  const hoy = new Date();
  const [periodo, setPeriodo] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const [desde, hasta] = rangoMes(periodo.anio, periodo.mes);
  const { data: gastos = [], isLoading, isError, error } = useGastos(desde, hasta);
  const eliminar = useEliminarGasto();
  const [editando, setEditando] = useState<Gasto | "nuevo" | null>(null);
  const bp = useBreakpoint();
  const esMovil = bp === "movil";

  const total = gastos.reduce((a, g) => a + g.monto, 0);
  const porTipo = TIPOS.map(([id, label]) => ({ id, label, monto: gastos.filter((g) => g.tipo === id).reduce((a, g) => a + g.monto, 0) })).filter((t) => t.monto > 0);
  const mayor = porTipo.sort((a, b) => b.monto - a.monto)[0];

  async function onEliminar(g: Gasto) {
    if (!window.confirm(`¿Eliminar el gasto de ${formatearCRC(g.monto)} del ${fechaCorta(g.fecha)}?`)) return;
    try {
      await eliminar.mutateAsync(g.id);
    } catch (e) {
      window.alert(`No se pudo eliminar: ${(e as Error).message}`);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <SelectorMes anio={periodo.anio} mes={periodo.mes} onCambiar={(anio, mes) => setPeriodo({ anio, mes })} />
        <AdminButton iconLeft="plus" onClick={() => setEditando("nuevo")}>
          Registrar gasto
        </AdminButton>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : "repeat(3, 1fr)", gap: 18 }}>
        <Kpi label="Total de gastos" valor={formatearCRC(total)} sub="Se resta de la ganancia del mes" icon="coins" />
        <Kpi label="Cantidad" valor={String(gastos.length)} sub="Gastos registrados en el mes" icon="clipboard" />
        <Kpi label="Mayor rubro" valor={mayor ? mayor.label : "—"} sub={mayor ? formatearCRC(mayor.monto) : "Sin gastos"} icon="chart" />
      </div>

      {/* Totales por tipo */}
      {porTipo.length > 0 && (
        <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h3 style={{ ...titulo, marginBottom: 4 }}>Por tipo</h3>
          {porTipo.map((t) => (
            <div key={t.id} style={{ display: "grid", gridTemplateColumns: esMovil ? "100px 1fr 80px" : "150px 1fr 110px", alignItems: "center", gap: 12, fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
              <span style={{ color: "var(--text-secondary)" }}>{t.label}</span>
              <div style={{ height: 10, background: "var(--surface-inset)", borderRadius: 4 }}>
                <div style={{ width: `${(t.monto / total) * 100}%`, height: "100%", background: "var(--coffee-600)", borderRadius: 4 }} />
              </div>
              <span style={{ textAlign: "right", color: "var(--text-primary)", fontWeight: 500 }}>{formatearCRC(t.monto)}</span>
            </div>
          ))}
        </Card>
      )}

      {/* Lista */}
      <Card pad={0}>
        {isLoading && <Centro texto="Cargando gastos…" />}
        {isError && <Centro texto={`Error: ${(error as Error).message}`} />}
        {!isLoading && !isError && gastos.length === 0 && <Centro texto="No hay gastos registrados en este mes." />}
        {gastos.map((g, i) => (
          <div
            key={g.id}
            style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 22px", borderBottom: i < gastos.length - 1 ? "1px solid var(--border-subtle)" : "none" }}
          >
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>
                {TIPO_GASTO_LABEL[g.tipo]}
                {g.descripcion && <span style={{ fontWeight: 400, color: "var(--text-secondary)" }}> · {g.descripcion}</span>}
              </span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>{fechaCorta(g.fecha)}</span>
            </div>
            {g.comprobanteUrl && (
              <a href={g.comprobanteUrl} target="_blank" rel="noreferrer" title="Ver factura" style={{ display: "inline-flex", color: "var(--coffee-700)" }}>
                <AIcon name="image" size={17} />
              </a>
            )}
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 16, color: "var(--text-primary)", whiteSpace: "nowrap" }}>{formatearCRC(g.monto)}</span>
            <button onClick={() => setEditando(g)} style={iconoBtn} title="Editar">
              <AIcon name="edit" size={15} />
            </button>
            <button onClick={() => onEliminar(g)} style={iconoBtn} title="Eliminar">
              <AIcon name="trash" size={15} />
            </button>
          </div>
        ))}
      </Card>

      {editando && <ModalGasto gasto={editando === "nuevo" ? null : editando} onCerrar={() => setEditando(null)} />}
    </div>
  );
}

function hoyYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ModalGasto({ gasto, onCerrar }: { gasto: Gasto | null; onCerrar: () => void }) {
  const guardar = useGuardarGasto();
  const [fecha, setFecha] = useState(gasto?.fecha ?? hoyYmd());
  const [tipo, setTipo] = useState<TipoGasto>(gasto?.tipo ?? "gasolina");
  const [monto, setMonto] = useState(gasto?.monto ?? 0);
  const [descripcion, setDescripcion] = useState(gasto?.descripcion ?? "");
  const [archivo, setArchivo] = useState<File | null>(null);
  const inputArchivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCerrar]);

  async function onGuardar() {
    if (!(monto > 0)) return window.alert("El monto debe ser mayor que cero.");
    if (!fecha) return window.alert("Indica la fecha del gasto.");
    try {
      await guardar.mutateAsync({ form: { fecha, tipo, monto, descripcion }, id: gasto?.id, archivo });
      onCerrar();
    } catch (e) {
      window.alert(`No se pudo guardar: ${(e as Error).message}`);
    }
  }

  return (
    <div onClick={onCerrar} style={overlay}>
      <div onClick={(e) => e.stopPropagation()} style={caja}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, margin: 0, color: "var(--text-primary)" }}>{gasto ? "Editar gasto" : "Registrar gasto"}</h3>
          <button onClick={onCerrar} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <AIcon name="x" size={18} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <label style={campoCol}>
            <span style={labelTxt}>Fecha</span>
            <input type="date" value={fecha} max={hoyYmd()} onChange={(e) => setFecha(e.target.value)} style={inputStyle} />
          </label>
          <label style={campoCol}>
            <span style={labelTxt}>Monto (₡)</span>
            <input type="number" min={1} value={monto === 0 ? "" : monto} onChange={(e) => setMonto(Number(e.target.value) || 0)} style={inputStyle} />
          </label>
        </div>
        <label style={campoCol}>
          <span style={labelTxt}>Tipo</span>
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoGasto)} style={{ ...inputStyle, cursor: "pointer" }}>
            {TIPOS.map(([id, l]) => (
              <option key={id} value={id}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label style={campoCol}>
          <span style={labelTxt}>Descripción</span>
          <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej.: viaje a San José a traer mercadería" style={inputStyle} />
        </label>

        <div style={campoCol}>
          <span style={labelTxt}>Factura (opcional)</span>
          <input ref={inputArchivo} type="file" accept="image/*" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} style={{ display: "none" }} />
          <div
            onClick={() => inputArchivo.current?.click()}
            style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "1.5px dashed var(--border-strong)", borderRadius: "var(--radius-sm)", cursor: "pointer", color: "var(--text-muted)", background: "var(--surface-inset)", fontFamily: "var(--font-sans)", fontSize: 13 }}
          >
            <AIcon name="image" size={18} />
            {archivo ? archivo.name : gasto?.comprobanteUrl ? "Reemplazar foto de la factura" : "Adjuntar foto de la factura"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <AdminButton variant="secondary" onClick={onCerrar} style={{ flex: 1 }}>
            Cancelar
          </AdminButton>
          <AdminButton iconLeft="check" onClick={onGuardar} disabled={guardar.isPending} style={{ flex: 1 }}>
            {guardar.isPending ? "Guardando…" : "Guardar"}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}

const iconoBtn: CSSProperties = {
  width: 32,
  height: 32,
  flex: "none",
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--border-default)",
  background: "var(--surface-card)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "var(--text-secondary)",
};
const overlay: CSSProperties = { position: "fixed", inset: 0, background: "rgba(26,26,26,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 };
const caja: CSSProperties = {
  width: "100%",
  maxWidth: 460,
  maxHeight: "100%",
  overflowY: "auto",
  background: "var(--surface-card)",
  borderRadius: "var(--radius-md)",
  boxShadow: "var(--shadow-pop, var(--shadow-card))",
  padding: 26,
  display: "flex",
  flexDirection: "column",
  gap: 16,
};
const campoCol: CSSProperties = { display: "flex", flexDirection: "column", gap: 6 };
const labelTxt: CSSProperties = { fontFamily: "var(--font-sans)", fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)" };
const inputStyle: CSSProperties = {
  padding: "10px 12px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-sm)",
  background: "var(--surface-card)",
  fontFamily: "var(--font-sans)",
  fontSize: 14,
  color: "var(--text-primary)",
  width: "100%",
  boxSizing: "border-box",
};
