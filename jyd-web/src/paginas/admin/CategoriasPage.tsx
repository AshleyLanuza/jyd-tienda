import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import {
  useCategorias,
  useConteoProductosPorCategoria,
  useGuardarCategoria,
  useCambiarActivoCategoria,
  useEliminarCategoria,
} from "../../hooks/useCatalogo";
import { categoriaService } from "../../servicios/categoriaService";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import type { Categoria, CategoriaFormulario } from "../../dominio/modelos/catalogo";

/**
 * Pantalla de Categorías. CRUD completo con imagen, orden y activar/desactivar.
 * Diseño coherente con el resto del panel (tarjetas, tabla, tokens del Design System).
 */
export function CategoriasPage() {
  const { data: categorias = [], isLoading, isError, error } = useCategorias();
  const { data: conteo = {} } = useConteoProductosPorCategoria();
  const cambiarActivo = useCambiarActivoCategoria();
  const eliminar = useEliminarCategoria();
  const bp = useBreakpoint();
  const esEscritorio = bp === "escritorio";

  const [editando, setEditando] = useState<Categoria | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);

  function abrirNueva() {
    setEditando(null);
    setModalAbierto(true);
  }
  function abrirEditar(c: Categoria) {
    setEditando(c);
    setModalAbierto(true);
  }
  function onEliminar(c: Categoria) {
    if (window.confirm(`¿Eliminar la categoría "${c.nombre}"?`)) {
      eliminar.mutate(c.id, { onError: (e) => window.alert((e as Error).message) });
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <SectionTitle sub="Organiza el catálogo. Solo las categorías activas con productos disponibles aparecen en la tienda.">
          Categorías
        </SectionTitle>
        <AdminButton iconLeft="plus" onClick={abrirNueva}>
          Nueva categoría
        </AdminButton>
      </div>

      <Card pad={0}>
        <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: esEscritorio ? undefined : 560 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2.4fr 0.7fr 0.9fr 1.1fr",
            gap: 14,
            padding: "13px 24px",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--surface-inset)",
          }}
        >
          {["Categoría", "Orden", "Productos", "Acciones"].map((h, i) => (
            <span
              key={i}
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 11,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--text-muted)",
                textAlign: i === 3 ? "right" : "left",
              }}
            >
              {h}
            </span>
          ))}
        </div>

        {isLoading && <EstadoTabla texto="Cargando categorías…" />}
        {isError && <EstadoTabla texto={`Error: ${(error as Error).message}`} />}
        {!isLoading && !isError && categorias.length === 0 && (
          <EstadoTabla texto="No hay categorías. Crea la primera con “Nueva categoría”." />
        )}

        {!isLoading &&
          categorias.map((c, i) => (
            <div
              key={c.id}
              style={{
                display: "grid",
                gridTemplateColumns: "2.4fr 0.7fr 0.9fr 1.1fr",
                gap: 14,
                alignItems: "center",
                padding: "14px 24px",
                borderBottom: i < categorias.length - 1 ? "1px solid var(--border-subtle)" : "none",
                opacity: c.activo ? 1 : 0.5,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
                <span
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: "var(--radius-sm)",
                    flex: "none",
                    overflow: "hidden",
                    background: "linear-gradient(165deg, var(--beige-200), var(--beige-400))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--coffee-600)",
                  }}
                >
                  {c.imagenUrl ? (
                    <img src={c.imagenUrl} alt={c.nombre} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <AIcon name="layers" size={20} />
                  )}
                </span>
                <div>
                  <div style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>
                    {c.nombre}
                  </div>
                  <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>
                    {c.descripcion || "—"}
                  </div>
                </div>
              </div>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-secondary)" }}>{c.orden}</span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>{conteo[c.id] ?? 0}</span>
              <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                <BotonAccion
                  titulo={c.activo ? "Desactivar" : "Activar"}
                  activo={c.activo}
                  onClick={() => cambiarActivo.mutate({ id: c.id, activo: !c.activo })}
                >
                  <AIcon name={c.activo ? "eye" : "eyeOff"} size={15} color={c.activo ? "var(--coffee-700)" : "var(--text-muted)"} />
                </BotonAccion>
                <BotonAccion titulo="Editar" onClick={() => abrirEditar(c)}>
                  <AIcon name="edit" size={15} color="var(--ink-700)" />
                </BotonAccion>
                <BotonAccion titulo="Eliminar" onClick={() => onEliminar(c)}>
                  <AIcon name="trash" size={15} color="var(--danger-500)" />
                </BotonAccion>
              </div>
            </div>
          ))}
        </div>
        </div>
      </Card>

      {modalAbierto && <ModalCategoria categoria={editando} onCerrar={() => setModalAbierto(false)} />}
    </div>
  );
}

/* ---- Modal de crear/editar categoría ---- */
function ModalCategoria({ categoria, onCerrar }: { categoria: Categoria | null; onCerrar: () => void }) {
  const guardar = useGuardarCategoria();
  const inputArchivo = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(categoria?.imagenUrl ?? null);
  const [procesando, setProcesando] = useState(false);
  const [form, setForm] = useState<CategoriaFormulario>({
    id: categoria?.id ?? null,
    nombre: categoria?.nombre ?? "",
    descripcion: categoria?.descripcion ?? "",
    orden: categoria?.orden ?? 0,
    activo: categoria?.activo ?? true,
  });

  // Cierra con la tecla Escape.
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCerrar]);

  function set<K extends keyof CategoriaFormulario>(campo: K, valor: CategoriaFormulario[K]) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }
  function onElegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setArchivo(file);
    setVistaPrevia(URL.createObjectURL(file));
  }

  async function onGuardar() {
    if (!form.nombre.trim()) return window.alert("El nombre es obligatorio.");
    try {
      setProcesando(true);
      // Si hay imagen nueva, súbela primero y obtén su URL.
      let imagenUrl: string | null | undefined = undefined;
      if (archivo) imagenUrl = await categoriaService.subirImagen(archivo);
      await guardar.mutateAsync({ form, imagenUrl });
      onCerrar();
    } catch (e) {
      window.alert(`No se pudo guardar: ${(e as Error).message}`);
    } finally {
      setProcesando(false);
    }
  }

  const guardando = guardar.isPending || procesando;

  return (
    <div
      onClick={onCerrar}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(26,26,26,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        padding: 24,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 460,
          background: "var(--surface-card)",
          borderRadius: "var(--radius-md)",
          boxShadow: "var(--shadow-pop, var(--shadow-card))",
          padding: 26,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, margin: 0, color: "var(--text-primary)" }}>
            {categoria ? "Editar categoría" : "Nueva categoría"}
          </h3>
          <button onClick={onCerrar} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <AIcon name="x" size={18} />
          </button>
        </div>

        {/* Imagen */}
        <input ref={inputArchivo} type="file" accept="image/*" onChange={onElegirArchivo} style={{ display: "none" }} />
        <div
          onClick={() => inputArchivo.current?.click()}
          style={{
            position: "relative",
            height: 120,
            borderRadius: "var(--radius-sm)",
            border: "1.5px dashed var(--border-strong)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            color: "var(--text-muted)",
            cursor: "pointer",
            overflow: "hidden",
            background: "var(--surface-inset)",
          }}
        >
          {vistaPrevia ? (
            <img src={vistaPrevia} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <>
              <AIcon name="image" size={24} />
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13 }}>Imagen de la categoría</span>
            </>
          )}
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          <span style={labelTxt}>Nombre</span>
          <input value={form.nombre} onChange={(e) => set("nombre", e.target.value)} placeholder="Ej. Whisky" style={inputStyle} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          <span style={labelTxt}>Descripción (opcional)</span>
          <textarea
            value={form.descripcion ?? ""}
            onChange={(e) => set("descripcion", e.target.value)}
            rows={2}
            placeholder="Breve descripción de la categoría"
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, alignItems: "end" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <span style={labelTxt}>Orden</span>
            <input
              type="number"
              value={form.orden}
              onChange={(e) => set("orden", Number(e.target.value) || 0)}
              style={inputStyle}
            />
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", padding: "11px 0" }}>
            <input type="checkbox" checked={form.activo} onChange={(e) => set("activo", e.target.checked)} />
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-primary)" }}>Activa</span>
          </label>
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
          <AdminButton variant="secondary" onClick={onCerrar} style={{ flex: 1 }}>
            Cancelar
          </AdminButton>
          <AdminButton iconLeft="check" onClick={onGuardar} disabled={guardando} style={{ flex: 1 }}>
            {guardando ? "Guardando…" : "Guardar"}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}

function EstadoTabla({ texto }: { texto: string }) {
  return (
    <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>
      {texto}
    </div>
  );
}

function BotonAccion({
  children,
  titulo,
  onClick,
  activo = false,
}: {
  children: ReactNode;
  titulo: string;
  onClick: () => void;
  activo?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={titulo}
      aria-label={titulo}
      style={{
        width: 32,
        height: 32,
        borderRadius: "var(--radius-sm)",
        border: "1px solid " + (activo ? "var(--border-strong)" : "var(--border-default)"),
        background: activo ? "var(--surface-inset)" : "var(--surface-card)",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </button>
  );
}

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
