import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../../../design-system/admin/primitivos";
import { AIcon } from "../../../design-system/admin/iconos";
import { METODO_LABEL } from "../../../componentes/informe/estilos";
import { formatearCRC, formatearFecha } from "../../../utilidades/formato";
import type { PagoRegistrado } from "../../../dominio/modelos/reporte";
import { COLOR_POSITIVO, chip, td, th, titulo } from "./utilidades";

type Filtro = "todos" | "banco" | "sinpe" | "transferencia" | "efectivo" | "otro";

const FILTROS: Array<[Filtro, string]> = [
  ["todos", "Todos"],
  ["banco", "Banco"],
  ["sinpe", "SINPE"],
  ["transferencia", "Transferencia"],
  ["efectivo", "Efectivo"],
  ["otro", "Otro"],
];

const pasa = (p: PagoRegistrado, f: Filtro) => f === "todos" || p.metodo === f || (f === "banco" && (p.metodo === "sinpe" || p.metodo === "transferencia"));

/**
 * Cada pago que suma en "Dinero recibido", para compararlo con el estado de cuenta del banco.
 * Los de pedidos cancelados se listan (pudieron entrar al banco) pero no suman.
 */
export function TablaPagosMes({ pagos }: { pagos: PagoRegistrado[] }) {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const visibles = pagos.filter((p) => pasa(p, filtro));
  const suman = visibles.filter((p) => !p.cancelado);
  const total = suman.reduce((a, p) => a + p.monto, 0);
  const izq = { ...td, textAlign: "left" } as const;

  return (
    <Card pad={0}>
      <div style={{ padding: "18px 22px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <h3 style={titulo}>Pagos recibidos del mes</h3>
          <p style={{ margin: "4px 0 0", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-muted)" }}>
            Usa «Banco» para comparar con tu estado de cuenta. La fecha es la del registro en el sistema; en el banco puede variar si lo anotaste otro día.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {FILTROS.map(([id, texto]) => (
            <button key={id} onClick={() => setFiltro(id)} aria-pressed={filtro === id} style={chip(filtro === id)}>
              {texto} ({pagos.filter((p) => pasa(p, id)).length})
            </button>
          ))}
        </div>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
          <thead>
            <tr style={{ background: "var(--surface-inset)" }}>
              {["Fecha", "Cliente", "Pedido", "Método", "Referencia"].map((t) => (
                <th key={t} style={{ ...th, textAlign: "left" }}>{t}</th>
              ))}
              <th style={th}>Monto</th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr>
                <td colSpan={6} style={{ ...td, textAlign: "center", color: "var(--text-muted)", padding: 32 }}>
                  Sin pagos en este mes.
                </td>
              </tr>
            )}
            {visibles.map((p) => (
              <tr key={p.id}>
                <td style={izq}>{formatearFecha(p.pagadoEn)}</td>
                <td style={{ ...izq, color: "var(--text-primary)", whiteSpace: "normal" }}>{p.clienteNombre}</td>
                <td style={izq}>
                  <Link to={`/pedidos/${p.pedidoId}`} style={{ color: "var(--coffee-700)" }}>{p.pedidoNumero}</Link>
                </td>
                <td style={izq}>{METODO_LABEL[p.metodo]}</td>
                <td style={{ ...izq, whiteSpace: "normal" }}>
                  {p.referencia || "—"}
                  {p.notas && <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{p.notas}</div>}
                  {p.comprobanteUrl && (
                    <a href={p.comprobanteUrl} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--coffee-700)" }}>
                      <AIcon name="image" size={13} /> Comprobante
                    </a>
                  )}
                </td>
                <td style={{ ...td, color: p.cancelado ? "var(--text-muted)" : "var(--text-primary)" }}>
                  <span style={{ textDecoration: p.cancelado ? "line-through" : "none" }}>{formatearCRC(p.monto)}</span>
                  {p.cancelado && <div style={{ fontSize: 12 }}>Pedido cancelado, no suma</div>}
                </td>
              </tr>
            ))}
          </tbody>
          {visibles.length > 0 && (
            <tfoot>
              <tr style={{ fontWeight: 600 }}>
                <td colSpan={5} style={{ ...izq, color: "var(--text-primary)" }}>
                  Total ({suman.length} {suman.length === 1 ? "pago" : "pagos"})
                </td>
                <td style={{ ...td, color: COLOR_POSITIVO }}>{formatearCRC(total)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </Card>
  );
}
