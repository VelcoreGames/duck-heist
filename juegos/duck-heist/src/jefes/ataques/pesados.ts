// Pesos pesados: todo lo que hacen pesa. Azotan la pata, el mazo y el cuerpo entero, y cuando embisten no se saben detener.
import { alBorde } from '../golpes';
import { abanico, abre, anda, arrima, bala, carril, corona, dado, embiste, golpe, hacia, haz, lejos, onda, refuerzo, ve, type Hace, type Repertorio } from '../manos';

/** Pisotón: sube la pata y de ahí sale una onda. Se cruza por los huecos o saltando por encima. */
const pisoton: Hace = o => {
  const { t, f, n, m } = o, sube = 36 - f * 3, uno = sube + 20, veces = 1 + (n ? 1 : 0) + (f > 1 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return t > uno * veces + 14;
  if (k === 1) m.avisa('charge'); if (k <= sube) { haz(o, 'pata', k / sube); ve(o); arrima(o, .7, 90); o.q.telegraph = k / sube; return; }
  if (k === sube + 1) { o.q.telegraph = 0; onda(o, { pasos: n > 1 ? 3 : 2, vel: 2.5 + f * .15 + m.piso * .07, hasta: n ? 320 : 190 }); m.ruido('pisoton', o.x); m.tiembla(3 + n * 1.5); } haz(o, 'pisa', (k - sube) / 20);
};
/** Mazazo: una grieta derecho hacia ti, y al final brincan los escombros. */
const mazazo: Hace = o => {
  const { t, f, n, m, q } = o, sube = 40 - f * 4, uno = sube + 30, veces = 1 + (f > 0 ? 1 : 0) + (n > 2 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return t > uno * veces + 12;
  if (k === 1) m.avisa('charge'); if (k < sube - 14) { ve(o); arrima(o, 1.1, 80); }
  if (k === sube - 14) golpe(o, { k: 'linea', fx: 'mazo', avisa: 20, a: q.moveAngle, l: Math.min([130, 190, 250][Math.min(n, 2)], alBorde(o.x, o.y, q.moveAngle)), w: [34, 40, 46][Math.min(n, 2)], dura: 34 });
  if (k <= sube) { haz(o, 'alza', k / sube); q.telegraph = k / sube; return; } q.telegraph = 0; haz(o, 'pega', (k - sube) / 30);
  if (k === sube + 6) { m.ruido('mazazo', o.x); const l = Math.min(lejos(o), [120, 170, 220][Math.min(n, 2)]), a = q.moveAngle; for (let j = 0, c = 2 + n + f; j < c; j++) { const g = j / c * 6.283 + dado(0, .8), r = dado(30, 58); golpe(o, { k: 'disco', fx: 'piedra', x: o.x + Math.cos(a) * l + Math.cos(g) * r, y: o.y + Math.sin(a) * l + Math.sin(g) * r, avisa: 30 + j * 4, r: 17 }); } }
};
/** Se avienta encima. La sombra te sigue, y cuando se queda quieta es que ya viene. */
export const brinco: Hace = o => {
  const { t, f, n, m, q } = o, baja = 24 - f * 2, aire = 46 - f * 3, sigue = aire - 22, uno = baja + aire + 24, veces = 1 + (f > 0 ? 1 : 0) + (n > 2 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return t > uno * veces + 10;
  if (k === 1) m.avisa('charge'); if (k <= baja) { haz(o, 'agacha', k / baja); ve(o); q.telegraph = k / baja; if (k === baja) { q.flying = true; q.vx = o.x; q.vy = o.y; m.ruido('avienta', o.x); } return; }
  const v = k - baja; if (v <= aire) {
    q.telegraph = 0; const s = v / aire; haz(o, 'vuela', s); q.alto = Math.sin(s * Math.PI) * [78, 96, 120][Math.min(n, 2)]; const ya = v > sigue, p = m.sitio(ya ? q.vx : m.x + m.vx * 9, ya ? q.vy : m.y + m.vy * 9); if (!ya) { q.vx = p.x; q.vy = p.y; }
    if (v === sigue) golpe(o, { k: 'disco', fx: 'brinco', x: q.vx, y: q.vy, avisa: aire - sigue, r: [40, 50, 60][Math.min(n, 2)], dura: 22 }); const falta = Math.max(1, aire - v + 1); anda(o, (q.vx - o.x) / falta, (q.vy - o.y) / falta); return;
  }
  if (v === aire + 1) { q.alto = 0; q.flying = false; m.tiembla(5 + n); m.ruido('pisoton', o.x); if (n > 1 || f) onda(o, { pasos: 3, vel: 2.9, hasta: n > 1 ? 260 : 120 }); } haz(o, 'cae', (v - aire) / 24);
};
/** Rasca el piso y embiste. Si topa con la pared se queda viendo estrellas. */
export const hombro: Hace = o => {
  const { t, f, n, m, q } = o, rasca = 38 - f * 4, corre = 62, uno = rasca + corre, veces = 1 + (n > 1 ? 1 : 0) + (f > 1 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1;
  if (k === 1) m.avisa('charge'); if (k <= rasca) { if (k < rasca - 20) ve(o); if (k === rasca - 20) carril(o, 20); haz(o, 'rasca', k / rasca); q.telegraph = k / rasca; return; }
  q.telegraph = 0; haz(o, 'corre', (k - rasca) / corre); const topo = embiste(o, 4.6 + f * .35 + n * .15); if (k % 6 === 0) m.chispa(o.x, o.y + 10, 2, '#cbb8a0'); if (!topo && k < uno) return;
  m.ruido('choca', o.x); m.tiembla(6); m.chispa(o.x, o.y, 12, '#ffe0a0'); if (i + 1 >= veces) { abre(o, 66 - f * 6); return true; } q.turno = (i + 1) * uno;
};
/** Avienta lo suyo a manos llenas. */
export const aventon: Hace = o => {
  const { t, f, n, m } = o, a = 22 - f * 2, uno = a + 18, veces = 2 + (n ? 1 : 0) + (f > 1 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return true; ve(o); arrima(o, .5, 120);
  if (k === 1) m.avisa('aim'); if (k <= a) { haz(o, 'atrasa', k / a); o.q.telegraph = k / a; return; } o.q.telegraph = 0; haz(o, 'suelta', (k - a) / 18); if (k === a + 5) { abanico(o, 3 + Math.min(n, 2) + f, .17, 3 + m.piso * .08, bala(o), i); m.ruido('avienta', o.x); }
};
/** Grita y llegan los suyos. */
const grito: Hace = o => {
  const { t, f, n, m } = o; haz(o, 'grita', t / 52); o.q.telegraph = t < 20 ? t / 20 : 0; if (t === 1) m.avisa('charge'); if (t === 20) { m.ruido('ruge', o.x); m.tiembla(3); for (let i = 0; i < (n > 1 ? 2 : 1); i++) m.llama(refuerzo(o), 2 + Math.min(n, 2) + (f > 1 ? 1 : 0)); corona(o, 8 + n * 2, 2.3, bala(o)); } return t > 54;
};
export const PESADOS: Repertorio = { hace: { pisoton, mazazo, brinco, hombro, aventon, grito, encara: o => { ve(o, hacia(o)); return true; } }, calla: ['hombro', 'brinco'], plan: [
  [['pisoton', 'aventon', 'mazazo', 'hombro'], ['pisoton', 'mazazo', 'hombro', 'brinco', 'aventon']],
  [['pisoton', 'mazazo', 'aventon', 'hombro'], ['brinco', 'pisoton', 'mazazo', 'hombro', 'aventon']],
  [['pisoton', 'mazazo', 'aventon', 'hombro', 'grito'], ['brinco', 'pisoton', 'hombro', 'mazazo', 'aventon'], ['brinco', 'mazazo', 'pisoton', 'hombro', 'grito', 'aventon']]] };
