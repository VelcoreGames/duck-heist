// Los trazos del tren. Son los del juego, pero redondean solos: aquí casi todo se mueve por fracciones de punto.
import { azar as entero, type Pincel } from '../../game/sala/pincel';

export type { Pincel };
export const INK = '#25203a', TINTA = '#1d1026';
export const r = (c: Pincel, x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const disco = (c: Pincel, cx: number, cy: number, R: number, f: string, achata = 1) => {
  const h = Math.round(R * achata); cx = Math.round(cx); cy = Math.round(cy);
  for (let y = -h; y <= h; y++) { const x = Math.round(Math.sqrt(Math.max(0, R * R - (y / achata) ** 2))); if (x) r(c, cx - x, cy + y, x * 2, 1, f); }
};
/** El mismo número entre 0 y 1 para cada lugar. No toca el azar del atraco. */
export const azar = (x: number, y = 0, s = 0) => entero(x, y, s) / 4294967296;
/** `lleno`: lo que se pinta ahí tapa todo; así copiarlo en cada cuadro cuesta menos. */
export const lienzo = (w: number, h: number, lleno = false) => { const l = document.createElement('canvas'); l.width = w; l.height = h; const c = l.getContext('2d', { alpha: !lleno })!; c.imageSmoothingEnabled = false; return c; };
/** Caja con orilla, brillo arriba y sombra abajo. */
export const caja = (c: Pincel, x: number, y: number, w: number, h: number, [l, b, s]: string[]) => { r(c, x + 1, y, w - 2, h, INK); r(c, x, y + 1, w, h - 2, INK); r(c, x + 1, y + 1, w - 2, h - 2, b); r(c, x + 1, y + 1, w - 2, 1, l); r(c, x + 1, y + h - 2, w - 2, 1, s); };
/** Lo que se pinta una vez y se guarda. Se olvida lo más viejo para no llenar la memoria del celular. */
const guardados = new Map<string, unknown>();
export function una<X>(clave: string, haz: () => X, caben = 48): X {
  if (guardados.has(clave)) { const v = guardados.get(clave) as X; guardados.delete(clave); guardados.set(clave, v); return v; }
  const v = haz(); guardados.set(clave, v); if (guardados.size > caben) guardados.delete(guardados.keys().next().value!); return v;
}
