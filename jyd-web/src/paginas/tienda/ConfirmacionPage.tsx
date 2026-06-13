import { useNavigate } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, Eyebrow } from "../../design-system/storefront/primitivos";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { s, pagina, titulo, acciones } from "./ConfirmacionPage.styles";

/** Confirmación tras enviar el pedido por WhatsApp. */
export function ConfirmacionPage() {
  const navegar = useNavigate();
  const bp = useBreakpoint();
  const esMovil = bp === "movil";
  return (
    <div style={pagina(bp)}>
      <span style={s.icono}>
        <Icon name="check" size={32} />
      </span>
      <Eyebrow>Pedido enviado</Eyebrow>
      <h1 style={titulo(bp)}>¡Gracias por tu pedido!</h1>
      <p style={s.texto}>
        Abrimos WhatsApp con el detalle de tu pedido. Nuestro equipo te confirmará el pago y coordinará la entrega por ahí mismo.
      </p>
      <div style={acciones(bp)}>
        <Button variant="primary" size="lg" fullWidth={esMovil} onClick={() => navegar("/")}>Volver al inicio</Button>
        <Button variant="secondary" size="lg" fullWidth={esMovil} onClick={() => navegar("/catalogo")}>Seguir comprando</Button>
      </div>
    </div>
  );
}
