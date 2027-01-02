// Maldición del Pan: ya no pelean como gente. Zarpazos, lava bajo el piso, manos que salen, masa ardiendo, y se hunden para salir junto a ti.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../../game/constants';
import { alBorde } from '../golpes';
import { abanico, anda, arrima, bala, boca, corona, dado, entre, golpe, hacia, haz, onda, signo, ve, type Hace, type Repertorio } from '../manos';

/** Dos zarpazos seguidos, cada uno cubre un lado. */
const zarpazo: Hace = o => {
  const { t, f, n, m, q } = o, echa = 24 - f * 2, uno = echa + 18, veces = 2 + f, i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1, r = [60, 76, 96, 106][n]; if (i >= veces) return t > uno * veces + 18; if (k === 1) m.avisa('charge'); if (k < echa - 11) { ve(o); arrima(o, 2.9, r * .55); }
  if (k === echa - 11) golpe(o, { k: 'cono', fx: 'zarpa', avisa: 14, a: q.moveAngle + (i % 2 ? .4 : -.4), r, abre: 1.9, dura: 14 }); if (k <= echa) { haz(o, 'alza', k / echa); q.telegraph = k / echa; return; } q.telegraph = 0; haz(o, 'pega', (k - echa) / 18); if (k === echa + 3) m.ruido('zarpazo', o.x); if (k < echa + 8) anda(o, Math.cos(q.moveAngle) * 2.2, Math.sin(q.moveAngle) * 2.2);
};
/** Azota y el piso se abre en rayos de lava; luego se abre justo donde no había. */
const grietas: Hace = o => {
  const { t, f, n, m } = o, sube = 36, cuantas = 5 + Math.min(n, 2) + (f > 1 ? 1 : 0), veces = 1 + (f > 0 || n > 1 ? 1 : 0), paso = Math.PI * 2 / cuantas; if (t === 1) { m.avisa('charge'); o.q.recover = hacia(o) + signo() * paso * dado(0, .3); } ve(o); if (t <= sube) { haz(o, 'alza', t / sube); o.q.telegraph = t / sube; } else { o.q.telegraph = 0; haz(o, 'pega', (t - sube) / 34); }
  for (let v = 0; v < veces; v++) if (t === sube - 18 + v * 40) for (let i = 0; i < cuantas; i++) { const a = o.q.recover + (i + v * .5) * paso; golpe(o, { k: 'linea', fx: 'lava', avisa: 26 + v * 8, a, l: alBorde(o.x, o.y, a), w: 20 + Math.min(n, 2) * 2, dura: 36, viva: 20 }); } if (t === sube + 8 || veces > 1 && t === sube + 56) { m.ruido('gruta', o.x); m.tiembla(5); } return t > sube + 40 * veces + 16;
};
/** Escupe masa ardiendo que se queda en el piso. */
const escupe: Hace = o => {
  const { t, f, n, m } = o, a = 22, uno = a + 22, veces = 2 + (f > 0 && n ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return true; ve(o); arrima(o, .5, 130); if (k === 1) m.avisa('aim'); if (k <= a) { haz(o, 'atrasa', k / a); o.q.telegraph = k / a; return; } o.q.telegraph = 0; haz(o, 'suelta', (k - a) / 22); if (k !== a + 4) return;
  const p = boca(o, .62, .1), c = 2 + Math.min(n, 2) + f, g = dado(0, 6.283); m.ruido('avienta', o.x); m.quema(m.x + m.vx * 12, m.y + m.vy * 12, { r: 22, avisa: 42, dura: 150, de: 'masa', desde: p }); for (let j = 1; j < c; j++) m.quema(m.x + Math.cos(g + j * 6.283 / (c - 1)) * 76, m.y + Math.sin(g + j * 6.283 / (c - 1)) * 64, { r: 19, avisa: 42 + j * 3, dura: 150, de: 'masa', desde: p }); if (i % 2 || n > 1) abanico(o, 3, .26, 2.6, bala(o), 1, p);
};
/** Manos que salen del piso, una tras otra, siguiéndote. No te pares. */
const manos: Hace = o => {
  const { t, f, n, m } = o, llama = 30, cada = 15 - f, cuantas = 6 + Math.min(n, 2) * 2 + f * 2; haz(o, 'jala', t / (llama + cada * cuantas)); ve(o); if (t === 1) { m.avisa('charge'); m.ruido('ruge', o.x); } o.q.telegraph = t < llama ? t / llama : 0; const i = (t - llama) / cada;
  if (i >= 0 && i < cuantas && Number.isInteger(i)) { const k = i % 3 === 2 ? 20 : 4; golpe(o, { k: 'disco', fx: 'mano', x: entre(m.x + m.vx * k, T + 12, AN - T - 12), y: entre(m.y + m.vy * k, T + 12, AL - T - 12), avisa: 34 - f * 2, r: 21, dura: 26 }); if (n > 1 && f && i % 2 === 0) golpe(o, { k: 'disco', fx: 'mano', x: entre(m.x + dado(-80, 80), T + 12, AN - T - 12), y: entre(m.y + dado(-70, 70), T + 12, AL - T - 12), avisa: 40, r: 21, dura: 26 }); } return t > llama + cada * cuantas + 20;
};
/** Se hunde en el piso y sale junto a ti. El humo avisa dónde. */
const aparece: Hace = o => {
  const { t, f, n, m, q } = o, baja = 24, espera = 36 - f * 3, sale = 26, uno = baja + espera + sale, veces = 1 + (f > 0 ? 1 : 0) + (n > 2 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return true; if (k === 1) { m.avisa('charge'); m.ruido('hunde', o.x); } if (k <= baja) { haz(o, 'hunde', k / baja); return; }
  if (k === baja + 1) { const a = hacia(o) + signo() * dado(.6, 1.8), p = m.sitio(m.x + Math.cos(a) * 46, m.y + Math.sin(a) * 40); q.flying = true; q.x = p.x - q.size / 2; q.y = p.y - q.size / 2; o.x = p.x; o.y = p.y; golpe(o, { k: 'disco', fx: 'humo', avisa: espera, r: [38, 46, 56][Math.min(n, 2)], dura: 20 }); } if (k <= baja + espera) { haz(o, 'hunde', 1); return; } q.flying = false; ve(o); const s = k - baja - espera; haz(o, 'sale', s / sale); if (s === 1) { m.tiembla(4); m.ruido('gruta', o.x); if (n > 1 || f) corona(o, 8 + n * 2, 2.4, bala(o)); }
};
/** Abre el pecho y se traga el aire de la sala. Es cuando más le duelen los tiros. */
export const absorbe: Hace = o => {
  const { t, f, n, m } = o, dura = 124; haz(o, 'jala', t / dura); ve(o); o.q.telegraph = t < 20 ? t / 20 : 0; if (t === 1) { m.avisa('charge'); golpe(o, { k: 'jalon', fx: 'jala', avisa: 20, de: o.q.id, v: .72 + f * .1 + m.piso * .03, dura: dura - 20, viva: 0 }); } if (t % 24 === 0) m.ruido('jalon', o.x);
  if (t > 30 && t < dura - 30 && t % (26 - f * 3) === 0) corona(o, 5 + Math.min(n, 2) + f, 2, bala(o), t * .09); if (t === dura - 36) golpe(o, { k: 'disco', fx: 'horno', avisa: 38, r: [64, 80, 98, 108][n], dura: 24 }); if (t === dura + 2) { m.ruido('estalla', o.x); m.tiembla(7); corona(o, 10 + n * 2, 2.8, bala(o)); if (n > 1 && f > 1) onda(o, { pasos: 3, vel: 2.8, fx: 'lava' }); } return t > dura + 20;
};
export const MALDICION: Repertorio = { hace: { zarpazo, grietas, escupe, manos, aparece, absorbe }, calla: ['aparece', 'absorbe'], plan: [
  [['zarpazo', 'escupe', 'manos', 'grietas'], ['zarpazo', 'manos', 'grietas', 'escupe', 'aparece']],
  [['zarpazo', 'escupe', 'manos', 'grietas'], ['aparece', 'zarpazo', 'grietas', 'absorbe', 'escupe', 'manos']],
  [['zarpazo', 'grietas', 'escupe', 'manos', 'absorbe'], ['aparece', 'zarpazo', 'manos', 'grietas', 'absorbe', 'escupe'], ['aparece', 'grietas', 'zarpazo', 'absorbe', 'manos', 'escupe']]] };
