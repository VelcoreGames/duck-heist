// Rudos del ring: posan para el público, rebotan en las cuerdas, avientan sillas, llaman al relevo y se echan plancha desde la tercera.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../../game/constants';
import { abanico, abre, anda, arrima, bala, boca, carril, corona, embiste, entre, golpe, haz, medioPaso, onda, tino, ve, type Hace, type Repertorio } from '../manos';

/** Posa para la gente y le llueven estrellas. Mientras presume no se mueve. */
const reta: Hace = o => { const { t, f, n, m } = o; haz(o, 'pose', t / 62); ve(o); if (t === 1) { m.avisa('aim'); m.ruido('campana', o.x); } o.q.telegraph = t < 30 ? t / 30 : 0; if (t === 30 || f && t === 46 || f > 1 && t === 56) { corona(o, 9 + n * 2 + (t > 40 ? 2 : 0), t > 40 ? 2.1 : 2.6, bala(o)); m.ruido('avienta', o.x); } return t > 62; };
/** Corre a las cuerdas, se sube y se echa plancha. Si no te agarra, se queda tirado en la lona. */
const plancha: Hace = o => {
  const { t, f, n, m, q } = o, baja = 16, aire = 48 - f * 3, sigue = aire - 26, veces = n > 1 && f > 1 ? 2 : 1; if (t === 1) { m.avisa('charge'); q.recover = 0; }
  if (!q.recover) { const X = o.m.x > AN / 2 ? T + q.size * .6 : AN - T - q.size * .6; ve(o, Math.atan2(0, X - o.x)); if (t === 1) carril(o, 18, 'cuerda'); if (t <= 18) { haz(o, 'rasca', t / 18); q.telegraph = t / 18; return; } q.telegraph = 0; haz(o, 'corre', .5); if (!anda(o, Math.sign(X - o.x) * 4.6, 0) || Math.abs(X - o.x) < 6 || t > 88) { q.recover = t; m.ruido('lona', o.x); } return; }
  const k = t - q.recover; if (k <= baja) { haz(o, 'agacha', k / baja); ve(o); q.telegraph = k / baja; if (k === baja) { q.flying = true; q.vx = m.x; q.vy = m.y; } return; } q.telegraph = 0; const v = k - baja;
  if (v <= aire) { const s = v / aire; haz(o, s > .55 ? 'clavado' : 'vuela', s); q.alto = Math.sin(s * Math.PI) * [70, 88, 108][Math.min(n, 2)] + (1 - s) * 10; const ya = v > sigue, p = m.sitio(ya ? q.vx : m.x + m.vx * 8, ya ? q.vy : m.y + m.vy * 8); if (!ya) { q.vx = p.x; q.vy = p.y; } if (v === sigue) golpe(o, { k: 'disco', fx: 'lona', x: q.vx, y: q.vy, avisa: aire - sigue, r: [42, 52, 62][Math.min(n, 2)], dura: 22 }); const falta = Math.max(1, aire - v + 1); anda(o, (q.vx - o.x) / falta, (q.vy - o.y) / falta); return; }
  q.alto = 0; q.flying = false; m.tiembla(6); m.ruido('lona', o.x); if (n || f) onda(o, { pasos: n > 1 ? 3 : 2, vel: 2.6 + m.piso * .06, hasta: n > 1 ? 280 : 170 }); q.veces = (q.veces ?? 0) + 1; if (q.veces < veces) { q.recover = 0; q.turno = 0; return; } q.veces = 0; q.recover = 0; abre(o, 72 - f * 6, 'tirado'); return true;
};
/** De cuerda en cuerda, cada vez más rápido. */
const rebote: Hace = o => {
  const { t, f, n, m, q } = o, rasca = 24 - f * 2, corre = 70, uno = rasca + corre, veces = 2 + Math.min(n, 1) + f, i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (k === 1) { m.avisa('charge'); ve(o); carril(o, rasca, 'cuerda'); }
  if (k <= rasca) { haz(o, i ? 'agacha' : 'rasca', k / rasca); q.telegraph = k / rasca; return; } q.telegraph = 0; haz(o, 'corre', .5); const topo = embiste(o, 4.9 + f * .3 + i * .25); if (!topo && k < uno) return; m.ruido('lona', o.x); m.tiembla(4); m.chispa(o.x, o.y, 8, '#ffffff'); if (n) corona(o, 5 + n + Math.min(3, m.piso), 2.5, bala(o)); if (i + 1 >= veces) { abre(o, 58); return true; } q.turno = (i + 1) * uno;
};
/** Sillazos: rebotan dos veces en la pared antes de romperse. */
const silla: Hace = o => {
  const { t, f, n, m } = o, a = 20, uno = a + 16, veces = 2 + (n ? 1 : 0) + f, i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return t > uno * veces + 14; ve(o); arrima(o, .6, 130); if (k === 1) m.avisa('aim'); if (k <= a) { haz(o, 'atrasa', k / a); o.q.telegraph = k / a; return; } o.q.telegraph = 0; haz(o, 'suelta', (k - a) / 16); if (k !== a + 4) return;
  const p = boca(o, .5), r = tino(o, p, i, 3.4); m.dispara(p.x, p.y, r, 3.4 + f * .15, 'silla'); m.ruido('silla', o.x); if (n > 1 && f) for (const s of [-.5, .5]) m.dispara(p.x, p.y, r + s, 2.7, 'silla');
};
/** Chifla y entra el relevo: su pareja cruza la sala de cuerda a cuerda y se va. */
const relevo: Hace = o => {
  const { t, f, n, m } = o, cada = 44 - f * 3, veces = 2 + (n > 1 ? 1 : 0) + f, i = (t - 26) / cada; haz(o, t < 40 ? 'grita' : undefined, t / 40); ve(o); if (t === 1) { m.avisa('charge'); m.ruido('campana', o.x); } o.q.telegraph = t < 26 ? t / 26 : 0; if (t > 40) medioPaso(o, 130); if (i >= 0 && i < veces && Number.isInteger(i)) { const de = i % 2 === (o.q.id % 2), v = f > 0 && i % 3 === 2; const g = v ? { x: entre(m.x + m.vx * 14, T + 20, AN - T - 20), y: de ? T : AL - T, a: de ? Math.PI / 2 : -Math.PI / 2, l: AL - T * 2 } : { x: de ? T : AN - T, y: entre(m.y + m.vy * 14, T + 20, AL - T - 20), a: de ? 0 : Math.PI, l: AN - T * 2 }; golpe(o, { k: 'linea', fx: 'relevo', avisa: 38, w: 36, dura: 30, viva: 14, ...g }); } if (t > 60 && t % 40 === 0) abanico(o, 3, .2, 2.8, bala(o), t / 40); return t > 26 + cada * veces + 20;
};
export const LUCHA: Repertorio = { hace: { reta, plancha, rebote, silla, relevo }, calla: ['plancha', 'rebote'], plan: [
  [['silla', 'rebote', 'reta', 'plancha'], ['rebote', 'silla', 'plancha', 'reta', 'relevo']],
  [['silla', 'rebote', 'reta', 'plancha'], ['plancha', 'relevo', 'rebote', 'silla', 'reta']],
  [['reta', 'silla', 'rebote', 'plancha'], ['plancha', 'relevo', 'silla', 'rebote', 'reta'], ['relevo', 'plancha', 'rebote', 'silla', 'reta']]] };
