import { formas } from './trazo.ts';

// Las caras de la gente y las reacciones. Van en un cuadro de 100 × 100 y cada capa trae su color:
//   "ff9a3c+5 …" relleno con orilla oscura de 5 · "ff9a3c …" relleno solo · "ff9a3c/4 …" línea de 4. "n" es el tono oscuro. Las formas son las de trazo.ts.
export interface Pinta { relleno: string | null; linea: string | null; grosor: number; d: string; }
const OSCURO = '#1b1320';

function pinta(capa: string): Pinta {
  const [, color, como, grosor, resto] = /^([0-9a-f]{6}|n)(?:([+/])([\d.]+))?\s+([\s\S]+)$/.exec(capa) ?? [];
  if (!color) throw new Error(`capa mal escrita: ${capa}`);
  const c = color === 'n' ? OSCURO : `#${color}`;
  return { relleno: como === '/' ? null : c, linea: como === '/' ? c : como ? OSCURO : null, grosor: Number(grosor || 0), d: formas(resto) };
}
const dibujo = (...capas: string[]) => capas.map(pinta);

/** El orden es el número que guarda la base: no se mueven, las nuevas van al final. */
export const CARAS: { t: string; d: Pinta[] }[] = [
  { t: 'Gato', d: dibujo('ff9a3c+5 M21 17 L40 30 Q50 27 60 30 L79 17 L81 53 A31 29 0 0 1 19 53 Z', 'd9640f M44 29 Q50 27 56 29 L50 41 Z M20 49 L31 52 L20 56 Z M80 49 L69 52 L80 56 Z', 'fff0e0 o50 67 15 11', 'n o37 51 5 6.5;o63 51 5 6.5', 'ff5c7a p44 61 56 61 50 67', 'n/3.5 M50 67 V70 Q45 76 40 72 M50 70 Q55 76 60 72') },
  { t: 'Perro', d: dibujo('c98a4b+5 o50 53 29 29', '7a4a22+5 M30 27 Q9 24 9 58 Q17 70 27 54 Z M70 27 Q91 24 91 58 Q83 70 73 54 Z', 'fff2df o50 67 16 13', 'n o39 47 5 6;o61 47 5 6;o50 61 7 5', 'ff5c7a+3 M45 71 H55 V77 A5 5 0 0 1 45 77 Z', 'n/3.5 M50 65 V71 M40 69 Q45 73 50 71 Q55 73 60 69') },
  { t: 'Ajolote', d: dibujo('e0487c/7 M22 42 L8 30 M18 54 H4 M22 66 L9 76 M78 42 L92 30 M82 54 H96 M78 66 L91 76', 'ffb3cf+5 o50 54 33 28', 'n o33 50 4.5;o67 50 4.5', 'ff7aa8 o27 61 6 4;o73 61 6 4', 'n/4 M38 62 Q50 73 62 62') },
  { t: 'Nopal', d: dibujo('3fae5a+5 o25 39 12 16@-32;o75 39 12 16@32', '3fae5a+5 o50 58 26 31', 'ff5c9a+3 o42 25 7;o58 25 7;o50 20 7', 'ffe04d o50 26 4', 'eafff3/3.5 M34 74 L31 78 M66 74 L69 78 M50 80 V85 M22 32 L19 28 M78 32 L81 28', 'n o40 54 5 6;o60 54 5 6', 'n/4 M40 66 Q50 75 60 66') },
  { t: 'Taco', d: dibujo('5fc24a+5 o26 44 10;o41 32 11;o59 32 11;o74 44 10', 'd9483b+4 o50 30 9', 'ffcf5c+5 M9 70 A41 39 0 0 1 91 70 Q91 79 82 79 H18 Q9 79 9 70 Z', 'e8a52e o24 63 3;o76 63 3;o50 45 3;o33 50 2.5;o67 50 2.5', 'n o39 61 4.5 5.5;o61 61 4.5 5.5', 'n/4 M43 69 Q50 75 57 69') },
  { t: 'Aguacate', d: dibujo('2f7a3f+5 M50 9 C67 9 69 33 79 50 A31 31 0 1 1 21 50 C31 33 33 9 50 9 Z', 'd8ec8a M50 19 C60 19 62 38 71 53 A23 23 0 1 1 29 53 C38 38 40 19 50 19 Z', '8a5226+4 o50 69 13', 'c98a4b o46 65 3.5', 'n o42 41 4 5;o58 41 4 5', 'n/3.5 M45 49 Q50 54 55 49') },
  { t: 'Calavera', d: dibujo('ffffff+5 M50 11 C76 11 88 31 83 52 C81 62 73 64 71 70 V85 H29 V70 C27 64 19 62 17 52 C12 31 24 11 50 11 Z', 'ff5c9a s50 26 10 7 0.55', 'ffc42e o50 26 4', '36cc80 o35 48 12;o65 48 12', 'n o35 48 7.5;o65 48 7.5', 'n p50 57 45 66 55 66', 'n/3.5 M40 73 V85 M50 73 V85 M60 73 V85 M31 73 H69') },
  { t: 'Robot', d: dibujo('n/5 M50 30 V17', 'd4264a+4 o50 14 6', '7d8db0+5 r10 44 14 22 5;r76 44 14 22 5', 'c6d3ea+5 r18 29 64 53 14', 'n r26 39 48 20 10', '7fe3ff o40 49 5.5;o60 49 5.5', 'n/3.5 M36 71 H64 M43 67 V75 M50 67 V75 M57 67 V75') },
  { t: 'Luchador', d: dibujo('d4264a+5 M50 10 C75 10 83 32 81 53 C79 75 66 90 50 90 C34 90 21 75 19 53 C17 32 25 10 50 10 Z', 'ffc42e s50 25 11 5 0.45', 'ffc42e M22 48 Q32 34 46 47 Q36 60 22 48 Z M78 48 Q68 34 54 47 Q64 60 78 48 Z', 'ffffff o35 47.500 7 5.5;o65 47.500 7 5.5', 'n o36 47.500 4;o64 47.500 4', 'ffc42e o50 72 16 10', 'e8b98a o50 72 11 6.5', 'n/3.5 M43 71 Q50 76 57 71') },
  { t: 'Pollito', d: dibujo('ff8432/5 M50 24 V11 M44 25 L36 15 M56 25 L64 15', 'ffe04d+5 o50 55 32 31', 'ffb020+4 p39 57 61 57 50 70', 'n o36 49 5 6;o64 49 5 6', 'ff9a6b o28 60 6 4;o72 60 6 4') },
  { t: 'Rana', d: dibujo('6ccf4e+5 o31 31 14;o69 31 14', '6ccf4e+5 o50 59 35 26', '6ccf4e r20 34 60 20 6', 'ffffff o31 31 9;o69 31 9', 'n o32 32 5;o68 32 5;o45 52 2;o55 52 2', 'n/4.5 M26 60 Q50 80 74 60', 'ff8fa3 o25 68 5 3.5;o75 68 5 3.5') },
  { t: 'Fantasma', d: dibujo('ffffff+5 M18 88 V48 A32 36 0 0 1 82 48 V88 L71 79 L60 88 L50 79 L40 88 L29 79 Z', 'n o39 46 5.5 8;o61 46 5.5 8;o50 63 6 7', 'ffb3cf o27 58 5.5 4;o73 58 5.5 4') },
  { t: 'Marciano', d: dibujo('8be36b+5 M50 8 C80 8 91 32 84 51 C78 71 61 91 50 91 C39 91 22 71 16 51 C9 32 20 8 50 8 Z', 'n o34 50 10 15@-30;o66 50 10 15@30', 'ffffff o31 44 3.5;o69 44 3.5', 'n/3.5 M44 75 Q50 79 56 75') },
  { t: 'Mono', d: dibujo('8a5226+5 o16 49 11;o84 49 11', 'e8b98a o16 49 5.5;o84 49 5.5', '8a5226+5 o50 50 31 33', 'e8b98a o40 45 12 13;o60 45 12 13;o50 66 21 15', 'n o41 46 4.5 5.5;o59 46 4.5 5.5;o46 60 2;o54 60 2', 'n/4 M39 68 Q50 78 61 68') },
  { t: 'Chile', d: dibujo('2f7a3f+4 M40 24 Q44 8 58 6 L63 13 Q55 17 60 26 Z', 'd4264a+5 M27 31 Q50 15 73 31 C82 60 66 86 34 94 C45 77 22 61 27 31 Z', 'ff7a8a/4 M35 36 Q34 48 39 56', 'ffffff o44 43 7;o62 43 7', 'n o45 44 3.5;o61 44 3.5', 'n M53 57 Q44 49 34 58 Q42 66 53 61 Q64 66 72 58 Q62 49 53 57 Z') },
  { t: 'Sandía', d: dibujo('2f9e4f+5 M6 33 H94 A44 47 0 0 1 6 33 Z', 'eafff3 M14 36 H86 A36 38 0 0 1 14 36 Z', 'ff4f64 M19 36 H81 A31 33 0 0 1 19 36 Z', 'n o37 46 4.5 6;o63 46 4.5 6;g50 42 2;g30 57 2;g70 57 2', 'n/4 M42 56 Q50 64 58 56') },
  { t: 'Gallo', d: dibujo('d4264a+5 o34 25 9;o50 17 10;o66 25 9', 'd4264a+4 o45 79 6 10;o55 79 6 10', 'fff6e6+5 o50 50 28 28', 'ffb020+4 p37 52 63 52 50 68', 'n o37 44 5 6;o63 44 5 6', 'ff9fb1 o29 55 5 3.5;o71 55 5 3.5') },
  { t: 'Pulpo', d: dibujo('9b5de5+5 M20 46 A30 33 0 0 1 80 46 V61 Q90 66 87 79 Q77 87 70 75 Q66 91 55 87 Q50 84 50 78 Q50 84 45 87 Q34 91 30 75 Q23 87 13 79 Q10 66 20 61 Z', 'c9a5ff o36 27 5;o50 21 3.5', 'ffffff o38 46 9;o62 46 9', 'n o40 47 5;o60 47 5', 'n/4 M43 62 Q50 68 57 62') },
  { t: 'Panda', d: dibujo('n o25 27 13;o75 27 13', 'ffffff+5 o50 54 34 31', 'n o35 51 10 12@28;o65 51 10 12@-28', 'ffffff o37 49 4;o63 49 4', 'n o50 64 6 4', 'n/3.5 M50 67 V70 Q45 76 40 72 M50 70 Q55 76 60 72') },
  { t: 'Sol', d: dibujo('ff8432+4 s50 50 47 12 0.7', 'ffc42e+4 o50 50 29', 'ff9a3c o33 57 6 4;o67 57 6 4', 'n o40 46 4.5 5.5;o60 46 4.5 5.5', 'n/4 M39 58 Q50 69 61 58') },
];

/** Las reacciones, del 1 al 6 como las guarda la base. */
export const GESTOS: { t: string; d: Pinta[] }[] = [
  { t: 'Me muero de risa', d: dibujo('ffc42e+5 o50 50 40', 'n/5 M24 44 L36 38 L26 32 M76 44 L64 38 L74 32', 'n M24 54 H76 A26 26 0 0 1 24 54 Z', 'ff5c7a M36 74 A17 14 0 0 1 64 74 A26 26 0 0 1 36 74 Z', 'ffffff M29 54 H71 V60 H29 Z', '4fb4ff+3 g12 62 8@20;g88 62 8@-20') },
  { t: 'Bravo', d: dibujo('ffc42e/5 M50 4 V15 M26 9 L31 19 M74 9 L69 19', 'e8a06a+5 M58 92 C42 92 31 82 25 70 L14 48 a5.500 5.500 0 0 1 10 -5 L32 56 L24 31 a5.500 5.500 0 0 1 11 -4 L45 50 L42 24 a5.500 5.500 0 0 1 11 -1 L58 50 Z', 'ffd2a6+5 M44 94 C60 95 73 86 79 73 L90 51 a5.500 5.500 0 0 0 -10 -5 L71 58 L78 34 a5.500 5.500 0 0 0 -11 -3 L58 53 L60 28 a5.500 5.500 0 0 0 -11 -1 L43 56 L38 47 a5.500 5.500 0 0 0 -10 5 Z') },
  { t: 'Está que arde', d: dibujo('ff5a1f+5 M52 4 C60 24 85 36 85 62 A35 34 0 0 1 15 62 C15 47 27 40 29 24 C39 30 44 38 44 47 C52 36 56 20 52 4 Z', 'ffc42e M51 42 C59 55 71 61 71 74 A21 19 0 0 1 29 74 C29 62 44 58 51 42 Z', 'fff6dc M50 62 C54 69 60 72 60 79 A10 10 0 0 1 40 79 C40 72 47 70 50 62 Z') },
  { t: 'No manches', d: dibujo('8fb4ff+5 o50 50 40', 'ffffff+3 o35 40 11 13;o65 40 11 13', 'n o35 42 4.5;o65 42 4.5;o50 71 11 14', 'd4264a o50 78 7 6', 'n/4 M22 22 Q30 15 38 19 M78 22 Q70 15 62 19') },
  { t: 'Jitomatazo', d: dibujo('d4264a+5 M50 22 C78 12 94 32 90 54 C87 78 70 91 50 91 C30 91 13 78 10 54 C6 32 22 12 50 22 Z', 'ff7a8a/6 M22 46 Q22 33 33 29', '36cc80+4 M50 30 L38 38 L38 26 L24 22 L40 17 L46 6 L52 17 L70 14 L60 26 L66 38 Z') },
  { t: 'Me encantó', d: dibujo('ff3d63+5 a50 54 44', 'ffc2cf/7 M19 42 A17 17 0 0 1 34 27') },
];
export const cara = (n: number) => CARAS[((n % CARAS.length) + CARAS.length) % CARAS.length];
