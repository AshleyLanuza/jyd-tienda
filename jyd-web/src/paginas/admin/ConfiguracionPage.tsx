import { useEffect, useRef, useState } from "react";
import { Card, SectionTitle, AdminButton } from "../../design-system/admin/primitivos";
import { useGuardarConfiguracion, useRegistrosConfiguracion } from "../../hooks/useConfiguracion";
import type { ClaveConfiguracion, RegistroConfiguracion } from "../../dominio/modelos/configuracion";
import { inputStyle, tituloCard } from "../../componentes/pedido/constantes";
import { contactoAdmiteMensaje } from "../../utilidades/formato";

const TITULOS: Record<ClaveConfiguracion, string> = {
  NombreTienda: "Nombre de la tienda",
  LogoTienda: "Logo de la tienda",
  ContactoWhatsApp: "Contacto de WhatsApp",
  ConsultaProducto: "Mensaje del cliente al consultar un producto",
  ConsultaGeneral: "Mensaje del cliente al pedir asesoría",
  ResumenPedido: "Mensaje al compartir un pedido",
  EstadoCuenta: "Mensaje al compartir un estado de cuenta",
  HistorialCliente: "Mensaje al compartir compras y abonos",
};
// Variables que se pueden escribir en cada mensaje; la app las reemplaza al enviarlo.
const VARIABLES: Partial<Record<ClaveConfiguracion, string[]>> = {
  ConsultaProducto: ["@NombreTienda", "@Producto", "@Precio"],
  ConsultaGeneral: ["@NombreTienda"],
  ResumenPedido: ["@NombreTienda"],
  EstadoCuenta: ["@NombreTienda"],
  HistorialCliente: ["@NombreTienda"],
};
const ORDEN = Object.keys(TITULOS);
const posicion = (key: string) => (ORDEN.includes(key) ? ORDEN.indexOf(key) : ORDEN.length);

/** Mantenimiento de la tabla `configuracion` (cualquier usuario con sesión iniciada). */
export function ConfiguracionPage() {
  const { data: registros = [], isLoading, error } = useRegistrosConfiguracion();
  const ordenados = [...registros].sort((a, b) => posicion(a.key) - posicion(b.key));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 760 }}>
      <SectionTitle sub="Nombre, logo, contacto y mensajes de la tienda. Estos datos son públicos: no guardes contraseñas aquí.">Configuración</SectionTitle>
      {isLoading && <Estado texto="Cargando configuración…" />}
      {error && <Estado texto={`Error: ${(error as Error).message}`} />}
      {ordenados.map((r) => (
        <Card key={r.key} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <h3 style={tituloCard}>{TITULOS[r.key as ClaveConfiguracion] ?? r.key}</h3>
            <p style={ayuda}>
              {r.descripcion} <span style={{ whiteSpace: "nowrap" }}>Clave: {r.key}</span>
            </p>
          </div>
          {r.key === "LogoTienda" ? <EditorLogo registro={r} /> : <EditorTexto key={r.value} registro={r} />}
        </Card>
      ))}
    </div>
  );
}

function EditorTexto({ registro }: { registro: RegistroConfiguracion }) {
  const guardar = useGuardarConfiguracion();
  const [valor, setValor] = useState(registro.value);
  const esNombre = registro.key === "NombreTienda";
  const esContacto = registro.key === "ContactoWhatsApp";
  const variables = VARIABLES[registro.key as ClaveConfiguracion];

  function onGuardar() {
    if (esNombre && !valor.trim()) return window.alert("El nombre de la tienda es obligatorio.");
    guardar.mutate({ key: registro.key, value: valor }, { onError: (e) => window.alert(`No se pudo guardar: ${(e as Error).message}`) });
  }

  return (
    <>
      {esNombre || esContacto ? (
        <input aria-label={registro.key} value={valor} onChange={(e) => setValor(e.target.value)} style={inputStyle} />
      ) : (
        <textarea aria-label={registro.key} value={valor} onChange={(e) => setValor(e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical" }} />
      )}
      {variables && <span style={{ ...ayuda, margin: 0 }}>Se reemplazan solas al enviar: {variables.join(", ")}</span>}
      {esContacto && !contactoAdmiteMensaje(valor) && (
        <span role="alert" style={{ ...ayuda, margin: 0, color: "var(--danger-500)" }}>
          {valor.trim()
            ? "Este link no permite agregar el mensaje automático ni el detalle del carrito. Usa el número o un link tipo https://wa.me/50688888888."
            : "Sin contacto, los clientes no podrán escribirte desde la tienda."}
        </span>
      )}
      <AdminButton size="sm" iconLeft="check" onClick={onGuardar} disabled={guardar.isPending || valor.trim() === registro.value} style={{ alignSelf: "flex-start" }}>
        {guardar.isPending ? "Guardando…" : "Guardar"}
      </AdminButton>
    </>
  );
}

function EditorLogo({ registro }: { registro: RegistroConfiguracion }) {
  const guardar = useGuardarConfiguracion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<string | null>(null);
  const imagen = vista ?? registro.value;

  useEffect(() => {
    if (vista) return () => URL.revokeObjectURL(vista);
  }, [vista]);

  function elegir(nuevo: File | null) {
    setArchivo(nuevo);
    setVista(nuevo ? URL.createObjectURL(nuevo) : null);
    if (inputRef.current) inputRef.current.value = "";
  }
  function onGuardar(value: string, archivoNuevo: File | null) {
    guardar.mutate(
      { key: registro.key, value, archivo: archivoNuevo },
      { onSuccess: () => elegir(null), onError: (e) => window.alert(`No se pudo guardar: ${(e as Error).message}`) },
    );
  }

  return (
    <>
      <div style={{ minHeight: 96, display: "flex", alignItems: "center", justifyContent: "center", padding: 14, border: "1.5px dashed var(--border-default)", borderRadius: "var(--radius-sm)" }}>
        {imagen ? <img src={imagen} alt="Logo de la tienda" style={{ maxHeight: 120, maxWidth: "100%", objectFit: "contain" }} /> : <span style={ayuda}>Sin logo: se muestra el nombre de la tienda.</span>}
      </div>
      <input ref={inputRef} type="file" accept="image/*" aria-label="Archivo del logo" onChange={(e) => e.target.files?.[0] && elegir(e.target.files[0])} style={{ display: "none" }} />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <AdminButton size="sm" variant="secondary" iconLeft="image" onClick={() => inputRef.current?.click()} disabled={guardar.isPending}>
          Elegir imagen
        </AdminButton>
        {archivo && (
          <>
            <AdminButton size="sm" iconLeft="check" onClick={() => onGuardar("", archivo)} disabled={guardar.isPending}>
              {guardar.isPending ? "Guardando…" : "Guardar logo"}
            </AdminButton>
            <AdminButton size="sm" variant="ghost" onClick={() => elegir(null)} disabled={guardar.isPending}>
              Cancelar
            </AdminButton>
          </>
        )}
        {!archivo && registro.value && (
          <AdminButton size="sm" variant="ghost" iconLeft="trash" onClick={() => window.confirm("¿Quitar el logo de la tienda?") && onGuardar("", null)} disabled={guardar.isPending}>
            Quitar
          </AdminButton>
        )}
      </div>
    </>
  );
}

function Estado({ texto }: { texto: string }) {
  return <div style={{ padding: "40px 24px", textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text-muted)" }}>{texto}</div>;
}

const ayuda = { fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--text-muted)", margin: "4px 0 0" } as const;
