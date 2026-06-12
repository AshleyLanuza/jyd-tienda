import { useNavigate } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, Eyebrow } from "../../design-system/storefront/primitivos";

/** Confirmación tras enviar el pedido por WhatsApp. */
export function ConfirmacionPage() {
  const navegar = useNavigate();
  return (
    <div style={{ maxWidth: "var(--container-narrow)", margin: "0 auto", padding: "110px var(--gutter)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
      <span style={{ width: 72, height: 72, borderRadius: 999, border: "1.5px solid var(--gold-500)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--gold-600)" }}>
        <Icon name="check" size={32} />
      </span>
      <Eyebrow>Pedido enviado</Eyebrow>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: 44, lineHeight: 1.1, color: "var(--text-primary)", margin: 0 }}>¡Gracias por tu pedido!</h1>
      <p style={{ fontFamily: "var(--font-sans)", fontWeight: 300, fontSize: 17, color: "var(--text-secondary)", maxWidth: 480, margin: 0 }}>
        Abrimos WhatsApp con el detalle de tu pedido. Nuestro equipo te confirmará el pago y coordinará la entrega por ahí mismo.
      </p>
      <div style={{ display: "flex", gap: 14, marginTop: 8 }}>
        <Button variant="primary" size="lg" onClick={() => navegar("/")}>Volver al inicio</Button>
        <Button variant="secondary" size="lg" onClick={() => navegar("/catalogo")}>Seguir comprando</Button>
      </div>
    </div>
  );
}
