// El disco del juego: jazz de ladrones. Cada lugar tiene su canción y su banda; el tema del pollito (la-do-re-re#-mi) se asoma en varias.
// Todas suenan solas con lo de calma, y la pelea les suma batería, metales y guitarras (`desde` dice a qué tensión entra cada quien).
// Con un solo guardia se queda la tonada de calma (hasta .39); desde dos, entra la de pelea (.45). Nunca las dos juntas.
import type { Base, Cancion } from './partitura';

// ---- Baterías que se repiten
const RIDE = 'x...x.x.x...x.x.', CONTRA = '....x.......x...', OCHO = 'x.x.x.x.x.x.x.x.', DIECISEIS = 'xoxoxoxoxoxoxoxo';
const jazz = (desde = .3): Base[] => [
  { toca: 'ride', pat: RIDE, vol: -19, pan: .25, desde }, { toca: 'hhpie', pat: CONTRA, vol: -19, pan: -.2, desde: Math.max(0, desde - .2) }, { toca: 'bombojazz', pat: 'x.......x.....o.|x.....x.x.......', vol: -11, desde },
  { toca: 'tarola', pat: '......o...o.....|..o.......o...x.', vol: -17, desde: desde + .1 },
];
const dedos = (vol = -14, hasta = 2): Base => ({ toca: 'dedos', pat: CONTRA, vol, pan: -.12, hasta });

export const CANCIONES = {
  // ======== La azotea y los menús: el plan
  inicio: {
    nombre: 'El plan', bpm: 118, vol: 5.7, swing: 1, forma: 'IAABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'camina', vol: -3, en: 'AB' }, { toca: 'contrabajo', que: 'bajo', pat: '1.....5.8.......|1.....5.3...a...', vol: -3, en: 'I' }, dedos(-13),
      { toca: 'escobazo', pat: '....o.......o...', vol: -20 }, { toca: 'barrido', pat: 'x.......x.......', vol: -24, pan: .2 }, { toca: 'ride', pat: RIDE, vol: -25, pan: .3, en: 'AB' }, { toca: 'bombojazz', pat: 'x.........o.....', vol: -17 },
      { toca: 'rhodes', que: 'acordes', pat: 'x-....x-........|......x-....o...', vol: -17, pan: -.25, en: 'AB', reg: 61 }, { toca: 'metales', que: 'acordes', pat: '..............x.|x.....X.........', vol: -19, pan: .2, en: 'B', reg: 65 },
    ],
    partes: {
      I: { ac: 'Am | AmM7 | Am7 | E7b9', lineas: [{ toca: 'vibra', vol: -9, pan: .15, notas: `. . . . . . a4' c5' | . . . . . . . . | . . . . . . a4' c5' | d5' . d#5' . e5 - - .` }] },
      A: {
        ac: 'Am | AmM7 | Am7 | Am6 | F7 | E7#9 | Am6 | E7b9', lineas: [
          { toca: 'vibra', vol: -6, pan: .15, en: [0, 2], notas: '. a4 c5 d5 d#5 e5 - . | . . e5 d#5 d5 c5 a4 . | . a4 c5 d5 d#5 e5 g5 . | e5 - - - . . . . | . f5 eb5 c5 a4 - . . | . e5 d5 b4 g#4 - . . | . a4 c5 e5 f#5 - e5 . | a4 - . . . . . .' },
          { toca: 'sordina', vol: -7, pan: .1, en: [1, 2], notas: `. a4 c5 d5 d#5 e5 - . | . . e5 d#5 d5 c5 a4 . | . a4 c5 d5 d#5 e5 g5 . | a5 - - g5 e5 - . . | . f5 eb5 c5 a4 - . . | . e5 d5 b4 g#4 - . . | . a4 c5 e5 f#5 - e5 . | a4 - . . . . . .` },
          { toca: 'metales', vol: -15, pan: .3, desde: 0, en: [1, 2], notas: `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . c5' . c5' | . . . . . . . . | . . . . . d5' . d5' | . . . . . . . . | . . e4' . g#4' . b4' .` },
        ],
      },
      B: {
        ac: 'Dm7 | G7 | CM7 | FM7 | Bo | E7b9 | Am7 | E7#9', lineas: [
          { toca: 'flauta', vol: -8, pan: -.15, en: [0, 2], notas: 'f5 - e5 d5 a4 - . . | f5 - e5 d5 b4 - . . | e5 - d5 c5 g4 - . . | e5 - c5 - a4 - . . | d5 . f5 . a5 - . . | g#5 - f5 - d5 - b4 - | c5 - - - . . . . | . . . . . . . .' },
          { toca: 'clarinete', vol: -8, pan: -.15, en: [1, 2], notas: 'f4 a4 d5 f5 e5 - d5 . | b4 d5 f5 a5 g5 - f5 . | e5 - d5 c5 b4 c5 e5 . | a5 - g5 e5 c5 - a4 . | d5 . f5 . a5 - g#5 a5 | g#5 - f5 - d5 - b4 - | c5 b4 c5 d5 e5 - - . | . . . . . . . .' },
          { toca: 'vibra', vol: -10, pan: .2, notas: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . e5 g#5 b5 d6 - .' },
        ],
      },
    },
  },

  // ======== Los seis pisos del banco. La misma canción sirve para explorar y para pelear: solo cambia quién toca.
  piso1: {
    nombre: 'Entrada con alfombra', bpm: 126, vol: 3.8, swing: 1, forma: 'AABA',
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1...5...8...5...|1...3...5...a...', vol: -3, hasta: .3 }, { toca: 'contrabajo', que: 'camina', vol: -2, desde: .3 }, dedos(-13), ...jazz(.3),
      { toca: 'rhodes', que: 'acordes', pat: '......x-........|..x-......x-....', vol: -17, pan: -.3, reg: 62 }, { toca: 'metales', que: 'acordes', pat: 'X.....x.........|..............X.', vol: -12, pan: .25, desde: .42, reg: 64 },
      { toca: 'piano', que: 'acordes', pat: '..x...x...x...x.', vol: -17, pan: -.35, desde: .6, reg: 66 },
      // Con la sala llena.
      { toca: 'metales', que: 'acordes', pat: '......x...X.....|..x..x....X...x.', vol: -10, pan: -.2, desde: .68, reg: 69 }, { toca: 'trombon', que: 'bajo', pat: '1-....5...8-....|1-....3...5...a.', vol: -8, pan: .2, desde: .68, reg: 48 }, { toca: 'hhabierto', pat: '....x.......x...', vol: -17, pan: .2, desde: .68 },
    ],
    partes: {
      A: {
        ac: 'Dm | Bb7 | A7b9 | Dm6 | Gm7 | A7b9 | Dm7 | A7#9', lineas: [
          { toca: 'vibra', vol: -8, pan: .2, hasta: .392, notas: `d5' . f5' . a5 - . . | . . g#5' a5' f5 - d5 . | c#5' . e5' . g5 - . . | f5 - e5 - d5 - . . | . d5 f5 g5 bb5 - a5 . | g5 - e5 - c#5 - . . | d5 - - - . . . . | . . . . . . . .` },
          { toca: 'sordina', vol: -7, pan: .05, desde: .45, en: [0, 2], notas: `. . d5 f5 g5 g#5 a5 - | . g#5 a5 f5 d5 - . . | . . c#5 e5 g5 - bb5 - | a5 - f5 - d5 - . . | bb5 - a5 g5 d5 - . . | g5 - e5 - c#5 - bb4 - | d5 - - - . . . . | . . . . . . . .` },
          { toca: 'sax', vol: -7, pan: .05, desde: .45, en: [1, 2], notas: `d4 f4 g4 g#4 a4 - f4 . | ab4 a4 f4 d4 . . d4 f4 | g4 - e4 - c#4 . e4 g4 | a4 - - f4 d4 - . . | d5 - c5 bb4 g4 - . . | c#5 - bb4 - g4 - e4 - | f4 e4 d4 . a4 - d4 . | . . . . . . . .` },
        ],
      },
      B: {
        ac: 'Gm7 | C7 | FM7 | BbM7 | Eo | A7b9 | Dm7 | A7b9', lineas: [
          { toca: 'vibra', vol: -8, pan: .2, hasta: .392, notas: 'bb4 - d5 - f5 - . . | e5 - c5 - . . . . | a4 - c5 - e5 - . . | d5 - bb4 - . . . . | e5 . g5 . bb5 - . . | a5 - g5 - e5 - c#5 - | d5 - - - . . . . | . . . . . . . .' },
          { toca: 'metales', vol: -8, pan: .1, desde: .45, notas: `bb4 - - d5 - . f5' . | e5 - - c5 - . . . | a4 - - c5 - . e5' . | d5 - - bb4 - . . . | bb4' . bb4' . d5 - e5 - | c#5' . c#5' . e5 - g5 - | f5 - d5 - a4 - . . | a4' . c#5' . e5' . g5' .` },
        ],
      },
    },
  },
  piso2: {
    nombre: 'Horas extra', bpm: 124, vol: 6.2, canta: 1, forma: 'AABB',
    base: [
      // Los sellos y la máquina de escribir de la oficina.
      { toca: 'caja1', pat: 'x.xx.x.xx.xx.x..|x.xx.x.xx.x.xxx.', vol: -19, pan: .35 }, { toca: 'aro', pat: '....x..x....x...', vol: -16, pan: -.2 }, { toca: 'triangulo', pat: '................|..............x.', vol: -25, pan: .4 },
      { toca: 'bajo', que: 'bajo', pat: '1..1..8...5.7...|1..1..8...5.a...', vol: -5 }, { toca: 'pizz', que: 'acordes', pat: '..o.....o.....o.', vol: -14, pan: .3, hasta: .6, reg: 64 },
      { toca: 'bombo', pat: 'x.....x...x.....', vol: -8, desde: .3 }, { toca: 'tarola', pat: '....X.......X..o', vol: -11, desde: .36 }, { toca: 'hh', pat: DIECISEIS, vol: -20, pan: .2, desde: .3 },
      { toca: 'apagada', que: 'acordes', pat: 'x.xx.x.x..xx.x.x', vol: -17, pan: -.4, desde: .42, reg: 58 }, { toca: 'organo', que: 'colchon', vol: -24, pan: .2, desde: .55, reg: 62 },
      // Con la sala llena.
      { toca: 'trombon', que: 'bajo', pat: '1..1..8...5.7...|1..1..8...5.a...', vol: -9, pan: -.2, desde: .68, reg: 48 }, { toca: 'electrica', que: 'acordes', pat: 'X-....x...X-....', vol: -15, pan: .35, desde: .68, reg: 58 }, { toca: 'hhabierto', pat: '..x...x...x...x.', vol: -18, pan: .2, desde: .68 },
    ],
    partes: {
      A: {
        ac: 'Gm7 | Gm7 | C9 | Gm7 | Ebm6 | D7#9 | Gm7 | D7#9', lineas: [
          { toca: 'clarinete', vol: -8, pan: .1, hasta: .392, notas: `g4' . bb4' . c5' . c#5 d5 | . . . d5' f5 - d5 . | e5' . c5' . bb4 - . . | g4 - - - . . . . | gb4' . bb4' . c5 - eb5 - | d5 - c5 - a4 - f#4 - | g4 - - - . . . . | . . . . . . . .` },
          { toca: 'marimba', vol: -10, pan: -.25, notas: `. . . . . . . . | g4' bb4' d5' . . . . . | . . . . . . . . | . g4' bb4' d5' f5' . . . | . . . . . . . . | . . . . . . . . | . g4' bb4' d5' g5' . f5' d5' | c5' . a4' . f#4' . . .` },
          { toca: 'metales', vol: -9, pan: .15, desde: .45, notas: `g4' . . . g4' . bb4 - | c5' c#5' d5 - . . . . | e5' . . . e5' . d5 c5 | bb4 - g4 - . . . . | gb4' . . . bb4' . eb5 - | d5 - - c5 - - a4' . | g4' . bb4' . d5 - . . | f5' . f5' . d5' . a4' .` },
        ],
      },
      B: {
        ac: 'Eb7 | Eb7 | Gm7 | Gm7 | Ao | D7b9 | Gm | Gm', lineas: [
          { toca: 'flauta', vol: -9, pan: -.1, hasta: .392, notas: `bb4 - g5 - f5 - eb5 - | db5 - bb4 - . . . . | d5 - bb5 - a5 - g5 - | f5 - d5 - . . . . | c5 . eb5 . g5 - f5 . | eb5 - c5 - a4 - f#4 - | g4 - - - . . . . | . . d5' eb5' d5' . . .` },
          { toca: 'sax', vol: -8, pan: .1, desde: .45, notas: `bb4 - - g4 eb4 - . . | db5 - c5 bb4 . . g4 a4 | bb4 - - g4 d4 - . . | f4 g4 bb4 c5 c#5 d5 - . | eb5 - - c5 a4 - . . | f#4 a4 c5 eb5 d5 - c5 . | bb4 g4 - . d4 - . . | g4' . g4' . . . . .` },
        ],
      },
    },
  },
  piso3: {
    nombre: 'Costales', bpm: 106, vol: 4.9, swing: .55, fino: true, forma: 'AAB',
    base: [
      { toca: 'bajo', que: 'bajo', pat: '1..1..1...7.8...|1..1..3.4.a.5.7.', vol: -4 }, { toca: 'organo', que: 'acordes', pat: '....x-......x-..|..x.....x-....x.', vol: -16, pan: -.25, reg: 62 }, { toca: 'cencerro', pat: 'x...x...x...x...', vol: -21, pan: .35, hasta: .7 }, dedos(-13, .5),
      { toca: 'bombo', pat: 'x..x......x.....|x..x...x..x.....', vol: -7, desde: .3 }, { toca: 'tarola', pat: '....X..o.o..X...', vol: -10, desde: .34 }, { toca: 'hh', pat: DIECISEIS, vol: -20, pan: .2, desde: .24 }, { toca: 'hhabierto', pat: '..............x.', vol: -19, pan: .2, desde: .5 },
      { toca: 'apagada', que: 'acordes', pat: '..xx..x...xx.xx.', vol: -15, pan: .4, desde: .3, reg: 60 }, { toca: 'metales', que: 'acordes', pat: '................|..........X.xX..', vol: -12, pan: .15, desde: .45, reg: 65 },
      // Con la sala llena.
      { toca: 'trombon', que: 'bajo', pat: '1..1..1...7.8...|1..1..3.4.a.5.7.', vol: -9, pan: -.2, desde: .68, reg: 48 }, { toca: 'metales', que: 'acordes', pat: 'X..x......X.....|X..x............', vol: -11, pan: -.15, desde: .68, reg: 68 }, { toca: 'pandero', pat: '..xo..xo..xo..xo', vol: -18, pan: .35, desde: .68 },
    ],
    partes: {
      A: {
        ac: 'Cm7 | Cm7 | F9 | Cm7', lineas: [
          { toca: 'guitarra', vol: -8, pan: .2, hasta: .392, notas: `c4 eb4 f4 f#4/g4 - . . . | bb4 g4 f4 eb4 c4 - . . | . a4 c5 eb5 d5/c5 a4 . . | g4 - eb4/f4 eb4 c4 - . .` },
          { toca: 'sax', vol: -7, pan: -.05, desde: .45, en: [0, 2], notas: `g4 bb4 c5 . . c5/eb5 - . | c5 bb4 g4 . f#4/g4 - . . | a4 c5 eb5 . . f5/eb5 - . | c5 bb4/g4 f4/eb4 c4 - . . .` },
          { toca: 'organo', vol: -8, pan: -.05, desde: .45, en: [1, 2], notas: `c5/eb5 f5 f#5 g5 - . bb5 g5 | f5/eb5 c5 - . eb5 f5 eb5 c5 | a4/c5 eb5 f5 a5 - . g5 f5 | eb5/c5 bb4 c5 - . . . .` },
        ],
      },
      B: {
        ac: 'Ab7 | G7#9 | Cm7 | Cm7 | Ab7 | G7#9 | Cm7 | G7#9', lineas: [
          { toca: 'trombon', vol: -9, pan: .1, desde: .3, notas: `c4 - - eb4 - - gb3 - | f3 - - g3 - b3 - . | c4 - - . g3 - - . | . . . . . . . . | c4 - - eb4 - - gb4 - | f4 - - d4 - b3 - . | c4 - - - . . . . | . . . . . . . .` },
          { toca: 'guitarra', vol: -9, pan: .2, notas: `. . c5/eb5 gb5 - eb5 c5 . | . . b4/d5 f5 - d5 bb4 . | c5 - g4 - eb4 - . . | . c4/eb4 f4/f#4 g4 . . . . | . . c5/eb5 gb5 - eb5 c5 . | . . b4/d5 f5 - g5 bb5 . | g5 - eb5 - c5 - . . | . . g4 bb4 b4 - d5 -` },
        ],
      },
    },
  },
  piso4: {
    nombre: 'El horno de abajo', bpm: 138, vol: 6.6, canta: -0.5, forma: 'AABC',
    base: [
      { toca: 'tuba', que: 'bajo', pat: '1.......5.......', vol: -4 }, { toca: 'acordeon', que: 'acordes', pat: '....x.......x...|....x.......x.x.', vol: -15, pan: -.3, reg: 62 }, { toca: 'castanuela', pat: '..x...x...x.xxx.', vol: -20, pan: .4 }, { toca: 'pandero', pat: CONTRA, vol: -21, pan: .3, desde: .1 },
      { toca: 'bombo', pat: 'x.......x.......', vol: -8, desde: .28 }, { toca: 'tarola', pat: '..o.X.oo..o.X.oo', vol: -12, desde: .34 }, { toca: 'hh', pat: OCHO, vol: -20, pan: .2, desde: .44 },
      { toca: 'trombon', que: 'bajo', pat: '1...1...5...5.a.', vol: -12, pan: .25, desde: .5, reg: 48 }, { toca: 'guitarra', que: 'acordes', pat: '..x...x...x...x.', vol: -16, pan: .35, desde: .36, reg: 62 },
      // Con la sala llena.
      { toca: 'cuerdas', que: 'acordes', pat: 'X.x.X.x.X.x.X.x.', vol: -14, pan: -.3, desde: .68, reg: 66 }, { toca: 'timbal', que: 'bajo', pat: '1.......5.......|1.......5...5.a.', vol: -6, desde: .68, reg: 40 }, { toca: 'metales', que: 'acordes', pat: '....X.......X...', vol: -11, pan: .2, desde: .68, reg: 64 },
    ],
    partes: {
      A: {
        ac: 'Am | Am | E7b9 | E7b9 | E7b9 | E7b9 | Am | Am', lineas: [
          { toca: 'clarinete', vol: -7, pan: .1, en: [0, 2], notas: `a4 c5 e5 - d#5 e5 f5 e5 | a5 - e5 - . . . . | g#4 b4 d5 - c5 d5 e5 d5 | f5 - e5 d5 b4 - . . | . e5 f5 e5 d5 c5 b4 - | g#4 - b4 - d5 - f5 - | e5/f5/e5 d5 c5 b4 a4 - c5 - | a4 - - - . . . .` },
          { toca: 'acordeon', vol: -8, pan: -.05, en: [1, 2], notas: `a4/b4 c5 e5 - e5/f5 e5 d#5 e5 | a5 g5/f5 e5 - . . . . | g#4/a4 b4 d5 - d5/e5 d5 c5 d5 | f5 e5/d5 b4 - . . . . | f5 - e5 f5 e5 d5 b4 - | g#4 b4 d5 f5 e5 d5 b4 g#4 | c5 e5 a5 - g#5 a5 b5 - | a5 - - . . . . .` },
          { toca: 'metales', vol: -13, pan: .2, desde: .52, notas: `. . . . a4' . a4' . | . . . . c5' c5' c5' . | . . . . b4' . b4' . | . . . . d5' d5' d5' . | . . . . b4' . b4' . | . . . . d5' d5' d5' . | . . . . c5' . e5' . | a5' . e5' . a4' . . .` },
        ],
      },
      B: {
        ac: 'Dm | Dm | Am | Am | Dm | E7b9 | Am | A7b9', lineas: [
          { toca: 'clarinete', vol: -7, pan: .1, notas: `f5 - - e5 d5 - a4 - | d5 e5 f5 g5 a5 - f5 - | e5 - - c5 a4 - . . | c5 b4 c5 d5 e5 - . . | f5 - - e5 d5 - a5 - | g#5 - f5 - d5 - b4 - | c5 - a4 - e4 - . . | c#5 e5 g5 bb5 a5 - g5 .` },
          { toca: 'cuerdas', vol: -15, pan: -.2, desde: .4, notas: 'd5 - - - - - - - | a5 - - - - - - - | c5 - - - - - - - | e5 - - - - - - - | d5 - - - f5 - - - | e5 - - - g#5 - - - | a5 - - - - - - - | g5 - - - - - - -' },
        ],
      },
      C: {
        ac: 'Dm | E7b9 | Am | F7 | Dm | E7b9 | Am | Am', lineas: [
          { toca: 'acordeon', vol: -7, pan: -.05, notas: `a4 d5 f5 a5 - f5 d5 - | g#4 b4 e5 g#5 - e5 d5 - | c5/d5/e5 a5 - e5 c5 - . . | a5 - g5 f5 eb5 - c5 - | d5/e5/f5 a5 - f5 d5 - . . | f5/e5/d5 b4 - d5 g#4 - . . | a4 c5 b4 d5 c5 e5 d#5 e5 | a5' . e5' . a4' . . .` },
          { toca: 'metales', vol: -11, pan: .2, desde: .52, notas: `. . . . . . d5' d5' | . . . . . . e5' e5' | . . . . . . c5' c5' | . . . . eb5 - c5 - | . . . . . . d5' d5' | . . . . . . e5' e5' | . . . . . . . . | a5' . e5' . a4' . . .` },
        ],
      },
    },
  },
  piso5: {
    nombre: 'Puerta de un metro', bpm: 128, vol: 3.5, canta: 5, forma: 'AABB',
    base: [
      { toca: 'celesta', que: 'arpegio', pat: '1.3.5.3.2.3.5.3.|1.3.5.6.5.3.2.3.', vol: -13, pan: .3, hasta: .7, reg: 74 }, { toca: 'contrabajo', que: 'bajo', pat: '1.....1...5.....|1.....1...a.....', vol: -3, hasta: .36 }, { toca: 'bajo', que: 'bajo', pat: '1.1.8.1.1.1.5.7.', vol: -4, desde: .36 },
      { toca: 'claves', pat: 'x.......x.......|x.......x...x...', vol: -20, pan: -.35 }, { toca: 'cuerdas', que: 'colchon', vol: -22, pan: -.15, reg: 60 },
      { toca: 'bombo', pat: 'x.......x.x.....', vol: -7, desde: .3 }, { toca: 'tarola', pat: '....X.......X...', vol: -10, desde: .36 }, { toca: 'hh', pat: DIECISEIS, vol: -19, pan: .2, desde: .3 }, { toca: 'timbal', que: 'bajo', pat: '1...............|................', vol: -9, desde: .1, reg: 40 },
      { toca: 'apagada', que: 'bajo', pat: '1.1.8.1.5.1.7.5.', vol: -12, pan: .4, desde: .5, reg: 48 },
      // Con la sala llena.
      { toca: 'cuerdas', que: 'acordes', pat: 'X.x.X.x.X.x.X.x.', vol: -13, pan: .25, desde: .68, reg: 67 }, { toca: 'trombon', que: 'bajo', pat: '1-----..5---....|1-----..a---....', vol: -7, pan: -.2, desde: .68, reg: 47 }, { toca: 'tom3', pat: 'x..x..x.........|x..x..x...x.x.x.', vol: -10, desde: .68 },
    ],
    partes: {
      A: {
        ac: 'Em | Em | C7 | B7b9 | Em | Em | F#o | B7b9', lineas: [
          { toca: 'vibra', vol: -8, pan: .1, hasta: .392, notas: 'e5 - - - g5 - - - | f#5 - - - b4 - - - | bb4 - - - e5 - - - | d#5 - - - . . . . | e5 - - - g5 - - - | b5 - - - f#5 - - - | a5 - - - c5 - - - | b4 - - - . . . .' },
          { toca: 'electrica', vol: -9, pan: -.1, desde: .45, notas: `e4 - g4 a4 a#4 b4 - . | . b4 a#4 a4 g4 e4 - . | bb4 - g4 - e4 - c4 - | d#4 - f#4 - a4 - c5 - | e4 - g4 a4 a#4 b4 - . | e5 - d5 b4 g4 - e4 . | a4 - c5 - e5 - . . | d#5 - b4 - a4 - f#4 -` },
          { toca: 'metales', vol: -11, pan: .2, desde: .56, notas: `. . . . . . e5' e5' | . . . . . . . . | . . . . . . e5' e5' | . . f#5' . d#5' . . . | . . . . . . e5' e5' | . . . . . . . . | . . . . . . e5' e5' | f#5 - - - d#5 - - -` },
        ],
      },
      B: {
        ac: 'Am7 | D7 | GM7 | CM7 | F#o | B7b9 | Em | B7#9', lineas: [
          { toca: 'vibra', vol: -8, pan: .1, hasta: .392, notas: 'c5 - - - e5 - - - | f#5 - - - a5 - - - | b4 - - - d5 - - - | e5 - - - g5 - - - | a5 - g5 - e5 - c5 - | b4 - d#5 - f#5 - a5 - | g5 - - - e5 - - - | . . . . . . . .' },
          { toca: 'metales', vol: -9, pan: .1, desde: .45, notas: `c5 - - e5 - - g5' . | f#5 - - d5 - - . . | b4 - - d5 - - f#5' . | e5 - - c5 - - . . | a4 - c5 - e5 - g5 - | f#5 - d#5 - b4 - a4 - | g4 - b4 - e5 - . . | d#5' . f#5' . a5' . c5' .` },
        ],
      },
    },
  },
  piso6: {
    nombre: 'La cámara del Pan Dorado', bpm: 134, vol: 2.7, canta: 5.7, forma: 'AABB',
    base: [
      { toca: 'cuerdas', que: 'acordes', pat: 'x-x-x-x-x-x-x-x-', vol: -17, pan: -.25, reg: 60 }, { toca: 'contrabajo', que: 'bajo', pat: '1.......1.....5.|1.......5.....a.', vol: -3 }, { toca: 'timbal', que: 'bajo', pat: '1.......1.1.....|1.......1.1.1...', vol: -7, reg: 40, desde: .05 }, { toca: 'coro', que: 'colchon', vol: -19, pan: .15, reg: 62 },
      { toca: 'bombo', pat: 'x..x..x...x.....', vol: -6, desde: .3 }, { toca: 'tarola', pat: '....X..o....X.oo', vol: -9, desde: .36 }, { toca: 'hhabierto', pat: 'x...x...x...x...', vol: -21, pan: .2, desde: .5 }, { toca: 'hh', pat: DIECISEIS, vol: -20, pan: .2, desde: .3 },
      { toca: 'bajo', que: 'bajo', pat: '1.1.1.1.1.1.5.7.', vol: -7, desde: .4 }, { toca: 'electrica', que: 'bajo', pat: '1--.1--.1-1-5-7-', vol: -14, pan: .4, desde: .55, reg: 47 },
      // Con la sala llena.
      { toca: 'coro', que: 'acordes', pat: 'X---..X-X---....', vol: -9, pan: -.1, desde: .68, reg: 67 }, { toca: 'trombon', que: 'bajo', pat: '1--.1--.1-1-5-7-', vol: -7, pan: -.25, desde: .68, reg: 47 }, { toca: 'tom3', pat: 'x.xxx.xxx.xxx.xx', vol: -12, desde: .68 },
    ],
    partes: {
      A: {
        ac: 'Bm | G | Em7 | F#7b9 | Bm | G | C#o | F#7b9', lineas: [
          { toca: 'metales', vol: -8, pan: .1, notas: `b4 - d5 e5 f5 f#5 - - | . . f#5 - d5 - b4 - | g4 - b4 - e5 - d5 - | c#5 - - - a#4 - . . | b4 - d5 e5 f5 f#5 - - | b5 - a5 g5 d5 - . . | e5 - g5 - c#5 - e5 - | f#5 - - - . . . .` },
          { toca: 'celesta', vol: -13, pan: .35, hasta: .392, notas: '. . . . b5 - d6 - | . . . . d6 - b5 - | . . . . g5 - b5 - | . . . . a#5 - c#6 - | . . . . b5 - d6 - | . . . . d6 - g5 - | . . . . g5 - c#6 - | . . a#5 c#6 e6 - . .' },
        ],
      },
      B: {
        ac: 'G | A | F#m | Bm | Em | F#7 | Bm | F#7b9', lineas: [
          { toca: 'cuerdas', vol: -10, pan: -.15, notas: 'b4 - - - d5 - g5 - | a5 - - - e5 - - - | f#5 - - - c#5 - a4 - | d5 - - - - - . . | g5 - - - f#5 - e5 - | c#5 - - - f#5 - - - | b5 - - - - - - - | a#5 - - - - - - -' },
          { toca: 'metales', vol: -10, pan: .15, desde: .45, notas: `g4' . g4' . b4 - d5 - | a4' . a4' . c#5 - e5 - | a4' . a4' . c#5 - f#5 - | b4' . b4' . d5 - f#5 - | e5' . e5' . b4 - e5 - | c#5' . c#5' . e5 - a#4 - | b4' . d5' . f#5 - - - | f#5' . e5' . c#5' . a#4' .` },
        ],
      },
    },
  },

  // ======== El tren del pan
  tren1: {
    nombre: 'El de las once y diez', bpm: 144, vol: 5.1, canta: 2, forma: 'AABA',
    base: [
      // Las escobillas hacen las ruedas: chaca-chaca, chaca-chaca.
      { toca: 'escobilla', pat: 'XoxoXoxoXoxoXoxo', vol: -17, pan: .1, hasta: .7 }, { toca: 'contrabajo', que: 'bajo', pat: '1.......5.......|1.......5.....a.', vol: -3 }, { toca: 'guitarra', que: 'acordes', pat: '....x.......x...|....x.......x.x.', vol: -15, pan: -.3, reg: 61 },
      { toca: 'bombo', pat: 'x.......x.......', vol: -8, desde: .28 }, { toca: 'tarola', pat: 'oxoxXxoxoxoxXxox', vol: -14, desde: .36 }, { toca: 'pandero', pat: '..x...x...x...x.', vol: -20, pan: .35, desde: .46 }, { toca: 'piano', que: 'acordes', pat: '..x...x...x...x.', vol: -16, pan: .3, desde: .5, reg: 66 },
      // Con la sala llena.
      { toca: 'trombon', que: 'bajo', pat: '1-..1-..5-..5-..|1-..1-..5-..a-..', vol: -8, pan: -.2, desde: .68, reg: 48 }, { toca: 'metales', que: 'acordes', pat: '..x...x...x...X.', vol: -11, pan: .25, desde: .68, reg: 66 }, { toca: 'hhabierto', pat: '..x...x...x...x.', vol: -18, pan: .2, desde: .68 },
    ],
    partes: {
      A: {
        ac: 'Em | Em | Am | Em | C7 | B7 | Em | B7', lineas: [
          { toca: 'acordeon', vol: -9, pan: .1, hasta: .392, notas: 'b4 - - g4 - - e4 - | . . g4 a4 a#4 b4 - . | c5 - - a4 - - e4 - | b4 - - - . . . . | bb4 - c5 - e5 - . . | d#5 - b4 - a4 - f#4 - | e4 - - - . . . . | . . . . . . . .' },
          { toca: 'electrica', vol: -10, pan: .05, desde: .45, notas: `e4 g4 a4 a#4 b4 - g4 e4 | . b4 d5 e5 - d5 b4 . | c5 - a4 c5 e5 - c5 a4 | b4 - g4 - e4 - . . | e5 - d5 c5 bb4 - g4 . | f#4 a4 b4 d#5 f#5 - d#5 . | e5 b4 g4 e4 . . g4/a4 a#4/b4 | d#5' . b4' . a4' . f#4' .` },
          { toca: 'metales', vol: -12, pan: .2, desde: .6, notas: `. . . . . . . . | . . . . . . b4' b4' | . . . . . . . . | . . . . . . b4' b4' | . . . . . . c5' c5' | . . . . . . b4' b4' | . . . . . . . . | b4 - - - d#5 - - -` },
        ],
      },
      B: {
        ac: 'Am | D7 | G | C | F#o | B7 | Em | B7', lineas: [
          { toca: 'guitarra', vol: -8, pan: .1, notas: 'c5 - a4 c5 e5 - c5 - | d5 - a4 d5 f#5 - d5 - | b4 - g4 b4 d5 - b4 - | c5 - g4 c5 e5 - . . | a4 c5 e5 - c5 a4 . . | b4 d#5 f#5 - a5 - f#5 - | g5 - e5 - b4 - . . | . . . . . . . .' },
          { toca: 'cuerdas', vol: -16, pan: -.2, desde: .36, notas: 'e5 - - - - - - - | f#5 - - - - - - - | g5 - - - - - - - | e5 - - - - - - - | c5 - - - - - - - | d#5 - - - - - - - | e5 - - - - - - - | f#5 - - - - - - -' },
        ],
      },
    },
  },
  tren2: {
    nombre: 'A todo carbón', bpm: 152, vol: 4.1, canta: 2, forma: 'AABB',
    base: [
      { toca: 'escobilla', pat: 'XoxoXoxoXoxoXoxo', vol: -17, pan: .1, hasta: .5 }, { toca: 'tuba', que: 'bajo', pat: '1...1...5...5...|1...1...5...a...', vol: -5 }, { toca: 'timbal', que: 'bajo', pat: '1...............|1.........1.1...', vol: -8, reg: 40 }, { toca: 'piano', que: 'acordes', pat: '..x...x...x...x.', vol: -15, pan: -.3, reg: 55 },
      { toca: 'bombo', pat: 'x...x...x...x...', vol: -7, desde: .28 }, { toca: 'tarola', pat: 'XoxoXoxxXoxoXxxx', vol: -14, desde: .34 }, { toca: 'hhabierto', pat: '..x...x...x...x.', vol: -19, pan: .25, desde: .5 }, { toca: 'electrica', que: 'bajo', pat: '1.1.1.1.5.5.7.5.', vol: -12, pan: .4, desde: .5, reg: 45 },
      // Con la sala llena.
      { toca: 'metales', que: 'acordes', pat: 'X.....x.X.....x.', vol: -10, pan: -.2, desde: .68, reg: 66 }, { toca: 'coro', que: 'colchon', vol: -11, pan: .1, desde: .68, reg: 65 }, { toca: 'tom3', pat: 'x..x..x.x..x..x.', vol: -11, desde: .68 },
    ],
    partes: {
      A: {
        ac: 'Am | Am | F7 | E7 | Am | Am | Bo | E7b9', lineas: [
          { toca: 'trombon', vol: -8, pan: .1, notas: `a3 - c4 d4 d#4 e4 - - | . . e4 - c4 - a3 - | f3 - a3 - c4 - eb4 - | e4 - - - b3 - - - | a3 - c4 d4 d#4 e4 - - | . . c4 - a3 - e3 - | d4 - b3 - f3 - d4 - | e4 - g#3 - b3 - . .` },
          { toca: 'metales', vol: -9, pan: .15, desde: .45, notas: `. . . . . . a4' a4' | . e5 - d5 c5 - a4 . | c5' . c5' . eb5 - f5 - | e5 - - d5 b4 - g#4 - | . . . . . . a4' a4' | . a5 - g5 e5 - c5 . | d5 - f5 - a5 - f5 - | e5' . e5' . g#5 - b4 -` },
        ],
      },
      B: {
        ac: 'Dm | Am | Dm | Am | F7 | F7 | E7 | E7b9', lineas: [
          { toca: 'electrica', vol: -10, pan: -.05, desde: .4, notas: 'd5 - - a4 f4 - . . | e5 - - c5 a4 - . . | f5 - e5 d5 a4 - . . | c5 - b4 a4 e4 - . . | eb5 - c5 - a4 - f4 - | a4 c5 eb5 f5 - eb5 c5 . | b4 - d5 - e5 - g#5 - | b5 - g#5 - f5 - d5 -' },
          { toca: 'cuerdas', vol: -14, pan: -.2, notas: 'a4 - - - d5 - - - | c5 - - - e5 - - - | a4 - - - f5 - - - | e5 - - - c5 - - - | c5 - - - - - - - | eb5 - - - - - - - | d5 - - - - - - - | f5 - - - g#5 - - -' },
        ],
      },
    },
  },

  // ======== Salas especiales
  tienda: {
    nombre: 'Bajo la mesa', bpm: 112, vol: 6.9, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1.....5.5.....1.|1.....5.5.....a.', vol: -4 }, { toca: 'guitarra', que: 'acordes', pat: 'x..x...x..x..x..|..x..x..x...x...', vol: -13, pan: -.25, reg: 60 }, { toca: 'aro', pat: 'x..x..x...x..x..', vol: -19, pan: .2 }, { toca: 'maraca', pat: DIECISEIS, vol: -23, pan: .35 }, { toca: 'bombojazz', pat: 'x.....xx......xx', vol: -18 },
      { toca: 'rhodes', que: 'colchon', vol: -20, pan: .2, reg: 64 },
    ],
    partes: {
      A: {
        ac: 'FM9 | FM9 | G13 | G13 | Gm9 | C7b9 | FM9 | C7b9', lineas: [
          { toca: 'flauta', vol: -9, pan: .1, en: [0, 2], notas: 'c5 - - a4 - - c5 . | e5 - d5 c5 - a4 - . | b4 - - a4 - - f5 . | e5 - - - . . . . | d5 - - bb4 - - a5 . | g5 - e5 - c#5 - bb4 - | a4 - c5 - g5 - - . | . . . . . . . .' },
          { toca: 'vibra', vol: -8, pan: .1, en: [1, 2], notas: 'a4 c5 e5 . g5 - e5 . | . c5 e5 - c5 a4 . . | b4 d5 f5 . a5 - f5 . | e5 - b4 - . . . . | bb4 d5 f5 . a5 - f5 . | e5 - db5 - bb4 - . . | a4 - - - . . . . | . . e5 g5 bb5 - db5 .' },
        ],
      },
      B: {
        ac: 'F#M7 | B9 | F#m7 | D7 | Gm7 | Eb7 | Am7 D7 | Gm7 C7', lineas: [
          { toca: 'sordina', vol: -10, pan: -.05, notas: 'f5 - - f#5 f5 eb5 f5 eb5 | c#5 - - - eb5 - . . | e5 - - f#5 e5 d5 e5 d5 | c5 - - - d5 - . . | f5 - - g5 f5 eb5 f5 eb5 | db5 - - - eb5 - . . | e5 - c5 - a4 - f#5 - | f5 - d5 - bb4 - e5 -' },
        ],
      },
    },
  },
  camioneta: {
    nombre: 'La cajuela', bpm: 104, vol: 4.8, canta: 6, swing: .35, fino: true, forma: 'AAB',
    base: [
      { toca: 'bajo', que: 'bajo', pat: '1..8..7.1.1.5.7.|1..8..7.1...3.4.', vol: -4 }, { toca: 'apagada', que: 'acordes', pat: 'x.xxX.xx.xxxX.x.', vol: -14, pan: .35, reg: 62 }, { toca: 'bombo', pat: 'x..x....x.x.....', vol: -9 }, { toca: 'tarola', pat: '....X..o.o..X..o', vol: -13 }, { toca: 'hh', pat: DIECISEIS, vol: -21, pan: .2 },
      { toca: 'organo', que: 'acordes', pat: '..........x-....|..x-............', vol: -15, pan: -.3, reg: 64 }, { toca: 'cencerro', pat: 'x...x...x...x...', vol: -23, pan: -.35 }, { toca: 'metales', que: 'acordes', pat: '................|............X.X.', vol: -13, pan: .15, reg: 66 },
    ],
    partes: {
      A: { ac: 'E7#9 | E7#9 | A13 | E7#9', lineas: [{ toca: 'electrica', vol: -11, pan: .1, notas: `. e4/g4 a4 a#4/b4 - . d5/e5 . | . d5/b4 a4 g4/e4 - . . . | . a4/c5 c#5 e5 - c#5/a4 f#4 . | e4 - . . g4/g#4 b4 e5' .` }] },
      B: { ac: 'A13 | A13 | C7 | B7#9', lineas: [{ toca: 'sax', vol: -9, pan: -.1, notas: `c#5 - b4 a4 f#4 - . . | g4 a4 c5 c#5 e5 - . . | e5 - c5 bb4 g4 - . . | d#5' . d5' . b4' . a4/f#4 d#4` }] },
    },
  },
  cafe: {
    nombre: 'Pan dulce', bpm: 156, vol: 9.2, canta: -2, compas: 3, forma: 'AAB', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1...........|5...........', vol: -5 }, { toca: 'guitarra', que: 'acordes', pat: '....x...x...', vol: -14, pan: -.25, reg: 62 }, { toca: 'escobilla', pat: '....o...o...', vol: -23, pan: .2 }, { toca: 'triangulo', pat: 'o...........|............|............|............', vol: -28, pan: .35 },
    ],
    partes: {
      A: {
        ac: 'C | C | G7 | G7 | Dm | G7 | C | G7', lineas: [
          { toca: 'acordeon', vol: -9, pan: .1, en: [0, 2], notas: 'e5 - - - d5 c5 | g4 - c5 - e5 - | d5 - - - c5 b4 | f4 - b4 - d5 - | a4 - d5 - f5 - | e5 - d5 - b4 - | c5 - - - - - | . . g4 a4 b4 d5' },
          { toca: 'clarinete', vol: -9, pan: .1, en: [1, 2], notas: 'e5 f5 e5 d5 c5 - | g5 - e5 - c5 - | d5 e5 d5 c5 b4 - | f5 - d5 - b4 - | a4 b4 c5 d5 f5 a5 | g5 - f5 - d5 - | e5 - c5 - g4 - | . . . . . .' },
        ],
      },
      B: {
        ac: 'F | F#o7 | C/G | A7 | Dm7 | G7 | C | C', lineas: [
          { toca: 'acordeon', vol: -9, pan: .1, notas: 'a5 - - - g5 f5 | eb5 - - - c5 a4 | g5 - - - e5 c5 | c#5 - - - e5 g5 | f5 - a5 - f5 - | d5 - b4 - g4 - | c5 - e5 - g5 - | c6 - - - . .' },
          { toca: 'vibra', vol: -14, pan: .3, notas: 'c5 - f5 - a5 - | c5 - eb5 - a5 - | c5 - e5 - g5 - | c#5 - e5 - a5 - | d5 - f5 - a5 - | d5 - f5 - b5 - | c5 - e5 - g5 - | c6 - - - . .' },
        ],
      },
    },
  },
  misterio: {
    nombre: '¿Quién anda ahí?', bpm: 110, vol: 5.9, canta: 2, swing: 1, forma: 'AAB', sinRelleno: true,
    base: [
      { toca: 'pizz', que: 'bajo', pat: '1...5...1...5...|1...5...7...a...', vol: -10, reg: 52 }, { toca: 'aro', pat: '............x...|....x.......x.x.', vol: -19, pan: .25 }, { toca: 'maraca', pat: '..x...x...x...x.', vol: -21, pan: -.3 }, { toca: 'barrido', pat: 'x.......x.......', vol: -25 }, { toca: 'cuerdas', que: 'colchon', vol: -26, pan: -.1, reg: 65 }, dedos(-18),
    ],
    partes: {
      A: { ac: 'Cm | Cm | Abm | G7b9', lineas: [{ toca: 'clarinete', vol: -8, pan: .1, notas: `. . g3' ab3' g3' . c4 - | eb4' . d4' . c4 - . . | . . ab3' b3' eb4' . d#4 - | d4' . b3' . g3 - . .` }, { toca: 'marimba', vol: -11, pan: -.25, notas: `. . . . . . . . | . . . . . . g4' g4' | . . . . . . . . | . . . . . f4' d4' b3'` }] },
      B: { ac: 'Fm6 | Cm | D7b9 | G7#9', lineas: [{ toca: 'flauta', vol: -10, pan: .05, notas: `ab4' . c5' . f5 - d5 . | eb5' . c5' . g4 - . . | f#4' . a4' . c5' . eb5 - | d5 - b4 - g4 - . .` }, { toca: 'celesta', vol: -14, pan: .3, notas: `. . . . . . . . | . . . . . . g5' eb5' | . . . . . . . . | . . . . . b5' bb5' f5'` }] },
    },
  },
  reto: {
    nombre: 'Contra reloj', bpm: 192, vol: 5.6, canta: 3.5, forma: 'AABB',
    base: [
      // Son montuno: el piano no se queda quieto y el bajo llega antes.
      { toca: 'bajo', que: 'bajo', pat: '1.....5.....8...|......5.....a...', vol: -4 }, { toca: 'piano', que: 'arpegio', pat: '1.3.4.3.2.3.4.3.|2.3.4.3.1.3.4.3.', vol: -11, pan: -.2, reg: 64 }, { toca: 'claves', pat: 'x.....x.....x...|....x...x.......', vol: -17, pan: .35 }, { toca: 'conga2', pat: '........x.......|........x.....x.', vol: -16, pan: -.35 }, { toca: 'conga1', pat: '....x...........', vol: -18, pan: -.35 }, { toca: 'conga3', pat: '............x.x.', vol: -17, pan: -.3 },
      { toca: 'cencerro', pat: 'X...o.x.X...o.x.', vol: -19, pan: .3, desde: .4 }, { toca: 'bombo', pat: '......x.....x...', vol: -9, desde: .3 }, { toca: 'timbalito', pat: '..x...x...x.x...|..x.x...x...x.x.', vol: -18, pan: .2, desde: .5 }, { toca: 'maraca', pat: OCHO, vol: -20, pan: .4 }, { toca: 'metales', que: 'acordes', pat: '............X...|X-....x.........', vol: -12, pan: .1, desde: .45, reg: 66 },
    ],
    partes: {
      A: {
        ac: 'Dm | Dm | Gm | Gm | A7 | A7 | Dm | A7b9', lineas: [
          { toca: 'sordina', vol: -8, pan: .1, notas: `. . a4 - d5 - f5 - | e5 - d5 - a4 - . . | . . bb4 - d5 - g5 - | f5 - d5 - bb4 - . . | . . c#5 - e5 - a5 - | g5 - e5 - c#5 - . . | f5 - - e5 d5 - a4 - | . . . . . . . .` },
        ],
      },
      B: {
        ac: 'Bb7 | Bb7 | A7 | A7 | Bb7 | Bb7 | A7 | A7b9', lineas: [
          { toca: 'metales', vol: -9, pan: .05, notas: `d5' . f5' . ab5 - f5 - | d5 - bb4 - . . . . | c#5' . e5' . g5 - e5 - | c#5 - a4 - . . . . | d5' . f5' . ab5 - f5 - | bb5 - ab5 - f5 - d5 - | a5' . g5' . e5' . c#5' . | a4' . a4' a4' . . . .` },
          { toca: 'flauta', vol: -11, pan: .25, notas: '. . . . . . . . | . . d5 f5 ab5 f5 d5 f5 | . . . . . . . . | . . c#5 e5 g5 e5 c#5 e5 | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .' },
        ],
      },
    },
  },
  hallazgo: {
    nombre: 'La charola', bpm: 100, vol: 7.6, canta: 2, forma: 'AB', sinRelleno: true,
    base: [
      { toca: 'celesta', que: 'arpegio', pat: '1...3...5...4...|2...4...5...3...', vol: -11, pan: .25, reg: 76 }, { toca: 'contrabajo', que: 'bajo', pat: '1.......5.......', vol: -6 }, { toca: 'cuerdas', que: 'colchon', vol: -21, pan: -.15, reg: 62 }, { toca: 'maraca', pat: '..x...x...x...x.', vol: -24, pan: -.3 }, dedos(-19),
    ],
    partes: {
      A: { ac: 'GM9 | AM7/G | GM9 | AM7/G', lineas: [{ toca: 'vibra', vol: -9, pan: -.1, notas: 'b4 - d5 - f#5 - - - | e5 - c#5 - a4 - - - | d5 - f#5 - a5 - - - | g#5 - e5 - - - . .' }] },
      B: { ac: 'Em9 | A13 | CM7 | D7', lineas: [{ toca: 'flauta', vol: -11, pan: .1, notas: 'g5 - f#5 - b4 - - - | c#5 - e5 - g5 - - - | e5 - d5 - b4 - - - | a4 - c5 - f#5 - . .' }] },
    },
  },
  secreto: {
    nombre: 'Detrás del muro', bpm: 88, vol: 6.3, swing: 1, forma: 'AB', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'bajo', pat: '1.....1.5.......|1.....1.7...a...', vol: -4 }, dedos(-14), { toca: 'barrido', pat: 'x.......x.......', vol: -22 }, { toca: 'coro', que: 'colchon', vol: -25, pan: .1, reg: 62 }, { toca: 'triangulo', pat: '................|............o...', vol: -26, pan: .4 },
    ],
    partes: {
      A: { ac: 'Em9 | C7 | Em9 | B7#9', lineas: [{ toca: 'vibra', vol: -7, pan: .15, notas: `. e4 g4 a4 a#4 b4 - . | . bb4 g4 e4 c4 - . . | . e4 g4 b4 d5 f#5 - . | . d#5 - . a4 - . .` }] },
      B: { ac: 'Am9 | D7 | F#o | B7b9', lineas: [{ toca: 'sordina', vol: -11, pan: -.1, notas: `. a4 c5 e5 b5 - - . | a5 - f#5 - c5 - . . | . a4 c5 e5 - c5 a4 . | b4 - d#5 - f#4 - . .` }] },
    },
  },
  tesoro: {
    nombre: 'A partes iguales', bpm: 132, vol: 4.3, swing: 1, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'camina', vol: -3 }, { toca: 'ride', pat: RIDE, vol: -22, pan: .25 }, { toca: 'hhpie', pat: CONTRA, vol: -19, pan: -.2 }, { toca: 'bombojazz', pat: 'x.......x.......', vol: -15 }, { toca: 'tarola', pat: '......o.........|..........o...x.', vol: -19 }, { toca: 'palmas', pat: CONTRA, vol: -19, pan: .1 },
      { toca: 'piano', que: 'acordes', pat: 'x.....x.........|..x.......x.....', vol: -13, pan: -.3, reg: 65 }, { toca: 'metales', que: 'acordes', pat: '................|............X.X.', vol: -14, pan: .2, reg: 67 },
    ],
    partes: {
      A: {
        ac: 'D6 | B7 | Em7 | A7 | D6 | B7 | Em7 A7 | D6', lineas: [
          { toca: 'sordina', vol: -7, pan: .1, en: [0, 2], notas: `. d5 f#5 g5 g#5 a5 - . | . a5 f#5 d#5 b4 - . . | . e5 g5 a5 a#5 b5 - . | a5 - g5 - e5 - . . | . d5 f#5 g5 g#5 a5 - . | b5 - a5 f#5 d#5 - . . | e5 - g5 - c#5 - e5 - | d5 - - . . . . .` },
          { toca: 'clarinete', vol: -7, pan: .1, en: [1, 2], notas: `f#5 - a5 f#5 d5 - b4 . | d#5 f#5 a5 - f#5 - . . | g5 - b5 g5 e5 - d5 . | c#5 e5 g5 - e5 - . . | f#5 - a5 f#5 d5 - b4 . | d#5 f#5 a5 b5 - a5 f#5 . | g5 e5 b4 - c#5 e5 g5 - | f#5 - d5 . . . . .` },
        ],
      },
      B: { ac: 'G6 | G#o7 | D/A | B7 | E7 | E7 | A7 | A7', lineas: [{ toca: 'sax', vol: -8, pan: -.1, notas: `b4 - d5 - g4 - b4 - | b4 - d5 - g#4 - b4 - | a4 - d5 - f#5 - d5 - | d#5 - b4 - . . . . | g#4' . b4' . d5 - e5 - | d5 - b4 - g#4 - . . | g4' . a4' . c#5 - e5 - | g5 - e5 - c#5 - a4 -` }] },
    },
  },
  gloria: {
    nombre: 'Nos vamos con el pan', bpm: 138, vol: 4.2, canta: 2.5, swing: 1, forma: 'AABA', sinRelleno: true,
    base: [
      { toca: 'contrabajo', que: 'camina', vol: -3 }, { toca: 'ride', pat: RIDE, vol: -20, pan: .25 }, { toca: 'hhpie', pat: CONTRA, vol: -18, pan: -.2 }, { toca: 'bombojazz', pat: 'x.....x.x.......', vol: -12 }, { toca: 'tarola', pat: '....X.o.....X.o.', vol: -14 }, { toca: 'palmas', pat: CONTRA, vol: -16 },
      { toca: 'piano', que: 'acordes', pat: '..x...x...x...x.', vol: -15, pan: -.3, reg: 66 }, { toca: 'trombon', que: 'bajo', pat: '1.......5.......', vol: -14, pan: .3, reg: 48 }, { toca: 'metales', que: 'acordes', pat: '............X.X.|..X...X.........', vol: -12, pan: .2, reg: 66 },
    ],
    partes: {
      A: {
        ac: 'A6 | A6 | D9 | A6 | F#7 | B7 | E7 | A6', lineas: [
          { toca: 'metales', vol: -7, pan: .05, notas: `. a4 c#5 d5 d#5 e5 - . | . e5 f#5 e5 c#5 - a4 . | . f#4 a4 c5 d5 f#5 - . | e5 - c#5 - a4 - . . | . f#5 e5 c#5 a#4 - c#5 . | d#5 - f#5 - b4 - . . | . g#4 b4 d5 e5 g#5 - . | a5 - - . . . . .` },
          { toca: 'flauta', vol: -10, pan: .3, notas: `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . a5/b5 c#6 - . | . . . . . . . . | . . . . b5/c#6 d#6 - . | . . . . . . . . | . . . . e6' . a5' .` },
        ],
      },
      B: { ac: 'D6 | D#o7 | A/E | F#7 | Bm7 | E7 | A6 | E7', lineas: [{ toca: 'sax', vol: -7, pan: -.1, notas: `f#4 - a4 - d5 - a4 - | f#4 - a4 - c5 - a4 - | e4 - a4 - c#5 - e5 - | e5 - c#5 - a#4 - . . | d5 - b4 - f#4 - b4 - | d5 - g#4 - b4 - e5 - | c#5 - - - . . . . | e5' . e5' . g#5 - b4 -` }] },
    },
  },

  // ======== La fuga
  fuga: {
    nombre: '¡Córrele!', bpm: 172, vol: 4.1, canta: 4.5, forma: 'AABB',
    base: [
      { toca: 'bajo', que: 'bajo', pat: '1.1.1.1.1.1.1.1.|1.1.1.1.5.5.7.a.', vol: -4 }, { toca: 'bombo', pat: 'x.....x.x.......|x.....x.x.x.....', vol: -6 }, { toca: 'tarola', pat: '....X.......X...|....X.......X.xx', vol: -8 }, { toca: 'hh', pat: OCHO, vol: -18, pan: .2 }, { toca: 'pandero', pat: '..x...x...x...x.', vol: -19, pan: -.3 },
      { toca: 'apagada', que: 'acordes', pat: 'xxxxX.xxxxxxX.xx', vol: -15, pan: .35, reg: 59 }, { toca: 'organo', que: 'acordes', pat: '..x...x...x...x.', vol: -16, pan: -.3, reg: 65 }, { toca: 'metales', que: 'acordes', pat: '................|X.....X.........|................|..........X.X.X.', vol: -11, pan: .15, reg: 66 },
    ],
    partes: {
      A: {
        ac: 'Em | Em | Am | Em | C7 | B7 | Em | B7#9', lineas: [
          { toca: 'electrica', vol: -8, pan: -.05, notas: `e4' e4 g4 a4 a#4 b4 - . | e5 - d5 b4 g4 - e4 . | a4' a4 c5 d5 d#5 e5 - . | b4 - g4 - e4 - . . | c5' c5 e5 - bb4 - g4 . | b4' b4 d#5 - a4 - f#4 . | e4' e4 g4 a4 a#4 b4 - . | d5/d#5 f#5 - d#5 b4 - . .` },
          { toca: 'sordina', vol: -10, pan: .2, en: [1, 2], notas: `. . . . . . . . | . . . . . b5/g5 e5 . | . . . . . . . . | . . . . . e5/g5 b5 . | . . . . . . . . | . . . . . a5/f#5 d#5 . | . . . . . . . . | f#5' . f#5' . d#5' . b4' .` },
        ],
      },
      B: {
        ac: 'Am | D7 | G | C | F#o | B7 | Em | B7b9', lineas: [
          { toca: 'metales', vol: -8, pan: .05, notas: `e5 - - c5 - - a4 - | f#5 - - d5 - - a4 - | d5 - - b4 - - g4 - | e5 - - c5 - - g4 - | a4' . c5' . e5 - a5 - | f#5 - d#5 - b4 - a4 - | g4 - b4 - e5 - - - | d#5' . f#5' . a5' . c6' .` },
          { toca: 'cuerdas', vol: -14, pan: -.2, notas: 'a4 b4 c5 e5 a5 e5 c5 b4 | a4 b4 d5 f#5 a5 f#5 d5 a4 | g4 b4 d5 g5 b5 g5 d5 b4 | g4 c5 e5 g5 c6 g5 e5 c5 | a4 c5 e5 a5 e5 c5 a4 c5 | b4 d#5 f#5 a5 f#5 d#5 b4 a4 | g4 b4 e5 g5 b5 g5 e5 b4 | d#5 f#5 a5 c6 a5 f#5 d#5 c5' },
        ],
      },
    },
  },

  // ======== Los jefes, una por familia
  jefe_command: {
    nombre: 'El comandante', bpm: 138, vol: 3.9, canta: 2, forma: 'AABB',
    base: [
      { toca: 'tarola', pat: 'X.oxX.oxX.oxXxxx|X.oxX.oxXoxoXxxx', vol: -11 }, { toca: 'bombo', pat: 'x.......x.......', vol: -6 }, { toca: 'tuba', que: 'bajo', pat: '1...5...1...5...|1...5...1.a.a...', vol: -4 }, { toca: 'timbal', que: 'bajo', pat: '1...............|1.......1.1.1...', vol: -7, reg: 40 }, { toca: 'metales', que: 'acordes', pat: 'X...x.x.X.......|X...x.x.X...X.X.', vol: -12, pan: .2, reg: 62 },
      { toca: 'bajo', que: 'bajo', pat: '1.1.1.1.1.1.1.1.', vol: -8, desde: .84 }, { toca: 'electrica', que: 'bajo', pat: '1---....1---5-7-', vol: -12, pan: -.35, desde: .84, reg: 45 }, { toca: 'hhabierto', pat: 'x...x...x...x...', vol: -21, pan: .2, desde: .95 },
    ],
    partes: {
      A: { ac: 'Cm | Cm | Ab | G7 | Cm | Cm | Do | G7', lineas: [{ toca: 'trombon', vol: -7, pan: .05, notas: `c3' . c3' eb3' g3 - - - | f3 - eb3 - d3 - c3 - | c3' . c3' eb3' ab3 - - - | g3 - f3 - d3 - b2 - | c3' . c3' eb3' g3 - - - | c4 - bb3 - g3 - eb3 - | f3 - ab3 - d3 - f3 - | g3 - - - . . . .` }, { toca: 'sordina', vol: -10, pan: .25, en: [1, 2], notas: `. . . . . . g5' g5' | . . . . g5/f5 eb5 - . | . . . . . . ab5' ab5' | . . . . g5/f5 d5 - . | . . . . . . g5' g5' | . . . . g5/f5 eb5 - . | . . . . . . . . | g5' . g5' g5' g5' . . .` }] },
      B: { ac: 'Fm | Cm | Fm | Cm | Ab | Eb/G | Do | G7b9', lineas: [{ toca: 'metales', vol: -7, pan: .05, notas: `ab4 - - c5 - - f5 - | eb5 - - c5 - - g4 - | ab4 - c5 - f5 - g5 - | eb5 - - - . . c5' c5' | c5 - - eb5 - - ab5 - | g5 - - eb5 - - bb4 - | d5' . f5' . ab5 - f5 - | g5 - - - b4 - d5 -` }] },
    },
  },
  jefe_finance: {
    nombre: 'Números rojos', bpm: 126, vol: 5.5, canta: 2, forma: 'AABB',
    base: [
      // Tango: todo cortado, y el arrastre antes del uno.
      { toca: 'contrabajo', que: 'bajo', pat: '1...5...1...5..a|1...5...1..a..a.', vol: -2 }, { toca: 'piano', que: 'acordes', pat: 'X...x...x...x.x.|X.....x.....x...', vol: -10, pan: -.25, reg: 57 }, { toca: 'cuerdas', que: 'acordes', pat: '..x...x...x...x.', vol: -14, pan: .3, reg: 64 }, { toca: 'bombo', pat: 'x.....x.x.....x.', vol: -8 }, { toca: 'tarola', pat: '....x.......x.xx', vol: -12 }, { toca: 'aro', pat: 'x.xx..x.x.xx..x.', vol: -18, pan: .3 },
      { toca: 'metales', que: 'acordes', pat: '..............X.|X...............', vol: -11, pan: .15, desde: .84, reg: 65 }, { toca: 'hh', pat: DIECISEIS, vol: -19, pan: .2, desde: .9 },
    ],
    partes: {
      A: { ac: 'Dm | Dm | Gm | A7b9 | Dm | Bb7 | Eo | A7b9', lineas: [{ toca: 'acordeon', vol: -7, pan: .05, notas: `d5' . d5' e5/f5 - . a4 . | d5 c#5 d5 e5 f5 - d5 . | g5' . g5' a5/bb5 - . g5 . | a5 - g5 e5 c#5 - . . | f5' . f5' g5/a5 - . f5 . | ab5 - f5 - d5 - bb4 - | g5/f5 e5 - d5 bb4 - g4 . | a4 c#5 e5 g5 bb5 - a5 .` }] },
      B: { ac: 'BbM7 | A7 | Dm | D7b9 | Gm | Dm/A | E7 | A7b9', lineas: [{ toca: 'cuerdas', vol: -9, pan: -.15, notas: `d5 - - - f5 - a5 - | g5 - - - e5 - c#5 - | f5 - - - d5 - a4 - | c5 - - - eb5 - f#5 - | g5 - - - bb4 - d5 - | f5 - - - a4 - d5 - | g#5 - - - e5 - d5 - | c#5 - e5 - g5 - bb5 -` }, { toca: 'acordeon', vol: -12, pan: .15, en: [1, 2], notas: `. . . . . . f5/d5 bb4 | . . . . . . e5/c#5 a4 | . . . . . . a5/f5 d5 | . . . . . . f#5/eb5 c5 | . . . . . . g5/d5 bb4 | . . . . . . f5/d5 a4 | . . . . . . e5/d5 b4 | a4' . a4' . a4' a4' a4' .` }] },
    },
  },
  jefe_tech: {
    nombre: 'El sistema', bpm: 140, vol: 4.7, canta: 6, forma: 'AABB',
    base: [
      { toca: 'bajo', que: 'bajo', pat: '1.1181.11.1181.7|1.1181.11.11857a', vol: -4 }, { toca: 'bombo', pat: 'x...x...x...x...', vol: -6 }, { toca: 'palmas', pat: '....x.......x...', vol: -12 }, { toca: 'hhabierto', pat: '..x...x...x...x.', vol: -19, pan: .25 }, { toca: 'hh', pat: DIECISEIS, vol: -21, pan: -.2 }, { toca: 'marimba', que: 'arpegio', pat: '1.2.3.4.1.2.3.4.|4.3.2.1.4.3.2.1.', vol: -11, pan: .3, reg: 68 },
      { toca: 'organo', que: 'arpegio', pat: '1213142313243412', vol: -16, pan: -.3, desde: .72, reg: 70 }, { toca: 'electrica', que: 'bajo', pat: '1---....1---....', vol: -12, pan: .35, desde: .84, reg: 46 },
    ],
    partes: {
      A: { ac: 'Fm | Fm | Db | Eb | Fm | Fm | Gbm | C7', lineas: [{ toca: 'organo', vol: -8, pan: .05, notas: `f5' . f5' . ab5' . f5' . | c5' . eb5' . f5 - . . | db5' . db5' . f5' . ab5' . | g5' . eb5' . bb4 - . . | f5' . f5' . ab5' . c6' . | b5' . bb5' . f5 - . . | a5' . gb5' . db5 - . . | e5' . g5' . bb5' . c5' .` }] },
      B: { ac: 'Bbm | Fm | Bbm | C7 | Bbm | Fm | Gb | C7b9', lineas: [{ toca: 'metales', vol: -8, pan: .05, notas: `db5 - - bb4 - - f5' . | c5 - - ab4 - - f4' . | db5 - - f5 - - bb5' . | g5 - - e5 - - c5' . | db5 - - bb4 - - f5' . | c5 - - ab4 - - c5' . | db5 - - bb4 - - gb4' . | g4' . bb4' . db5' . e5' .` }, { toca: 'celesta', vol: -14, pan: .35, notas: `. . . . f6' . db6' . | . . . . f6' . c6' . | . . . . f6' . db6' . | . . . . e6' . c6' . | . . . . f6' . db6' . | . . . . f6' . c6' . | . . . . f6' . bb5' . | . . . . e6' . db6' .` }] },
    },
  },
  jefe_war: {
    nombre: 'Artillería pesada', bpm: 146, vol: 0.3, canta: 7.5, forma: 'AABB',
    base: [
      { toca: 'electrica', que: 'bajo', pat: '1.1.1-1.1.1.3-4-|1.1.1-1.5-4-3-a-', vol: -6, pan: -.3, reg: 42 }, { toca: 'electrica', que: 'bajo', pat: '1.1.1-1.1.1.3-4-|1.1.1-1.5-4-3-a-', vol: -8, pan: .35, reg: 49 }, { toca: 'bajo', que: 'bajo', pat: '1.1.1.1.1.1.3.4.|1.1.1.1.5.4.3.a.', vol: -5 }, { toca: 'bombo', pat: 'x.x...x.x.x...x.', vol: -5 }, { toca: 'tarola2', pat: '....X.......X...|....X.......X.xx', vol: -7 }, { toca: 'hhabierto', pat: 'x...x...x...x...', vol: -17, pan: .2 },
      { toca: 'timbal', que: 'bajo', pat: '1.......1.......', vol: -8, reg: 40, desde: .8 }, { toca: 'metales', que: 'acordes', pat: 'X.......X.......|X.......X.....X.', vol: -11, pan: .1, desde: .84, reg: 62 },
    ],
    partes: {
      A: { ac: 'Em | Em | G | A | Em | Em | C | B7', lineas: [{ toca: 'metales', vol: -8, pan: .1, notas: `. . . . . . b4' b4' | e5 - - d5 b4 - . . | . . . . . . d5' d5' | c#5 - - e5 a4 - . . | . . . . . . b4' b4' | e5 - g5 - f#5 - e5 - | e5 - - c5 g4 - . . | d#5 - f#5 - b4 - . .` }] },
      B: { ac: 'C | D | Em | Em | C | D | F#o | B7b9', lineas: [{ toca: 'electrica', vol: -8, pan: 0, notas: `e5 - - g5 - - e5 - | f#5 - - a5 - - f#5 - | g5 - f#5 e5 b4 - . . | e4/g4 a4/b4 d5/e5 g5 - . . . | e5 - - g5 - - c5 - | f#5 - - d5 - - a5 - | c5 - e5 - a5 - c5 - | b4 d#5 f#5 a5 c5 a5 f#5 d#5` }, { toca: 'coro', vol: -14, pan: -.1, notas: 'g4 - - - c5 - - - | a4 - - - d5 - - - | b4 - - - e5 - - - | b4 - - - g4 - - - | g4 - - - c5 - - - | a4 - - - f#5 - - - | e5 - - - c5 - - - | d#5 - - - b4 - - -' }] },
    },
  },
  jefe_bakery: {
    nombre: 'La masa se levanta', bpm: 148, vol: 5.1, canta: 1, forma: 'AABB',
    base: [
      // Banda de pueblo enojada: tuba, clarinetes y tarola a todo lo que da.
      { toca: 'tuba', que: 'bajo', pat: '1...5...1...5...|1...5...1.a.a...', vol: -3 }, { toca: 'trombon', que: 'acordes', pat: '..x...x...x...x.', vol: -12, pan: .25, reg: 54 }, { toca: 'bombo', pat: 'x...x...x...x...', vol: -7 }, { toca: 'tarola', pat: '..X.ooX...X.ooX.|..X.ooX.xxxxX.X.', vol: -11 }, { toca: 'platillo', pat: 'o...............', vol: -18, pan: .3 }, { toca: 'castanuela', pat: 'x.xxx.xxx.xxx.xx', vol: -21, pan: -.4 },
      { toca: 'guitarra', que: 'acordes', pat: '..x...x...x...x.', vol: -15, pan: -.3, reg: 64 }, { toca: 'acordeon', que: 'arpegio', pat: '1.2.3.4.3.2.3.4.', vol: -14, pan: -.2, desde: .84, reg: 72 }, { toca: 'hh', pat: OCHO, vol: -19, pan: .2, desde: .8 },
    ],
    partes: {
      A: { ac: 'Am | Am | E7 | E7 | E7b9 | E7b9 | Am | Am', lineas: [{ toca: 'clarinete', vol: -6, pan: .1, notas: `e5/f5 e5 d#5 e5 c5 - a4 - | a4/b4 c5 b4 a4 e5 - . . | d5/e5 d5 c#5 d5 b4 - g#4 - | g#4/a4 b4 a4 g#4 e5 - . . | f5/g5 f5 e5 f5 d5 - b4 - | b4/c5 d5 f5 g#5 b5 - . . | a5/b5 a5 g#5 a5 e5 - c5 - | a4' . e5' . a5' . . .` }, { toca: 'metales', vol: -12, pan: .2, desde: .8, notas: `. . . . . . c5' c5' | . . . . . . e5' e5' | . . . . . . d5' d5' | . . . . . . e5' e5' | . . . . . . d5' d5' | . . . . . . f5' f5' | . . . . . . e5' e5' | a4' . e5' . a5' . . .` }] },
      B: { ac: 'Dm | Am | Bo | Am | Dm | Am | E7 | Am', lineas: [{ toca: 'acordeon', vol: -7, pan: .05, notas: `f5 - a5 f5 d5 - f5 d5 | e5 - a5 e5 c5 - e5 c5 | d5 - f5 d5 b4 - d5 b4 | c5 b4 c5 d5 e5 - . . | f5/g5 a5 f5 d5 a4 - d5 f5 | e5/f5 e5 c5 a4 e4 - a4 c5 | b4 - d5 - g#5 - b5 - | a5' . a5' . a5' . . .` }, { toca: 'clarinete', vol: -11, pan: .25, en: [1, 2], notas: `d5/e5/d5 a4 - . . . . . | c5/d5/c5 a4 - . . . . . | b4/c5/b4 f4 - . . . . . | . . . . a5/g#5 a5 b5 a5 | d5/e5/d5 a4 - . . . . . | c5/d5/c5 a4 - . . . . . | . . . . . . . . | . . . . . . . .` }] },
    },
  },
  jefe_vault: {
    nombre: 'Mil llaves', bpm: 132, vol: 2.7, canta: 6.5, forma: 'AABB',
    base: [
      // Tres, tres y dos: las muescas de la cerradura.
      { toca: 'piano', que: 'bajo', pat: '1..1..8.1..1..5.|1..1..8.1..1.a..', vol: -6, reg: 38 }, { toca: 'celesta', que: 'arpegio', pat: '1..3..5.1..4..5.', vol: -12, pan: .3, reg: 76 }, { toca: 'bombo', pat: 'x..x..x.x..x..x.', vol: -7 }, { toca: 'tarola', pat: '....X.......X...|....X.......X..x', vol: -10 }, { toca: 'claves', pat: 'x..x..x.x..x..x.', vol: -18, pan: .35 }, { toca: 'timbal', que: 'bajo', pat: '1..1..1.........', vol: -9, reg: 40 }, { toca: 'coro', que: 'colchon', vol: -18, pan: -.1, reg: 62 },
      { toca: 'hh', pat: DIECISEIS, vol: -20, pan: .2 }, { toca: 'electrica', que: 'bajo', pat: '1..1..8.1..1..5.', vol: -12, pan: -.35, desde: .84, reg: 47 }, { toca: 'metales', que: 'acordes', pat: 'X..x..x.........', vol: -12, pan: .15, desde: .84, reg: 64 },
    ],
    partes: {
      A: { ac: 'Bbm | Bbm | Gb | F7b9 | Bbm | Bbm | Ebm | F7b9', lineas: [{ toca: 'cuerdas', vol: -8, pan: -.1, notas: `bb4 - - db5 - - f5 - | e5 - - f5 - - db5 - | bb4 - - db5 - - gb5 - | f5 - - eb5 - - a4 - | bb4 - - db5 - - f5 - | ab5 - - gb5 - - f5 - | eb5 - - gb5 - - bb5 - | a5 - - - - - . .` }] },
      B: { ac: 'Ebm | Bbm | Ebm | F7 | Gb | Db/F | Co | F7b9', lineas: [{ toca: 'metales', vol: -7, pan: .1, notas: `gb4 - - bb4 - - eb5 - | db5 - - bb4 - - f4 - | gb4 - - bb4 - - eb5 - | c5 - - a4 - - f5 - | db5 - - bb4 - - gb5 - | f5 - - db5 - - ab4 - | eb5 - - gb5 - - c5 - | a4' . c5' . eb5' . gb5' .` }] },
    },
  },
  jefe_riot: {
    nombre: 'Muro de escudos', bpm: 116, vol: 3.0, canta: 5, swing: .3, fino: true, forma: 'AABB',
    base: [
      // Pisotón, pisotón, palma.
      { toca: 'bombo', pat: 'x...x.....x.x...|x...x.....x.....', vol: -4 }, { toca: 'tom3', pat: 'x...x...........|x...x.......xxx.', vol: -6, pan: -.2 }, { toca: 'palmas', pat: '........X.......', vol: -7 }, { toca: 'tarola2', pat: '........X.......|........X.....ox', vol: -8 }, { toca: 'bajo', que: 'bajo', pat: '1...1..1..3.4...|1...1..1..a.a...', vol: -4 }, { toca: 'electrica', que: 'bajo', pat: '1---1..1--3-4---|1---1..1--7-5---', vol: -8, pan: .3, reg: 44 }, { toca: 'hh', pat: DIECISEIS, vol: -19, pan: .2 },
      { toca: 'tuba', que: 'bajo', pat: '1...1.....3.4...', vol: -9, desde: .72 }, { toca: 'metales', que: 'acordes', pat: 'X...X...........|X...X.....X.X...', vol: -11, pan: .1, desde: .84, reg: 60 }, { toca: 'cencerro', pat: 'x...x...x...x...', vol: -20, pan: -.35, desde: .9 },
    ],
    partes: {
      A: { ac: 'Gm | Gm | Gm | D7#9', lineas: [{ toca: 'coro', vol: -7, pan: 0, notas: `g4' . g4' . . . . . | bb4' . g4' . . . . . | g4' . g4' . . . . . | c5 - bb4 - a4 - f#4 -` }, { toca: 'metales', vol: -10, pan: .15, en: [1, 2], notas: `. . . . g4/bb4 c5 c#5/d5 . | . . . . d5/c5 bb4 g4 . | . . . . g4/bb4 c5 c#5/d5 . | f5 - - - d5 - - -` }] },
      B: { ac: 'Eb7 | D7#9 | Gm | Gm | Eb7 | D7#9 | Gm | D7#9', lineas: [{ toca: 'electrica', vol: -8, pan: -.05, notas: `bb4 - - db5 - eb5 - . | a4 - - c5 - d5 - . | g5 - f5/d5 - bb4 - g4 . | . g4/bb4 c5/c#5 d5 - . . . | bb4 - - db5 - g5 - . | f#5 - - a5 - c5 - . | bb4 g4 - d4 g4 - . . | f#4 a4 c5 f5 - d5 - .` }] },
    },
  },
  jefe_wealth: {
    nombre: 'Alta sociedad', bpm: 144, vol: 3.0, canta: 6.5, forma: 'AABB',
    base: [
      // Salón de gala con batería: el piano corre y las cuerdas contestan.
      { toca: 'piano', que: 'arpegio', pat: '1324354513243545', vol: -12, pan: -.25, reg: 64 }, { toca: 'contrabajo', que: 'bajo', pat: '1...3...5...a...|1...5...3...a...', vol: -2 }, { toca: 'pizz', que: 'acordes', pat: '....x.......x...|....x...x...x...', vol: -12, pan: .3, reg: 67 }, { toca: 'bombo', pat: 'x.......x.x.....', vol: -7 }, { toca: 'tarola', pat: '....X..o.o..X...', vol: -11 }, { toca: 'hh', pat: DIECISEIS, vol: -21, pan: .2 }, { toca: 'triangulo', pat: 'o.......o.......', vol: -25, pan: .4 },
      { toca: 'bajo', que: 'bajo', pat: '1.1.3.3.5.5.a.a.', vol: -9, desde: .8 }, { toca: 'metales', que: 'acordes', pat: 'X...............|X.......X.X.....', vol: -12, pan: .15, desde: .84, reg: 65 }, { toca: 'timbal', que: 'bajo', pat: '1...............', vol: -8, desde: .84, reg: 40 },
    ],
    partes: {
      A: { ac: 'Cm | G7/B | Cm | Ab | Fm | G7 | Cm | G7b9', lineas: [{ toca: 'cuerdas', vol: -8, pan: .05, notas: `g5' . g5' . eb5/f5 g5 c5' . | f5' . f5' . d5/eb5 f5 b4' . | eb5/f5 g5 ab5 g5 c6 - g5 . | ab5 - g5 f5 eb5 - c5 . | f5/g5 ab5 c6 ab5 f5 - c5 . | d5/eb5 f5 g5 f5 b5 - g5 . | c6/b5 c6/g5 eb5/g5 c5 - . . . | b4' . d5' . f5' . ab5' .` }] },
      B: { ac: 'Eb | Bb7/D | Cm | G7 | Ab | Eb/G | D7 | G7b9', lineas: [{ toca: 'clarinete', vol: -8, pan: .1, notas: `bb5 - g5 - eb5 - g5 . | ab5 - f5 - d5 - bb4 . | g5 - eb5 - c5 - eb5 . | f5 - d5 - b4 - g4 . | c5 eb5 ab5 c6 - ab5 eb5 . | bb4 eb5 g5 bb5 - g5 eb5 . | a5 - f#5 - d5 - c5 - | b4 d5 f5 ab5 g5 f5 d5 b4` }, { toca: 'metales', vol: -11, pan: .2, desde: .72, notas: `. . . . . . eb5' eb5' | . . . . . . d5' d5' | . . . . . . c5' c5' | . . . . . . b4' b4' | . . . . . . c5' c5' | . . . . . . bb4' bb4' | c5' . c5' . d5' . d5' . | f5 - - - d5 - - -` }] },
    },
  },
} satisfies Record<string, Cancion>;
export type Tema = keyof typeof CANCIONES;
export const TEMAS = Object.keys(CANCIONES) as Tema[];
