import { useEffect, useState, type ReactNode } from "react";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useClientes, useGuardarCliente, useEliminarCliente } from "../../hooks/useClientes";
import { InformeCliente } from "../../componentes/InformeCliente";
import type { Cliente, ClienteFormulario } from "../../dominio/modelos/cliente";

/** Iniciales del nombre para el avatar (máx. 2 letras). */
function iniciales(nombre: string): string {
  return nombre
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * Pantalla de Clientes (CRM). Lista con búsqueda por nombre o teléfono y alta/edición
 * en modal. El teléfono es el identificador principal (WhatsApp).
 */
export function ClientesPage() {
  const { data: clientes = [], isLoading, isError, error } = useClientes();
  const eliminar = useEliminarCliente();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  const [q, setQ] = useState("");
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [clienteInforme, setClienteInforme] = useState<Cliente | null>(null);

  const items = clientes.filter(
    (c) => c.nombre.toLowerCase().includes(q.toLowerCase()) || c.telefono.includes(q),
  );

  function abrirNuevo() {
    setEditando(null);
    setModalAbierto(true);
  }
  function abrirEditar(c: Cliente) {
    setEditando(c);
    setModalAbierto(true);
  }
  function onEliminar(c: Cliente) {
    if (window.confirm(`¿Eliminar al cliente "${c.nombre}"?`)) {
      eliminar.mutate(c.id, { onError: (e) => window.alert((e as Error).message) });
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div
        style={{
          display: "flex",
          alignItems: esMovil ? "stretch" : "flex-end",
          justifyContent: "space-between",
          flexDirection: esMovil ? "column" : "row",
          gap: esMovil ? 14 : 0,
        }}
      >
        <SectionTitle sub="El teléfono es el identificador principal (comunicación por WhatsApp).">Clientes</SectionTitle>
        <AdminButton iconLeft="plus" onClick={abrirNuevo} style={esMovil ? { width: "100%", justifyContent: "center" } : undefined}>
          Nuevo cliente
        </AdminButton>
      </div>

      <Card pad={0}>
        {/* Búsqueda */}
        <div style={{ display: "flex", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid var(--border-subtle)" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 12px",
              background: "var(--surface-page-alt)",
              border: "1px solid var(--border-default)",
              borderRadius: "var(--radius-sm)",
              minWidth: 260,
            }}
          >
            <AIcon name="search" size={15} color="var(--text-muted)" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nombre o teléfono"
              style={{
                flex: 1,
                border: "none",
                outline: "none",
                background: "transparent",
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                color: "var(--text-primary)",
              }}
            />
          </div>
        </div>

        {/* Tabla (scroll horizontal en móvil) */}
        <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: esMovil ? 720 : undefined }}>
        {/* Encabezados */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.8fr 1.6fr 1.6fr 1.1fr",
            gap: 14,
            padding: "13px 24px",
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--surface-inset)",
          }}
        >
          {["Cliente", "Contacto", "Dirección", "Acciones"].map((h, i) => (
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

        {isLoading && <Estado texto="Cargando clientes…" />}
        {isError && <Estado texto={`Error: ${(error as Error).message}`} />}
        {!isLoading && !isError && items.length === 0 && (
          <Estado texto="No hay clientes. Crea el primero con “Nuevo cliente”." />
        )}

        {!isLoading &&
          items.map((c, i) => (
            <div
              key={c.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1.8fr 1.6fr 1.6fr 1.1fr",
                gap: 14,
                alignItems: "center",
                padding: "14px 24px",
                borderBottom: i < items.length - 1 ? "1px solid var(--border-subtle)" : "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 999,
                    background: "var(--coffee-600)",
                    color: "var(--cream-100)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "var(--font-serif)",
                    fontWeight: 600,
                    fontSize: 14,
                    flex: "none",
                  }}
                >
                  {iniciales(c.nombre)}
                </span>
                <span style={{ fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>
                  {c.nombre}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text-secondary)" }}>{c.telefono}</span>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--text-muted)" }}>{c.correo || "—"}</span>
              </div>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, color: "var(--text-secondary)" }}>
                {c.direccion || "—"}
              </span>
              <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                <BotonAccion titulo="Compras y abonos" onClick={() => setClienteInforme(c)}>
                  <AIcon name="clipboard" size={15} color="var(--ink-700)" />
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

      {clienteInforme && <InformeCliente cliente={clienteInforme} onCerrar={() => setClienteInforme(null)} />}
      {modalAbierto && <ModalCliente cliente={editando} onCerrar={() => setModalAbierto(false)} />}
    </div>
  );
}

/* ---- Modal crear/editar ---- */
function ModalCliente({ cliente, onCerrar }: { cliente: Cliente | null; onCerrar: () => void }) {
  const guardar = useGuardarCliente();
  const [form, setForm] = useState<ClienteFormulario>({
    id: cliente?.id ?? null,
    nombre: cliente?.nombre ?? "",
    telefono: cliente?.telefono ?? "",
    correo: cliente?.correo ?? "",
    direccion: cliente?.direccion ?? "",
    notas: cliente?.notas ?? "",
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCerrar]);

  function set<K extends keyof ClienteFormulario>(campo: K, valor: ClienteFormulario[K]) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function onGuardar() {
    if (!form.nombre.trim()) return window.alert("El nombre es obligatorio.");
    if (!form.telefono.trim()) return window.alert("El teléfono es obligatorio.");
    try {
      await guardar.mutateAsync(form);
      onCerrar();
    } catch (e) {
      window.alert((e as Error).message);
    }
  }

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
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 22, margin: 0, color: "var(--text-primary)" }}>
            {cliente ? "Editar cliente" : "Nuevo cliente"}
          </h3>
          <button onClick={onCerrar} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <AIcon name="x" size={18} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <CampoModal label="Nombre *" valor={form.nombre} onChange={(v) => set("nombre", v)} ph="Ej. María Fernández" />
          <CampoModal label="Teléfono *" valor={form.telefono} onChange={(v) => set("telefono", v)} ph="8888 8888" />
          <CampoModal label="Correo" valor={form.correo ?? ""} onChange={(v) => set("correo", v)} ph="correo@ejemplo.com" />
          <CampoModal label="Dirección" valor={form.direccion ?? ""} onChange={(v) => set("direccion", v)} ph="San José, Escazú" />
        </div>
        <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          <span style={labelTxt}>Notas</span>
          <textarea
            value={form.notas ?? ""}
            onChange={(e) => set("notas", e.target.value)}
            rows={2}
            placeholder="Notas internas sobre el cliente"
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </label>

        <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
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

function CampoModal({ label, valor, onChange, ph }: { label: string; valor: string; onChange: (v: string) => void; ph?: string }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <span style={labelTxt}>{label}</span>
      <input value={valor} onChange={(e) => onChange(e.target.value)} placeholder={ph} style={inputStyle} />
    </label>
  );
}

function Estado({ texto }: { texto: string }) {
  return (
    <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>
      {texto}
    </div>
  );
}

function BotonAccion({ children, titulo, onClick }: { children: ReactNode; titulo: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={titulo}
      aria-label={titulo}
      style={{
        width: 32,
        height: 32,
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border-default)",
        background: "var(--surface-card)",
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
