// El tren del pan de noche, para el plan: arriba va corriendo completo y abajo se ven sus cuatro tramos por dentro.
import { drawKawaiiDuck } from '../../game/kawaiiDuck';
import { drawKawaiiEnemy } from '../../game/kawaiiEnemies';
import { pintaCartelPared } from '../../sebusca/cartel';
import { ALTO, rueda, TOTAL, trenEntero, vapor } from '../../tren/pinta/lado';
import { paisaje, rieles } from '../../tren/pinta/paisaje';
import { PALETAS_TREN } from '../../tren/pinta/paletas';
import { azar, disco, INK, r, type Pincel } from '../../tren/pinta/pluma';
import type { Tapado } from './banco';
import { guardada } from './telon';

/** Quién ronda en cada tramo. */
const RONDAN = [['guard_goose', 'policia_pato'], ['policia_rapido', 'guard_goose'], ['policia_escopeta', 'evil_croissant'], ['policia_antidisturbios', 'policia_escopeta']];
/** Medidas de la escena, con los mismos nombres que las del banco: los letreros las comparten. */
export function corteTren(w: number, h: number, { izq, abajo }: Tapado) {
  const calle = Math.round(h * .3), x = izq + 6; return { calle, alto: Math.floor((h - calle - 10 - abajo) / 4), ancho: w - x - 8, x };
}
export function pintaTren(c: Pincel, w: number, h: number, t: number, o: { nivel: number; aspecto: string; /** Tramo en el que vas, desde cero. */ tramo?: number; tapado: Tapado; busca?: number; letrero?: number }) {
  const { calle, alto, ancho, x } = corteTren(w, h, o.tapado), f = t * 60, riel = calle - 14, off = t * 70, cola = w - TOTAL + 18;
  c.imageSmoothingEnabled = false; paisaje(c, 0, 0, w, calle, 0, 300 + off); rieles(c, w, riel, off);
  vapor(c, w - 52, riel - ALTO - 10, f); trenEntero(c, cola, riel, f, w);
  if (o.busca) { c.save(); c.translate(w - 98, riel - 39); c.scale(.36, .36); pintaCartelPared(c, 0, o.busca, o.aspecto); c.restore(); }
  if (o.tramo === undefined) pato(c, o.aspecto, x + 40, riel - ALTO, t);
  c.drawImage(guardada(`tierra-tren|${w}|${h}|${calle}`, w, h - calle + 7, q => { r(q, 0, 0, w, h, '#241a2c'); for (let i = 0; i < 150; i++) r(q, azar(i, 51) * w, 15 + azar(i, 52) * (h - calle), 3 + i % 5, 2, i % 2 ? '#31253b' : '#1b1324'); }), 0, calle - 7);
  for (let i = 0; i < 4; i++) {
    const p = PALETAS_TREN[i], y = calle + 4 + i * alto, H = alto - 9, s = Math.round(H * .26), wy = y + 5, wh = Math.min(22, H - s - 14), desde = x + (o.letrero ?? 70);
    for (let k = x + 20; k < x + ancho - 10; k += 70) for (const q of [0, 14]) rueda(c, k + q, y + H + 3, 4, f * .5 + k);
    r(c, x - 2, y - 2, ancho + 4, H + 4, INK); c.save(); c.beginPath(); c.rect(x, y, ancho, H); c.clip(); r(c, x, y, ancho, H, p.cara); r(c, x, y, ancho, 2, p.caraL);
    for (let k = x + ancho - 44; k > desde; k -= 54) { r(c, k - 3, wy - 3, 42, wh + 6, INK); r(c, k - 2, wy - 2, 40, wh + 4, p.filo); paisaje(c, k, wy, 36, wh, i, off * 2 + k * 7, false); }
    r(c, x, y + H - s - 4, ancho, 4, p.zoc); r(c, x, y + H - s - 4, ancho, 1, p.filo); r(c, x, y + H - s, ancho, s, p.a); for (let k = x; k < x + ancho; k += 24) r(c, k, y + H - s, 12, s, p.b); c.restore();
    const libre = Math.max(30, x + ancho - desde - 34), n = Math.max(1, Math.min(2, Math.floor(libre / 34)));
    for (let k = 0; k < n; k++) {
      const largo = libre / n * .8, m = (t * (8 + o.nivel * 4) + k * 47 + i * 23) % (largo * 2), ida = m < largo;
      drawKawaiiEnemy(c, RONDAN[i][k], Math.round(desde + libre / n * k + (ida ? m : largo * 2 - m)), y + H - 34, 32, t * 30 + k * 9, false, ida ? 1 : -1, { moving: true });
    }
    if (o.tramo === i) { for (const [X, Y, W, A] of [[x, y, ancho, 2], [x, y + H - 2, ancho, 2], [x, y, 2, H], [x + ancho - 2, y, 2, H]]) r(c, X, Y, W, A, '#ffc23a'); pato(c, o.aspecto, x + ancho * .34, y + H - 1, t); }
  }
}
function pato(c: Pincel, aspecto: string, x: number, y: number, t: number) { disco(c, x + 15, y - 1, 9, '#0b0f1a55', .36); c.save(); c.translate(Math.round(x), Math.round(y - 30)); drawKawaiiDuck(c, 0, 0, t * 30, 'right', { aspecto, moving: true }); c.restore(); }
