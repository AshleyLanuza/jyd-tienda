import { useState, type ReactNode } from "react";
import { useTienda } from "../hooks/useConfiguracion";

/**
 * Identidad de la tienda (nombre y logo), siempre tomada de la tabla `configuracion`.
 */

/** Nombre de la tienda. Con `acento`, los nombres tipo "JyD" resaltan la letra central. */
export function NombreTienda({ acento }: { acento?: string }) {
  const { nombre } = useTienda();
  const partes = acento ? /^(\p{Lu})(y|&)(\p{Lu})$/u.exec(nombre) : null;
  if (!partes) return <>{nombre || "\u00a0"}</>; // espacio: conserva la altura mientras carga
  return (
    <>
      {partes[1]}
      <span style={{ color: acento, fontStyle: "italic" }}>{partes[2]}</span>
      {partes[3]}
    </>
  );
}

/** Imagen del logo. Si no hay logo configurado (o no carga) muestra `sinLogo`. */
export function LogoTienda({ alto, sobreOscuro = false, sinLogo = null }: { alto: number; sobreOscuro?: boolean; sinLogo?: ReactNode }) {
  const { nombre, logoUrl } = useTienda();
  const [urlFallida, setUrlFallida] = useState<string | null>(null);
  if (!logoUrl || urlFallida === logoUrl) return <>{sinLogo}</>;
  return (
    <img
      src={logoUrl}
      alt={nombre}
      onError={() => setUrlFallida(logoUrl)}
      style={{
        display: "block",
        height: alto,
        maxWidth: alto * 4,
        objectFit: "contain",
        // Sobre fondo oscuro se le da una base clara para que siempre se distinga.
        ...(sobreOscuro ? { background: "var(--cream-100)", padding: 6, borderRadius: "var(--radius-sm)", boxSizing: "border-box" } : {}),
      }}
    />
  );
}
