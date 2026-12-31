// El tren de lado para las presentaciones: subirse en marcha, llegar a un tramo y dejarlo limpio.
// La vista sigue al vagón de ese tramo y el paisaje es el suyo.
import { aspectoDe } from '../../banda/banda';
import { GameState as S } from '../../game/constants';
import { drawKawaiiDuck } from '../../game/kawaiiDuck';
import { letras } from '../../game/sala/pincel';
import type { GameEngine } from '../../game/types';
import type { Encuadre } from '../../partida/corte';
import { transcurrido } from '../../partida/presenta';
import { tramo } from '../tren';
import { ALTO, alturaTecho, LARGO, PONEN, TOTAL, trenEntero, vagonLado, vapor } from './lado';
import { paisaje, postes, rieles } from './paisaje';
import { disco, lienzo, r, TINTA, type Pincel } from './pluma';
import { pintaSuelta } from './salida';

const PALOMITA = ['.........ooo', '........oggo', '.......oglgo', '.oo...oglgo.', 'oggo.oglgo..', 'oglgoglgo...', '.oglglgo....', '..oglgo.....', '...ogo......', '....o.......'], VERDE = { o: TINTA, g: '#57c785', l: '#b5f0c8' };
const entre = (v: number) => Math.max(0, Math.min(1, v)), suave = (v: number) => { const t = entre(v); return t * t * (3 - 2 * t); };
/** El centro del vagón de cada tramo, contando desde la cola. El primero que ves es el furgón. */
const centro = (i: number) => PONEN[i] + LARGO[i] / 2;

let hoja: Pincel | null = null;
/** Un vagón con la luz baja: se pinta aparte para oscurecer solo el vagón y no el cielo de atrás. */
function apagado(c: Pincel, i: number, x: number, riel: number, f: number, cuanto: number) {
  if (cuanto <= 0) return vagonLado(c, i, x, riel, f);
  const h = hoja ??= lienzo(220, 100); h.clearRect(0, 0, 220, 100); vagonLado(h, i, 12, 86, f);
  h.save(); h.globalCompositeOperation = 'source-atop'; h.globalAlpha = cuanto; h.fillStyle = TINTA; h.fillRect(0, 0, 220, 100); h.restore(); c.drawImage(h.canvas, Math.round(x) - 12, riel - 86);
}

/** Pinta el momento de ahora y devuelve la franja que ocupa el tren: izquierda, arriba, derecha y abajo. */
export function dibujaCorteTren(c: Pincel, e: GameEngine, q: Encuadre, quieto: boolean): [number, number, number, number] {
  if (e.fuga?.fuera) return pintaSuelta(c, e, q, quieto);
  const t = quieto ? 1e4 : transcurrido(e), f = quieto ? 40 : e.frame, sube = e.state === S.HEIST_INTRO, limpio = e.state === S.FLOOR_CLEAR, n = tramo(e.map.floorIndex), w = q.w, h = q.h, riel = Math.round(h * .87);
  // Al subir, el tren apenas arranca; ya arriba, va a toda marcha.
  const marcha = sube ? (quieto ? 0 : Math.max(0, t - 50) ** 2 * .012) : f * 3.2, mira = w * (sube ? .5 : .62), va = limpio ? 1 : suave(t / 46), X = Math.round(sube ? mira - centro(0) + (quieto ? 0 : 60 * (1 - suave(t / 90))) : mira - (centro(n) + (centro(n + 1) - centro(n)) * va));
  paisaje(c, 0, 0, w, riel, sube ? 0 : n, marcha, true); postes(c, w, riel, marcha * .8, 74); rieles(c, w, riel, marcha);
  r(c, 0, riel + 26, w, h, '#1b1324');
  const boca = X + PONEN[4] + 125; if (boca > -200 && boca < w + 260) vapor(c, boca, riel - ALTO - 9, f, sube ? .3 : 1, limpio ? 6 : 12);
  // Un velo arriba a la izquierda, donde van las letras: ni el humo ni la sierra les quitan contraste.
  if (!sube) for (let k = 0, H = riel - ALTO - 30, W = Math.round(w * .8); k < 8; k++) { c.globalAlpha = .09; r(c, 0, 0, W * (1 - k * .07), H * (1 - k * .05), TINTA); } c.globalAlpha = 1;
  if (sube) trenEntero(c, X, riel, marcha / 3, w); else vagonLado(c, 0, X, riel, f);
  if (!sube) for (let i = 0; i < 4; i++) {
    const x = X + PONEN[i + 1], W = LARGO[i + 1], hecho = i < n || limpio && i === n, a = i === n ? 1 - va : 1; if (x > w || x + W < 0) continue;
    apagado(c, i + 1, x, riel, f, limpio && i === n ? 0 : .55 * a);
    const g = i < n ? 2 : hecho ? 5 - 3 * entre((t - 12) / 9) : 0; if (g && (i < n || t > 12)) { c.save(); c.translate(Math.round(x + W / 2 - 6 * g), Math.round(riel - 32 - 5 * g)); c.scale(g, g); letras(c, 0, 0, PALOMITA, VERDE); c.restore(); }
  }
  const pollo = (x: number, pies: number, anda: boolean, pose: 'right' | 'up' = 'right') => { disco(c, x, pies - 1, 9, '#0b0f1a55', .36); drawKawaiiDuck(c, Math.round(x - 15), Math.round(pies - 30), f, pose, { face: 'open', moving: anda, aspecto: aspectoDe(e) }); };
  if (sube) { // corre junto a la vía y brinca a la plataforma de atrás
    const corre = entre(t / 62), brinca = entre((t - 62) / 24), dx = X + 6, x = quieto ? X + 6 : -30 + (dx - 34 + 30) * suave(corre) + 34 * brinca, y = quieto ? riel - 15 : riel + 12 - (27 * brinca + Math.sin(brinca * Math.PI) * 24);
    pollo(x, y, brinca < 1);
  } else { const x = X + centro(n) + (centro(n + 1) - centro(n)) * va; pollo(x, riel - alturaTecho(Math.min(TOTAL - 20, x - X)) + 1, true); }
  return [0, riel - ALTO - 32, w - 2, riel + 8];
}
