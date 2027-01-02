// Puros jefes: como Sin fin, pero cada ronda es una pelea contra un jefe, o contra dos a la vez. No llegan guardias y cada pelea deja cajas.
// Corre sobre el motor de Sin fin (`engine.endless.jefes`): aquí está lo que cambia. Sus récords y su guardado van en sus propios cajones.
import { BOSSES, FINAL_BOSS_ID, MINIBOSSES, SUBBOSSES, deOtroLugar } from '../game/bossExpansion';
import type { DiffScale } from '../game/engine';
import type { DifficultyMode } from '../game/types';

export type Clase = 'mini' | 'sub' | 'boss' | 'final';
/** Cada cinco peleas: dos a la vez (o el Gran Jefe), el mercado y otro piso. */
export const VUELTA = 5;
const PRIMERAS: Clase[][] = [
  ['mini'], ['sub'], ['sub'], ['boss'], ['mini', 'sub'],
  ['sub'], ['boss'], ['boss'], ['boss'], ['final'],
  ['boss'], ['boss'], ['sub', 'sub'], ['boss'], ['boss', 'sub'],
  ['boss'], ['boss', 'sub'], ['boss'], ['boss', 'sub'], ['final', 'sub'],
];
const DESPUES: Clase[][] = [['boss'], ['boss', 'sub'], ['boss'], ['boss', 'boss'], ['boss', 'boss'], ['boss'], ['boss', 'sub'], ['boss'], ['boss', 'boss'], ['final', 'boss']];
/** Contra quién toca la pelea `n`, desde la 1. */
export const peleaDe = (n: number): Clase[] => PRIMERAS[n - 1] ?? DESPUES[(n - PRIMERAS.length - 1) % DESPUES.length];
export const vueltaDe = (n: number) => Math.floor((Math.max(1, n) - 1) / VUELTA);
/** El piso donde se pelea: cada vuelta baja uno, y del último se vuelve al primero. */
export const pisoDe = (n: number) => vueltaDe(n) % 6;
/** A qué ronda de Sin fin se parece la pelea `n`. De ahí salen el rango del jefe, sus mañas, la alerta y los peligros del piso. */
export const rondaDe = (n: number) => Math.max(1, n) * 4;

// De qué pisos salen los jefes de cada vuelta. De la cuarta en adelante, de los de abajo.
const BANDAS: [number, number][] = [[0, 1], [1, 3], [2, 4]];
const DE: Record<Exclude<Clase, 'final'>, Record<string, { floorBand: number }>> = { mini: MINIBOSSES, sub: SUBBOSSES, boss: Object.fromEntries(Object.entries(BOSSES).filter(([id, d]) => id !== FINAL_BOSS_ID && !deOtroLugar(d))) };
/** Los que pueden salir. Nunca repite a los de `vistos`, a menos que ya se hayan acabado. */
export function candidatos(clase: Clase, n: number, vistos: string[]): string[] {
  if (clase === 'final') return [FINAL_BOSS_ID]; const [a, b] = BANDAS[vueltaDe(n)] ?? [2, 5], todos = Object.keys(DE[clase]), suyos = todos.filter(id => DE[clase][id].floorBand >= a && DE[clase][id].floorBand <= b), nuevos = (l: string[]) => l.filter(id => !vistos.includes(id));
  return nuevos(suyos).length ? nuevos(suyos) : nuevos(todos).length ? nuevos(todos) : suyos;
}

const DE_MODO: Record<DifficultyMode, { hp: number; dmg: number; speed: number; fire: number }> = {
  easy: { hp: .82, dmg: .8, speed: .93, fire: 1.16 }, normal: { hp: 1, dmg: 1, speed: 1, fire: 1 }, hard: { hp: 1.15, dmg: 1.25, speed: 1.05, fire: .87 }, mad: { hp: 1.28, dmg: 1.45, speed: 1.1, fire: .76 },
};
/** Cuánto aguanta, pega, corre y cada cuánto ataca el jefe de la pelea `n`. De la once en adelante aguanta cada vez más aprisa, porque cada pelea deja un objeto y los objetos se multiplican entre sí. */
export function dureza(n: number, dif: DifficultyMode): DiffScale {
  const k = Math.max(1, n) - 1, m = DE_MODO[dif];
  return { hp: (1.1 + k * .22 + Math.max(0, k - 9) ** 2 * .022) * m.hp, dmg: (.7 + Math.min(.8, k * .035)) * m.dmg, speed: (1 + Math.min(.2, k * .01)) * m.speed, fire: Math.max(.66, 1.22 - k * .026) * m.fire, count: 1, eliteChance: 0, pattern: Math.min(5, Math.floor(k / 3)) };
}
/** Dos a la vez: cada uno aguanta menos y se turnan más. */
export const DE_A_DOS = { hp: .7, dmg: .92, speed: .97, ritmo: 1.18 };

/** Si te tardas, el jefe se enfurece. `segundos` es cada cuánto; lo demás, cuánto cambia cada vez. */
export const FURIA = { veces: 3, ritmo: .87, speed: 1.05, segundos: (n: number) => Math.max(40, 62 - n) };

/** Las monedas que suelta cada jefe: la primera pelea casi no paga, para que no convenga repetirla. */
export const monedasDe = (n: number, cuantos: number) => Math.ceil(Math.min(10, 1 + n) / Math.max(1, cuantos));
/** Migajas de más que suelta cada jefe: aquí no hay guardias que las den. */
export const MIGAJAS_DE_JEFE = 6;
/** Con cuántos corazones de más se entra: aquí nadie suelta pan. */
export const DE_MAS = 2;
/** Lo que recuperas al ganar cada pelea, escojas lo que escojas. */
export const RESPIRO = 1;
/** Cuántos corazones cura la caja de pan. */
export const curaDe = (n: number) => peleaDe(n).includes('final') ? 3 : 2;

export const CAJON_RECORDS = 'duckheist_jefes_records', CAJON_GUARDADO = 'duckheist_jefes_checkpoint';
