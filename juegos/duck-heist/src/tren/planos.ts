// Los treinta y dos vagones de pelea del tren, ocho por tramo, y los cuatro del subjefe y el minijefe, que necesitan el centro libre.
// Mismas reglas que las salas del banco (src/salas/planos.ts): 17 por 9 por dentro, una letra por familia de mueble,
// y siempre libres el pasillo de puerta a puerta, el centro y las entradas. Aquí solo se escribe la mitad izquierda.

const voltea = (f: string) => [...f].reverse().join('');
/** La mitad derecha es el espejo de la izquierda, como los asientos de un vagón. */
const par = (l: string[]) => l.map(f => `${f}.${voltea(f)}`);
/** La mitad derecha es la izquierda dada media vuelta: el pasillo serpentea. */
const gira = (l: string[]) => l.map((f, i) => `${f}.${voltea(l[8 - i])}`);
const O = '........';

export const PLANOS_TREN: Record<string, string[]>[] = [
  { // Equipaje: 0 baúl parado · 3 maletita · 4 baúl · 8 estante · 9 maleta · A mostrador · B diablito · D jaula · F huacal · I pila de maletas · J saco de correo
    'q-estantes': par(['.88.88..', O, '..44.44.', O, O, O, '..99.99.', O, '.JJ.JJ..']),
    'q-pasillo': gira(['B.......', '..IIII..', O, '....9.4.', O, '...4.9..', O, '..IIII..', '.J.J....']),
    'q-jaulas': par(['J.......', '..D..D..', O, '...F.F..', O, '...F.F..', O, '..D..D..', 'J.......']),
    'q-montones': par([O, '.II.....', '..I..99.', '.....9..', O, '.....9..', '..I..99.', '.II.....', O]),
    'q-correo': par(['JJ......', 'J...J...', '....JJ..', O, O, O, '..33.3..', O, 'A.A.A...']),
    'q-mudanza': gira(['4.4.4...', O, '.B..0...', '....0...', O, '..44....', '..4..F..', O, '8.8.8...']),
    'q-diablitos': par(['8.......', '...B....', '.....B..', '..B.....', O, '..B.....', '.....B..', '...B....', '8.......']),
    'q-torres': par([O, '..0..0..', '..9..9..', O, O, O, '..I..I..', '..3..3..', O]),
  },
  { // Pasajeros: 0 asiento · 3 maleta de mano · 4 banca · 8 portaequipaje · A mesita · B carrito de dulces · F sillón · G helecho · H lámpara · I litera
    'p-mesitas': par(['.FAF....', O, '..FAF...', O, O, O, '..FAF...', O, '.FAF....']),
    'p-bancas': par([O, '.44.44..', O, '..44.4..', O, '..44.4..', O, '.44.44..', O]),
    'p-literas': par(['II.II...', O, '....H...', '..3..3..', O, '..3..3..', '....H...', O, 'II.II...']),
    'p-lamparas': par(['G.......', '..H..H..', O, '...F.F..', O, '...F.F..', O, '..H..H..', 'G.......']),
    'p-zigzag': gira([O, '.000....', '....A...', '.....F..', O, '..F.....', '...A....', '....000.', O]),
    'p-gabinetes': par(['..8..8..', '..F..F..', O, '...4....', O, '...4....', O, '..F..F..', '..8..8..']),
    'p-carrito': gira(['FF.FF...', O, '.A..B...', O, O, O, '..B..A..', O, '..44.4..']),
    'p-cortinas': par([O, '..I.I...', '..I.I...', O, O, O, '..0.0...', '..0.0...', O]),
  },
  { // Comedor: 0 estufa · 2 carrito de postres · 4 mesa con mantel · 8 alacena · A mesa chica · B carrito de servicio · C refrigerador · E cafetera · F banquito · G florero · I barra
    'c-mesas': par([O, '..F4F...', O, '...F4F..', O, '...F4F..', O, '..F4F...', O]),
    'c-barra': par(['8.8.8...', O, '..IIII..', '..F..F..', O, '..F..F..', '..IIII..', O, O]),
    'c-cocina': par(['0.0.0...', O, '..AA.A..', O, O, O, '..AA.A..', O, 'C.E.C...']),
    'c-floreros': par(['G.......', '..A..A..', '.F..F...', O, O, O, '.F..F...', '..A..A..', 'G.......']),
    'c-vajilla': gira(['88.88...', O, '....2.2.', '..B.....', O, '.....B..', '.2.2....', O, '...0.0..']),
    'c-fiesta': par([O, '.4.4.4..', O, '..2..2..', O, '..2..2..', O, '.4.4.4..', O]),
    'c-despensa': par(['CC......', 'C...I...', '....I...', '....I...', O, '....I...', '....I...', 'C...I...', 'CC......']),
    'c-cafe': gira(['E.......', '..FAF...', O, '...A.G..', O, '..G.A...', O, '...FAF..', '0.0.....']),
  },
  { // Máquina: 0 fogón · 4 montón de carbón · 8 válvulas · 9 costal de carbón · A banco de herramientas · B carretilla · D engrane · E bomba · F barrilito · H tubo · I manómetros · J tanque
    'm-carbon': par(['44......', '4...9...', '...99...', O, O, O, '...99...', '4...9...', '44......']),
    'm-tubos': par(['..H..H..', '..H..H..', O, '.....H..', O, '.....H..', O, '..H..H..', '..H..H..']),
    'm-calderas': par(['J.J.....', O, '..00.0..', O, O, O, '..II.I..', O, 'J.J.....']),
    'm-engranes': gira(['D...D...', O, '..B...B.', '....F...', O, '...F....', '.B...B..', O, '8.8.8...']),
    'm-valvulas': par(['.88.88..', O, '...F.F..', '..F.....', O, '..F.....', '...F.F..', O, '.88.88..']),
    'm-tender': gira(['4444....', O, '....44..', '.....4..', O, '..4.....', '..44....', O, '....A.A.']),
    'm-bombas': par([O, '..E..J..', '..H..H..', O, O, O, '..H..H..', '..J..E..', O]),
    'm-manometros': par(['I.......', '..D.I...', O, '..9..9..', O, '..9..9..', O, '..D.I...', 'I.......']),
  },
];
/** El vagón del subjefe y el del minijefe en cada tramo: muebles a los lados y el centro despejado. */
export const DESPEJADOS: Record<string, string[]>[] = [
  { 'q-despejado': par(['88.4....', '8.......', '..J.....', O, O, O, '..J.....', '8.......', '88.4....']) },
  { 'p-despejado': par(['II.G....', 'I.......', '..F.....', O, O, O, '..F.....', 'I.......', 'II.G....']) },
  { 'c-despejado': par(['88.C....', '8.......', '..F.....', O, O, O, '..F.....', '8.......', '00.0....']) },
  { 'm-despejado': par(['JJ.H....', 'J.......', '..F.....', O, O, O, '..F.....', '4.......', '44.4....']) },
];
/** Los techos: 5 es una chimenea y 9 un respiradero. Van a la mitad de lo que hay adentro, para que siempre quede una chimenea cerca. */
export const TECHOS: Record<string, string[]> = {
  't-hilera': ['.................', '...5.......5.....', '.......9.........', '.................', '.................', '.................', '.........9.......', '.....5.......5...', '.................'],
  't-salteado': ['.................', '..9...5......9...', '.................', '...........5.....', '.................', '.....5...........', '.................', '...9......5...9..', '.................'],
  't-esquinas': ['......9..........', '..5.........5....', '.................', '.......5.........', '.................', '.........5.......', '.................', '....5.........5..', '..........9......'],
  't-escalon': ['.................', '....5....5.......', '...........9.....', '..9..............', '.................', '..............9..', '.....9...........', '.......5....5....', '.................'],
};
