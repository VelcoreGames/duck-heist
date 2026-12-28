// Balas con contorno. Cada una se dibuja una vez por postura y se guarda: así todas llevan
// orilla de tinta y centro claro, y se leen igual sobre mármol, madera o acero.
import { drawProjectile } from './sprites';
import { esPan } from './balasPan';
import { TINTA } from './sala/pincel';

/** Pixeles por punto, tamaño del dibujo y posturas por vuelta. */
const DENSO = 2, W = 56, H = 32, CX = 32, CY = 16, POSTURAS = 32;
/** Dibujo ya recortado a lo que ocupa, con su esquina respecto al centro de la bala. */
interface Bala { lienzo: HTMLCanvasElement; x: number; y: number }
const guardadas = new Map<string, Bala>();
const hoja = () => { const l = document.createElement('canvas'); l.width = W * DENSO; l.height = H * DENSO; const c = l.getContext('2d', { willReadFrequently: true })!; c.setTransform(DENSO, 0, 0, DENSO, CX * DENSO, CY * DENSO); return c; };

function dibuja(tipo: string, postura: number): Bala {
  const bala = hoja(), final = hoja(), sombra = hoja(), cuerpo = hoja(), w = W * DENSO, h = H * DENSO;
  // Una vuelta completa cada 32 posturas, para que el giro no dé un salto al empezar de nuevo.
  drawProjectile(bala, 0, 0, tipo, postura * (Math.PI * 2 / POSTURAS) / .2);
  // Lo macizo lleva contorno; la estela y el brillo, que son transparentes, quedan detrás.
  const d = bala.getImageData(0, 0, w, h), q = d.data, tinta = [1, 3, 5].map(i => parseInt(TINTA.slice(i, i + 2), 16));
  for (let i = 3; i < q.length; i += 4) q[i] = q[i] > 150 ? 255 : 0;
  cuerpo.putImageData(d, 0, 0);
  for (let i = 0; i < q.length; i += 4) { q[i] = tinta[0]; q[i + 1] = tinta[1]; q[i + 2] = tinta[2]; }
  sombra.putImageData(d, 0, 0);
  final.drawImage(bala.canvas, -CX, -CY, W, H);
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) final.drawImage(sombra.canvas, x - CX, y - CY, W, H);
  final.drawImage(cuerpo.canvas, -CX, -CY, W, H);
  // Se guarda sin el aire de alrededor: hay salas con cien balas y cada punto vacío también cuesta.
  const p = final.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 3; i < p.length; i += 4) if (p[i]) { const n = (i - 3) / 4, x = n % w, y = (n - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const lienzo = document.createElement('canvas'); lienzo.width = Math.max(1, x1 - x0 + 1); lienzo.height = Math.max(1, y1 - y0 + 1);
  lienzo.getContext('2d')!.drawImage(final.canvas, -x0, -y0);
  return { lienzo, x: x0 / DENSO - CX, y: y0 / DENSO - CY };
}
/** Dibuja la bala con su centro en el origen del lienzo. */
export function pintaBala(c: CanvasRenderingContext2D, tipo: string, f: number) {
  // Las de pan son un solo dibujo: el giro se lo da el lienzo.
  const postura = esPan(tipo) ? 0 : Math.floor(f) % POSTURAS, clave = `${tipo}:${postura}`; let l = guardadas.get(clave);
  if (!l) guardadas.set(clave, l = dibuja(tipo, postura));
  c.drawImage(l.lienzo, l.x, l.y, l.lienzo.width / DENSO, l.lienzo.height / DENSO);
}
