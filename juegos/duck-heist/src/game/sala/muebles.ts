// Muebles de cada piso. Ocupan el mismo lugar y tamaño que siempre (`worldProps.ts` manda); aquí
// solo se decide cómo se ven y qué variante toca para que no se repita el mismo en fila.
import { OBSTACLE_BASE } from '../constants';
import { DIBUJOS } from './mueblesDibujos';
import { TINTA } from './pincel';
import { DIBUJOS_TREN } from '../../tren/pinta/muebles';
import { equivale, TREN } from '../../tren/tren';

const guardados = new Map<string, HTMLCanvasElement | null>();
/** Los dibujos de un nivel de muebles. Lo que en el tren no tenga dibujo propio se ve como en el piso que le equivale. */
const de = (piso: number, familia: number) => piso < 6 ? DIBUJOS[piso * 20 + familia] : DIBUJOS_TREN[piso * 20 + familia] ?? DIBUJOS[equivale(TREN + piso - 6) * 20 + familia];
export const variantes = (piso: number, familia: number) => de(piso, familia)?.length ?? 0;

/** Mueble ya con contorno, en su baldosa de 32×32. Sin dibujo propio devuelve `null` y se usa el de antes. */
export function mueble(piso: number, familia: number, variante: number): HTMLCanvasElement | null {
  const lista = de(piso, familia); if (!lista) return null;
  const v = variante % lista.length, clave = `${piso}:${familia}:${v}`, ya = guardados.get(clave); if (ya !== undefined) return ya;
  const l = document.createElement('canvas'); l.width = l.height = 32; const c = l.getContext('2d', { willReadFrequently: true }); if (!c) { guardados.set(clave, null); return null; }
  lista[v].pinta(c);
  const im = c.getImageData(0, 0, 32, 32), d = im.data, lleno = new Uint8Array(1024), tinta = [1, 3, 5].map(i => parseInt(TINTA.slice(i, i + 2), 16));
  for (let i = 0; i < 1024; i++) lleno[i] = d[i * 4 + 3] ? 1 : 0;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const i = y * 32 + x; if (lleno[i] || !(x && lleno[i - 1] || x < 31 && lleno[i + 1] || y && lleno[i - 32] || y < 31 && lleno[i + 32])) continue;
    d[i * 4] = tinta[0]; d[i * 4 + 1] = tinta[1]; d[i * 4 + 2] = tinta[2]; d[i * 4 + 3] = 255;
  }
  const final = document.createElement('canvas'); final.width = final.height = 32; final.getContext('2d')!.putImageData(im, 0, 0);
  guardados.set(clave, final); return final;
}
/** Detalle que se mueve (pantalla, horno, agua). Coordenadas de la baldosa. */
export const vida = (piso: number, familia: number, variante: number) => { const l = de(piso, familia); return l?.[variante % l.length].vive; };

const repartos = new WeakMap<number[][], Map<number, number>>();
/** Un mueble que resbala se lleva su variante a la baldosa nueva. */
export function mueveVariante(layout: number[][], x: number, y: number, a: number) { const m = repartos.get(layout); if (!m) return; m.set(y * 64 + a, m.get(y * 64 + x) ?? 0); m.delete(y * 64 + x); }
/** Variante que toca en esa baldosa. Se reparte una vez, al entrar: romper un mueble no cambia los demás. */
export function varianteEn(layout: number[][], x: number, y: number) {
  let m = repartos.get(layout);
  if (!m) {
    repartos.set(layout, m = new Map()); const renglones = new Map<number, number>();
    for (let j = 0; j < layout.length; j++) {
      const van = new Map<number, number>();
      for (let i = 0; i < layout[j].length; i++) { const t = layout[j][i]; if (t < OBSTACLE_BASE) continue; const n = van.get(t) ?? 0; van.set(t, n + 1); m.set(j * 64 + i, n + (renglones.get(t) ?? 0)); }
      for (const t of van.keys()) renglones.set(t, (renglones.get(t) ?? 0) + 1);
    }
  }
  return m.get(y * 64 + x) ?? 0;
}
