// Piezas que se repiten en muchas cartas. Todas tienen su centro en 0, 0 y miden unos 100 de alto a escala 1.
import { en, type Dibujo } from './trazo.ts';

const BOCAS = {
  sonrisa: ['n5 M-15 10 Q0 27 15 10'], risa: ['n M-21 6 H21 Q19 31 0 31 Q-19 31 -21 6 Z', 'h M-11 26 Q0 18 11 26 Q6 31 0 31 Q-6 31 -11 26 Z'],
  triste: ['n5 M-14 23 Q0 8 14 23'], seria: ['n5 l-13 17 13 17'], oh: ['n o0 18 8 10'], chueca: ['n5 M-13 20 Q2 19 14 10'],
  beso: ['n4.5 M-4 7 Q10 9 0 15 Q10 20 -4 24'], lengua: ['n M-21 6 H21 Q19 28 0 28 Q-19 28 -21 6 Z', 'h M-6 18 H12 V32 a9 9 0 0 1 -18 0 Z'],
  dientes: ['n r-22 7 44 19 7', 'c r-17 12 34 9 3', 'n2.5 l-6 11 -6 22;l6 11 6 22'], ola: ['n4.5 M-18 18 q6 -9 12 0 t12 0 t12 0'], nada: [],
} satisfies Record<string, Dibujo>;
const OJOS = {
  puntos: ['n o-14 -8 5;o14 -8 5'], cerrados: ['n4.5 M-23 -9 Q-14 0 -6 -9 M6 -9 Q14 0 23 -9'], felices: ['n4.5 M-23 -4 Q-14 -16 -6 -4 M6 -4 Q14 -16 23 -4'],
  grandes: ['n o-15 -8 10;o15 -8 10', 'c o-12 -11 3.5;o18 -11 3.5'], corazones: ['h a-16 -8 13;a16 -8 13'], guino: ['n o-14 -8 5', 'n4.5 M6 -7 Q14 -16 23 -7'],
  lado: ['n o-13 -8 8 9;o15 -8 8 9', 'c o-9 -8 4;o19 -8 4'], enojo: ['n o-14 -5 5;o14 -5 5', 'n5 l-25 -20 -7 -12;l25 -20 7 -12'], equis: ['n5 l-21 -15 -8 -2;l-8 -15 -21 -2;l8 -15 21 -2;l21 -15 8 -2'],
  lentes: ['n r-32 -18 28 19 7;r4 -18 28 19 7;r-6 -14 12 5'], pena: ['n o-14 -5 5;o14 -5 5', 'n4 l-23 -13 -9 -18;l23 -13 9 -18'], nada: [],
} satisfies Record<string, Dibujo>;

/** Una cara redonda de 80 de ancho. */
export const cara = (boca: keyof typeof BOCAS = 'sonrisa', ojos: keyof typeof OJOS = 'puntos'): Dibujo => ['h o5 5 40', 'c o0 0 40', ...OJOS[ojos], ...BOCAS[boca]];
/** Cabeza y hombros. */
export const persona = (tono: 'c' | 'h' | 'n' = 'c'): Dibujo => [`${tono} o0 -24 19;M-36 44 a36 38 0 0 1 72 0 Z`];
/** Un celular de 50 × 96; la pantalla va de -20 a 20 y de -36 a 30. */
export const cel = (...pantalla: Dibujo): Dibujo => ['h r-19 -42 50 94 9', 'n r-25 -48 50 96 9', 'c r-20 -38 40 70 3', 'c o0 40 4', ...pantalla];
/** Un globo de diálogo de 88 × 60; adentro cabe de -36 a 36 y de -32 a 14. */
export const globo = (...n: Dibujo): Dibujo => ['h M-38 -34 H50 V28 H8 L-14 50 V28 H-38 Z', 'c M-36 -40 H36 a8 8 0 0 1 8 8 V14 a8 8 0 0 1 -8 8 H2 L-20 44 V22 H-36 a8 8 0 0 1 -8 -8 V-32 a8 8 0 0 1 8 -8 Z', ...n];
/** Una hoja de 64 × 88. */
export const hoja = (...n: Dibujo): Dibujo => ['h r-26 -38 64 88 4', 'c r-32 -44 64 88 4', ...n];
/** La palma abierta. */
export const palma = (tono: 'c' | 'h' | 'n' = 'c'): Dibujo => [en(-49, -51, 1, 0, `${tono} M30 52 V24 a6 6 0 0 1 12 0 V46 H44 V14 a6 6 0 0 1 12 0 V46 H58 V20 a6 6 0 0 1 12 0 V48 H72 V32 a6 6 0 0 1 12 0 V66 C84 84 73 95 57 95 C43 95 37 88 29 77 L15 60 a6.5 6.5 0 0 1 10 -8 L30 57 Z`)];
/** El puño de frente; con `dedos` levanta el índice, o índice y medio. */
export const puno = (dedos = 0): Dibujo => [
  ...(dedos ? [`c r-24 -48 14 52 7${dedos === 1 ? '' : '@-12'}`] : []), ...(dedos > 1 ? ['c r-6 -48 14 52 7@12'] : []),
  'c r-28 -12 56 48 15', 'n3 l-10 -8 -10 6;l3 -8 3 6;l16 -7 16 6', 'c r-32 6 42 15 7.5', 'n3 M-26 22 H4 a8 8 0 0 0 7 -9'];
/** El pulgar arriba. */
export const pulgar: Dibujo = ['h r-44 -6 20 48 4', 'c M-22 -4 L-6 -18 L-2 -42 a9 9 0 0 1 17 3 L12 -14 H34 a9 9 0 0 1 4 16 a9 9 0 0 1 0 14 a9 9 0 0 1 -3 13 a8 8 0 0 1 -6 13 H-6 L-22 36 Z', 'n3 l20 2 38 2;l20 16 38 16;l18 29 34 29'];
/** Unos labios de 90 de ancho. */
export const labios: Dibujo = [en(-47, -49, 1, 0,
  'h M10 56 C24 38 38 30 46 34 Q54 40 62 34 C70 30 84 38 98 56 C82 82 68 88 54 88 C40 88 26 82 10 56 Z', 'c M3 46 C17 28 31 20 40 24 Q48 30 56 24 C64 20 78 28 92 46 C76 72 62 78 48 78 C34 78 20 72 3 46 Z', 'n M14 46 Q30 41 40 44 Q48 48 56 44 Q66 41 82 46 Q64 55 48 55 Q32 55 14 46 Z')];
/** Una nota musical, y la doble. */
export const nota = (tono: 'c' | 'h' | 'n' = 'c'): Dibujo => [`${tono} o-10 30 15 11@-20;M-1 26 V-42 H7 C10 -26 30 -26 26 -2 C22 -14 14 -16 7 -16 V28 Z`];
export const notas = (tono: 'c' | 'h' | 'n' = 'c'): Dibujo => [`${tono} o-24 32 14 10@-20;o20 24 14 10@-20;M-18 -30 L34 -42 V24 H26 V-20 L-10 -12 V32 H-18 Z`];
/** Un muñeco de líneas gruesas: cabeza (x, y) y sus partes, cada una como "x y x y …". */
export const muneco = (x: number, y: number, partes: string[], tono: 'c' | 'h' | 'n' = 'c', ancho = 10): Dibujo => [`${tono} o${x} ${y} ${ancho}`, `${tono}${ancho} ${partes.map(p => (/^M/.test(p) ? p : `l${p}`)).join(';')}`];
/** Reloj de manecillas, con la hora en grados. */
export const reloj = (hora = 300, minuto = 60): Dibujo => ['h o5 5 42', 'c o0 0 42', 'n o0 0 5', en(0, 0, 1, hora, 'n7 l0 0 0 -17'), en(0, 0, 1, minuto, 'n5 l0 0 0 -28')];
/** El signo de prohibido, para poner encima. */
export const prohibido: Dibujo = ['n8 o0 0 42;l-29 -29 29 29'];
export const flor = (petalos: 'c' | 'h' = 'c', centro: 'n' | 'h' | 'c' = 'n'): Dibujo => [`${petalos} o0 -24 15;o23 -7 15;o14 19 15;o-14 19 15;o-23 -7 15`, `${centro} o0 0 12`];
export const flama: Dibujo = ['h M2 -47 C10 -27 35 -15 35 11 A35 35 0 0 1 -35 11 C-35 -4 -23 -11 -21 -27 C-11 -21 -6 -13 -6 -4 C2 -15 6 -31 2 -47 Z', 'c M1 -4 C8 7 19 12 19 25 A19 18 0 0 1 -19 25 C-19 14 -5 10 1 -4 Z'];
export const luna = (tono: 'c' | 'h' = 'c'): Dibujo => [`${tono} M10 -44 A44 44 0 1 0 42 22 A36 36 0 0 1 10 -44 Z`];
/** Signo de interrogación. */
export const duda = (tono: 'c' | 'h' | 'n' = 'n'): Dibujo => [`${tono} M-22 -18 A22 21 0 1 1 9 0 C4 3 5 6 5 11 H-8 C-8 0 -5 -5 1 -9 A9 9 0 1 0 -8 -18 Z M-8 18 H5 V31 H-8 Z`];
