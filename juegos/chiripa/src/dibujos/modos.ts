import { FICHA, INGLESES } from './baraja.ts';
import { en, type Dibujo } from './trazo.ts';

/** Dibujos de las cartas que también sirven de icono. */
export const DIBUJO_CARTA: Record<'ultima' | 'conquian' | 'poker' | 'veintiuna' | 'memorama', Dibujo> = {
  ultima: ['h r10 16 46 68 8@-14', 'c r38 12 50 76 9@8', 'n s64 50 19 12 0.7', 'c o64 50 8', 'n o47 26 4;o79 74 4'],
  conquian: [en(24, 56, .84, -20, 'h r-22 -42 48 80 6', 'c r-26 -46 48 80 6'), en(76, 56, .84, 20, 'h r-22 -42 48 80 6', 'c r-26 -46 48 80 6'), 'h r28 8 50 84 6', 'c r24 4 50 84 6', 'n3 r29 9 40 74 3', en(31, 27, .36, 0, 'h o50 50 46', 'n6 o50 50 32', 'c o50 50 12')],
  poker: [...FICHA, en(50, 50, 0.36, 0, en(-50, -50, 1, 0, ...INGLESES[0]))],
  veintiuna: ['h r4 14 48 70 8@-12', 'c r30 8 62 84 10@6', 'n9 M42 38 C41 21 63 21 62 37 C61 50 42 58 39 74 L60 76 M71 32 L80 25 L75 77'],
  memorama: ['h r8 6 42 44 7;r58 6 42 44 7;r8 58 42 44 7;r58 58 42 44 7', 'c r4 2 42 44 7;r54 54 42 44 7', 'n r54 2 42 44 7;r4 54 42 44 7', 'h a25 24 13;a75 76 13', 'c4 o75 24 9;o25 76 9'],
};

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
};
