import { useState } from "react";
import { Card } from "../../../design-system/admin/primitivos";
import { useReporteVisitas } from "../../../hooks/useReportes";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import type { GrupoVisitantes, ReporteVisitas as Datos } from "../../../dominio/modelos/reporte";
import { Centro, Kpi, SelectorMes } from "./comunes";
import { chip, fechaCorta, rangoMes, td, th, titulo } from "./utilidades";

const TOPE = 10;
const numero = (n: number) => n.toLocaleString("es-CR");

const ETIQUETAS: Record<string, string> = {
  celular: "Celular",
  tableta: "Tableta",
  computadora: "Computadora",
  android: "Android",
  ios: "iPhone / iPad",
  windows: "Windows",
  mac: "Mac",
  linux: "Linux",
  chrome: "Chrome",
  safari: "Safari",
  samsung: "Samsung Internet",
  edge: "Edge",
  firefox: "Firefox",
  opera: "Opera",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  google: "Google",
  directo: "Directo",
  otro: "Otro",
};

/** Reporte de visitas: cuánta gente entra a la tienda y qué artículos mira más, por mes. */
export function ReporteVisitas() {
  const hoy = new Date();
  const [periodo, setPeriodo] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const [verTodos, setVerTodos] = useState(false);
  const [desde, hasta] = rangoMes(periodo.anio, periodo.mes);
  const { data, isLoading, isError, error } = useReporteVisitas(desde, hasta);
  const esMovil = useBreakpoint() === "movil";

  const articulos = data ? (verTodos ? data.articulos : data.articulos.slice(0, TOPE)) : [];
  const maximo = data?.articulos[0]?.vistas ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <SelectorMes anio={periodo.anio} mes={periodo.mes} onCambiar={(anio, mes) => setPeriodo({ anio, mes })} />

      {isLoading && <Centro texto="Contando visitas…" />}
      {isError && <Centro texto={`Error: ${(error as Error).message}`} />}
      {data && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : "repeat(3, 1fr)", gap: 18 }}>
            <Kpi label="Visitas" valor={numero(data.visitas)} sub="Páginas de la tienda abiertas" icon="eye" />
            <Kpi label="Visitantes" valor={numero(data.visitantes)} sub="Celulares o computadoras distintos" icon="users" />
            <Kpi label="Vistas de artículos" valor={numero(data.vistasArticulos)} sub={`${numero(data.articulos.length)} artículos vistos`} icon="tag" />
          </div>

          <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <h3 style={titulo}>Visitas por día</h3>
            {data.visitas > 0 ? <BarrasDia datos={data.porDia} /> : <Centro texto="Sin visitas registradas en este mes." />}
          </Card>

          <Card pad={0}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "18px 22px" }}>
              <h3 style={titulo}>Artículos más vistos</h3>
              {data.articulos.length > TOPE && (
                <button onClick={() => setVerTodos((v) => !v)} style={chip(false)}>
                  {verTodos ? `Ver solo los primeros ${TOPE}` : `Ver los ${data.articulos.length}`}
                </button>
              )}
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: esMovil ? 0 : 560, borderCollapse: "collapse", fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--surface-inset)" }}>
                    <th style={{ ...th, textAlign: "left" }}>Artículo</th>
                    {!esMovil && <th style={{ ...th, width: "30%" }} aria-hidden />}
                    <th style={th}>Vistas</th>
                    <th style={th}>Visitantes</th>
                  </tr>
                </thead>
                <tbody>
                  {articulos.length === 0 && (
                    <tr>
                      <td colSpan={esMovil ? 3 : 4} style={{ ...td, textAlign: "center", color: "var(--text-muted)", padding: 32, whiteSpace: "normal" }}>
                        Nadie ha abierto un artículo en este mes.
                      </td>
                    </tr>
                  )}
                  {articulos.map((a, i) => (
                    <tr key={a.id}>
                      <td style={{ ...td, textAlign: "left", whiteSpace: "normal", color: "var(--text-primary)" }}>
                        <span style={{ color: "var(--text-muted)", marginRight: 10 }}>{i + 1}</span>
                        {a.nombre}
                      </td>
                      {!esMovil && (
                        <td style={td} aria-hidden>
                          <div style={{ height: 10, width: `${(a.vistas / maximo) * 100}%`, background: "var(--coffee-600)", borderRadius: "0 4px 4px 0" }} />
                        </td>
                      )}
                      <td style={{ ...td, fontWeight: 600, color: "var(--text-primary)" }}>{numero(a.vistas)}</td>
                      <td style={td}>{numero(a.visitantes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {data.dispositivos.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : "repeat(2, 1fr)", gap: 18 }}>
              <Grupo nombre="De dónde llegan" datos={data.origenes} />
              <Grupo nombre="Dispositivo" datos={data.dispositivos} />
              <Grupo nombre="Sistema" datos={data.sistemas} />
              <Grupo nombre="Navegador" datos={data.navegadores} />
            </div>
          )}

          <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 12.5, lineHeight: 1.5, color: "var(--text-muted)" }}>
            No se cuentan las visitas de usuarios con sesión iniciada. Si la misma persona vuelve a abrir la misma página antes de 30 minutos, cuenta una sola vez.
            «Directo» es quien escribió la dirección o abrió un enlace que no dice de dónde viene, como pasa muchas veces con WhatsApp.
          </p>
        </>
      )}
    </div>
  );
}

/** Visitantes por categoría, con su porcentaje del total. */
function Grupo({ nombre, datos }: { nombre: string; datos: GrupoVisitantes }) {
  const total = datos.reduce((a, d) => a + d.visitantes, 0);
  return (
    <Card pad={22} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <h3 style={{ ...titulo, marginBottom: 4 }}>{nombre}</h3>
      {datos.map((d) => {
        const pct = (d.visitantes / total) * 100;
        return (
          <div key={d.valor ?? "sin-dato"} style={{ display: "grid", gridTemplateColumns: "120px 1fr 84px", alignItems: "center", gap: 12, fontFamily: "var(--font-sans)", fontSize: 13.5 }}>
            <span style={{ color: "var(--text-secondary)" }}>{d.valor ? (ETIQUETAS[d.valor] ?? d.valor) : "Sin dato"}</span>
            <div style={{ height: 10, background: "var(--surface-inset)", borderRadius: 4 }} aria-hidden>
              <div style={{ width: `${pct}%`, height: "100%", background: d.valor ? "var(--coffee-600)" : "var(--border-default)", borderRadius: 4 }} />
            </div>
            <span style={{ textAlign: "right", whiteSpace: "nowrap", color: "var(--text-muted)" }}>
              <strong style={{ color: "var(--text-primary)" }}>{numero(d.visitantes)}</strong> · {pct > 0 && pct < 1 ? "<1" : Math.round(pct)}%
            </span>
          </div>
        );
      })}
    </Card>
  );
}

/** Una barra por día del mes, con el detalle al pasar el cursor o tocar. */
function BarrasDia({ datos }: { datos: Datos["porDia"] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const maximo = Math.max(1, ...datos.map((d) => d.visitas));
  const texto = (d: Datos["porDia"][number]) => `${fechaCorta(d.fecha)}: ${numero(d.visitas)} ${d.visitas === 1 ? "visita" : "visitas"}`;

  return (
    <div>
      {/* El detalle va en una línea fija: no tapa barras ni se corta en los bordes. */}
      <div style={{ height: 20, fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>
        {activo !== null ? texto(datos[activo]) : `Día con más visitas: ${numero(maximo)}`}
      </div>
      <div style={{ display: "flex", height: 160, borderBottom: "1px solid var(--border-default)" }}>
        {datos.map((d, i) => (
          <div
            key={d.fecha}
            role="img"
            aria-label={texto(d)}
            onMouseEnter={() => setActivo(i)}
            onMouseLeave={() => setActivo(null)}
            onClick={() => setActivo(i)}
            style={{ flex: 1, minWidth: 0, padding: "0 1px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 24,
                height: `${(d.visitas / maximo) * 100}%`,
                minHeight: d.visitas > 0 ? 2 : 0,
                background: "var(--coffee-600)",
                opacity: activo !== null && activo !== i ? 0.5 : 1,
                borderRadius: "4px 4px 0 0",
                transition: "opacity var(--t-hover)",
              }}
            />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", marginTop: 6 }}>
        {datos.map((d, i) => (
          <span key={d.fecha} style={{ flex: 1, minWidth: 0, textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--text-muted)" }}>
            {i % 5 === 0 ? i + 1 : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
