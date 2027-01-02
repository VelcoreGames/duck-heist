import { GEN } from '../src/motor/carta.ts';
import { Motor, nuevoMapa, nuevoPanadero } from '../src/motor/motor.ts';
import type { Bolsa, Isla } from '../src/motor/datos.ts';
import { C, N, S } from '../src/motor/datos.ts';
import { libre, px, py, VECINOS } from '../src/motor/mundo.ts';
import { choca, costaCerca } from '../src/motor/navega.ts';

/** `gen` 2 es un mapa de la 3.0 a la 3.2, con la gente de siempre. */
export const nuevo = (semilla = 7, gen = GEN) => { const m = new Motor({ ...nuevoMapa('m1', 'Mapa de prueba', semilla), gen }), j = m.entra(nuevoPanadero('p1', 'Lola', { piel: 1, pelo: 0, ropa: 0 })); return { m, j }; };
export const pasa = (m: Motor, seg: number, cada?: () => void) => { for (let k = 0; k < seg * 60; k++) { m.paso(); cada?.(); } };
export const da = (b: Bolsa, o: Bolsa) => { for (const [k, v] of Object.entries(o)) b[k as 'pan'] = v; };
/** Pone a alguien junto a la primera casilla que cumpla, y regresa cuál es. */
export function junto(m: Motor, q: (i: number) => boolean, id = 'p1') { const j = m.gente.get(id)!, t = m.tierra(j.isla); for (let i = N; i < N * (N - 1); i++) if (q(i)) for (const [a, b] of VECINOS) { const k = i + a + b * N; if (libre(t, k)) { j.x = px(k); j.y = py(k); return i; } } throw new Error('no hay'); }
/** Un llano de pasto de `l` casillas por lado, limpio. */
export function llano(m: Motor, l = 9) { const j = m.gente.get('p1')!, t = m.tierra(j.isla); for (let y = 6; y < N - l; y++) for (let x = 6; x < N - l; x++) { let si = true; for (let b = 0; b < l && si; b++) for (let a = 0; a < l && si; a++) if (t.suelo[(y + b) * N + x + a] < S.pasto) si = false; if (!si) continue; for (let b = 0; b < l; b++) for (let a = 0; a < l; a++) { const i = (y + b) * N + x + a; t.cosa[i] = 0; t.suelo[i] = S.pasto; } j.x = x + l / 2; j.y = y + l / 2; return y * N + x; } throw new Error('sin llano'); }
/** Sube al barco de la isla donde está. */
export const alMar = (m: Motor, id = 'p1') => { junto(m, i => m.tierra(m.gente.get(id)!.isla).cosa[i] === C.barco, id); return m.ordena(id, { q: 'zarpa' }); };
/** Pone el barco junto a la costa de una isla, sin navegar hasta allá. */
export function arrima(m: Motor, a: Isla, id = 'p1') { const j = m.gente.get(id)!, s = m.sitio(a); for (let r = 11; r > 1; r -= .2) for (let k = 0; k < 40; k++) { const x = s.x + Math.cos(k * .157) * r, y = s.y + Math.sin(k * .157) * r; if (!choca(m, x, y) && costaCerca(m, x, y)?.isla === a) { j.x = x; j.y = y; j.vx = j.vy = 0; return; } } throw new Error(`sin costa en ${a}`); }
export const viajaA = (m: Motor, a: Isla) => { if (m.gente.get('p1')!.isla !== 'mar') { const no = alMar(m); if (no) return no; } arrima(m, a); return m.ordena('p1', { q: 'desembarca', a }); };
/** Deja el cielo despejado para que una prueba no dependa del clima. */
export const sereno = (m: Motor) => { m.mapa.clima = { que: 'despejado', hasta: 1e9, sigue: 'despejado' }; };
