// El disco de Migajas. Todo parte del tema del panadero (sol, do, mi, sol, la, sol): sale alegre en la portada, quedito en la noche y triunfal al final.
// Cada isla trae su canción. De calma tocan pocos; cuando hay peligro entra la batería (`desde` dice a qué tensión entra cada quien).
import type { Base, Cancion } from './partitura.ts';

const OCHO = 'x.o.x.o.x.o.x.o.';
/** Lo que se suma cuando hay jabalíes cerca. */
const peligro = (raya = 'x..x..x.x..x..x.'): Base[] => [
  { toca: 'bombo', pat: 'x.......x.x.....', vol: -7, desde: .45 }, { toca: 'conga2', pat: raya, vol: -13, pan: -.2, desde: .45 }, { toca: 'tarola', pat: '....x.......x.o.', vol: -15, desde: .55 }, { toca: 'hh', pat: OCHO, vol: -23, pan: .25, desde: .45 },
  { toca: 'pizz', que: 'bajo', pat: '1.1.8.1.1.1.8.5.', vol: -9, pan: .2, desde: .45, reg: 48 },
];

export const CANCIONES = {
  // ======== Portada: la panadería antes de la traición
  inicio: {
    nombre: 'Masa madre', bpm: 148, vol: 5, compas: 3, forma: 'IAABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1...........|5...........', vol: -3 }, { toca: 'guitarra', que: 'acordes', pat: '....x...x...', vol: -14, pan: -.3, reg: 60 }, { toca: 'pizz', que: 'arpegio', pat: '1...2...3...|1...3...2...', vol: -17, pan: .3, reg: 67, en: 'AB' },
      { toca: 'escobazo', pat: '....o...o...', vol: -22 }, { toca: 'pandero', pat: '........o...', vol: -25, pan: .3, en: 'B' }, { toca: 'cuerdas', que: 'colchon', vol: -21, pan: -.1, reg: 62, en: 'B' },
    ],
    partes: {
      I: { ac: 'C | F/C | C | G7', lineas: [{ toca: 'celesta', vol: -9, pan: .2, notas: 'g5 - c6 - e6 - | c6 - a5 - f5 - | g5 - e5 - c5 - | d5 - b4 - g4 -' }] },
      A: {
        ac: 'C | G/B | Am | Em | F | C/E | Dm7 | G7', lineas: [
          { toca: 'acordeon', vol: -7, pan: .08, en: [0, 2], notas: "g4 - c5 - e5 - | g5 - a5 - g5 - | e5 - c5 - a4 - | b4 - - - . . | a4 - c5 - f5 - | g5 - e5 - c5 - | d5 - f5 - e5 d5 | g4 - - - . ." },
          { toca: 'clarinete', vol: -7, pan: -.08, en: [1, 2], notas: "g4 - c5 - e5 - | g5 - a5 - g5 - | e5 - c5 - a4 - | b4 - - - g4 b4 | c5 - f5 - a5 - | g5 - e5 - c5 - | d5 e5 f5 - d5 - | c5 - b4 - . ." },
        ],
      },
      B: {
        ac: 'Am | E7 | F | C | Dm7 | C/E | F | G7', lineas: [
          { toca: 'flauta', vol: -9, pan: -.1, notas: 'e5 - - - d5 c5 | b4 - - - e5 - | a5 - - - g5 f5 | e5 - - - . . | f5 - e5 - d5 - | e5 - g5 - c5 - | a4 - c5 - f5 - | d5 - - - b4 -' },
          { toca: 'acordeon', vol: -15, pan: .2, notas: '. . c5 - . . | . . g#4 - . . | . . c5 - . . | . . g4 - . . | . . a4 - . . | . . g4 - . . | . . a4 - . . | . . f4 - . .' },
        ],
      },
    },
  },
  // ======== Isla del Naufragio: arena tibia
  naufragio: {
    nombre: 'Arena tibia', bpm: 100, vol: 5, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1.....5.8.....5.|1.....5.3.....a.', vol: -3 }, { toca: 'guitarra', que: 'acordes', pat: 'x-....x-..x-....|..x-....x-..x-..', vol: -14, pan: -.3, reg: 61 }, { toca: 'maraca', pat: 'o.x.o.x.o.x.o.x.', vol: -25, pan: .35 }, { toca: 'bongo1', pat: '......x.....x.x.', vol: -21, pan: .25 }, { toca: 'bongo2', pat: '..x.......x.....', vol: -21, pan: .25 },
      ...peligro(),
    ],
    partes: {
      A: {
        ac: 'GM7 | Em7 | Am7 | D7 | GM7 | Em7 | CM7 | D7', lineas: [
          { toca: 'marimba', vol: -5, pan: .1, en: [0, 2], notas: 'b4 - d5 . e5 d5 b4 . | g4 - a4 . b4 - - . | c5 - e5 . g5 e5 c5 . | a4 - - - . . . . | b4 - d5 . e5 d5 b4 . | g5 - e5 . d5 - - . | e5 - d5 c5 b4 - g4 . | a4 - - - . . . .' },
          { toca: 'flauta', vol: -10, pan: .1, en: [1, 2], notas: 'd5 - g5 . f#5 e5 d5 . | b4 - d5 . e5 - - . | e5 - g5 . a5 g5 e5 . | f#5 - - - . . . . | d5 - g5 . f#5 e5 d5 . | g5 - b5 . a5 - g5 . | e5 - g5 e5 d5 - c5 . | d5 - - - . . . .' },
        ],
      },
      B: {
        ac: 'CM7 | Bm7 | Am7 | GM7 | CM7 | Bm7 | Am7 | D7', lineas: [
          { toca: 'clarinete', vol: -9, pan: -.1, notas: 'g5 - - e5 - - c5 - | f#5 - - d5 - - b4 - | e5 - - c5 - - a4 - | d5 - - - b4 - . . | g5 - e5 - c5 - e5 - | f#5 - d5 - b4 - d5 - | c5 b4 a4 b4 c5 d5 e5 - | f#5 - - - d5 - . .' },
          { toca: 'vibra', vol: -14, pan: .25, notas: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . g5 b5 d6 - | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . a5 c6 d6 -' },
        ],
      },
    },
  },
  // ======== Isla del Cobre: cumbia de Doña Marea
  cobre: {
    nombre: 'Donde canta el cobre', bpm: 94, vol: 5, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1.......5...8...|1.......5...a...', vol: -3 }, { toca: 'guiro', pat: 'x.oox.oox.oox.oo', vol: -25, pan: .35 }, { toca: 'acordeon', que: 'acordes', pat: '....x.......x...', vol: -19, pan: -.3, reg: 62 }, { toca: 'conga1', pat: '......x.......xx', vol: -18, pan: -.15 }, { toca: 'conga3', pat: '....x.......x...', vol: -18, pan: -.15 }, { toca: 'campanita', pat: 'x.......x.......', vol: -30, pan: .2, en: 'B' },
      ...peligro('xx.xx.x.xx.xx.x.'),
    ],
    partes: {
      A: {
        ac: 'Am7 | D7 | Am7 | D7 | FM7 | Em7 | Dm7 | E7', lineas: [
          { toca: 'clarinete', vol: -8, pan: .1, en: [0, 2], notas: 'a4 - c5 d5 - e5 - . | f#5 - e5 - d5 - c5 . | e5 - - d5 c5 - a4 . | d5 - - - . . . . | c5 - a4 c5 - f5 - . | e5 - b4 - g4 - - . | f4 a4 d5 - f5 e5 d5 . | e5 - - - g#4 - . .' },
          { toca: 'vibra', vol: -6, pan: .1, en: [1, 2], notas: 'a5 - g5 e5 - d5 - . | f#5 - d5 - a4 - c5 . | e5 - g5 - a5 - g5 . | f#5 - - - . . . . | a5 - f5 c5 - f5 - . | g5 - e5 - b4 - - . | d5 f5 a5 - f5 e5 d5 . | b4 - - - e5 - . .' },
        ],
      },
      B: {
        ac: 'FM7 | G7 | CM7 | Am7 | Dm7 | G7 | E7 | E7', lineas: [
          { toca: 'acordeon', vol: -8, pan: .05, notas: "a4 - c5 - f5 - e5 - | d5 - b4 - g4 - . . | g4 - c5 - e5 - d5 - | c5 - - - a4 - . . | d5 - f5 - a5 - g5 - | f5 - d5 - b4 - . . | e5 - d5 - b4 - g#4 - | e4 - g#4 - b4 - . ." },
        ],
      },
    },
  },
  // ======== Isla de Hierro: frío, lejos de casa
  hierro: {
    nombre: 'Viento de hierro', bpm: 84, vol: 6, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'cuerdas', que: 'colchon', vol: -15, pan: -.1, reg: 60 }, { toca: 'contrabajo', que: 'bajo', pat: '1---------------', vol: -5 }, { toca: 'pizz', que: 'arpegio', pat: '1.2.3.2.1.2.3.2.', vol: -14, pan: .3, reg: 64 }, { toca: 'timbal', que: 'bajo', pat: '1...............|............1.1.', vol: -13, reg: 41 }, { toca: 'triangulo', pat: '........o.......', vol: -30, pan: .3 },
      ...peligro(),
    ],
    partes: {
      A: {
        ac: 'Dm | Bb | Gm | A7 | Dm | Bb | Gm6 | A7', lineas: [
          { toca: 'clarinete', vol: -8, pan: .1, en: [0, 2], notas: 'd5 - - - f5 - e5 - | d5 - - - a4 - - - | bb4 - - - d5 - c5 - | a4 - - - - - . . | d5 - e5 f5 a5 - - - | g5 - f5 - d5 - - - | e5 - d5 - bb4 - e5 - | c#5 - - - a4 - . .' },
          { toca: 'flauta', vol: -9, pan: .1, en: [1, 2], notas: 'a5 - - - f5 - d5 - | f5 - - - d5 - - - | g5 - - - bb5 - a5 - | e5 - - - - - . . | a5 - f5 a5 d6 - - - | bb5 - a5 - f5 - - - | g5 - e5 - d5 - bb4 - | e5 - - - c#5 - . .' },
        ],
      },
      B: {
        ac: 'F | C | Gm | Dm | Bb | F | Gm | A7', lineas: [
          { toca: 'acordeon', vol: -10, pan: -.05, notas: 'c5 - a4 c5 f5 - - - | e5 - c5 - g4 - - - | bb4 - d5 - g5 - f5 - | d5 - - - a4 - . . | d5 - bb4 d5 f5 - - - | c5 - a4 - f4 - - - | g4 - bb4 - d5 - e5 - | c#5 - - - e5 - . .' },
        ],
      },
    },
  },
  // ======== La noche: la misma tonada, junto a las brasas
  noche: {
    nombre: 'Brasas', bpm: 72, vol: 7, forma: 'AAB', sinRelleno: true,
    base: [
      { toca: 'guitarra', que: 'arpegio', pat: '1.2.3.2.4.3.2.3.', vol: -12, pan: -.25, reg: 57 }, { toca: 'contrabajo', que: 'bajo', pat: '1-------5-------', vol: -5 }, { toca: 'cuerdas', que: 'colchon', vol: -21, pan: .15, reg: 62 },
      { toca: 'tom3', pat: 'x..x....x..x....', vol: -10, desde: .45 }, { toca: 'bombo', pat: 'x.......x.......', vol: -7, desde: .45 }, { toca: 'pizz', que: 'bajo', pat: '1.1.1.1.1.1.5.1.', vol: -8, pan: .2, desde: .45, reg: 46 }, { toca: 'aro', pat: '....x.......x...', vol: -14, desde: .55 }, { toca: 'trombon', que: 'bajo', pat: '1-----..1---a-..', vol: -11, pan: -.2, desde: .6, reg: 45 },
    ],
    partes: {
      A: { ac: 'C | Am7 | F | G7 | C/E | Am7 | Dm7 | G7', lineas: [{ toca: 'celesta', vol: -8, pan: .15, hasta: .7, notas: 'g4 - c5 - e5 - g5 - | a5 - g5 - e5 - - - | c5 - f5 - a5 - g5 - | d5 - - - . . . . | g4 - c5 - e5 - g5 - | c6 - b5 - a5 - - - | f5 - e5 - d5 - c5 - | b4 - - - . . . .' }] },
      B: { ac: 'F | E7 | Am | D7 | F | Fm6 | C | G7', lineas: [{ toca: 'vibra', vol: -9, pan: -.1, hasta: .7, notas: 'a4 - - - c5 - f5 - | e5 - - - b4 - - - | c5 - - - e5 - a5 - | f#5 - - - d5 - - - | c5 - - - f5 - a5 - | ab5 - - - f5 - d5 - | e5 - - - c5 - - - | d5 - - - . . . .' }] },
    },
  },
  // ======== Puerto del Traidor: un tango que no invita a entrar
  puerto: {
    nombre: 'Pan duro a precio de oro', bpm: 112, vol: 5, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1.....1.5...5...|1.....1.5...a...', vol: -2 }, { toca: 'acordeon', que: 'acordes', pat: 'x.....x.x...x...', vol: -17, pan: -.3, reg: 60 }, { toca: 'pizz', que: 'acordes', pat: '....x.......x.x.', vol: -16, pan: .3, reg: 65 }, { toca: 'castanuela', pat: '......xxx.......', vol: -24, pan: .35, en: 'B' },
      ...peligro(),
    ],
    partes: {
      A: {
        ac: 'Dm | Dm | Gm | A7 | Bb | Gm6 | A7 | Dm', lineas: [
          { toca: 'acordeon', vol: -7, pan: .05, notas: "a4 - d5 - f5 - e5 d5 | a5 - - - f5 - d5 . | g5 - f5 - d5 - bb4 - | c#5 - - - e5 - . . | f5 - d5 - bb4 - f5 - | e5 - d5 - bb4 - g4 - | a4 - c#5 - e5 - g5 - | f5 - d5' . . . . ." },
          { toca: 'cuerdas', vol: -15, pan: -.2, en: [1, 2], notas: 'f5 - - - - - - - | d5 - - - - - - - | bb4 - - - - - - - | a4 - - - - - - - | d5 - - - - - - - | e5 - - - - - - - | c#5 - - - - - - - | d5 - - - - - . .' },
        ],
      },
      B: { ac: 'Gm | C7 | F | Bb | Gm6 | A7 | Dm | A7', lineas: [{ toca: 'clarinete', vol: -8, pan: .1, notas: 'bb4 - d5 - g5 - f5 - | e5 - c5 - bb4 - . . | a4 - c5 - f5 - e5 - | d5 - - - bb4 - . . | bb4 - e5 - g5 - e5 - | c#5 - e5 - a5 - . . | f5 - d5 - a4 - d5 - | c#5 - - - a4 - . .' }] },
    },
  },
  // ======== Mar abierto: un vals para llevar el timón
  mar: {
    nombre: 'Viento en la vela', bpm: 140, vol: 5, compas: 3, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1...........|5...........', vol: -3 }, { toca: 'guitarra', que: 'acordes', pat: '....x...x...', vol: -14, pan: -.3, reg: 61 }, { toca: 'pizz', que: 'arpegio', pat: '1...2...3...|1...3...2...', vol: -18, pan: .3, reg: 66, en: 'B' }, { toca: 'maraca', pat: 'o.......o...', vol: -27, pan: .35 }, { toca: 'bombo', pat: 'x...........', vol: -15 }, { toca: 'cuerdas', que: 'colchon', vol: -22, pan: .1, reg: 62, en: 'B' },
    ],
    partes: {
      A: {
        ac: 'G | D/F# | Em | C | G/B | Am7 | C | D7', lineas: [
          { toca: 'acordeon', vol: -8, pan: .08, en: [0, 2], notas: 'd5 - g5 - b5 - | a5 - f#5 - d5 - | e5 - g5 - b5 - | g5 - - - e5 - | d5 - g5 - b5 - | c6 - b5 - a5 - | g5 - e5 - g5 - | f#5 - - - . .' },
          { toca: 'flauta', vol: -10, pan: -.1, en: [1, 2], notas: 'b5 - - - g5 - | f#5 - - - a5 - | g5 - - - b5 a5 | g5 - e5 - c5 - | b4 - d5 - g5 - | a5 - g5 - e5 - | c5 - e5 - g5 - | a5 - - - . .' },
        ],
      },
      B: {
        ac: 'Em | Bm | C | G | Am7 | D7 | G | D7', lineas: [
          { toca: 'clarinete', vol: -8, pan: .1, notas: 'g5 - f#5 - e5 - | d5 - - - b4 - | c5 - e5 - g5 - | b5 - - - g5 - | a5 - g5 - e5 - | f#5 - a5 - c6 - | b5 - - - g5 - | a5 - f#5 - d5 -' },
        ],
      },
    },
  },
  // ======== El bosque de sakuras: cuerdas pulsadas y una flauta, sin prisa
  sakura: {
    nombre: 'Mil flores', bpm: 74, vol: 6, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'pizz', que: 'arpegio', pat: '1...2...3.....2.|1...3...4...2...', vol: -10, pan: .25, reg: 62 }, { toca: 'contrabajo', que: 'bajo', pat: '1---------------', vol: -7 }, { toca: 'triangulo', pat: 'o...............|........o.......', vol: -30, pan: .3 }, { toca: 'cuerdas', que: 'colchon', vol: -23, pan: -.15, reg: 60, en: 'B' },
      ...peligro(),
    ],
    partes: {
      A: {
        ac: 'Gm | Eb | Cm | D7 | Gm | Eb | Cm6 | D7', lineas: [
          { toca: 'flauta', vol: -8, pan: -.05, en: [0, 2], notas: 'd5 - - - g5 - a5 - | bb5 - - a5 g5 - - - | eb5 - d5 - c5 - eb5 - | d5 - - - - - . . | g5 - a5 bb5 d6 - - - | bb5 - a5 - g5 - eb5 - | d5 - eb5 - g5 - eb5 - | d5 - - - - - . .' },
          { toca: 'celesta', vol: -11, pan: .2, en: [1, 2], notas: 'g5 - a5 - bb5 - d6 - | . . g5 - bb5 - g5 - | c6 - bb5 - g5 - - - | a5 - f#5 - d5 - . . | bb5 - a5 - g5 - d5 - | . . eb5 - g5 - bb5 - | a5 - g5 - eb5 - - - | f#5 - a5 - d6 - . .' },
        ],
      },
      B: {
        ac: 'Eb | Bb | Cm | Gm | Eb | F | Gm | D7', lineas: [
          { toca: 'clarinete', vol: -10, pan: .1, notas: 'bb4 - eb5 - g5 - - - | f5 - d5 - bb4 - - - | c5 - eb5 - g5 - f5 - | d5 - - - bb4 - . . | g5 - bb5 - g5 - eb5 - | f5 - a5 - c6 - - - | bb5 - a5 - g5 - d5 - | f#5 - - - a5 - . .' },
        ],
      },
    },
  },
  // ======== El desierto: pasos lentos y el sol encima
  desierto: {
    nombre: 'Sed', bpm: 90, vol: 5, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1.....1.....1...|1.....1...5.....', vol: -3 }, { toca: 'guitarra', que: 'acordes', pat: '......x-......x-', vol: -15, pan: -.3, reg: 59 }, { toca: 'bongo1', pat: 'x..x..x...x.x...', vol: -20, pan: .25 }, { toca: 'bongo2', pat: '........x.....x.', vol: -19, pan: .25 }, { toca: 'pandero', pat: '....o.......o...', vol: -26, pan: .35 }, { toca: 'cuerdas', que: 'colchon', vol: -23, pan: .1, reg: 57, en: 'B' },
      ...peligro('x.xx..x.x.xx..x.'),
    ],
    partes: {
      A: {
        ac: 'E | F | E | Dm | E | F | Dm | E', lineas: [
          { toca: 'clarinete', vol: -8, pan: .1, en: [0, 2], notas: 'e5 - f5 e5 g#5 - f5 e5 | f5 - a5 - g5 f5 e5 - | g#4 - b4 - e5 - f5 e5 | d5 - - - a4 - . . | b4 - e5 f5 g#5 - a5 - | a5 - g5 f5 e5 - f5 - | d5 - f5 e5 d5 - a4 - | b4 - - - e5 - . .' },
          { toca: 'flauta', vol: -10, pan: -.1, en: [1, 2], notas: 'b5 - - - g#5 - b5 - | c6 - a5 - f5 - - - | g#5 - b5 a5 g#5 - e5 - | f5 - - - d5 - . . | e5 - g#5 - b5 - - - | a5 - c6 a5 f5 - a5 - | a5 - f5 - d5 - f5 - | e5 - - - - - . .' },
        ],
      },
      B: {
        ac: 'Am | G | F | E | Am | G | F | E', lineas: [
          { toca: 'acordeon', vol: -9, pan: .05, notas: 'a4 - c5 - e5 - - - | d5 - b4 - g4 - - - | a4 - c5 - f5 - e5 - | g#4 - b4 - e5 - . . | e5 - c5 - a5 - g5 - | g5 - d5 - b4 - d5 - | c5 - a4 - c5 - f5 - | e5 - - - b4 - . .' },
        ],
      },
    },
  },
  // ======== El pantano y el volcán: algo respira abajo
  pantano: {
    nombre: 'Aguas negras', bpm: 68, vol: 6, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'marimba', que: 'arpegio', pat: '1..2..3...2.....|1..3..2...1.....', vol: -11, pan: .2, reg: 55 }, { toca: 'contrabajo', que: 'bajo', pat: '1-------......5.|1---------......', vol: -4 }, { toca: 'conga3', pat: 'x.....x.........', vol: -19, pan: -.2 }, { toca: 'triangulo', pat: '............o...', vol: -32, pan: .3 }, { toca: 'cuerdas', que: 'colchon', vol: -20, pan: -.1, reg: 56 },
      ...peligro('x...x.x.x...x.x.'),
    ],
    partes: {
      A: {
        ac: 'Cm | Ab | Fm | G7 | Cm | Ab | Fm6 | G7', lineas: [
          { toca: 'clarinete', vol: -9, pan: .1, en: [0, 2], notas: 'g4 - - - c5 - eb5 - | eb5 - - - c5 - - - | ab4 - c5 - f5 - eb5 - | d5 - - - b4 - . . | c5 - - - g5 - f5 - | eb5 - c5 - ab4 - - - | c5 - d5 - f5 - d5 - | b4 - - - g4 - . .' },
          { toca: 'vibra', vol: -12, pan: -.2, en: [1, 2], notas: '. . g5 - . . eb5 - | . . c5 - . . eb5 - | . . f5 - . . ab5 - | . . g5 - b5 - . . | . . eb5 - . . g5 - | . . ab5 - . . eb5 - | . . f5 - . . d5 - | . . b4 - d5 - . .' },
        ],
      },
      B: {
        ac: 'Ab | Eb | Fm | Cm | Ab | Bb | G7 | G7', lineas: [
          { toca: 'trombon', vol: -13, pan: -.1, notas: 'ab3 - - - c4 - - - | bb3 - - - g3 - - - | ab3 - - - c4 - ab3 - | g3 - - - - - . . | c4 - - - ab3 - - - | bb3 - - - d4 - - - | b3 - - - g3 - - - | g3 - - - - - . .' },
          { toca: 'celesta', vol: -14, pan: .25, notas: '. . . . . . c6 - | . . . . . . . . | . . . . ab5 - c6 - | . . . . . . . . | . . . . . . eb6 - | . . . . . . . . | . . . . d6 - b5 - | . . . . . . . .' },
        ],
      },
    },
  },
  // ======== Don Rancio
  rancio: {
    nombre: 'La receta robada', bpm: 144, vol: 4, forma: 'AABB',
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1..1..1.5..5..5.|1..1..1.5..5..a.', vol: -2 }, { toca: 'bombo', pat: 'x..x..x.x..x..x.', vol: -6 }, { toca: 'tarola', pat: '....x..o....x.oo', vol: -12 }, { toca: 'hh', pat: OCHO, vol: -21, pan: .25 }, { toca: 'acordeon', que: 'acordes', pat: 'X..x..x.X..x..x.', vol: -15, pan: -.3, reg: 62 },
      { toca: 'trombon', que: 'bajo', pat: '1-----1-5-----a-', vol: -9, pan: .2, reg: 46 }, { toca: 'timbal', que: 'bajo', pat: '1.......1...1.1.', vol: -9, desde: .7, reg: 41 }, { toca: 'metales', que: 'acordes', pat: 'X.......X.....x.', vol: -11, pan: .2, desde: .7, reg: 66 }, { toca: 'castanuela', pat: '..xx..xx..xx.xxx', vol: -20, pan: .35, desde: .7 },
    ],
    partes: {
      A: {
        ac: 'Gm | Gm | Cm | D7 | Eb | Cm6 | D7 | Gm', lineas: [
          { toca: 'acordeon', vol: -7, pan: .05, notas: "d5 - g5 - bb5 - a5 g5 | d5' . d5' . f#5 - g5 . | c5 - eb5 - g5 - f5 eb5 | d5 - f#5 - a5 - . . | g5 - eb5 - bb4 - g5 - | a5 - g5 - eb5 - c5 - | d5 f#5 a5 c6 a5 - f#5 - | g5 - g4' . . . . ." },
          { toca: 'metales', vol: -12, pan: .2, desde: .7, notas: "g4' . . g4' . . g4' . | g4' . . g4' . . a4' . | g4' . . g4' . . g4' . | f#4' . . f#4' . . a4' . | bb4' . . bb4' . . g4' . | a4' . . a4' . . g4' . | f#4 - a4 - c5 - d5 - | bb4' . g4' . . . . ." },
        ],
      },
      B: {
        ac: 'Cm | F7 | Bb | Eb | Cm6 | D7 | Gm | D7', lineas: [
          { toca: 'clarinete', vol: -7, pan: -.1, notas: "eb5 - c5 eb5 g5 - eb5 . | a5 - f5 - c5 - eb5 . | d5 - bb4 d5 f5 - d5 . | g5 - eb5 - bb4 - . . | c5 - eb5 - a5 - g5 - | f#5 - a5 - c6 - a5 - | bb5 - a5 g5 d5 - bb4 - | a4 - d5 - f#5 - . ." },
          { toca: 'cuerdas', vol: -13, pan: .2, notas: 'g5 - - - - - - - | f5 - - - - - - - | f5 - - - - - - - | eb5 - - - - - - - | eb5 - - - - - - - | d5 - - - - - - - | d5 - - - - - - - | c5 - - - - - - -' },
        ],
      },
    },
  },
  // ======== Ya ganaste: el tema completo, con toda la banda
  final: {
    nombre: 'Pan recién hecho', bpm: 168, vol: 4, compas: 3, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1...........|5...........', vol: -2 }, { toca: 'guitarra', que: 'acordes', pat: '....x...x...', vol: -12, pan: -.3, reg: 61 }, { toca: 'pandero', pat: 'x...o...o...', vol: -19, pan: .3 }, { toca: 'bombo', pat: 'x...........', vol: -9 }, { toca: 'cuerdas', que: 'colchon', vol: -17, pan: -.15, reg: 64 }, { toca: 'palmas', pat: '....o...o...', vol: -24, pan: .1, en: 'B' },
    ],
    partes: {
      A: {
        ac: 'C | G/B | Am | Em | F | C/E | Dm7 | G7', lineas: [
          { toca: 'acordeon', vol: -6, pan: .05, notas: 'g4 - c5 - e5 - | g5 - a5 - g5 - | e5 - c5 - a4 - | b4 - - - g4 b4 | c5 - f5 - a5 - | g5 - e5 - c5 - | d5 e5 f5 - d5 - | c5 - b4 - g4 -' },
          { toca: 'metales', vol: -12, pan: .2, en: [1, 2], notas: '. . g4 - g4 - | . . g4 - g4 - | . . e4 - e4 - | . . e4 - g4 - | . . a4 - a4 - | . . g4 - g4 - | . . a4 - a4 - | . . g4 - f4 -' },
        ],
      },
      B: { ac: 'F | G7 | Em7 | Am | Dm7 | G7 | C | C7', lineas: [{ toca: 'clarinete', vol: -7, pan: -.1, notas: 'a5 - - - g5 f5 | b5 - - - a5 g5 | g5 - e5 - b4 - | c5 - - - e5 - | f5 - a5 - f5 - | d5 - b4 - g4 - | c5 - e5 - g5 - | bb5 - - - g5 -' }] },
    },
  },
} satisfies Record<string, Cancion>;
export type Tema = keyof typeof CANCIONES;
