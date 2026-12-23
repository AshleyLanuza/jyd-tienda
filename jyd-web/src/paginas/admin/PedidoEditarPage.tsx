import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useEditarPedido, usePedido } from "../../hooks/usePedidos";
import { useCuentaPorPedido, usePagos } from "../../hooks/useCobros";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { SelectorCliente, type ClienteElegido } from "../../componentes/pedido/SelectorCliente";
import { EditorLineas } from "../../componentes/pedido/EditorLineas";
import { Fila } from "../../componentes/pedido/comunes";
import { ORIGENES, botonAtras, campoCol, inputStyle, labelTxt, tituloCard } from "../../componentes/pedido/constantes";
import { formatearCRC } from "../../utilidades/formato";
import { NOTA_PAGO_CONTADO, type LineaNueva, type OrigenPedido, type PedidoDetalle } from "../../dominio/modelos/pedido";
import type { CuentaPorCobrar, Pago } from "../../dominio/modelos/cobro";

/** "YYYY-MM-DD" en hora local, para el campo de fecha. */
function aFechaLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Carga el pedido con su cobro y muestra el formulario cuando todo está listo. */
export function PedidoEditarPage() {
  const { id } = useParams<{ id: string }>();
  const pedido = usePedido(id ?? null);
  const cuenta = useCuentaPorPedido(id ?? null);
  const pagos = usePagos(cuenta.data?.id ?? null);

  const error = pedido.error ?? cuenta.error ?? pagos.error;
  if (error) return <Vacio texto={`Error: ${(error as Error).message}`} />;
  if (pedido.isLoading || cuenta.isLoading || pagos.isLoading) return <Vacio texto="Cargando pedido…" />;
  if (!pedido.data) return <Vacio texto="Pedido no encontrado." />;
  if (pedido.data.estado === "cancelado") return <Vacio texto="Un pedido cancelado no se puede editar." />;

  if (!pedido.data.activo) return <Vacio texto="Este pedido está desactivado. Actívalo para poder editarlo." />;

  return <FormularioEdicion key={pedido.data.id} pedido={pedido.data} cuenta={cuenta.data ?? null} pagos={pagos.data ?? []} />;
}

/**
 * Edición de un pedido: cliente, productos, canal, fecha, descuento, vencimiento y notas.
 * Al guardar, la base de datos ajusta el inventario y la cuenta por cobrar.
 */
function FormularioEdicion({ pedido, cuenta, pagos }: { pedido: PedidoDetalle; cuenta: CuentaPorCobrar | null; pagos: Pago[] }) {
  const navegar = useNavigate();
  const editar = useEditarPedido();
  const bp = useBreakpoint();
  const esEscritorio = bp === "escritorio";
  const volver = () => navegar(`/pedidos/${pedido.id}`);

  const [cliente, setCliente] = useState<ClienteElegido | null>({
    id: pedido.clienteId,
    nombre: pedido.clienteNombre,
    telefono: pedido.clienteTelefono ?? "",
  });
  const [lineas, setLineas] = useState<LineaNueva[]>(() =>
    pedido.items.map((it) => ({
      itemId: it.id,
      agregadoEn: it.agregadoEn,
      varianteId: it.varianteId,
      productoId: it.productoId,
      productoNombre: it.productoNombre,
      presentacion: it.presentacion,
      precioUnitario: it.precioUnitario,
      cantidad: it.cantidad,
    })),
  );
  const [origen, setOrigen] = useState<OrigenPedido>(pedido.origen);
  const fechaOriginal = aFechaLocal(pedido.fecha);
  const [fecha, setFecha] = useState(fechaOriginal);
  const [descuento, setDescuento] = useState(pedido.descuento);
  const [notas, setNotas] = useState(pedido.notas ?? "");
  const [vencimiento, setVencimiento] = useState(cuenta?.fechaVencimiento ?? "");
  const [ajustarPago, setAjustarPago] = useState(true);

  const subtotal = lineas.reduce((a, l) => a + l.precioUnitario * l.cantidad, 0);
  const total = Math.max(0, subtotal - descuento);

  // Venta de contado: su único pago lo generó el sistema por el total del pedido.
  const pagado = pagos.reduce((a, p) => a + p.monto, 0);
  const esContado = pagos.length === 1 && pagos[0].notas === NOTA_PAGO_CONTADO;
  const ofrecerAjuste = esContado && total !== pagado;
  const ajustarPagoContado = ofrecerAjuste && ajustarPago;
  const pagadoFinal = ajustarPagoContado ? total : pagado;

  async function onGuardar() {
    if (!cliente) return window.alert("Selecciona un cliente.");
    if (lineas.length === 0) return window.alert("El pedido debe tener al menos un producto.");
    if (lineas.some((l) => l.precioUnitario <= 0)) return window.alert("Todos los productos deben tener un precio mayor a ₡0.");
    if (!fecha) return window.alert("Indica la fecha del pedido.");
    if (descuento < 0) return window.alert("El descuento no puede ser negativo.");
    if (descuento > subtotal) return window.alert("El descuento no puede ser mayor que el subtotal.");
    if (total < pagadoFinal && total < pedido.total)
      return window.alert(`El cliente ya pagó ${formatearCRC(pagadoFinal)}. El nuevo total no puede ser menor.`);
    try {
      await editar.mutateAsync({
        id: pedido.id,
        clienteId: cliente.id,
        origen,
        // Si no se tocó la fecha se conserva la hora original.
        fecha: fecha === fechaOriginal ? pedido.fecha : new Date(`${fecha}T12:00:00`).toISOString(),
        descuento,
        notas,
        fechaVencimiento: vencimiento || null,
        lineas,
        ajustarPagoContado,
      });
      volver();
    } catch (e) {
      window.alert(`No se pudo guardar: ${(e as Error).message}`);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={volver} style={botonAtras} aria-label="Volver al pedido">
          <AIcon name="chevL" size={17} />
        </button>
        <SectionTitle sub="Al guardar se actualizan el inventario y la cuenta por cobrar.">{`Editar ${pedido.numero}`}</SectionTitle>
      </div>

      {pedido.estado === "entregado" && (
        <div style={aviso}>
          <AIcon name="info" size={16} style={{ flex: "none" }} />
          Este pedido ya fue entregado: si cambias productos o cantidades, el stock se ajustará por la diferencia.
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: esEscritorio ? "1.7fr 1fr" : "1fr", gap: 18, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
          <Card style={columnaCard}>
            <h3 style={tituloCard}>Cliente</h3>
            <SelectorCliente cliente={cliente} onCambiar={setCliente} textoVacio="Sin coincidencias. Créalo primero en Clientes." />
          </Card>

          <Card style={columnaCard}>
            <h3 style={tituloCard}>Productos</h3>
            <EditorLineas lineas={lineas} onCambiar={setLineas} />
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)" }}>
              Si el cliente lleva más unidades de algo que ya tenía, agrégalas con el buscador: quedan en una línea aparte con la fecha de hoy. Cambiar la cantidad conserva la fecha original.
            </span>
          </Card>

          <Card style={columnaCard}>
            <h3 style={tituloCard}>Notas internas</h3>
            <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} placeholder="Ej. Entrega el viernes después de las 5 pm." style={{ ...inputStyle, resize: "vertical" }} />
          </Card>
        </div>

        <div style={{ position: esEscritorio ? "sticky" : "static", top: 88 }}>
          <Card style={{ ...columnaCard, gap: 16 }}>
            <h3 style={tituloCard}>Detalle del pedido</h3>
            <label style={campoCol}>
              <span style={labelTxt}>Fecha del pedido</span>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} style={inputStyle} />
            </label>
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
            {cuenta && !esContado && (
              <label style={campoCol}>
                <span style={labelTxt}>Vence</span>
                <input type="date" value={vencimiento} onChange={(e) => setVencimiento(e.target.value)} style={inputStyle} />
              </label>
            )}
            <label style={campoCol}>
              <span style={labelTxt}>Descuento (₡)</span>
              <input type="number" min={0} value={descuento === 0 ? "" : descuento} onChange={(e) => setDescuento(Number(e.target.value) || 0)} style={inputStyle} />
            </label>

            <div style={{ display: "flex", flexDirection: "column", gap: 9, paddingTop: 12, borderTop: "1px solid var(--border-subtle)" }}>
              <Fila k="Subtotal" v={formatearCRC(subtotal)} />
              <Fila k="Descuento" v={"− " + formatearCRC(descuento)} />
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid var(--border-subtle)" }}>
                <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>Total</span>
                <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, color: "var(--text-primary)" }}>{formatearCRC(total)}</span>
              </div>
              {total !== pedido.total && <Fila k="Total anterior" v={formatearCRC(pedido.total)} />}
              {cuenta && (
                <>
                  <Fila k="Pagado" v={formatearCRC(pagadoFinal)} />
                  <Fila k="Saldo pendiente" v={formatearCRC(Math.max(0, total - pagadoFinal))} />
                </>
              )}
            </div>

            {ofrecerAjuste && (
              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={ajustarPago} onChange={(e) => setAjustarPago(e.target.checked)} style={{ marginTop: 3 }} />
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>
                  Corregir también el pago de contado: pasa de {formatearCRC(pagado)} a {formatearCRC(total)}
                </span>
              </label>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <AdminButton variant="secondary" onClick={volver} disabled={editar.isPending} style={{ flex: 1 }}>
                Cancelar
              </AdminButton>
              <AdminButton iconLeft="check" onClick={onGuardar} disabled={editar.isPending} style={{ flex: 1 }}>
                {editar.isPending ? "Guardando…" : "Guardar"}
              </AdminButton>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Vacio({ texto }: { texto: string }) {
  return <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{texto}</div>;
}

const columnaCard = { display: "flex", flexDirection: "column", gap: 14 } as const;
const aviso = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "12px 16px",
  borderRadius: "var(--radius-sm)",
  background: "rgba(197,165,114,0.16)",
  color: "var(--gold-600)",
  fontFamily: "var(--font-sans)",
  fontSize: 13.5,
} as const;
