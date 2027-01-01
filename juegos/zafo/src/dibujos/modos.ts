import type { Papel } from '../tipos.ts';
import type { Dibujo } from './trazo.ts';

/** El dibujo de las preguntas y los retos que escribe el grupo: llevan los colores de su carta. */
export const DIBUJO_PROPIA: Record<'pregunta' | 'reto', Dibujo> = {
  pregunta: ['h M16 14 H96 V78 H62 L44 97 V78 H16 Z', 'c M6 5 H86 V69 H52 L32 90 V69 H6 Z', 'n M31 30 A15 14 0 1 1 52 42 C49 44 49 46 49 49 H40 C40 42 42 39 46 36 A6 6 0 1 0 40 30 Z M40 53 H49 V61 H40 Z'],
  reto: ['h M50 2 L62 20 L82 12 L82 34 L98 46 L84 60 L90 80 L68 80 L56 98 L42 82 L20 88 L22 66 L4 54 L18 40 L12 20 L34 22 Z', 'c M56 14 L26 56 H46 L40 88 L74 42 H53 Z'],
};

/** Los papeles de El lobo. */
export const DIBUJO_PAPEL: Record<Papel, Dibujo> = {
  lobo: ['h o66 30 30', 'c p18 8 38 32 62 32 82 8 88 52 68 76 58 94 42 94 32 76 12 52', 'h p24 22 34 34 24 42;p76 22 66 34 76 42', 'n p30 50 44 56 40 62 31 58;p70 50 56 56 60 62 69 58', 'n p42 80 58 80 50 89', 'n4 l50 66 50 80'],
  vidente: ['h r22 78 56 16 5', 'c o50 44 38', 'h M12 44 A38 38 0 0 0 88 44 Q70 34 50 46 T12 44 Z', 'n M24 42 Q50 16 76 42 Q50 66 24 42 Z', 'c o50 41 9', 'n o50 41 4', 'n r18 84 64 12 5', 'c s88 10 10 4 .3;s10 14 7 4 .3'],
  bruja: ['c M8 44 H92 C92 78 74 94 50 94 C26 94 8 78 8 44 Z', 'h r2 36 96 12 6', 'n l26 92 20 100;l74 92 80 100', 'n6 l26 92 20 99;l74 92 80 99', 'h o34 22 9;o56 12 7;o66 26 5', 'n s50 68 15 5 .42'],
  pueblo: ['h r66 14 12 26 2', 'n p50 6 100 48 0 48', 'c r14 48 72 46 2', 'n M40 94 V74 a10 10 0 0 1 20 0 V94 Z', 'h r22 58 12 14 2;r66 58 12 14 2'],
};

/** Las figuras de los cuatro colores de Última carta: corazón, luna, hoja y sol. */
export const FIGURAS: Dibujo[] = [
  ['c a50 53 45'],
  ['c M66 6 A46 46 0 1 0 94 68 A38 38 0 1 1 66 6 Z'],
  ['c M50 3 C88 24 92 66 50 97 C8 66 12 24 50 3 Z', 'f4 M50 26 V97 M50 54 L68 40 M50 70 L32 56'],
  ['c s50 50 49 12 0.74'],
];
/** Lo que hacen las cartas especiales: 0 pasa las manos, 10 salta, 11 voltea, 12 toma dos, 15 tira todo un color y 16 salta a todos. */
export const ACCIONES: Record<number, Dibujo> = {
  0: ['c10 M24 26 A34 34 0 0 1 80 34 M76 74 A34 34 0 0 1 20 66', 'c p66 36 96 30 88 58;p34 64 4 70 12 42', 'h o50 50 13'],
  10: ['c o50 78 14', 'h o14 78 8;o86 78 8', 'c9 M14 58 C18 16 74 10 84 42', 'c p68 40 99 34 88 63'],
  11: ['c p8 20 58 20 58 4 94 32 58 60 58 44 8 44', 'h p92 62 42 62 42 48 6 74 42 98 42 86 92 86'],
  12: ['h r12 14 46 68 7@-12', 'c r40 16 46 68 7@8'],
  15: ['h r8 30 34 50 6@-24;r58 30 34 50 6@24', 'c r31 14 38 56 7', 'n p50 98 28 74 42 74 42 50 58 50 58 74 72 74'],
  16: ['h o18 80 8;o50 80 8;o82 80 8', 'c8 M8 62 C8 22 34 22 34 54 C34 22 66 22 66 54 C66 24 84 20 89 40', 'c p76 36 100 32 92 56'],
};
