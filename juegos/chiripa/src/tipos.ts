// Todo pasa en este aparato, sin internet. La IA de cada juego vive en ia.ts.

/** Lo que se escogió antes de empezar: nivel, contra quién, cuántas cartas… */
export type Op = Record<string, string>;
/** Una jugada en un tablero. `de` no está cuando la ficha se pone; `camino` y `come` son para los saltos. */
export interface Jugada { a: number; de?: number; camino?: number[]; come?: number[]; cor?: number; quita?: number; dado?: number; }
export interface Final { gana: number | null; porque?: string; }
/** Un juego por turnos donde todo está a la vista. `valor` y `gana` se cuentan por lugar: 0 empieza. */
export interface Reglas<E extends { turno: number }, M extends Jugada = Jugada> {
  nueva(op: Op): E;
  jugadas(e: E): M[];
  aplica(e: E, m: M): E;
  fin(e: E): Final | null;
  /** Qué tan bien va el lugar 0 contra el 1. */
  valor(e: E): number;
  /** Las que vale la pena pensar, si no son todas. */
  utiles?(e: E): M[];
}
/** Cómo acabó. `gano` null es empate; `marca` es lo que se compara con la mejor (segundos, puntos o movimientos). */
export interface Resultado {
  gano: boolean | null; t: string; sub?: string; marca?: number;
  /** Lo que se puede mandar a alguien. */
  comparte?: string;
  /** Lo hizo sin fallar: cuenta para un logro. */
  perfecto?: boolean;
  /** Si repetir lo mismo no tiene caso (la palabra de hoy), con qué sigue y qué dice el botón. */
  sigue?: { op: Op; t: string };
}
export const copia = <X,>(x: X): X => structuredClone(x);
export const azar = (n: number, r: () => number = Math.random) => Math.floor(r() * n);
export function revuelve<X>(l: X[], r: () => number = Math.random): X[] { const s = [...l]; for (let i = s.length - 1; i > 0; i--) { const j = azar(i + 1, r); [s[i], s[j]] = [s[j], s[i]]; } return s; }
/** Un azar que se puede repetir: con la misma semilla salen los mismos números. */
export function semilla(s: number) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
