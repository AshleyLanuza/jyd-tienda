import { useRef, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useProducto, useGuardarProducto, useImagenesProducto, useCategorias } from "../../hooks/useCatalogo";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useTienda } from "../../hooks/useConfiguracion";
import { imagenProductoService } from "../../servicios/imagenProductoService";
import { formatearCRC } from "../../utilidades/formato";
import type { ProductoFormulario, TipoProducto } from "../../dominio/modelos/catalogo";

// "Destacado" ya NO es un tipo: es un interruptor independiente en la lista.
const TIPOS: Array<[TipoProducto, string, string]> = [
  ["normal", "Normal", "Producto estándar del catálogo"],
  ["promo", "Promoción", "Con precio anterior tachado y badge de oferta"],
  ["combo", "Combo", "Conjunto de productos a precio especial"],
];

const FORM_VACIO: ProductoFormulario = {
  id: null,
  nombre: "",
  descripcion: "",
  marcaNombre: "",
  categoriaNombre: "",
  presentacion: "",
  tipo: "normal",
  costo: 0,
  precio: 0,
  precioAnterior: null,
  stock: 0,
};

interface Pendiente {
  file: File;
  url: string;
}

/**
 * Pantalla de alta/edición de producto. Incluye galería de varias imágenes:
 *  - En productos existentes: gestiona las fotos ya guardadas (marcar principal / eliminar).
 *  - En productos nuevos: acumula las fotos elegidas y las sube al guardar.
 */
export function ProductoEditarPage() {
  const navegar = useNavigate();
  const { id } = useParams<{ id: string }>();
  const esNuevo = !id;

  const { data: producto } = useProducto(id ?? null);
  const { data: imagenes = [] } = useImagenesProducto(id ?? null);
  const { data: categorias = [] } = useCategorias();
  const guardar = useGuardarProducto();
  const qc = useQueryClient();
  const bp = useBreakpoint();
  const { nombre: nombreTienda } = useTienda();
  const esMovil = bp === "movil";
  const esTablet = bp === "tablet";

  const [form, setForm] = useState<ProductoFormulario>(FORM_VACIO);
  const inputArchivo = useRef<HTMLInputElement>(null);
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [procesando, setProcesando] = useState(false);

  // Al llegar (o refrescarse) el producto se carga en el formulario, durante el render y sin efecto.
  const [cargado, setCargado] = useState<typeof producto>(null);
  if (producto && producto !== cargado) {
      setCargado(producto);
      setForm({
        id: producto.id,
        nombre: producto.nombre,
        descripcion: producto.descripcion ?? "",
        marcaNombre: producto.marcaNombre ?? "",
        categoriaNombre: producto.categoriaNombre ?? "",
        presentacion: producto.presentacion ?? "",
        tipo: producto.tipo === "destacado" ? "normal" : producto.tipo,
        costo: producto.costo,
        precio: producto.precio,
        precioAnterior: producto.precioAnterior,
        stock: producto.stock,
      });
  }

  function set<K extends keyof ProductoFormulario>(campo: K, valor: ProductoFormulario[K]) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  /* ---- Galería de imágenes ---- */
  function onElegirArchivos(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setPendientes((prev) => [...prev, ...files.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    e.target.value = ""; // permite volver a elegir el mismo archivo
  }

  function quitarPendiente(indice: number) {
    setPendientes((prev) => {
      URL.revokeObjectURL(prev[indice].url);
      return prev.filter((_, i) => i !== indice);
    });
  }

  async function eliminarExistente(imagenId: string) {
    if (!id) return;
    const img = imagenes.find((x) => x.id === imagenId);
    if (!img) return;
    if (!window.confirm("¿Eliminar esta imagen?")) return;
    await imagenProductoService.eliminar(id, img);
    await qc.invalidateQueries({ queryKey: ["imagenes", id] });
    await qc.invalidateQueries({ queryKey: ["productos"] });
  }

  async function marcarPrincipalExistente(imagenId: string) {
    if (!id) return;
    await imagenProductoService.marcarPrincipal(id, imagenId);
    await qc.invalidateQueries({ queryKey: ["imagenes", id] });
    await qc.invalidateQueries({ queryKey: ["productos"] });
  }

  async function onGuardar() {
    // Validaciones de negocio
    if (!form.nombre.trim()) return window.alert("El nombre es obligatorio.");
    if (!form.categoriaNombre.trim()) return window.alert("La categoría es obligatoria.");
    if (form.precio < 0 || form.stock < 0) return window.alert("Precio y stock no pueden ser negativos.");
    if (form.precio <= 0) return window.alert("El precio debe ser mayor que cero.");
    if (form.tipo === "promo") {
      if (!form.precioAnterior || form.precioAnterior <= form.precio) {
        return window.alert("En una promoción, el precio anterior debe ser mayor que el precio actual.");
      }
    }
    try {
      setProcesando(true);
      // 1) Guarda el producto (y su variante) -> id.
      const productoId = await guardar.mutateAsync(form);
      // 2) Sube las fotos nuevas. La primera es principal solo si aún no hay ninguna.
      if (pendientes.length > 0) {
        const yaHayPrincipal = imagenes.length > 0;
        for (let i = 0; i < pendientes.length; i++) {
          await imagenProductoService.subir(productoId, pendientes[i].file, !yaHayPrincipal && i === 0);
        }
        await qc.invalidateQueries({ queryKey: ["productos"] });
      }
      navegar("/productos");
    } catch (e) {
      window.alert(`No se pudo guardar: ${(e as Error).message}`);
    } finally {
      setProcesando(false);
    }
  }

  const guardando = guardar.isPending || procesando;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => navegar("/productos")} style={botonAtras}>
          <AIcon name="chevL" size={17} />
        </button>
        <SectionTitle sub={esNuevo ? "Configura un nuevo producto" : form.nombre}>
          {esNuevo ? "Nuevo producto" : "Editar producto"}
        </SectionTitle>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: esMovil || esTablet ? "1fr" : "1.7fr 1fr", gap: 18, alignItems: "start" }}>
        {/* Columna izquierda: info + precio */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h3 style={tituloCard}>Información general</h3>
            <Campo label="Nombre del producto" valor={form.nombre} onChange={(v) => set("nombre", v)} ph="Ej. Macallan 12 Double Cask" />
            <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : "1fr 1fr", gap: 14 }}>
              <Campo label="Marca" valor={form.marcaNombre} onChange={(v) => set("marcaNombre", v)} ph="Ej. The Macallan" />
              <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <span style={labelTxt}>Categoría</span>
                <select
                  value={form.categoriaNombre}
                  onChange={(e) => set("categoriaNombre", e.target.value)}
                  style={{ ...inputStyle, cursor: "pointer" }}
                >
                  <option value="">Selecciona una categoría…</option>
                  {/* Si la categoría actual no está en la lista (p. ej. inactiva), igual se muestra. */}
                  {form.categoriaNombre && !categorias.some((c) => c.nombre === form.categoriaNombre) && (
                    <option value={form.categoriaNombre}>{form.categoriaNombre}</option>
                  )}
                  {categorias.map((c) => (
                    <option key={c.id} value={c.nombre}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                {categorias.length === 0 && (
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>
                    Aún no hay categorías. Créalas en la sección “Categorías”.
                  </span>
                )}
              </label>
            </div>
            <Campo
              label="Presentación / tamaño"
              valor={form.presentacion}
              onChange={(v) => set("presentacion", v)}
              ph="Ej. 750 ml, 1 L, 950 ml"
            />
            <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              <span style={labelTxt}>Descripción</span>
              <textarea
                value={form.descripcion ?? ""}
                onChange={(e) => set("descripcion", e.target.value)}
                rows={3}
                placeholder={`Una etiqueta seleccionada por ${nombreTienda || "la tienda"}…`}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </label>
          </Card>

          <Card style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h3 style={tituloCard}>Precio e inventario</h3>
            <div style={{ display: "grid", gridTemplateColumns: esMovil ? "1fr" : esTablet ? "1fr 1fr" : "1fr 1fr 1fr 1fr", gap: 14 }}>
              <CampoNumero label="Costo (₡)" valor={form.costo} onChange={(v) => set("costo", v)} ph="Precio de compra" />
              <CampoNumero label="Precio (₡)" valor={form.precio} onChange={(v) => set("precio", v)} />
              <CampoNumero
                label="Precio anterior (₡)"
                valor={form.precioAnterior ?? 0}
                onChange={(v) => set("precioAnterior", v || null)}
                deshabilitado={form.tipo !== "promo"}
                ph="Solo promociones"
              />
              <CampoNumero label="Stock disponible" valor={form.stock} onChange={(v) => set("stock", v)} />
            </div>
            {/* Lectura en vivo de la rentabilidad por unidad (precio − costo). */}
            <GananciaResumen costo={form.costo} precio={form.precio} stock={form.stock} />
          </Card>

          {/* Galería de imágenes */}
          <Card style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={tituloCard}>Imágenes</h3>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>
                La ⭐ marca la imagen principal
              </span>
            </div>
            <input ref={inputArchivo} type="file" accept="image/*" multiple onChange={onElegirArchivos} style={{ display: "none" }} />

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 12 }}>
              {/* Imágenes ya guardadas (modo edición) */}
              {imagenes.map((img) => (
                <Miniatura
                  key={img.id}
                  url={img.url}
                  principal={img.esPrincipal}
                  onPrincipal={() => marcarPrincipalExistente(img.id)}
                  onEliminar={() => eliminarExistente(img.id)}
                />
              ))}

              {/* Imágenes nuevas pendientes de subir */}
              {pendientes.map((p, idx) => (
                <Miniatura key={p.url} url={p.url} nueva onEliminar={() => quitarPendiente(idx)} />
              ))}

              {/* Tile para agregar */}
              <div
                onClick={() => inputArchivo.current?.click()}
                style={{
                  aspectRatio: "1",
                  borderRadius: "var(--radius-sm)",
                  border: "1.5px dashed var(--border-strong)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  background: "var(--surface-inset)",
                }}
              >
                <AIcon name="plus" size={22} />
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 12 }}>Agregar</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Columna derecha: tipo + acciones */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h3 style={tituloCard}>Tipo de producto</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {TIPOS.map(([id_, label, desc]) => {
                const activo = form.tipo === id_;
                return (
                  <label
                    key={id_}
                    onClick={() => set("tipo", id_)}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 11,
                      padding: "13px 14px",
                      borderRadius: "var(--radius-sm)",
                      cursor: "pointer",
                      border: "1.5px solid " + (activo ? "var(--coffee-600)" : "var(--border-default)"),
                      background: activo ? "var(--surface-inset)" : "transparent",
                    }}
                  >
                    <span
                      style={{
                        width: 16,
                        height: 16,
                        marginTop: 1,
                        borderRadius: 999,
                        flex: "none",
                        border: `1.5px solid ${activo ? "var(--coffee-600)" : "var(--border-strong)"}`,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {activo && <span style={{ width: 8, height: 8, borderRadius: 999, background: "var(--coffee-600)" }} />}
                    </span>
                    <span>
                      <span style={{ display: "block", fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>
                        {label}
                      </span>
                      <span style={{ display: "block", fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                        {desc}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
              “Mostrar” y “Destacar” se controlan desde la lista de productos.
            </p>
          </Card>

          <div style={{ display: "flex", gap: 12 }}>
            <AdminButton variant="secondary" onClick={() => navegar("/productos")} style={{ flex: 1 }}>
              Cancelar
            </AdminButton>
            <AdminButton iconLeft="check" onClick={onGuardar} disabled={guardando} style={{ flex: 1 }}>
              {guardando ? "Guardando…" : "Guardar"}
            </AdminButton>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---- Lectura de rentabilidad por unidad ---- */
function GananciaResumen({ costo, precio, stock }: { costo: number; precio: number; stock: number }) {
  const hayCosto = costo > 0;
  const ganancia = precio - costo; // por unidad
  const margen = precio > 0 ? (ganancia / precio) * 100 : 0; // % sobre el precio de venta
  // Verde si gana, rojo si el costo iguala o supera al precio (margen <= 0).
  const color = ganancia > 0 ? "var(--success-500)" : "var(--danger-500)";
  const valorColor = hayCosto ? color : "var(--text-muted)";
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 26, alignItems: "center", padding: "12px 16px", background: "var(--surface-inset)", borderRadius: "var(--radius-sm)" }}>
      <MetricaMini label="Ganancia / unidad" valor={hayCosto ? formatearCRC(ganancia) : "—"} color={valorColor} />
      <MetricaMini label="Margen" valor={hayCosto && precio > 0 ? `${margen.toFixed(1)}%` : "—"} color={valorColor} />
      <MetricaMini label="Ganancia del stock" valor={hayCosto ? formatearCRC(ganancia * stock) : "—"} color={valorColor} />
      {!hayCosto && (
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>
          Ingresa el costo para ver ganancia y margen.
        </span>
      )}
    </div>
  );
}

function MetricaMini({ label, valor, color }: { label: string; valor: string; color: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 18, color }}>{valor}</span>
    </div>
  );
}

/* ---- Miniatura de la galería ---- */
function Miniatura({
  url,
  principal = false,
  nueva = false,
  onPrincipal,
  onEliminar,
}: {
  url: string;
  principal?: boolean;
  nueva?: boolean;
  onPrincipal?: () => void;
  onEliminar: () => void;
}) {
  return (
    <div
      style={{
        position: "relative",
        aspectRatio: "1",
        borderRadius: "var(--radius-sm)",
        overflow: "hidden",
        border: principal ? "2px solid var(--gold-500)" : "1px solid var(--border-default)",
      }}
    >
      <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />

      {/* Marcar principal (solo imágenes guardadas) */}
      {onPrincipal && (
        <button
          onClick={onPrincipal}
          title={principal ? "Imagen principal" : "Marcar como principal"}
          style={miniBoton(8, "left")}
        >
          <AIcon name="star" size={14} color={principal ? "var(--gold-600)" : "#fff"} fill={principal ? "var(--gold-500)" : "none"} />
        </button>
      )}

      {/* Eliminar / quitar */}
      <button onClick={onEliminar} title="Eliminar" style={miniBoton(8, "right")}>
        <AIcon name="x" size={14} color="#fff" />
      </button>

      {nueva && (
        <span
          style={{
            position: "absolute",
            bottom: 6,
            left: 6,
            fontFamily: "var(--font-sans)",
            fontSize: 10,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "#fff",
            background: "rgba(0,0,0,0.55)",
            padding: "2px 7px",
            borderRadius: 999,
          }}
        >
          Nueva
        </span>
      )}
    </div>
  );
}

function miniBoton(offset: number, lado: "left" | "right") {
  return {
    position: "absolute" as const,
    top: offset,
    [lado]: offset,
    width: 26,
    height: 26,
    borderRadius: 999,
    border: "none",
    background: "rgba(0,0,0,0.45)",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };
}

/* ---- Subcomponentes de campo ---- */
function Campo({ label, valor, onChange, ph }: { label: string; valor: string; onChange: (v: string) => void; ph?: string }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <span style={labelTxt}>{label}</span>
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={inputStyle} />
    </label>
  );
}

function CampoNumero({
  label,
  valor,
  onChange,
  ph,
  deshabilitado = false,
}: {
  label: string;
  valor: number;
  onChange: (v: number) => void;
  ph?: string;
  deshabilitado?: boolean;
}) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <span style={labelTxt}>{label}</span>
      <input
        type="number"
        min={0}
        value={valor === 0 ? "" : valor}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        placeholder={ph ?? "0"}
        disabled={deshabilitado}
        style={{ ...inputStyle, opacity: deshabilitado ? 0.5 : 1 }}
      />
    </label>
  );
}

/* ---- Estilos compartidos ---- */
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

const tituloCard = {
  fontFamily: "var(--font-serif)",
  fontWeight: 600,
  fontSize: 18,
  margin: 0,
  color: "var(--text-primary)",
} as const;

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
