import lista from './cartas.json';
import type { DatosCarta, Familia } from './tipos';

export const CARTAS: Record<number, DatosCarta> = Object.fromEntries((lista as DatosCarta[]).map(c => [c.num, c]));
export const FAMILIAS: Record<Familia, string> = {
  favor: 'Favor', mando: 'Yo mando', juntos: 'Juntos', carino: 'Cariño', reto: 'Reto', verde: 'Respuesta',
};

/** Cada dibujo son cuatro siluetas, de atrás hacia adelante: tono oscuro, negro, claro y negro. */
type Dibujo = [string, string, string, string];

// Dibujo de la familia, para las cartas que todavía no tienen el suyo.
const POR_FAMILIA: Record<Familia, Dibujo> = {
  favor: ['M12 42 H88 V88 a5 5 0 0 1 -5 5 H17 a5 5 0 0 1 -5 -5 Z', '', 'M6 26 H94 V46 H6 Z M42 46 H58 V93 H42 Z M50 26 C38 26 20 24 20 13 C20 3 34 2 41 9 C46 14 49 20 50 26 Z M50 26 C62 26 80 24 80 13 C80 3 66 2 59 9 C54 14 51 20 50 26 Z', 'M42 26 H58 V46 H42 Z'],
  mando: ['M14 76 H86 V90 a4 4 0 0 1 -4 4 H18 a4 4 0 0 1 -4 -4 Z', '', 'M6 26 L28 46 L50 10 L72 46 L94 26 L86 76 H14 Z', 'M50 48 L59 60 L50 72 L41 60 Z M50 2 a6 6 0 1 0 .1 0 Z M6 18 a6 6 0 1 0 .1 0 Z M94 18 a6 6 0 1 0 .1 0 Z'],
  juntos: ['M66 18 a16 16 0 1 0 .1 0 Z M38 88 a28 34 0 0 1 56 0 Z', '', 'M36 24 a17 17 0 1 0 .1 0 Z M5 94 a31 34 0 0 1 62 0 Z', 'M30 37 a3.5 3.5 0 1 0 .1 0 Z M42 37 a3.5 3.5 0 1 0 .1 0 Z M27 46 h18 a9 7 0 0 1 -18 0 Z'],
  carino: ['M56 94 C26 72 14 57 14 42 A21 21 0 0 1 56 35 A21 21 0 0 1 98 42 C98 57 86 72 56 94 Z', '', 'M46 84 C16 62 4 47 4 32 A21 21 0 0 1 46 25 A21 21 0 0 1 88 32 C88 47 76 62 46 84 Z', ''],
  reto: ['M50 2 L62 20 L82 12 L82 34 L98 46 L84 60 L90 80 L68 80 L56 98 L42 82 L20 88 L22 66 L4 54 L18 40 L12 20 L34 22 Z', '', 'M56 14 L26 56 H46 L40 88 L74 42 H53 Z', ''],
  verde: ['M50 4 L90 18 V48 C90 72 74 88 50 97 C26 88 10 72 10 48 V18 Z', '', 'M50 14 L81 25 V48 C81 67 69 79 50 87 C31 79 19 67 19 48 V25 Z', 'M33 48 L42 39 L48 46 L62 31 L71 40 L48 65 Z'],
};

const PROPIOS: Record<number, Dibujo> = {
  1: ['M14 60 A36 38 0 0 1 86 60 Z', 'M14 60 Q18 42 29 48 Q34 32 46 41 Q55 28 64 41 Q75 34 76 48 Q87 46 86 60 Z', 'M8 76 A42 36 0 0 1 92 76 Q92 82 86 82 L14 82 Q8 82 8 76 Z', 'M30 66 a3 3 0 1 0 .1 0 Z M50 58 a3 3 0 1 0 .1 0 Z M68 68 a3 3 0 1 0 .1 0 Z'],
  28: ['M50 6 a44 44 0 1 0 .1 0 Z', '', 'M58 16 A34 34 0 1 0 84 62 A28 28 0 0 1 58 16 Z', 'M64 26 h16 v4 l-10 11 h10 v5 h-17 v-4 l10 -11 h-9 Z'],
  29: ['M20 26 a42 42 0 0 1 60 0 l-6 6 a34 34 0 0 0 -48 0 Z', '', 'M40 26 h20 a8 8 0 0 1 8 8 v54 a8 8 0 0 1 -8 8 h-20 a8 8 0 0 1 -8 -8 v-54 a8 8 0 0 1 8 -8 Z', 'M50 34 a8 8 0 1 0 .1 0 Z M41 58 h6 v6 h-6 Z M53 58 h6 v6 h-6 Z M41 70 h6 v6 h-6 Z M53 70 h6 v6 h-6 Z M41 82 h18 v5 h-18 Z'],
  30: ['M50 8 a42 42 0 1 0 .1 0 Z', '', 'M42 68 a11 9 0 1 1 -5 -7 V28 L74 20 V60 a11 9 0 1 1 -5 -7 V34 L42 40 Z', ''],
  55: ['M14 76 a12 12 0 0 1 12 -12 a16 16 0 0 1 30 -2 a13 13 0 0 1 16 14 Z', '', 'M50 6 C54 6 57 12 57 19 L57 36 L92 57 L92 66 L57 56 L57 76 L68 85 L68 92 L50 87 L32 92 L32 85 L43 76 L43 56 L8 66 L8 57 L43 36 L43 19 C43 12 46 6 50 6 Z', 'M46 18 h8 v6 h-8 Z'],
  73: ['M50 6 C57 24 80 34 80 60 A30 28 0 0 1 20 60 C20 46 31 40 35 27 C42 33 45 38 45 44 C52 36 53 22 50 6 Z', '', 'M50 44 C55 54 66 58 66 70 A16 15 0 0 1 34 70 C34 61 46 56 50 44 Z', 'M14 84 L82 90 L81 97 L13 91 Z M18 97 L19 90 L86 84 L87 91 Z'],
  81: ['M62 88 C34 68 26 54 26 40 A18 18 0 0 1 62 34 A18 18 0 0 1 98 40 C98 54 90 68 62 88 Z', '', 'M40 76 C12 56 4 42 4 28 A18 18 0 0 1 40 22 A18 18 0 0 1 76 28 C76 42 68 56 40 76 Z', 'M27 32 a4 4 0 1 0 .1 0 Z M51 32 a4 4 0 1 0 .1 0 Z M28 48 h24 a12 11 0 0 1 -24 0 Z'],
  89: ['M24 10 h52 v50 h-52 Z', '', 'M8 38 L50 68 L92 38 V88 H8 Z', 'M50 52 C38 43 34 37 34 31 A8 8 0 0 1 50 28 A8 8 0 0 1 66 31 C66 37 62 43 50 52 Z'],
  106: ['M24 44 h7 a19 19 0 0 0 38 0 h7 a26 26 0 0 1 -22 26 v14 h14 v8 h-36 v-8 h14 v-14 a26 26 0 0 1 -22 -26 Z', '', 'M50 6 a15 15 0 0 1 15 15 v23 a15 15 0 0 1 -30 0 v-23 a15 15 0 0 1 15 -15 Z', 'M41 20 h18 v4 h-18 Z M41 29 h18 v4 h-18 Z M41 38 h18 v4 h-18 Z'],
  133: ['M46 6 h8 v16 h-8 Z M6 44 h12 v22 h-12 Z M82 44 h12 v22 h-12 Z', '', 'M26 20 h48 a10 10 0 0 1 10 10 v46 a10 10 0 0 1 -10 10 h-48 a10 10 0 0 1 -10 -10 v-46 a10 10 0 0 1 10 -10 Z', 'M35 34 a8 8 0 1 0 .1 0 Z M65 34 a8 8 0 1 0 .1 0 Z M30 62 h40 v12 h-40 Z'],
  139: ['M36 8 H68 L94 34 V68 L68 94 H36 L10 68 V34 Z', '', 'M33 6 H65 L90 31 V65 L65 90 H33 L8 65 V31 Z', 'M30 38 L39 29 L49 39 L59 29 L68 38 L58 48 L68 58 L59 67 L49 57 L39 67 L30 58 L40 48 Z'],
  140: ['M50 6 a44 44 0 1 0 .1 0 Z', '', 'M22 54 A29 29 0 1 1 72 72 L63 62 A16 16 0 1 0 36 54 L47 54 L29 78 L11 54 Z', ''],
  141: ['M50 8 a42 42 0 1 0 .1 0 Z', 'M4 38 Q28 28 50 40 Q72 28 96 38 Q96 70 72 70 Q58 70 50 56 Q42 70 28 70 Q4 70 4 38 Z', 'M29 42 a10 8 0 1 0 .1 0 Z M71 42 a10 8 0 1 0 .1 0 Z', 'M32 47 a4 4 0 1 0 .1 0 Z M74 47 a4 4 0 1 0 .1 0 Z'],
};

export const dibujo = (num: number): Dibujo => PROPIOS[num] ?? POR_FAMILIA[CARTAS[num].familia];
export const CORAZON = 'M50 84 C20 62 8 46 8 31 A21 21 0 0 1 50 24 A21 21 0 0 1 92 31 C92 46 80 62 50 84 Z';
