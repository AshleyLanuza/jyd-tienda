import { useNavigate } from "react-router-dom";
import { Icon } from "../../design-system/storefront/iconos";
import { Button, Eyebrow } from "../../design-system/storefront/primitivos";
import { s } from "./ConfirmacionPage.styles";

/** Confirmación tras enviar el pedido por WhatsApp. */
export function ConfirmacionPage() {
  const navegar = useNavigate();
  return (
    <div style={s.pagina}>
      <span style={s.icono}>
        <Icon name="check" size={32} />
      </span>
      <Eyebrow>Pedido enviado</Eyebrow>
      <h1 style={s.titulo}>¡Gracias por tu pedido!</h1>
      <p style={s.texto}>
        Abrimos WhatsApp con el detalle de tu pedido. Nuestro equipo te confirmará el pago y coordinará la entrega por ahí mismo.
      </p>
      <div style={s.acciones}>
        <Button variant="primary" size="lg" onClick={() => navegar("/")}>Volver al inicio</Button>
        <Button variant="secondary" size="lg" onClick={() => navegar("/catalogo")}>Seguir comprando</Button>
      </div>
    </div>
  );
}
