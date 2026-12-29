import { Link } from "react-router-dom";
import { Icon } from "../../../design-system/storefront/iconos";
import { SectionHeader } from "../../../design-system/storefront/primitivos";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { PRESUPUESTOS, enPresupuesto } from "../../../dominio/presupuestos";
import type { Producto } from "../../../dominio/modelos/catalogo";
import { encabezado, s, seccion, filaPresupuestos, presupuesto } from "../InicioPage.styles";

/** Tres tramos de precio; cada uno abre el catálogo filtrado y solo con stock. */
export function Regalos({ disponibles, cargando }: { disponibles: Producto[]; cargando: boolean }) {
  const bp = useBreakpoint();
  const tramos = PRESUPUESTOS.map((p) => ({ ...p, productos: disponibles.filter((x) => enPresupuesto(x, p)) }));
  const visibles = cargando ? tramos : tramos.filter((t) => t.productos.length > 0);
  if (visibles.length === 0) return null;
  return (
    <section id="regalos" className="jyd-aparece" style={seccion(bp)}>
      <SectionHeader title="Regalos por presupuesto" style={encabezado(bp)} />
      <div style={filaPresupuestos(bp, visibles.length)}>
        {visibles.map((t, i) => (
          <Link key={t.id} to={`/catalogo?presupuesto=${t.id}&stock=1`} className="jyd-presupuesto" style={presupuesto(bp, i)}>
            <span style={s.presupuestoTitulo}>{t.etiqueta} <Icon name="arrowR" size={20} /></span>
            {/* Ejemplos reales, los de mayor precio de cada tramo */}
            <span style={s.presupuestoEjemplos}>
              {[...t.productos].sort((a, b) => b.precio - a.precio).slice(0, 3).map((x) => x.nombre).join(", ")}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
