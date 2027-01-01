// Mide lo que de verdad ocupa un dibujo, para que los tiros le peguen a lo que se ve. Solo lo usan las pruebas y quien genera medidas.ts.
import { pintaDibujo, QUIETO } from './figura';
import type { Dibujo } from './taller';

/** [medio ancho del cuerpo, alto del cuerpo, alto con todo]. El escudo, el arma, la antena y la cola no cuentan como cuerpo. */
export function silueta(d: Dibujo): [number, number, number] {
  const W = 120, AL = 110, c = document.createElement('canvas'); c.width = W; c.height = AL; const g = c.getContext('2d', { willReadFrequently: true })!, pies = 90;
  const limpio: Dibujo = { ...d, encima: undefined, capas: d.capas.filter(k => k[4] !== 'escudo') }; pintaDibujo(g, limpio, W / 2, pies, QUIETO, { sinSombra: true });
  const px = g.getImageData(0, 0, W, AL).data, col = new Array(W).fill(0), fila = new Array(AL).fill(0); let arriba = AL;
  for (let y = 0; y < AL; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 90) { col[x]++; fila[y]++; if (y < arriba) arriba = y; }
  const mc = Math.max(...col), cols = col.map((v, x) => [v, x]).filter(([v]) => v >= mc * .42).map(([, x]) => x), filas = fila.map((v, y) => [v, y]).filter(([v]) => v >= 8).map(([, y]) => y);
  return [Math.max(10, Math.min(18, Math.round((Math.max(...cols) - Math.min(...cols) + 1) / 2))), pies - Math.min(...filas), pies - arriba];
}
