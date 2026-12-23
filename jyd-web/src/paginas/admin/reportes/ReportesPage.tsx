import { useSearchParams } from "react-router-dom";
import { SectionTitle } from "../../../design-system/admin/primitivos";
import { ReporteMensual } from "./ReporteMensual";
import { ReporteInventario } from "./ReporteInventario";
import { ReporteGastos } from "./ReporteGastos";
import { ReporteVisitas } from "./ReporteVisitas";
import { chip } from "./utilidades";

const PESTANAS = [
  { id: "mensual", label: "Reporte mensual", sub: "Ventas, costos, gastos y ganancia neta del mes" },
  { id: "inventario", label: "Reporte inventario", sub: "Valor del inventario disponible · datos en vivo" },
  { id: "gastos", label: "Reporte de gastos", sub: "Gasolina, viáticos y otros gastos operativos" },
  { id: "visitas", label: "Visitas", sub: "Cuánta gente entra a la tienda y qué artículos mira más" },
] as const;
type Pestana = (typeof PESTANAS)[number]["id"];

/** Reportes (cualquier usuario autenticado): pestañas Mensual, Inventario, Gastos y Visitas. La pestaña va en la URL (?vista=). */
export function ReportesPage() {
  const [params, setParams] = useSearchParams();
  const vista = (PESTANAS.find((p) => p.id === params.get("vista"))?.id ?? "mensual") as Pestana;
  const actual = PESTANAS.find((p) => p.id === vista)!;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <SectionTitle sub={actual.sub}>Reportes</SectionTitle>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
        {PESTANAS.map((p) => (
          <button key={p.id} onClick={() => setParams({ vista: p.id }, { replace: true })} style={{ ...chip(vista === p.id), padding: "9px 16px", fontSize: 13 }}>
            {p.label}
          </button>
        ))}
      </div>
      {vista === "mensual" && <ReporteMensual />}
      {vista === "inventario" && <ReporteInventario />}
      {vista === "gastos" && <ReporteGastos />}
      {vista === "visitas" && <ReporteVisitas />}
    </div>
  );
}
