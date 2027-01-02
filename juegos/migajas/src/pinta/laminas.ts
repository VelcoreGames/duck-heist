// Las figuras ya pintadas, guardadas por su clave: cada una se dibuja una vez y se reusa.
import { icono } from './iconos.ts';
import type { Lienzo } from './lienzo.ts';

export type Lamina = HTMLCanvasElement & { ax: number; ay: number };
const hojas = new Map<string, Lamina>();
export function aLamina(l: Lienzo): Lamina { const c = document.createElement('canvas') as Lamina; c.width = l.w; c.height = l.h; const x = c.getContext('2d')!, d = x.createImageData(l.w, l.h); new Uint32Array(d.data.buffer).set(l.d); x.putImageData(d, 0, 0); c.ax = l.ax; c.ay = l.ay; return c; }
/** Dibuja una figura la primera vez que se pide y luego la reusa. */
export function lamina(clave: string, hazla: () => Lienzo): Lamina { let c = hojas.get(clave); if (!c) { if (hojas.size > 2200) hojas.clear(); hojas.set(clave, c = aLamina(hazla())); } return c; }
export const laminaIcono = (q: string) => lamina(`ic:${q}`, () => icono(q));
