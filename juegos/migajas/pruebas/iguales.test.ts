// Un mapa es el mismo en cualquier aparato. Cada navegador saca senos, cosenos y ángulos con otro último decimal, y ordena a su manera: nada que salga de la semilla puede depender de eso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { aldea } from '../src/motor/aldeas.ts';
import { cardumenes, carta, restos, viento } from '../src/motor/carta.ts';
import { forma, guardaTierra } from '../src/motor/mundo.ts';
import { voces } from '../src/motor/voces.ts';

const MAPAS: [number, number][] = [[7, 4], [933346985, 4], [7, 3], [933346985, 3], [3141592653, 3], [1808, 2], [7, 2], [42, 2], [174769453, 2], [77, 1]];
/** Todo lo que cada aparato saca solo de la semilla, en una huella corta. */
function huella(semilla: number, gen: number) {
  const c = carta(semilla, gen), h = createHash('sha1'); h.update(JSON.stringify([c.l, c.arrecifes, [0, 1, 9].map(d => [restos(c, d), cardumenes(c, d)]), [3, 400.5].map(t => viento(semilla, t))]));
  if (gen > 2) { const A = aldea(semilla, gen); h.update(JSON.stringify([A, voces(A)])); } for (const q of c.l) h.update(JSON.stringify(guardaTierra(forma(q, semilla)))); return h.digest('hex').slice(0, 12);
}
/** Otra forma, igual de válida, de ordenar: de atrás para adelante y de uno en uno. */
function ordena<T>(this: T[], f: (a: T, b: T) => number = (a, b) => `${a}` < `${b}` ? -1 : `${a}` > `${b}` ? 1 : 0) { for (let k = this.length - 2; k >= 0; k--) { const v = this[k]; let i = k; while (i + 1 < this.length && f(v, this[i + 1]) > 0) { this[i] = this[i + 1]; i++; } this[i] = v; } return this; }

test('la semilla no usa cuentas que cambian de un navegador a otro', () => {
  const normal = MAPAS.map(([s, g]) => huella(s, g)), M = Math as unknown as Record<string, unknown>, antes: Record<string, unknown> = {}, orden = Array.prototype.sort; carta(1, 2); for (const s of [1, 2, 3, 4]) aldea(s, 4); // para que no conteste de memoria
  for (const k of ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'hypot', 'exp', 'pow', 'log', 'log2', 'cbrt']) { antes[k] = M[k]; M[k] = () => { throw new Error(`Math.${k} no da lo mismo en todos los navegadores`); }; } Array.prototype.sort = ordena as typeof orden;
  let otra: string[]; try { otra = MAPAS.map(([s, g]) => huella(s, g)); } finally { Object.assign(M, antes); Array.prototype.sort = orden; } assert.deepEqual(otra, normal);
});
