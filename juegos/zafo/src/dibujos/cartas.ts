import type { Dibujo } from './trazo.ts';
import { CALIENTES } from './calientes.ts';
import { NORMALES } from './normales.ts';
import { RAPIDAS } from './rapidas.ts';
import { TEMPORADAS } from './temporadas.ts';
import { TURNOS } from './turnos.ts';

/** Cada carta tiene su propio dibujo. */
export const DIBUJOS: Record<number, Dibujo> = { ...NORMALES, ...RAPIDAS, ...TURNOS, ...CALIENTES, ...TEMPORADAS };
