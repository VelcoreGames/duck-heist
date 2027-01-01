// Dónde tiene el cuerpo cada guardia. El motor le pega a esto y la pantalla le pone encima sus avisos: los dos ven lo mismo.
import type { Enemy, Projectile } from '../game/types';
import { MEDIDAS } from './medidas';
import { visteDe } from './quien';

const de = (q: Enemy): [number, number, number] => MEDIDAS[visteDe(q.type, q.estilo)][q.type] ?? [q.size / 2, q.size, q.size];
/** Qué tan arriba va la bala ahorita. */
export const alzaDe = (b: Projectile) => b.alza ? b.alza * Math.max(0, 1 - (b.maxLifetime - b.lifetime) / 26) : 0;
/** El piso que pisa. */
export const pies = (q: Enemy) => q.y + q.size + 1;
/** Dónde le empieza la cabeza, con todo y gorro. */
export const coronilla = (q: Enemy) => q.cosa || q.isBoss ? q.y : pies(q) - de(q)[2];
/** Su cuerpo, de los pies a la cabeza. A los que vuelan también se les pega por abajo: la sombra dice dónde están. */
export function cuerpoDeGuardia(q: Enemy) { if (q.cosa || q.hitboxW) return { x: q.x + q.size / 2, y: q.y + q.size / 2, rx: (q.hitboxW ?? q.size) / 2, ry: (q.hitboxH ?? q.size) / 2 }; const [rx, alto] = de(q); return { x: q.x + q.size / 2, y: pies(q) - alto / 2, rx: Math.max(q.size / 2, rx), ry: alto / 2 }; }
