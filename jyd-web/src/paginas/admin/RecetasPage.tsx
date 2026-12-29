import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useProductos } from "../../hooks/useCatalogo";
import { useEliminarReceta, useGuardarReceta, useRecetas } from "../../hooks/useRecetas";
import type { Producto } from "../../dominio/modelos/catalogo";
import type { IngredienteReceta, Receta, RecetaFormulario } from "../../dominio/modelos/receta";

/**
 * Recetas de cocteles. Cada ingrediente es un producto del catálogo o texto libre; la
 * marcada como "cóctel de la semana" es la que muestra la portada de la tienda.
 */
export function RecetasPage() {
  const { data: recetas, isLoading, error } = useRecetas();
  const { data: productos = [] } = useProductos();
  const eliminar = useEliminarReceta();
  // undefined = cerrado; null = receta nueva
  const [editando, setEditando] = useState<Receta | null | undefined>(undefined);
  const porId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const faltaScript = recetas === null;

  function onEliminar(r: Receta) {
    if (window.confirm(`¿Eliminar la receta "${r.nombre}"? No se puede deshacer.`)) {
      eliminar.mutate(r.id, { onError: (e) => window.alert(`No se pudo eliminar: ${e.message}`) });
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-end", justifyContent: "space-between" }}>
        <SectionTitle sub="Crea cócteles con los licores de tu catálogo. El marcado como cóctel de la semana sale en la portada.">Recetas</SectionTitle>
        {!faltaScript && <AdminButton iconLeft="plus" onClick={() => setEditando(null)}>Nueva receta</AdminButton>}
      </div>

      {isLoading && <Aviso texto="Cargando recetas…" />}
      {error && <Aviso texto={`Error: ${error.message}`} />}
      {faltaScript && <Aviso texto="Para usar Recetas falta ejecutar el script supabase/migrations/20261224000000_recetas.sql en el SQL Editor de Supabase." />}
      {recetas?.length === 0 && <Aviso texto="Aún no hay recetas. Crea la primera con “Nueva receta”." />}

      {!!recetas?.length && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 18 }}>
          {recetas.map((r) => (
            <Card key={r.id}>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
                {r.imagenUrl && <img src={r.imagenUrl} alt="" style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: "var(--radius-sm)" }} />}
                {r.esSemana && <span style={e.semana}>Cóctel de la semana</span>}
                <h3 style={e.nombre}>{r.nombre}</h3>
                <ul style={e.lista}>
                  {r.ingredientes.map((i, n) => {
                    const p = i.productoId ? porId.get(i.productoId) : undefined;
                    return (
                      <li key={n}>
                        {[i.cantidad, p?.nombre ?? i.nombre].filter(Boolean).join(" · ")}
                        {p && (!p.visible || p.stock <= 0) && <span style={{ color: "var(--danger-500)" }}> ({p.visible ? "sin stock" : "oculto en la tienda"})</span>}
                      </li>
                    );
                  })}
                </ul>
                <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                  <AdminButton size="sm" variant="secondary" iconLeft="edit" onClick={() => setEditando(r)}>Editar</AdminButton>
                  <AdminButton size="sm" variant="ghost" iconLeft="trash" disabled={eliminar.isPending} onClick={() => onEliminar(r)}>Eliminar</AdminButton>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editando !== undefined && <ModalReceta receta={editando} productos={productos} onCerrar={() => setEditando(undefined)} />}
    </div>
  );
}

/* ---- Crear / editar ---- */

/** Fila del formulario: `clave` identifica la fila aunque se reordene o se borre otra. */
interface Fila extends IngredienteReceta {
  clave: number;
  esProducto: boolean;
}

function ModalReceta({ receta, productos, onCerrar }: { receta: Receta | null; productos: Producto[]; onCerrar: () => void }) {
  const guardar = useGuardarReceta();
  const esMovil = useBreakpoint() === "movil";
  const inputArchivo = useRef<HTMLInputElement>(null);
  const siguienteClave = useRef(1000);
  const [nombre, setNombre] = useState(receta?.nombre ?? "");
  const [preparacion, setPreparacion] = useState(receta?.preparacion ?? "");
  const [esSemana, setEsSemana] = useState(receta?.esSemana ?? false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(receta?.imagenUrl ?? null);
  const [filas, setFilas] = useState<Fila[]>(() =>
    receta
      ? receta.ingredientes.map((i, n) => ({ ...i, clave: n, esProducto: i.productoId !== null }))
      : [{ clave: 0, esProducto: true, productoId: null, nombre: "", cantidad: "" }],
  );
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const h = (ev: KeyboardEvent) => ev.key === "Escape" && onCerrar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCerrar]);

  // Productos agrupados por categoría para el selector
  const grupos = useMemo(() => {
    const m = new Map<string, Producto[]>();
    for (const p of [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))) {
      const c = p.categoriaNombre ?? "Sin categoría";
      m.set(c, [...(m.get(c) ?? []), p]);
    }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b, "es"));
  }, [productos]);

  const cambiar = (clave: number, cambios: Partial<Fila>) => setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
  const agregar = (esProducto: boolean) => setFilas((fs) => [...fs, { clave: siguienteClave.current++, esProducto, productoId: null, nombre: "", cantidad: "" }]);

  async function onGuardar(ev: FormEvent) {
    ev.preventDefault();
    // Las filas totalmente vacías se ignoran; una a medias se avisa.
    const usadas = filas.filter((f) => f.productoId || f.nombre.trim() || f.cantidad.trim());
    if (!nombre.trim()) return setAviso("Escribe el nombre de la receta.");
    if (!preparacion.trim()) return setAviso("Escribe la preparación.");
    if (usadas.some((f) => (f.esProducto ? !f.productoId : !f.nombre.trim()))) return setAviso("Hay un ingrediente con cantidad pero sin elegir.");
    if (!usadas.some((f) => f.productoId)) return setAviso("Elige al menos un licor de tu catálogo.");
    setAviso("");
    const datos: RecetaFormulario = {
      id: receta?.id ?? null,
      nombre,
      preparacion,
      esSemana,
      imagenUrl: receta?.imagenUrl ?? null,
      ingredientes: usadas.map(({ productoId, nombre, cantidad }) => ({ productoId, nombre, cantidad })),
    };
    try {
      await guardar.mutateAsync({ receta: datos, archivo });
      onCerrar();
    } catch (err) {
      setAviso(`No se pudo guardar: ${(err as Error).message}`);
    }
  }

  return (
    <div style={e.fondo}>
      <form onSubmit={onGuardar} role="dialog" aria-modal="true" aria-labelledby="receta-titulo" style={e.modal}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 id="receta-titulo" style={e.nombre}>{receta ? "Editar receta" : "Nueva receta"}</h3>
          <button type="button" aria-label="Cerrar" onClick={onCerrar} style={e.icono}><AIcon name="x" size={18} /></button>
        </div>

        <input
          ref={inputArchivo}
          type="file"
          accept="image/*"
          hidden
          onChange={(ev) => {
            const f = ev.target.files?.[0];
            if (!f) return;
            setArchivo(f);
            setVistaPrevia(URL.createObjectURL(f));
          }}
        />
        <button type="button" onClick={() => inputArchivo.current?.click()} style={e.foto}>
          {vistaPrevia ? <img src={vistaPrevia} alt="Foto de la receta; toca para cambiarla" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <><AIcon name="image" size={24} /> Subir foto (horizontal)</>}
        </button>

        <label style={e.campo}>
          <span style={e.etiqueta}>Nombre</span>
          <input value={nombre} onChange={(ev) => setNombre(ev.target.value)} placeholder="Ej. Coco y piña" style={e.input} />
        </label>

        <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          <legend style={{ ...e.etiqueta, padding: 0, marginBottom: 8 }}>Ingredientes</legend>
          {filas.map((f) => (
            <div key={f.clave} style={{ display: "grid", gridTemplateColumns: esMovil ? "minmax(0, 1fr) 84px 36px" : "minmax(0, 1fr) 120px 36px", gap: 8 }}>
              {f.esProducto ? (
                <select
                  aria-label="Licor del catálogo"
                  value={f.productoId ?? ""}
                  onChange={(ev) => cambiar(f.clave, { productoId: ev.target.value || null, nombre: productos.find((p) => p.id === ev.target.value)?.nombre ?? "" })}
                  style={e.input}
                >
                  <option value="">Elige un licor…</option>
                  {grupos.map(([categoria, lista]) => (
                    <optgroup key={categoria} label={categoria}>
                      {lista.map((p) => <option key={p.id} value={p.id}>{p.nombre}{!p.visible ? " (oculto)" : p.stock <= 0 ? " (sin stock)" : ""}</option>)}
                    </optgroup>
                  ))}
                </select>
              ) : (
                <input aria-label="Otro ingrediente" value={f.nombre} onChange={(ev) => cambiar(f.clave, { nombre: ev.target.value })} placeholder="Ej. Jugo de piña" style={e.input} />
              )}
              <input aria-label="Cantidad" value={f.cantidad} onChange={(ev) => cambiar(f.clave, { cantidad: ev.target.value })} placeholder="60 ml" style={e.input} />
              <button type="button" aria-label="Quitar ingrediente" onClick={() => setFilas((fs) => fs.filter((x) => x.clave !== f.clave))} style={e.icono}><AIcon name="trash" size={16} /></button>
            </div>
          ))}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <AdminButton size="sm" variant="secondary" iconLeft="plus" onClick={() => agregar(true)}>Licor del catálogo</AdminButton>
            <AdminButton size="sm" variant="secondary" iconLeft="plus" onClick={() => agregar(false)}>Otro ingrediente</AdminButton>
          </div>
        </fieldset>

        <label style={e.campo}>
          <span style={e.etiqueta}>Preparación</span>
          <textarea value={preparacion} onChange={(ev) => setPreparacion(ev.target.value)} rows={3} placeholder="Ej. Mezcla todo con hielo y sirve en vaso corto." style={{ ...e.input, resize: "vertical" }} />
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "var(--font-sans)", fontSize: 14, cursor: "pointer" }}>
          <input type="checkbox" checked={esSemana} onChange={(ev) => setEsSemana(ev.target.checked)} />
          Mostrar en la portada como cóctel de la semana
        </label>

        {aviso && <p role="alert" style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--danger-500)" }}>{aviso}</p>}
        <div style={{ display: "flex", gap: 12 }}>
          <AdminButton variant="secondary" onClick={onCerrar} style={{ flex: 1 }}>Cancelar</AdminButton>
          <AdminButton type="submit" iconLeft="check" disabled={guardar.isPending} style={{ flex: 1 }}>{guardar.isPending ? "Guardando…" : "Guardar"}</AdminButton>
        </div>
      </form>
    </div>
  );
}

function Aviso({ texto }: { texto: string }) {
  return <Card><p style={{ margin: 0, padding: "20px 0", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-secondary)" }}>{texto}</p></Card>;
}

const e: Record<string, CSSProperties> = {
  nombre: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, margin: 0, color: "var(--text-primary)" },
  semana: { alignSelf: "flex-start", padding: "5px 10px", borderRadius: "var(--radius-xs)", background: "rgba(197,165,114,0.22)", color: "#7A5C24", fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 12 },
  lista: { margin: 0, paddingLeft: 18, fontFamily: "var(--font-sans)", fontSize: 14, lineHeight: 1.6, color: "var(--text-secondary)" },
  fondo: { position: "fixed", inset: 0, zIndex: 70, padding: 16, overflowY: "auto", display: "flex", background: "rgba(26,26,26,0.45)" },
  modal: { width: "100%", maxWidth: 560, margin: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 18, background: "var(--surface-card)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-pop)" },
  icono: { width: 36, height: 42, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" },
  foto: { height: 150, padding: 0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, border: "1.5px dashed var(--border-strong)", borderRadius: "var(--radius-sm)", background: "var(--surface-inset)", color: "var(--text-secondary)", fontFamily: "var(--font-sans)", fontSize: 14, cursor: "pointer" },
  campo: { display: "flex", flexDirection: "column", gap: 7 },
  etiqueta: { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)" },
  input: { width: "100%", minWidth: 0, padding: "11px 13px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)", background: "var(--surface-card)" },
};
