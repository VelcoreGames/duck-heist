// Las cuarenta y ocho salas de pelea, ocho por piso, dibujadas a mano.
// Cada letra es una familia de muebles del piso (0 a 9 y A a J, como en FLOOR_PROP_NAMES); el punto es suelo.
// Se dibujan para la sala de PC (17 por 9 por dentro). En otros anchos cada grupo se mueve entero, sin separarse.
// Siempre quedan libres la cruz de puerta a puerta, el centro y la entrada de cada puerta.

import { DESPEJADOS, PLANOS_TREN, TECHOS } from '../tren/planos';
import { esTren, seVeComo, tramo } from '../tren/tren';

export const PLANOS: Record<string, string[]>[] = [
  { // Entrada: 0 cajero · 1 cordones · A mostrador · E turnos · F sillón · G planta · H fuente · I escritorio
    'e-ventanillas': ['G...E.......E...G', '.................', '.IAIAI.....IAIAI.', '.................', '.................', '.................', '..1111.....1111..', '.................', '..1111.....1111..'],
    'e-espera': ['0.0...........0.0', '.................', '..FF.FF...FF.FF..', '....G.......G....', '.................', '....G.......G....', '..FF.FF...FF.FF..', '.................', 'I...............I'],
    'e-plaza': ['..G...........G..', '.................', '..F...F...F...F..', '....H.......H....', '.................', '....H.......H....', '..F...F...F...F..', '.................', '..G...........G..'],
    'e-cajeros': ['E...............E', '.................', '...00..0.0..00...', '...00.......00...', '.................', '...00.......00...', '...00..0.0..00...', '.................', 'G...............G'],
    'e-diagonal': ['......G....0.0.0.', '.1...............', '..11.......AI....', '....11......I....', '.................', '....I......11....', '....IA.......11..', '...............1.', '.0.0.0....G......'],
    'e-recepcion': ['.0.0.0.....G...G.', '.................', '..IIII......F.F..', '..I..........H...', '.................', '..I..........G...', '..IIII......F.F..', '.................', '.E.E.E.....G...G.'],
    'e-jardin': ['.................', '..G..G.....G..G..', '.................', '...FG.......GF...', '.................', '...FG.......GF...', '.................', '..G..G.....G..G..', '.................'],
    'e-serpentina': ['...........IAIAI.', '..1111...........', '.................', '...1111....F.F...', '.................', '...F.F....1111...', '.................', '...........1111..', '.IAIAI...........'],
  },
  { // Oficinas: 0 computadora · 8 archivero · B carrito · C casilleros · E copiadora · F silla · G planta · I pizarrón · J servidor
    'o-cubiculos': ['.................', '..0808.....8080..', '..F.F.......F.F..', '.....G.....G.....', '.................', '.....G.....G.....', '..0808.....8080..', '..F.F.......F.F..', '.................'],
    'o-archivo': ['G...............G', '..8..8.....8..8..', '..8..8.....8..8..', '..B..8.....8..B..', '.................', '..8..B.....B..8..', '..8..8.....8..8..', '..8..8.....8..8..', 'G...............G'],
    'o-juntas': ['.I.............I.', '.................', '..F0F.B...B.F0F..', '..F0F.......F0F..', '.................', '..F0F.......F0F..', '..F0F.B...B.F0F..', '.................', 'E.....G...G.....E'],
    'o-servidores': ['C.....J...J.....C', '..JJ.......JJ....', '....J........J...', '.....J........J..', '.................', '..J........J.....', '...J........J....', '....JJ.......JJ..', 'C.....J...J.....C'],
    'o-copiadoras': ['8.8...........8.8', '.................', '....E.E...E.E....', '..G...........G..', '.................', '..G...........G..', '....E.E...E.E....', '.................', '0.0...........0.0'],
    'o-mudanza': ['0F.0F......CCCCC.', '.................', '0F.0F......C.....', '...........C.....', '.................', '...........C.....', '0F.0F......C.....', '.................', '0F.0F......CCCCC.'],
    'o-pizarrones': ['G...............G', '.................', '.III.......III...', '....88.......88..', '.................', '..88.......88....', '...III.......III.', '.................', 'G...............G'],
    'o-carritos': ['E...............E', '...B...B.B...B...', '.................', '..0..B.....B..0..', '.................', '..0..B.....B..0..', '.................', '...B...B.B...B...', 'E...............E'],
  },
  { // Almacén: 0 estante · 2 canasta · 4 caja · 8 costales · A mostrador · C refrigerador · E máquina · F costalito · G trigo · I mesa
    'a-estantes': ['.................', '..0000.....0000..', '.................', '...4422...2244...', '.................', '...2244...4422...', '.................', '..0000.....0000..', '.................'],
    'a-cajas': ['44.............44', '4...............4', '....44.....44....', '....4.......4....', '.................', '....4.......4....', '....44.....44....', '4...............4', '44.............44'],
    'a-anden': ['8888.........C.C.', '88...............', '...44......E.E...', '...44............', '.................', '............44...', '...E.E......44...', '...............88', '.C.C.........8888'],
    'a-frio': ['....C.......C....', '....C..F.F..C....', '....C.......C....', '.G.............G.', '.................', '.G.............G.', '....C.......C....', '....C..F.F..C....', '....C.......C....'],
    'a-costales': ['......2...2......', '.8888.......888..', '....8......8.....', '....8......8.....', '.................', '.....8......8....', '.....8......8....', '..888.......8888.', '......2...2......'],
    'a-mesas': ['C.C...........C.C', '.................', '..IIII.....IIII..', '..F..F.....F..F..', '.................', '..G..G.....G..G..', '..AAAA.....AAAA..', '.................', 'C.C...........C.C'],
    'a-molino': ['0...............0', '....F.......F....', '...FEF.....FEF...', '....F.......F....', '.................', '....2.......2....', '...242.....242...', '....2.......2....', '0...............0'],
    'a-embudo': ['4.....0...0.....2', '44.............22', '.44...........22.', '..44.........22..', '.................', '..88.........GG..', '.88...........GG.', '88.............GG', '8.....0...0.....G'],
  },
  { // Panadería: 0 horno · 2 canasta y pastel · E batidora · F lata · G trigo · H fregadero · I vitrina
    'h-hornos': ['.................', '..0000.....0000..', '.................', '....F.F...F.F....', '.................', '....F.F...F.F....', '.................', '..IIII.....IIII..', '.................'],
    'h-islas': ['G...............G', '.................', '...HE..2.2..EH...', '...IH.......HI...', '.................', '...IH.......HI...', '...HE..2.2..EH...', '.................', 'G...............G'],
    'h-vitrinas': ['.................', '..IIII.....IIII..', '..I...........I..', '..I..2.....2..I..', '.................', '..I..2.....2..I..', '..I...........I..', '..IIII.....IIII..', '.................'],
    'h-latas': ['0.0...........0.0', '....F.......F....', '..F...F...F...F..', '....F.......F....', '.................', '....F.......F....', '..F...F...F...F..', '....F.......F....', 'E.E...........E.E'],
    'h-lavado': ['.HHHHH.....G...G.', '.................', '.....E.....2.2...', '..F..E......0.0..', '.................', '..F..E......0.0..', '.....E.....2.2...', '.................', '.HHHHH.....G...G.'],
    'h-lineas': ['.................', '.0.0.0.....0.0.0.', '.................', '.IIIII.....IIIII.', '.................', '.EHEHE.....EHEHE.', '.................', '.0.0.0.....0.0.0.', '.................'],
    'h-diagonal': ['0.....G...G.....0', '...I.........I...', '....I.......I....', '.....I.....I.....', '.................', '.....E.....E.....', '....E.......E....', '...E.........E...', '0.....G...G.....0'],
    'h-pasteles': ['..I..I.....I..I..', '.................', '....2.......2....', '..22..2...2..22..', '.................', '..22..2...2..22..', '....2.......2....', '.................', '..0..0.....0..0..'],
  },
  { // Bóveda: 2 cuadro y trofeo · 3 dinero · 4 cofre · 8 sacos · 9 oro · D estatua · G escultura · H fuente
    'b-montones': ['3.3...........3.3', '.................', '...999.....999...', '...939.....939...', '.................', '...383.....383...', '...888.....888...', '.................', '4.4...........4.4'],
    'b-cofres': ['.................', '.44444.....44444.', '.................', '..3..3.....3..3..', '.................', '..9..9.....9..9..', '.................', '.44444.....44444.', '.................'],
    'b-estatuas': ['2...............2', '..D..D.....D..D..', '.................', '..D..D.....D..D..', '.................', '..D..D.....D..D..', '.................', '..D..D.....D..D..', '2...............2'],
    'b-camara': ['G...............G', '....99.....99....', '...9.........9...', '...9..3...3..9...', '.................', '...9..3...3..9...', '...9.........9...', '....99.....99....', 'G...............G'],
    'b-pasillos': ['..4..4.....4..4..', '..4..4.....4..4..', '..9..9.....9..9..', '.................', '.................', '.................', '..9..9.....9..9..', '..4..4.....4..4..', '..4..4.....4..4..'],
    'b-fuentes': ['2.2...........2.2', '.................', '...3H3.....3H3...', '......D...D......', '.................', '......D...D......', '...8H8.....8H8...', '.................', 'G.G...........G.G'],
    'b-desorden': ['999.........3.3..', '9................', '....44......D....', '......4.....D....', '.................', '....D.....4......', '....D......44....', '................9', '..3.3.........999'],
    'b-escalones': ['G...............G', '..888......888...', '.................', '....999......999.', '.................', '.999......999....', '.................', '...888......888..', 'G...............G'],
  },
  { // Salón: 2 cuadro · 3 diamantes · 4 cofre · 8 montón · 9 estuche · D estatua · G cristal · H fuente · I vitrina de coronas
    's-galeria': ['2.2.2.......2.2.2', '.................', '..I.I.......I.I..', '......D...D......', '.................', '......D...D......', '..I.I.......I.I..', '.................', '2.2.2.......2.2.2'],
    's-columnas': ['4...............4', '..D...D...D...D..', '.................', '....G.......G....', '.................', '....G.......G....', '.................', '..D...D...D...D..', '4...............4'],
    's-tesoro': ['......4...4......', '.................', '..888.......888..', '..8..3.....3..8..', '.................', '..8..3.....3..8..', '..888.......888..', '.................', '......4...4......'],
    's-vitrinas': ['.................', '.IIIII.....IIIII.', '.................', '...G.G.....G.G...', '.................', '...G.G.....G.G...', '.................', '.IIIII.....IIIII.', '.................'],
    's-diamante': ['....G.......G....', '...G.........G...', '..G...3...3...G..', '.G.............G.', '.................', '.G.............G.', '..G...3...3...G..', '...G.........G...', '....G.......G....'],
    's-fuentes': ['.................', '...H.........H...', '.D...D.....D...D.', '......9...9......', '.................', '......9...9......', '.D...D.....D...D.', '...H.........H...', '.................'],
    's-trono': ['.4.4.4.....2.2.2.', '.................', '..D99D......I....', '..9.........I....', '.................', '..9.........I....', '..D99D......I....', '.................', '.4.4.4.....2.2.2.'],
    's-laberinto': ['8...............8', '..III.......III..', '....I.......I....', '..I...........I..', '.................', '..I...........I..', '....I.......I....', '..III.......III..', '3...............3'],
  },
];

/** Volteadas: de lado, de arriba abajo, las dos. Van pegadas al nombre de la sala. */
export const VOLTEOS = ['', '/h', '/v', '/hv'];
const TODOS: Record<string, string[]> = Object.assign({}, ...PLANOS, ...PLANOS_TREN, ...DESPEJADOS, TECHOS);
/** Las distribuciones de pelea de un piso del banco, de un tramo del tren o de la sucursal. */
export const planosDe = (piso: number) => esTren(piso) ? PLANOS_TREN[tramo(piso)] : PLANOS[seVeComo(piso)];
export const esPlano = (id?: string) => !!id && id.split('/')[0] in TODOS;

export interface Mueble { x: number; y: number; f: number }
/** Los muebles de una sala para un ancho dado (con paredes), en casillas y con su familia. */
export function acomoda(id: string, ancho: number): Mueble[] {
  const [nombre, volteo = ''] = id.split('/'), d = TODOS[nombre], cx = Math.floor(ancho / 2), hay = new Map<string, Mueble>(); if (!d) return [];
  const letra = (x: number, y: number) => d[volteo.includes('v') ? 8 - y : y][volteo.includes('h') ? 16 - x : x], mitad = (ancho - 3) / 2, visto = new Set<number>();
  for (let y0 = 0; y0 < 9; y0++) for (let x0 = 0; x0 < 17; x0++) {
    if (letra(x0, y0) === '.' || visto.has(y0 * 17 + x0)) continue;
    // Un grupo: los muebles que se tocan, también en esquina.
    const grupo: [number, number][] = [[x0, y0]]; visto.add(y0 * 17 + x0);
    for (let i = 0; i < grupo.length; i++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = grupo[i][0] + dx, y = grupo[i][1] + dy; if (x < 0 || y < 0 || x > 16 || y > 8 || visto.has(y * 17 + x) || letra(x, y) === '.') continue; visto.add(y * 17 + x); grupo.push([x, y]);
    }
    // Se mueve entero, guardando su lugar entre la pared y el pasillo del centro. La mitad derecha es espejo de la izquierda.
    const der = x0 > 8, aca = (x: number) => der ? 16 - x : x, xs = grupo.map(g => aca(g[0])), a = Math.min(...xs), w = Math.max(...xs) - a + 1, na = w >= 8 ? 0 : Math.round(a * Math.max(0, mitad - w) / (8 - w));
    for (const [x, y] of grupo) {
      const n = na + aca(x) - a, tx = der ? ancho - 2 - n : 1 + n, ty = y + 1;
      if (n >= mitad || Math.abs(tx - cx) < 2 && (Math.abs(ty - 5) < 2 || ty % 8 === 1) || n === 0 && Math.abs(ty - 5) < 2) continue;
      hay.set(`${tx},${ty}`, { x: tx, y: ty, f: parseInt(letra(x, y), 20) });
    }
  }
  abre(hay, ancho); return [...hay.values()];
}
/** En una sala angosta dos grupos pueden juntarse y cerrar un hueco: se quita un mueble hasta que se llegue a todas partes. */
function abre(hay: Map<string, Mueble>, ancho: number) {
  for (let vez = 0; vez < 20; vez++) {
    const cx = Math.floor(ancho / 2), visto = new Set([`${cx},5`]), cola = [[cx, 5]], borde = new Set<string>(), dentro = (x: number, y: number) => x > 0 && y > 0 && x < ancho - 1 && y < 10;
    while (cola.length) { const [x, y] = cola.pop()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + dx},${y + dy}`; if (!dentro(x + dx, y + dy) || visto.has(k)) continue; if (hay.has(k)) { borde.add(k); continue; } visto.add(k); cola.push([x + dx, y + dy]); } }
    const estorba = [...borde].find(k => { const [x, y] = k.split(',').map(Number); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const v = `${x + dx},${y + dy}`; return dentro(x + dx, y + dy) && !hay.has(v) && !visto.has(v); }); });
    if (!estorba) return; hay.delete(estorba);
  }
}

/** Reparte las distribuciones de un piso: no repite hasta que salieron todas, y dos salas vecinas nunca llevan la misma. */
export function reparte(piso: number, salas: { gx: number; gy: number; template?: string }[], azar: () => number) {
  const ids = Object.keys(planosDe(piso)), junto = (a: { gx: number; gy: number }, b: { gx: number; gy: number }) => Math.abs(a.gx - b.gx) + Math.abs(a.gy - b.gy) === 1; let bolsa: string[] = [];
  const mezcla = (l: string[]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const de = new Map<object, string>();
  for (const s of salas) {
    if (!bolsa.length) bolsa = mezcla([...ids]);
    const vecinas = new Set(salas.filter(o => de.has(o) && junto(o, s)).map(o => de.get(o))); let i = bolsa.findIndex(id => !vecinas.has(id));
    // Solo quedan las de las vecinas: se cambia con una sala anterior a la que sí le quede.
    if (i < 0) {
      const id = bolsa[0], otra = salas.find(o => de.has(o) && !junto(o, s) && !vecinas.has(de.get(o)) && !salas.some(v => junto(v, o) && de.get(v) === id)); i = 0;
      if (otra) { bolsa[0] = de.get(otra)!; de.set(otra, id); }
    }
    de.set(s, bolsa.splice(i, 1)[0]);
  }
  for (const s of salas) s.template = de.get(s)! + VOLTEOS[Math.floor(azar() * VOLTEOS.length)];
}
