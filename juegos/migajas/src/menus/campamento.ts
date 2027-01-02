// Lo que se ve detrás del menú: un campamento al anochecer, con su casita, la fogata y dos changos. Es el mismo motor del juego, sin peligro.
import { C, N, S } from '../motor/datos.ts';
import { Motor, nuevoMapa, nuevoPanadero } from '../motor/motor.ts';
import { techa } from '../motor/mundo.ts';
import type { Aspecto, Jugador } from '../motor/tipos.ts';
import { Vista } from '../pinta/vista.ts';
import { gustos } from '../gustos.ts';

function arma(aspecto: Aspecto): { m: Motor; j: Jugador; cx: number; cy: number } {
  const m = new Motor(nuevoMapa('menu', 'menu', 5)), t = m.tierra('naufragio'), j = m.entra(nuevoPanadero('menu', '', aspecto)); let c = -1; for (let y = 20; y < 80 && c < 0; y++) for (let x = 20; x < 74 && c < 0; x++) { let si = true; for (let b = 0; b < 12 && si; b++) for (let a = 0; a < 15; a++) if (t.suelo[(y + b) * N + x + a] < 3) { si = false; break; } if (si) c = y * N + x; }
  const p = (x: number, y: number, v: number) => { t.cosa[c + y * N + x] = v; }; for (let b = -1; b < 15; b++) for (let a = -3; a < 17; a++) { const i = c + b * N + a; if (b >= 0 && b < 12 && a >= 0 && a < 15 && t.suelo[i] === S.roca) t.suelo[i] = S.pasto; if (b > 0 && b < 14 && a > -3 && a < 15 && t.cosa[i] !== C.flor && t.cosa[i] !== C.hierba) t.cosa[i] = 0; }
  for (let y = 3; y <= 6; y++) for (let x = 2; x <= 6; x++) { t.piso[c + y * N + x] = 1; if (x === 2 || x === 6 || y === 3 || y === 6) p(x, y, C.pared); } p(4, 6, C.puerta); p(9, 4, C.horno); p(8, 8, C.fogata); p(12, 4, C.cofre); p(11, 9, C.banco); p(5, 9, C.mesa); p(4, 9, C.silla); for (let a = 11; a < 14; a++) for (let b = 6; b < 8; b++) p(a, b, C.trigal); t.crece.set(c + 6 * N + 12, [30, C.trigal]); t.crece.set(c + 7 * N + 13, [60, C.trigal]); p(1, 8, C.flor); p(13, 10, C.hierba); techa(t);
  const X = c % N, Y = Math.floor(c / N); j.x = X + 9.7; j.y = Y + 8.9; j.dir = Math.PI; m.animales = m.animales.filter(a => a.tipo === 'chango').slice(0, 2); m.animales.forEach((a, k) => { a.dueno = 'menu'; a.isla = 'naufragio'; a.x = X + [7.2, 8.6][k]; a.y = Y + [9.4, 10.2][k]; a.dir = [-.4, -1.2][k]; a.nombre = ''; a.est = 'espera'; });
  return { m, j, cx: X + 7.6, cy: Y + 6.6 };
}
/** Pinta el campamento en esos lienzos hasta que se le diga que ya no. */
export function campamento(zona: HTMLElement, mundo: HTMLCanvasElement, letras: HTMLCanvasElement, aspecto: Aspecto): () => void {
  const { m, j, cx, cy } = arma(aspecto), v = new Vista(mundo, letras), x = { ...j }; let raf = 0, a = 0, t = 0, listo = false; const mide = () => { v.mide(zona.clientWidth, zona.clientHeight, .35); listo = false; v.centra(); }; mide(); const ro = new ResizeObserver(mide); ro.observe(zona); m.mapa.clima = { que: 'despejado', hasta: 1e9, sigue: 'despejado' };
  // La cámara sigue a un punto que se mece despacio; el panadero se queda junto al fuego.
  const cam = { ...x, id: 'camara', x: cx, y: cy, anda: false } as Jugador; m.mapa.t = 157;
  const late = (ms: number) => { raf = requestAnimationFrame(late); const dt = a ? Math.min(.05, (ms - a) / 1000) : .016; if (!listo) { cam.x = cx; cam.y = cy; } a = ms; t += dt; const q = gustos().quieto ? 0 : 1, ac = zona.clientWidth > zona.clientHeight; cam.x = cx + (ac ? -2.6 : 0) + Math.sin(t * .09) * 1.1 * q; cam.y = cy + (ac ? .2 : 1.4) + Math.cos(t * .07) * .6 * q; if (!listo) { if (!v.prepara(m, cam)) return; listo = true; zona.classList.add('listo'); } m.sucesos = []; v.pinta(m, cam, dt, { blanco: null, fantasma: null, quieto: gustos().quieto, letra: 14, nombres: false }); };
  raf = requestAnimationFrame(late); return () => { cancelAnimationFrame(raf); ro.disconnect(); v.cierra(); };
}
