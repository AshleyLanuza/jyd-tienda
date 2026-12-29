import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "../design-system/storefront/primitivos";
import { NombreTienda } from "./MarcaTienda";

/**
 * Confirmación de mayoría de edad al entrar a la tienda.
 *
 * Cómo: usa <dialog> nativo, que ya retiene el foco del teclado y bloquea el fondo.
 * La respuesta afirmativa se recuerda en este navegador; la negativa no se guarda.
 */
const CLAVE = "jyd_mayor_edad";

function yaConfirmo(): boolean {
  try {
    return localStorage.getItem(CLAVE) === "si";
  } catch {
    return false;
  }
}

export function AvisoEdad() {
  const [visible, setVisible] = useState(() => !yaConfirmo());
  const [esMenor, setEsMenor] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!visible || !dialogo) return;
    if (!dialogo.open) dialogo.showModal();
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [visible]);

  if (!visible) return null;

  function confirmar() {
    try {
      localStorage.setItem(CLAVE, "si");
    } catch {
      // Si no se puede guardar, se volverá a preguntar en la próxima visita.
    }
    ref.current?.close();
    setVisible(false);
  }

  return (
    <dialog
      ref={ref}
      className="jyd-edad"
      aria-labelledby="edad-titulo"
      aria-describedby="edad-texto"
      // Escape no debe saltarse la pregunta.
      onCancel={(e) => e.preventDefault()}
      onKeyDown={(e) => e.key === "Escape" && e.preventDefault()}
      style={e.dialogo}
    >
      <div style={e.marca}><NombreTienda /></div>
      <h2 id="edad-titulo" style={e.titulo}>{esMenor ? "Te esperamos más adelante" : "¿Eres mayor de 18 años?"}</h2>
      <p id="edad-texto" role={esMenor ? "status" : undefined} style={e.texto}>
        {esMenor
          ? "Solo podemos mostrar la tienda y vender licor a personas mayores de edad."
          : "Vendemos bebidas alcohólicas. Para entrar necesitamos que confirmes tu mayoría de edad."}
      </p>
      <div style={e.botones}>
        {esMenor ? (
          <Button variant="secondary" fullWidth onClick={() => setEsMenor(false)}>Volver a la pregunta</Button>
        ) : (
          <>
            <Button fullWidth onClick={confirmar}>Sí, soy mayor de 18</Button>
            <Button variant="secondary" fullWidth onClick={() => setEsMenor(true)}>No, soy menor</Button>
          </>
        )}
      </div>
    </dialog>
  );
}

const e: Record<string, CSSProperties> = {
  dialogo: { width: "min(440px, calc(100vw - 32px))", margin: "auto", padding: "36px 28px 30px", border: "1px solid var(--border-default)", borderRadius: "var(--radius-md)", background: "var(--surface-page)", color: "var(--text-primary)", textAlign: "center" },
  marca: { fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 30, lineHeight: 1, marginBottom: 20, color: "var(--coffee-700)" },
  titulo: { fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 32, lineHeight: 1.1 },
  texto: { fontFamily: "var(--font-sans)", fontSize: 16, lineHeight: 1.55, color: "var(--text-secondary)", margin: "14px 0 24px" },
  botones: { display: "flex", flexDirection: "column", gap: 10 },
};
