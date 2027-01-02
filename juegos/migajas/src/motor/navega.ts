// El barco en el mar: cómo agarra vuelo, dónde topa, dónde se puede bajar y por dónde se va solo a un lugar conocido.
import { aIsla, aMar, CENTRO, enBruma, ESCALA, MURO, viento, type Sitio } from './carta.ts';
import { C, N, PASO, S, type Isla } from './datos.ts';
import type { Motor } from './motor.ts';
import { camina, dentro, libre, molde, px, py, VECINOS, type Tierra } from './mundo.ts';
import type { Jugador } from './tipos.ts';

export const NUDOS = 5.6, CASCO = .62;
/** El suelo de una isla, se haya pisado o no. */
export const sueloDe = (m: Motor, s: Sitio): Uint8Array => m.mapa.islas[s.isla]?.suelo ?? molde(s, m.mapa.semilla).suelo;
const tierraEn = (m: Motor, s: Sitio, x: number, y: number) => { const [a, b] = aIsla(s, x, y); return dentro(a, b) && sueloDe(m, s)[Math.floor(b) * N + Math.floor(a)] >= 2; };
const PUNTOS = Array.from({ length: 10 }, (_, k) => [Math.cos(k * .6283), Math.sin(k * .6283)] as const);
/** La isla que queda cerca de un punto del mar, aunque todavía no se toque. */
export const islaCerca = (m: Motor, x: number, y: number, r = MURO) => { let q: Sitio | null = null, d = r; for (const s of m.carta.l) { const v = Math.hypot(s.x - x, s.y - y); if (v < d) { d = v; q = s; } } return q; };
/** Con qué toparía el barco ahí. */
export function choca(m: Motor, x: number, y: number, r = CASCO): 'costa' | 'arrecife' | null {
  for (const q of m.carta.arrecifes) if (Math.hypot(q.x - x, (q.y - y) * 1.25) < q.r + r * .7) return 'arrecife';
  for (const s of m.carta.l) { if (Math.abs(s.x - x) > 9.4 || Math.abs(s.y - y) > 9.4) continue; if (tierraEn(m, s, x, y)) return 'costa'; for (const [a, b] of PUNTOS) if (tierraEn(m, s, x + a * r, y + b * r)) return 'costa'; }
  return null;
}
/** La isla donde se podría bajar desde aquí: la costa queda a un brinco. */
export function costaCerca(m: Motor, x: number, y: number, r = 2.1): Sitio | null { const s = islaCerca(m, x, y, 13); if (!s) return null; for (let q = .8; q <= r; q += .45) for (const [a, b] of PUNTOS) if (tierraEn(m, s, x + a * q, y + b * q)) return s; return null; }

const giro = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Mueve el barco un paso. El viento ayuda o estorba, y al soltar el timón sigue un rato por su cuenta. */
export function navega(m: Motor, j: Jugador, mx: number, my: number) {
  let vx = j.vx ?? 0, vy = j.vy ?? 0; j.anda = false; if (j.caido) { j.vx = j.vy = 0; return; } const t = m.mapa.t, w = viento(m.mapa.semilla, t, m.mapa.clima.que === 'tormenta'), b = enBruma(j.x, j.y), al = Math.atan2(CENTRO - j.y, CENTRO - j.x);
  let h = Math.min(1, Math.hypot(mx, my)); const da = h > .12; if (da && j.pesca) { j.pesca = null; j.pose = 'quieto'; }
  if (da && j.efectos.alegre) { const g = Math.sin(t * 1.6) * .5, c = Math.cos(g), s = Math.sin(g); [mx, my] = [mx * c - my * s, mx * s + my * c]; }
  // Ya adentro de la bruma el timón deja de obedecer: el barco da la vuelta solo.
  if (b > .4) { const k = Math.min(1, (b - .4) * 1.9), g = Math.atan2(my, mx); mx = Math.cos(g) * h * (1 - k) + Math.cos(al) * k; my = Math.sin(g) * h * (1 - k) + Math.sin(al) * k; h = Math.min(1, Math.hypot(mx, my)); }
  const va = h > .12, g = Math.atan2(my, mx), v = va ? NUDOS * h * (1 + .24 * w.f * Math.cos(g - w.a)) * (j.efectos.veloz ? 1.2 : 1) : 0, q = PASO * (va ? 1.7 : .8), deriva = j.pesca ? .05 : .32 * w.f;
  vx += ((va ? Math.cos(g) * v : Math.cos(w.a) * deriva) - vx) * q; vy += ((va ? Math.sin(g) * v : Math.sin(w.a) * deriva) - vy) * q; if (b > 0) { const e = 26 * b * b * PASO; vx += Math.cos(al) * e; vy += Math.sin(al) * e; }
  const mueve = (dx: number, dy: number) => { const c = choca(m, j.x + dx, j.y + dy); if (!c) { j.x += dx; j.y += dy; } return c; };
  const c = mueve(vx * PASO, vy * PASO); if (c) { const f = Math.hypot(vx, vy); if (c === 'arrecife' && f > 2.4) { j.choque = f; vx *= -.55; vy *= -.55; } else { const a = mueve(vx * PASO, 0), e = mueve(0, vy * PASO); if (a) vx *= .2; if (e) vy *= .2; if (a && e && choca(m, j.x, j.y)) zafa(m, j); } }
  const d = Math.hypot(j.x - CENTRO, j.y - CENTRO); if (d > MURO) { j.x = CENTRO + (j.x - CENTRO) / d * MURO; j.y = CENTRO + (j.y - CENTRO) / d * MURO; }
  const f = Math.hypot(vx, vy); j.vx = vx; j.vy = vy; j.anda = va || f > 1.1; if (f > .5 || va) { const a = va ? g : Math.atan2(vy, vx); j.dir = Math.atan2(Math.sin(j.dir), Math.cos(j.dir)); j.dir += Math.max(-3.4 * PASO, Math.min(3.4 * PASO, giro(a, j.dir))); }
}
/** Un barco metido en tierra sale al agua libre más cercana. */
export function zafa(m: Motor, j: { x: number; y: number }) { for (let r = .4; r < 16; r += .4) for (let k = 0; k < 24; k++) { const x = j.x + Math.cos(k * .2618) * r, y = j.y + Math.sin(k * .2618) * r; if (!choca(m, x, y)) { j.x = x; j.y = y; return; } } }
/** Por dónde sale al mar un barco amarrado en una casilla de la isla: la costa de afuera que le quede más cerca. */
export function salida(m: Motor, s: Sitio, i: number): { x: number; y: number; dir: number } {
  const [bx, by] = aMar(s, px(i), py(i)); let mejor = { x: s.x, y: s.y + 11, dir: Math.PI / 2 }, n = 1e9;
  for (let k = 0; k < 64; k++) { const g = k / 64 * Math.PI * 2; let r = 11; while (r > 1 && !choca(m, s.x + Math.cos(g) * (r - .3), s.y + Math.sin(g) * (r - .3))) r -= .3; r += .35; const x = s.x + Math.cos(g) * r, y = s.y + Math.sin(g) * r, d = Math.hypot(x - bx, y - by); if (d < n && !choca(m, x, y)) { n = d; mejor = { x, y, dir: g }; } } return mejor;
}
/** Dónde se baja quien llega por ese lado: la playa libre más cercana con agua para amarrar. */
export function atraque(t: Tierra, s: Sitio, x: number, y: number): { pie: number; barco: number } {
  if (t.isla === 'puerto') return { pie: t.llegada, barco: t.orilla }; const [lx, ly] = aIsla(s, x, y), d = camina(t, t.llegada, i => libre(t, i)); let r = { pie: t.llegada, barco: t.orilla };
  for (const llega of [true, false]) { let n = 1e9; for (let i = N; i < N * N - N; i++) { if (!libre(t, i) || llega && d[i] < 0 || t.piso[i]) continue; const v = Math.hypot(px(i) - lx, py(i) - ly); if (v >= n) continue; const a = VECINOS.map(([p, q]) => i + p + q * N).find(k => t.suelo[k] === S.agua && (!t.cosa[k] || t.cosa[k] === C.barco)); if (a !== undefined) { n = v; r = { pie: i, barco: a }; } } if (n < 1e9) return r; } return r;
}
/** El piloto: hacia dónde va el timón para llegar a una isla, rodeando lo que estorba. */
export function timon(m: Motor, j: Jugador, a: Isla): [number, number] {
  const s = m.carta.de[a]!, meta = Math.atan2(s.y - j.y, s.x - j.x), lejos = Math.hypot(s.x - j.x, s.y - j.y), libreHasta = (g: number) => { for (let r = .9; r < 7.2; r += .9) { const x = j.x + Math.cos(g) * r, y = j.y + Math.sin(g) * r; if (Math.hypot(s.x - x, s.y - y) < 48 / ESCALA + .5) return 9; const c = choca(m, x, y, CASCO * 1.5); if (c) return r; } return 9; };
  let mejor = meta, n = -1e9; for (let k = 0; k < 17; k++) { const g = meta + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .24, r = libreHasta(g), v = r * (r < 9 ? .55 : 1) - Math.abs(giro(g, meta)) * 1.5 - Math.abs(giro(g, j.dir)) * .5; if (v > n) { n = v; mejor = g; } }
  const f = lejos < 10 ? .55 : 1; return [Math.cos(mejor) * f, Math.sin(mejor) * f];
}
