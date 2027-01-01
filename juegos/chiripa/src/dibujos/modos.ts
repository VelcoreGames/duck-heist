import { type Dibujo } from './trazo.ts';

/** Las figuras de los cuatro colores de Última carta: corazón, luna, hoja y sol. */
export const FIGURAS: Dibujo[] = [
  ['c a50 53 45'],
  ['c M66 6 A46 46 0 1 0 94 68 A38 38 0 1 1 66 6 Z'],
  ['c M50 3 C88 24 92 66 50 97 C8 66 12 24 50 3 Z', 'f4 M50 26 V97 M50 54 L68 40 M50 70 L32 56'],
  ['c s50 50 49 12 0.74'],
];
/** Lo que hacen las cartas especiales: 10 salta, 11 voltea y 12 toma dos. */
export const ACCIONES: Record<number, Dibujo> = {
  10: ['c o50 78 14', 'h o14 78 8;o86 78 8', 'c9 M14 58 C18 16 74 10 84 42', 'c p68 40 99 34 88 63'],
  11: ['c p8 20 58 20 58 4 94 32 58 60 58 44 8 44', 'h p92 62 42 62 42 48 6 74 42 98 42 86 92 86'],
  12: ['h r12 14 46 68 7@-12', 'c r40 16 46 68 7@8'],
  15: ['h r4 42 34 50 6@-24;r62 42 34 50 6@24', 'c r31 40 38 54 6', 'c p50 2 72 24 58 24 58 34 42 34 42 24 28 24'],
  16: ['h o12 82 9;o50 82 9;o88 82 9', 'c8 M8 58C12 34 28 34 32 54M32 54C38 28 56 28 60 50', 'c p48 46 84 40 72 72'],
};
