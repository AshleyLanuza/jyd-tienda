import { Icon } from "../../../design-system/storefront/iconos";
import { flechaRedonda } from "../InicioPage.styles";

/** Botón circular (46 px) del banner y de los carruseles. */
export function FlechaRedonda({ icono, etiqueta, oscura = false, onClick }: { icono: "anterior" | "siguiente" | "pausa" | "play"; etiqueta: string; oscura?: boolean; onClick: () => void }) {
  const esFlecha = icono === "anterior" || icono === "siguiente";
  return (
    <button type="button" aria-label={etiqueta} onClick={onClick} style={flechaRedonda(oscura)}>
      <Icon name={esFlecha ? "chevR" : icono} size={esFlecha ? 18 : 16} style={icono === "anterior" ? { transform: "rotate(180deg)" } : undefined} />
    </button>
  );
}
