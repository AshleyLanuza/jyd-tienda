import { AdminButton } from "../../design-system/admin/primitivos";
import { AIcon } from "../../design-system/admin/iconos";
import { useCambiarActivoPedido } from "../../hooks/usePedidos";

/**
 * Activa o desactiva un pedido, con confirmación. `compacto` = solo ícono (para la lista).
 * Un pedido desactivado no suma en ventas, cobros ni reportes.
 */
export function BotonActivoPedido({ pedido, compacto = false }: { pedido: { id: string; numero: string; activo: boolean }; compacto?: boolean }) {
  const cambiar = useCambiarActivoPedido();
  const accion = pedido.activo ? "Desactivar" : "Activar";
  const icono = pedido.activo ? "eyeOff" : "eye";

  function onClick() {
    const pregunta = pedido.activo
      ? `¿Desactivar el pedido ${pedido.numero}? Dejará de sumar en ventas, cobros y reportes, y se devolverá su inventario. Puedes activarlo de nuevo cuando quieras.`
      : `¿Activar el pedido ${pedido.numero}? Volverá a sumar en ventas, cobros y reportes, y a tomar su inventario.`;
    if (!window.confirm(pregunta)) return;
    cambiar.mutate(
      { id: pedido.id, activo: !pedido.activo },
      { onError: (e) => window.alert(`No se pudo ${accion.toLowerCase()}: ${(e as Error).message}`) },
    );
  }

  if (!compacto) {
    return (
      <AdminButton variant={pedido.activo ? "secondary" : "primary"} size="sm" iconLeft={icono} onClick={onClick} disabled={cambiar.isPending}>
        {accion}
      </AdminButton>
    );
  }
  return (
    <button
      onClick={(e) => {
        e.stopPropagation(); // la fila completa abre el detalle
        onClick();
      }}
      disabled={cambiar.isPending}
      title={`${accion} pedido`}
      aria-label={`${accion} pedido ${pedido.numero}`}
      style={{ width: 32, height: 32, borderRadius: "var(--radius-sm)", border: "1px solid var(--border-default)", background: "var(--surface-card)", color: "var(--ink-700)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}
    >
      <AIcon name={icono} size={15} />
    </button>
  );
}
