import { en, type Dibujo } from './trazo.ts';

const vueltas = (n: number, ...que: Dibujo) => Array.from({ length: n }, (_, i) => en(50, 50, 1, (360 / n) * i, ...que));

/** Los palos de la baraja española: oros, copas, espadas y bastos. */
export const ESPANOLES: Dibujo[] = [
  ['c o50 50 46', 'h4.5 o50 50 37', ...vueltas(8, 'h g0 -20 5.5'), 'n o50 50 11', 'c o50 50 5'],
  ['c M16 8 H84 C87 42 73 58 58 62 V78 C70 79 77 84 78 93 H22 C23 84 30 79 42 78 V62 C27 58 13 42 16 8 Z', 'h M17 20 H83 L82 31 H18 Z M42 62 H58 V69 H42 Z', 'f5 M29 41 C31 47 34 51 38 54'],
  ['c p50 1 61 13 57.5 65 42.5 65 39 13', 'h p50 10 53.5 17 52 63 48 63 46.5 17', 'n M22 62 Q28 70 36 65 H64 Q72 70 78 62 Q80 77 66 76 H34 Q20 77 22 62 Z', 'h r44.5 75 11 13 2', 'n o50 92 7.5'],
  ['c M39 97 C38 74 22 48 29 20 C33 0 67 0 71 20 C78 48 62 74 61 97 Z', 'h M27 34 C14 32 10 24 12 14 C22 14 30 22 30 30 Z M73 50 C86 48 91 40 89 30 C78 31 70 40 70 46 Z', 'n o50 13 14 6;o41 41 4 6@20;o58 62 4 6@-15', 'c o50 13 7 2.6'],
];
/** Los palos de la baraja inglesa: picas, corazones, tréboles y diamantes. */
export const INGLESES: Dibujo[] = [
  ['c M50 3 C58 22 92 38 92 60 A20 20 0 0 1 56 70 C57 82 61 90 68 95 H32 C39 90 43 82 44 70 A20 20 0 0 1 8 60 C8 38 42 22 50 3 Z'],
  ['c a50 53 45'],
  ['c o50 25 21;o27 57 21;o73 57 21', 'c p38 36 62 36 62 62 38 62', 'c M46 52 H54 C54 74 60 88 68 95 H32 C40 88 46 74 46 52 Z'],
  ['c M50 2 C60 22 72 36 87 50 C72 64 60 78 50 98 C40 78 28 64 13 50 C28 36 40 22 50 2 Z'],
];

const ojos = 'n o43.5 45 2.6;o56.5 45 2.6';
const cara = (y = 45) => `f o50 ${y} 16 17`;
/** Los personajes de las dos barajas: la sota (y la J), la reina, el caballo y el rey. */
export const SOTA: Dibujo = ['c M12 100 C12 76 32 69 50 69 C68 69 88 76 88 100 Z', 'h p36 67 64 67 50 86', 'n M29 36 H71 V62 Q66 68 61 62 H39 Q34 68 29 62 Z', cara(), 'c M22 32 C18 10 66 2 79 24 C70 34 40 37 22 32 Z', 'h M72 20 C78 8 88 6 97 1 C96 14 90 24 76 26 Z', ojos, 'n3 M45 54 Q50 58 55 54'];
export const REINA: Dibujo = ['n M25 40 C25 18 75 18 75 40 C76 58 86 62 80 80 H20 C14 62 24 58 25 40 Z', 'c M12 100 C14 80 34 72 50 72 C66 72 86 80 88 100 Z', 'h5 M34 77 Q50 91 66 77', cara(), 'h p26 28 20 6 34 16 41 3 50 15 59 3 66 16 80 6 74 28', 'c o50 22 3.6', ojos, 'n3 M45 54 Q50 59 55 54'];
export const REY: Dibujo = ['c M10 100 C10 78 30 70 50 70 C70 70 90 78 90 100 Z', 'h r44 70 12 30 0', 'n M27 36 H73 V56 C73 76 60 88 50 90 C40 88 27 76 27 56 Z', cara(43), 'n M35 53 Q43 47 50 52 Q57 47 65 53 Q62 62 50 60 Q38 62 35 53 Z', 'h p23 31 17 4 34 15 50 0 66 15 83 4 77 31', 'c o50 22 4.5;o31 23 3;o69 23 3', 'n o43.5 42 2.6;o56.5 42 2.6'];
export const CABALLO: Dibujo = ['c M30 98 C30 78 37 66 34 56 L19 62 C9 60 6 50 12 43 L33 23 L36 3 L50 15 C78 21 88 54 86 98 Z', 'h M36 3 L50 15 C78 21 88 54 86 98 H74 C76 62 68 38 44 26 Z', 'n o37 33 3.6;o16 51 2.4', 'n4 M30 27 L36 55 M35 46 L62 66'];
/** Quién sale en cada figura: sota, caballo y rey; J, Q y K. */
export const FIGURAS_ESPANOLAS: Dibujo[] = [SOTA, CABALLO, REY];
export const FIGURAS_INGLESAS: Dibujo[] = [SOTA, REINA, REY];

/** Una ficha de casino. */
export const FICHA: Dibujo = ['h o50 50 48', ...vueltas(6, 'c r-8 -48 16 15 2'), 'c o50 50 31', 'h o50 50 26'];
/** El frijolito con el que se marca en la Lotería. */
export const FRIJOL: Dibujo = ['n M22 30 C36 4 78 6 88 36 C96 62 78 92 52 90 C34 88 30 76 40 66 C48 58 44 50 32 52 C18 54 14 42 22 30 Z', 'c6 M52 22 Q70 20 77 36'];
/** La bandera de la meta. */
export const META: Dibujo = ['n r14 4 7 94 3', 'c r21 8 66 46 3', 'n r21 8 16.5 15.3 0;r54 8 16.5 15.3 0;r37.5 23.3 16.5 15.3 0;r70.5 23.3 16.5 15.3 0;r21 38.6 16.5 15.4 0;r54 38.6 16.5 15.4 0'];
