import { s } from "../InicioPage.styles";

/**
 * Cinta con las marcas disponibles. Son dos copias iguales: al avanzar la mitad, el ciclo
 * empalma sin saltos. La segunda copia se oculta a los lectores de pantalla.
 */
export function CintaMarcas({ marcas }: { marcas: string[] }) {
  if (marcas.length === 0) return null;
  const copia = (oculta: boolean) => (
    <ul aria-hidden={oculta || undefined} className={oculta ? "jyd-cinta-copia" : undefined} style={s.cintaLista}>
      {marcas.map((m) => <li key={m}>{m}</li>)}
    </ul>
  );
  return (
    <section aria-label="Marcas disponibles" className="jyd-cinta" style={s.cinta}>
      <div className="jyd-cinta-pista" style={s.cintaPista}>
        {copia(false)}
        {copia(true)}
      </div>
    </section>
  );
}
