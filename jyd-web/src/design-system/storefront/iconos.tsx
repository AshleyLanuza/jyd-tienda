import type { CSSProperties } from "react";

/** Iconos del storefront (portados del UI kit, estilo Lucide línea). */
const RUTAS_ICONOS: Record<string, string> = {
  search: "M21 21l-4.35-4.35M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z",
  bag: "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0",
  heart: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  menu: "M3 12h18M3 6h18M3 18h18",
  x: "M18 6 6 18M6 6l12 12",
  chevR: "M9 18l6-6-6-6",
  pausa: "M9 5v14M15 5v14",
  play: "M8 5l11 7-11 7z",
  chevD: "M6 9l6 6 6-6",
  sliders: "M21 4H10M6 4H3M21 12h-7M10 12H3M21 20h-4M13 20H3M6 2v4M14 10v4M16 18v4",
  truck: "M10 17h4V5H2v12h2m6 0H6m4 0a2 2 0 1 1-4 0m12 0a2 2 0 1 1-4 0M14 9h4l3 3v5h-2m-1 0h-4M14 17V9",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  headphones: "M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z",
  card: "M21 4H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM1 10h22",
  chat: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  wine: "M8 22h8M12 15v7M7 2h10l-1 7a5 5 0 0 1-8 0z",
  check: "M20 6 9 17l-5-5",
  arrowR: "M5 12h14M12 5l7 7-7 7",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
};

interface PropsIcono {
  name: string;
  size?: number;
  stroke?: number;
  fill?: string;
  color?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 20, stroke = 1.6, fill = "none", color = "currentColor", style = {} }: PropsIcono) {
  const d = RUTAS_ICONOS[name];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fill} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      {d && <path d={d} />}
    </svg>
  );
}
