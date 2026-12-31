import type { Dibujo } from './trazo.ts';
import { NORMALES } from './normales.ts';
import { RAPIDAS } from './rapidas.ts';
import { TURNOS } from './turnos.ts';

export * from './baraja.ts';
export { ACCIONES, DIBUJO_MODO, FIGURAS } from './modos.ts';
export { en, trazo, type Dibujo, type Trazo } from './trazo.ts';
/** Cada carta tiene su propio dibujo. */
export const DIBUJOS: Record<number, Dibujo> = { ...NORMALES, ...RAPIDAS, ...TURNOS };
