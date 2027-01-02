// El Cochinito: rueda de pared a pared, escupe monedas, se sienta encima de ti y se sacude para que le lluevan. Y todo lo que brilla se lo quiere tragar.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../../game/constants';
import { absorbe } from './maldicion';
import { brinco } from './pesados';
import { abre, bala, carril, corona, dado, embiste, entre, golpe, hacia, haz, signo, ve, type Hace, type Repertorio, type Turno } from '../manos';

/** Una moneda que cae de arriba: su sombra dice dónde. */
const cae = (o: Turno, x: number, y: number, avisa: number) => golpe(o, { k: 'disco', fx: 'moneda', x: entre(x, T + 14, AN - T - 14), y: entre(y, T + 14, AL - T - 14), avisa, r: 19, dura: 26 });
/** Se hace bolita y rueda. En cada pared que topa escupe monedas; al final se queda mareado. */
const rueda: Hace = o => {
  const { t, f, m, q } = o, junta = 36 - f * 4, corre = 76, uno = junta + corre, veces = 2 + f, i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (k === 1) { m.avisa('charge'); ve(o); carril(o, junta); }
  if (k <= junta) { haz(o, 'agacha', k / junta); q.telegraph = k / junta; return; } q.telegraph = 0; haz(o, 'rueda', .5); const topo = embiste(o, 4.5 + f * .35 + i * .2); if (k % 5 === 0) m.chispa(o.x, o.y + 12, 2, '#e0cba8'); if (!topo && k < uno) return;
  m.ruido('choca', o.x); m.ruido('monedas', o.x); m.tiembla(5); m.chispa(o.x, o.y, 10, '#ffd45e'); corona(o, 6 + f + Math.min(2, m.piso), 2.3, bala(o)); if (i + 1 >= veces) { abre(o, 78 - f * 8); return true; } q.turno = (i + 1) * uno;
};
/** Un chorro de monedas que barre la sala de un lado al otro. */
const chorro: Hace = o => {
  const { t, f, m, q } = o, llena = 34 - f * 3, cada = 4, tiros = 17 + f * 4, dura = cada * tiros; if (t === 1) { m.avisa('aim'); q.recover = hacia(o) - .78 * (q.burstDelay = signo()); } const k = t - llena;
  if (k <= 0) { ve(o); haz(o, 'llena', t / llena); q.telegraph = t / llena; return; } q.telegraph = 0; if (k > dura) { haz(o, 'llena', Math.max(0, 1 - (k - dura) / 16)); return k > dura + 16; }
  haz(o, 'escupe', k / dura); if (k % cada) return; const a = q.recover + q.burstDelay * 1.56 * (k / dura), l = q.voltea ? 1 : -1; m.dispara(entre(o.x + l * 38, T * .7, AN - T * .7), Math.max(T, o.y - 48), a, 3.1 + f * .12 + m.piso * .06, bala(o)); if (k % 12 === 0) m.ruido('monedas', o.x);
};
/** Se sacude y le sale dinero por la ranura: le llueven monedas a toda la sala, y más donde estás. */
const sacudida: Hace = o => {
  const { t, f, m, q } = o, llama = 26, cada = 9 - f, cuantas = 9 + f * 3 + Math.min(3, m.piso), dura = cada * cuantas; haz(o, 'sacude', t / (llama + dura)); ve(o); if (t === 1) m.avisa('charge'); q.telegraph = t < llama ? t / llama : 0; const i = (t - llama) / cada;
  if (i >= 0 && i < cuantas && Number.isInteger(i)) { const cerca = i % 3 === 0, v = i % 6 === 3 ? 22 : 3; cae(o, cerca ? m.x + m.vx * v : m.x + dado(-120, 120), cerca ? m.y + m.vy * v : m.y + dado(-90, 90), 36 - f * 2); if (i % 3 === 0) m.ruido('monedas', o.x); } return t > llama + dura + 26;
};
/** Brinca y se te sienta encima. Del golpe se le salen unas monedas. */
const senton: Hace = o => { const arriba = o.q.flying, ya = brinco(o); if (arriba && !o.q.flying) { o.m.ruido('monedas', o.x); for (let i = 0, n = 4 + o.f; i < n; i++) { const a = i / n * 6.283 + o.t; cae(o, o.x + Math.cos(a) * dado(64, 96), o.y + Math.sin(a) * dado(56, 84), 30 + i * 4); } } return ya; };
export const ALCANCIA: Repertorio = { hace: { rueda, chorro, sacudida, senton, traga: absorbe }, calla: ['rueda', 'senton', 'traga', 'chorro'], plan: [[['rueda', 'chorro', 'sacudida']], [['rueda', 'chorro', 'sacudida', 'senton']],
  [['rueda', 'chorro', 'senton', 'sacudida'], ['sacudida', 'rueda', 'traga', 'senton', 'chorro'], ['senton', 'sacudida', 'rueda', 'traga', 'chorro']]] };
