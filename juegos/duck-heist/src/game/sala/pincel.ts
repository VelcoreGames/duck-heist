// Pinceles para los escenarios: todo cae en la rejilla de un punto, igual que los personajes.
export type Pincel = CanvasRenderingContext2D;
export const TINTA = '#1d1026';

export const r = (c: Pincel, x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
/** Dibujo por letras: cada letra es un color de la paleta y lo demás queda transparente. */
export const letras = (c: Pincel, x: number, y: number, filas: string[], pal: Record<string, string>) =>
  filas.forEach((fila, j) => { for (let i = 0; i < fila.length; i++) { const k = pal[fila[i]]; if (k) r(c, x + i, y + j, 1, 1, k); } });
/** Número fijo para cada lugar. No usa el azar del juego: así el adorno nunca cambia un atraco. */
export const azar = (x: number, y: number, s = 0) => {
  let n = (x * 374761393 + y * 668265263 + s * 974634777) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0;
};
/** Marco cuadrado de grueso `g`, metido `d` puntos hacia adentro. */
export const marco = (c: Pincel, x: number, y: number, w: number, h: number, d: number, g: number, color: string) => {
  r(c, x + d, y + d, w - 2 * d, g, color); r(c, x + d, y + h - d - g, w - 2 * d, g, color);
  r(c, x + d, y + d, g, h - 2 * d, color); r(c, x + w - d - g, y + d, g, h - 2 * d, color);
};
/** Disco y aro sin orillas borrosas. `achata` los aplasta para que parezcan pintados en el piso. */
export const disco = (c: Pincel, cx: number, cy: number, R: number, color: string, achata = 1) => {
  const h = Math.round(R * achata); for (let y = -h; y <= h; y++) { const x = Math.round(Math.sqrt(Math.max(0, R * R - (y / achata) ** 2))); if (x) r(c, cx - x, cy + y, x * 2, 1, color); }
};
export const aro = (c: Pincel, cx: number, cy: number, R: number, g: number, color: string, achata = 1) => {
  const h = Math.round(R * achata), dentro = R - g;
  for (let y = -h; y <= h; y++) {
    const v = (y / achata) ** 2, x = Math.round(Math.sqrt(Math.max(0, R * R - v))), i = v < dentro * dentro ? Math.round(Math.sqrt(dentro * dentro - v)) : 0;
    if (x > i) { r(c, cx - x, cy + y, x - i, 1, color); r(c, cx + i, cy + y, x - i, 1, color); }
  }
};
