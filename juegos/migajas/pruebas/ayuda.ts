import { Motor, nuevoMapa, nuevoPanadero } from '../src/motor/motor.ts';
import type { Bolsa, Isla } from '../src/motor/datos.ts';
import { C, N, S } from '../src/motor/datos.ts';
import { libre, px, py, VECINOS } from '../src/motor/mundo.ts';

export const nuevo = (semilla = 7) => { const m = new Motor(nuevoMapa('m1', 'Mapa de prueba', semilla)), j = m.entra(nuevoPanadero('p1', 'Lola', { piel: 1, pelo: 0, ropa: 0 })); return { m, j }; };
export const pasa = (m: Motor, seg: number, cada?: () => void) => { for (let k = 0; k < seg * 60; k++) { m.paso(); cada?.(); } };
export const da = (b: Bolsa, o: Bolsa) => { for (const [k, v] of Object.entries(o)) b[k as 'pan'] = v; };
/** Pone a alguien junto a la primera casilla que cumpla, y regresa cuál es. */
export function junto(m: Motor, q: (i: number) => boolean, id = 'p1') { const j = m.gente.get(id)!, t = m.tierra(j.isla); for (let i = N; i < N * (N - 1); i++) if (q(i)) for (const [a, b] of VECINOS) { const k = i + a + b * N; if (libre(t, k)) { j.x = px(k); j.y = py(k); return i; } } throw new Error('no hay'); }
/** Un llano de pasto de `l` casillas por lado, limpio. */
export function llano(m: Motor, l = 9) { const j = m.gente.get('p1')!, t = m.tierra(j.isla); for (let y = 6; y < N - l; y++) for (let x = 6; x < N - l; x++) { let si = true; for (let b = 0; b < l && si; b++) for (let a = 0; a < l && si; a++) if (t.suelo[(y + b) * N + x + a] < S.pasto) si = false; if (!si) continue; for (let b = 0; b < l; b++) for (let a = 0; a < l; a++) { const i = (y + b) * N + x + a; t.cosa[i] = 0; t.suelo[i] = S.pasto; } j.x = x + l / 2; j.y = y + l / 2; return y * N + x; } throw new Error('sin llano'); }
export const viajaA = (m: Motor, a: Isla) => { junto(m, i => m.tierra(m.gente.get('p1')!.isla).cosa[i] === C.barco); return m.ordena('p1', { q: 'viaja', a }); };
