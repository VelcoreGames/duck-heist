// Cómo se traza un pueblo: dónde va la plaza, por dónde se llega, quién vive en cada casa y qué hay adentro según en qué trabaja.
// Los pueblos de antes vienen dibujados letra por letra; los nuevos se trazan con la semilla de la partida. Los dos terminan en lo mismo: un Plano.
import { Azar, fijo } from './azar.ts';
import { C, esSolida, S, type Ide } from './datos.ts';
import { OFICIO, type Chamba, type Lugar } from './oficios.ts';

/** Un pueblo sobre papel, en sus propias casillas. */
export interface Plano {
  nombre: string; dice: string; w: number; h: number; /** 1 en lo que es del pueblo. */ zona: Uint8Array; suelo: Uint8Array; piso: Uint8Array; cosa: Uint8Array;
  /** En qué casilla queda cada lugar donde alguien se para, y hacia dónde voltea ahí. */ sitio: Record<string, number>; mira: Record<string, number>; puerta: number; arco: number; /** La columna por donde se sale. */ sale: number; /** Los nuevos: el monte no les tapa la fachada. */ despejado?: boolean;
}
// . monte tal cual  , pasto limpio  - tierra  = empedrado  _ piso  # muro  + puerta  b cama  m mesa  s silla  e estante  B barra  h estufa  t tapete  w taller
// O pozo  n banca  f farol  c cerca  M maceta  L letrero  A arco  P puesto  k barril  r redes  C carreta  l lápida  F faro  Y yunque  T árbol  v flores
// Solo en los nuevos: x botica  z telar  q caballete  H horno de leña  o colmena  R roca  p piedras  a tronco  u arbusto  i trigo  y hierba  @ donde trabaja
const ADENTRO: Record<string, Ide> = { _: C.nada, b: C.cama_p, m: C.mesa_p, s: C.silla_p, e: C.estante, B: C.barra, h: C.estufa, t: C.tapete, w: C.taller };
const ENCIMA: Record<string, Ide> = { O: C.pozo, n: C.banca, f: C.farol, c: C.cerca, M: C.maceta, L: C.letrero, A: C.arco, P: C.puesto, k: C.barril, r: C.redes, C: C.carreta, l: C.lapida, F: C.faro, Y: C.yunque, T: C.arbol, v: C.flor };
const SUELO: Record<string, number> = { ',': S.pasto, '-': S.tierra, '=': S.empedrado };
/** En los de antes: los de la barra la miran, y el de la mesa mira hacia acá. */
const VOLTEA: Record<string, number> = { q: -Math.PI / 2, p: -Math.PI / 2, o: -Math.PI / 2, j: Math.PI / 2 };

/** Los de letras: así eran los pueblos hasta la 3.2. Deben quedar idénticos, que hay partidas guardadas sobre ellos. */
export function deLetras(nombre: string, dice: string, m: string[]): Plano {
  const w = m[0].length, h = m.length, v = () => new Uint8Array(w * h), q: Plano = { nombre, dice, w, h, zona: v(), suelo: v(), piso: v(), cosa: v(), sitio: {}, mira: {}, puerta: (h - 1) * w + m[h - 1].indexOf('=') + 1, arco: 0, sale: 15 };
  m.forEach((f, b) => {
    let suelo: number = S.pasto, piso = 0; for (let a = 0; a < w; a++) {
      const l = f[a], i = b * w + a; if (l === '.') { piso = 0; suelo = S.pasto; continue; } q.zona[i] = 1; if (/[0-9uxyzqpoj]/.test(l)) { q.sitio[l] = i; if (l in VOLTEA) q.mira[l] = VOLTEA[l]; } if (l === 'A') q.arco = i;
      if (l in SUELO) { suelo = SUELO[l]; piso = 0; q.suelo[i] = suelo; continue; }
      if (l === '#' || l === '+') { q.suelo[i] = S.tierra; q.cosa[i] = l === '#' ? C.muro_p : C.puerta_p; piso = l === '#' ? 1 : 0; if (l === '#' && !(f[a + 1] && (f[a + 1] in ADENTRO || /[0-9qpojk]/.test(f[a + 1])))) { piso = 0; suelo = S.pasto; } continue; }
      if (l in ADENTRO || piso) { q.suelo[i] = S.tierra; q.piso[i] = 2; q.cosa[i] = ADENTRO[l] ?? ENCIMA[l] ?? 0; continue; }
      q.suelo[i] = suelo; q.cosa[i] = ENCIMA[l] ?? 0;
    }
  }); return q;
}

// ---- los nuevos
export interface Inquilino { id: string; /** Sin oficio: ya se retiró. */ chamba?: Chamba }
export interface Encargo {
  nombre: string; dice: string; /** 0 pescadores, 1 mineros, 2 herreros. */ tipo: number; casas: Inquilino[][]; /** Dónde atiende quien hace trueque. */ trueque: 'barra' | 'puesto' | 'yunque';
}
const NORTE = -Math.PI / 2, SUR = Math.PI / 2, ESTE = 0, OESTE = Math.PI;
const MUEBLE: Record<string, Ide> = { ...ADENTRO, M: C.maceta, k: C.barril, r: C.redes, Y: C.yunque, x: C.botica, z: C.telar, q: C.caballete };
const PATIO: Record<string, Ide> = { ...ENCIMA, w: C.taller, H: C.horno_viejo, o: C.colmena, q: C.caballete, R: C.roca, p: C.piedrita, a: C.tronco, u: C.arbusto, i: C.trigo, y: C.hierba };
/** Dónde trabaja cada quien afuera. Salen volteados a veces. `-` es tierra pisada. */
const TALLER: Record<Exclude<Lugar, 'casa' | 'cantina'>, string[][]> = {
  muelle: [['r,,r,,k', ',,@,-kk', 'r,-,r,,'], ['kr,,r', ',,-@,', 'r,,-k', ',k,,r'], ['r,r,r,', '-@----', ',kk,r,']],
  astillero: [['a,w,,k', '--@-,,', 'a,a,kk'], ['kk,w-', ',-@-a', 'aa,,a'], ['aa,,,', ',-w-k', 'a-@-k']],
  mina: [['R,C,pR', ',-@-,,', 'pC,-Rp'], ['C,RR,', 'p-@-C', 'R,-p,'], ['RR,C,', ',p@--', 'C,-,R']],
  fragua: [['H,Yk', '--@k', ',--,'], ['kH,k', ',-Y,', '--@-'], ['k,,H', 'kY--', ',@-,']],
  guardia: [['c,cfc', ',-@-,', ',,n,,'], ['f,cc', '-@-n', ',-,c'], ['cc,f', 'n-@-', ',--k']],
  faro: [[',,F,', ',,-,', ',-@,', ',-,,'], [',F,,', ',-,,', ',@-,', ',,-,']],
  huerto: [['ccccccc', 'ciuiuic', '-------', 'civivic', 'c,,@,Mc', 'ccc-ccc'], ['cccccc', 'ciiivc', '--@--c', 'cuiiuc', 'ccc-cc'], [',cccccc', 'cii-uuc', 'cvi@iuc', 'cii-uvc', 'ccc-ccc']],
  colmenas: [['o,o,o', 'v-@-v', ',vv,,'], ['vo,ov', ',-@-,', 'o,v,o'], ['o,vo,', '-@--v', 'vo,v,']],
  escuela: [[',,q,,', '--@--', 'n,-,n', 'n,-,n'], ['q,,,f', '-@---', ',n-n,', ',n-n,']],
  pintura: [['v,,,M', ',-@-,', 'vkq,v'], ['M,v,', '-@--', ',qk,']],
  alfar: [['H,,MM', '--@-,', 'M,k,M'], ['MM,H', ',-@-', 'k--M'], ['kH,M', '--@M', 'M,-,']],
  panteon: [['cccccc', 'cl,lvc', 'c,@--c', 'cvl,lc', 'ccc-cc'], ['cccccc', 'cvl,lc', '--@,vc', 'cl,l,c', 'cccccc'], ['ccccc', 'cl,lc', 'c-@vc', 'cl,lc', 'cc-cc']],
  bodega: [['kkk,C', 'k,@-,', 'kk,-k'], ['C,kk', '--@k', 'kk,k'], ['kk,kk', 'k-@--', ',Ck,,']],
  hierbas: [['uyuvy', '--@--', 'yvuyv'], ['yuv', 'v@-', 'yu-', ',v-'], ['vuyu', '-@--', 'uvyv']],
};
const voltea = (m: string[]) => m.map(f => [...f].reverse().join(''));

/** Una casa por dentro, letra por letra, con sus lugares. La puerta queda abajo. */
interface Interior { m: string[][]; w: number; h: number; puerta: number; sitio: Record<string, [x: number, y: number, mira: number]> }
function interior(w: number, h: number, puerta: number) {
  const m = Array.from({ length: h }, () => Array<string>(w).fill('_')), sitio: Interior['sitio'] = {}, fijos = new Set<number>([(h - 1) * w + puerta]);
  const solida = (x: number, y: number) => esSolida(MUEBLE[m[y][x]] ?? 0);
  /** Nada queda encerrado: desde la puerta se llega a todo lo que está libre. */
  const bien = () => { const v = new Uint8Array(w * h), g = [(h - 1) * w + puerta]; v[g[0]] = 1; for (let k = 0; k < g.length; k++) { const x = g[k] % w, y = (g[k] - x) / w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h || v[Y * w + X] || solida(X, Y)) continue; v[Y * w + X] = 1; g.push(Y * w + X); } } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!solida(x, y) && !v[y * w + x]) return false; return true; };
  const libre = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && m[y][x] === '_' && !fijos.has(y * w + x);
  const mete = (l: string, x: number, y: number) => { if (!libre(x, y)) return false; m[y][x] = l; if (bien()) return true; m[y][x] = '_'; return false; };
  const lugar = (k: string, x: number, y: number, mira: number) => { if (x < 0 || y < 0 || x >= w || y >= h || solida(x, y) || fijos.has(y * w + x)) return false; fijos.add(y * w + x); sitio[k] = [x, y, mira]; return true; };
  return { m, w, h, puerta, sitio, libre, mete, lugar };
}
function casa(de: Inquilino[], a: Azar): Interior | null {
  const ofi = de.map(q => q.chamba && OFICIO[q.chamba]), rico = Math.max(...ofi.map(o => o ? o.rico : 0)), enCasa = ofi.some(o => o?.lugar === 'casa');
  const w = Math.min(9, a.entero(5, 6) + rico + (de.length > 1 ? 1 : 0)), h = enCasa || rico > 1 ? 5 : a.entero(4, 5), I = interior(w, h, a.entero(1, w - 2)), izq = a.si(.5), esq = izq ? 0 : w - 1, junto = izq ? 1 : -1, otra = w - 1 - esq;
  // Cada quien su cama, en las esquinas del fondo
  if (!I.mete('b', esq, 0) || !I.lugar(`b:${de[0].id}`, esq + junto, 0, SUR)) return null; if (de[1] && (!I.mete('b', otra, 0) || !I.lugar(`b:${de[1].id}`, otra - junto, 0, SUR))) return null;
  // Quien trabaja en su casa pone su mesa en medio y se para detrás
  de.forEach((q, n) => {
    const o = ofi[n]; if (!o || o.lugar !== 'casa') return; if (q.chamba === 'medico') { const [x, y, v] = de[1] ? [esq, h - 2, junto] : [otra, 0, -junto]; if (I.mete('b', x, y)) I.lugar(`t:${q.id}`, x + v, y, v > 0 ? OESTE : ESTE); return; }
    const l = q.chamba === 'costurero' ? 'z' : 'm'; for (const x of [a.entero(1, w - 2), 1, 2, w - 2, w - 3, 3]) if (I.libre(x, 1) && x !== I.puerta && I.mete(l, x, 2)) { if (I.lugar(`t:${q.id}`, x, 1, SUR)) { if (q.chamba === 'cartografo') I.mete('m', x + 1, 2); break; } I.m[2][x] = '_'; }
  });
  // Contra la pared del fondo: la estufa y lo de su oficio. Lo que no cabe va a los lados.
  const trae = ofi.flatMap(o => o ? [...o.casa] : ['e', 'M', 'k']).filter(l => l !== 'b' && l !== 'm'); for (let k = trae.length - 1; k > 0; k--) { const j = a.entero(0, k); [trae[k], trae[j]] = [trae[j], trae[k]]; }
  const fondo = Array.from({ length: w }, (_, x) => x).filter(x => I.libre(x, 0)); if (a.si(.5)) fondo.reverse(); const pared = ['h', ...trae].filter(l => { if (l === 'q') return true; while (fondo.length) { const x = fondo.shift()!; if (I.mete(l, x, 0)) { if (a.si(.3)) fondo.shift(); return false; } } return true; });
  for (const l of pared) for (let k = 0; k < 8; k++) { const y = a.entero(l === 'q' ? 1 : 2, h - 2), x = l === 'q' ? a.entero(1, w - 2) : a.si(.5) ? 0 : w - 1; if (Math.abs(x - I.puerta) + (h - 1 - y) > 1 && I.mete(l, x, y)) break; }
  // La mesa donde comen, y el tapete
  for (let k = 0; k < 14; k++) { const x = a.entero(0, w - 2), y = a.entero(2, h - 2), al = a.si(.5), mx = al ? x : x + 1, sx = al ? x + 1 : x; if (!I.libre(mx, y) || !I.libre(sx, y) || mx === I.puerta) continue; if (!I.mete('m', mx, y)) continue; I.m[y][sx] = 's'; const l = [[mx, y + 1, NORTE], [mx, y - 1, SUR], [al ? mx - 1 : mx + 1, y, al ? ESTE : OESTE]] as const; let n = 0; for (const [p, q, v] of l) if (n < de.length && q < h && I.libre(p, q) && I.lugar(`h:${de[n].id}`, p, q, v)) n++; break; }
  for (const q of de) if (!I.sitio[`h:${q.id}`]) { for (let k = 0; k < 30; k++) { const x = a.entero(0, w - 1), y = a.entero(1, h - 1); if (I.libre(x, y) && I.lugar(`h:${q.id}`, x, y, SUR)) break; } if (!I.sitio[`h:${q.id}`]) return null; }
  for (let k = 0; k < 12; k++) { const x = a.entero(0, w - 2), y = a.entero(1, h - 2), l = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]; if (l.every(([p, q]) => q < h && I.m[q][p] === '_')) { for (const [p, q] of l) I.m[q][p] = 't'; break; } }
  for (const q of de) if (q.chamba && OFICIO[q.chamba].lugar === 'casa' && !I.sitio[`t:${q.id}`]) return null;
  if (rico > 1) for (let k = 0; k < 4; k++) I.mete(a.de(['e', 'M', 'M']), a.si(.5) ? 0 : w - 1, a.entero(2, h - 2)); return I;
}
/** La cantina: la barra de un lado, las mesas del otro y un rincón para quien canta. */
function cantina(quien: string, a: Azar): Interior | null {
  const w = a.entero(11, 13), h = a.entero(5, 6), I = interior(w, h, a.entero(4, w - 5)), v = a.si(.5), X = (x: number) => v ? w - 1 - x : x, B = a.entero(4, 6), d = v ? -1 : 1;
  for (let x = 0; x < B; x++) I.mete(x < B - 1 || a.si(.5) ? 'e' : 'k', X(x), 0); for (let x = 0; x < B; x++) I.mete('B', X(x), 2); I.lugar(quien, X(a.entero(1, B - 2)), 1, SUR);
  const l = ['k', 'k', 'h', 'e', 'M']; for (let x = B + 1; x < w && l.length; x++) { if (a.si(.25)) continue; I.mete(l.splice(a.entero(0, l.length - 1), 1)[0], X(x), 0); }
  [0, 2, B - 1].forEach((x, n) => I.lugar(`k${n}`, X(x), 3, NORTE)); if (h > 5 && a.si(.6)) I.mete('k', X(0), h - 2);
  // Dos mesas con sus sillas y, en lo que queda, el tapete de quien canta
  const mesas: [number, number][] = [[w - 2, h - 2], [w - 2, 2], [B + 2, h - 2], [w - 4, 2]]; let n = 3; for (const [x, y] of mesas) { if (n > 4) break; const sx = x - 1; if (X(x) === I.puerta || X(sx) === I.puerta || !I.libre(X(x), y) || !I.libre(X(sx), y)) continue; if (!I.mete('m', X(x), y)) continue; I.m[y][X(sx)] = 's'; if (x + 1 < w && I.lugar(`k${n}`, X(x + 1), y, d > 0 ? OESTE : ESTE) || I.lugar(`k${n}`, X(x), y - 1, SUR)) n++; }
  for (let k = 0; k < 40; k++) { const x = a.entero(B + 1, w - 2), y = a.entero(1, h - 3); if (I.libre(X(x), y) && X(x) !== I.puerta && I.lugar('canta', X(x), y, SUR)) { for (const q of [-1, 0, 1]) if (x + q >= 0 && x + q < w && I.m[y][X(x + q)] === '_') I.m[y][X(x + q)] = 't'; break; } }
  return n > 4 && I.sitio.canta && I.sitio[quien] ? I : null;
}

/** Traza un pueblo entero. */
export function traza(e: Encargo, semilla: number): Plano {
  for (let k = 0; k < 3000; k++) { const q = intento(e, (semilla + k * 15485863) >>> 0, k); if (q) return q; } throw new Error(`No se pudo trazar ${e.nombre} con la semilla ${semilla}`);
}
function intento(e: Encargo, s: number, vez: number): Plano | null {
  const a = new Azar(s), w = a.entero(34, 37) + Math.min(4, Math.floor(vez / 25)), h = a.entero(24, 26) + Math.min(3, Math.floor(vez / 30)), T = w * h, v = () => new Uint8Array(T), zona = v(), suelo = v(), piso = v(), cosa = v(), /** 1 casa, 2 patio, 3 lo que tapa un techo. */ oc = v(), /** Plaza y calles. */ via = v(), sitio: Record<string, number> = {}, mira: Record<string, number> = {}, en = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h;
  const puntos = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, piedra = e.tipo === 0 && a.si(.35) ? S.tablas : a.si(.82) ? S.empedrado : S.tierra;
  // La plaza y por dónde se llega
  const cx = a.entero(Math.round(w * .36), Math.round(w * .64)), cy = a.entero(11, 15), rx = a.entero(6, 9), ry = a.entero(2, 3), forma = a.entero(0, 2), sale = Math.max(6, Math.min(w - 7, cx + a.entero(-8, 8)));
  for (let y = cy - ry - 1; y <= cy + ry + 1; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++) { const p = Math.abs(x - cx), q = Math.abs(y - cy), d = forma === 0 ? Math.max(p - rx, q - ry) : forma === 1 ? p * p / (rx * rx + 1) + q * q / (ry * ry + 1.6) > 1.12 ? p * p / ((rx + 1) * (rx + 1)) + q * q / ((ry + 1) * (ry + 1)) > 1.3 ? 2 : 1 : 0 : Math.max(p - rx, q - ry, p + q - rx - ry + 2); if (d > 1 || !en(x, y)) continue; const i = y * w + x; via[i] = 1; suelo[i] = d > 0 ? S.tierra : piedra; }
  { let x = cx + Math.max(-rx + 1, Math.min(rx - 1, sale - cx)); const quiebra = a.entero(cy + ry + 2, h - 5); for (let y = cy + 1; y < h; y++) { const m = y >= quiebra && x !== sale ? Math.sign(sale - x) : 0; for (const q of m ? [0, m] : [0]) for (let b = -2; b <= 2; b++) { const i = y * w + x + q + b; if (Math.abs(b) < 2) { suelo[i] = piedra; via[i] = 1; } else if (!via[i]) { suelo[i] = S.tierra; via[i] = 1; } } x += m; } if (x !== sale) return null; }
  /** El mejor lugar para algo de ese tamaño: sin encimarse con nada, y con aire arriba, que los muros son altos y tapan lo de atrás. */
  const busca = (W: number, H: number, nota: (x: number, y: number) => number, arriba = 2, abajo = 1, abajoVia = 0): [number, number] | null => {
    const L = w + 1, So = new Int32Array(L * (h + 1)), Sv = new Int32Array(L * (h + 1)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y + 1) * L + x + 1, i = y * w + x; So[j] = (oc[i] ? 1 : 0) + So[j - 1] + So[j - L] - So[j - L - 1]; Sv[j] = via[i] + Sv[j - 1] + Sv[j - L] - Sv[j - L - 1]; }
    const hay = (s: Int32Array, x0: number, y0: number, x1: number, y1: number) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); return s[y1 * L + x1] - s[y0 * L + x1] - s[y1 * L + x0] + s[y0 * L + x0] > 0; };
    let m: [number, number] | null = null, n = 1e9; for (let y = 2; y <= h - H - 2; y++) for (let x = 1; x <= w - W - 1; x++) {
      if (hay(So, x - 1, y - arriba, x + W + 1, y + H + abajo) || hay(Sv, x - 1, y - Math.min(arriba, 1), x + W + 1, y + H + abajoVia)) continue; const q = nota(x, y) + a.n() * 7; if (q < n) { n = q; m = [x, y]; }
    } return m;
  };
  /** De una casilla a la calle más cercana, por donde se pueda pasar. */
  const calle = (de: number, pinta: boolean) => {
    const d = new Float64Array(T).fill(1e9), antes = new Int32Array(T).fill(-1), filas: number[][] = [[de]]; d[de] = 0; let fin = -1;
    for (let k = 0; k < filas.length && fin < 0; k++) for (const i of filas[k] ?? []) { if (Math.floor(d[i]) !== k) continue; if (via[i] && i !== de) { fin = i; break; } const x = i % w, y = (i - x) / w; for (const [p, q] of puntos) { const X = x + p, Y = y + q, j = Y * w + X; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1 || oc[j] === 1 || esSolida(cosa[j])) continue; const c = d[i] + 1 + (oc[j] > 1 ? 2 : 0) + fijo(X, Y, s & 1023) * .8; if (c < d[j]) { d[j] = c; antes[j] = i; (filas[Math.floor(c)] ??= []).push(j); } } }
    if (fin < 0) return false; if (pinta) for (let i = fin; i >= 0; i = antes[i]) { if (!via[i] && oc[i] !== 2) { suelo[i] = S.tierra; via[i] = 1; } } return true;
  };
  const centro = (x: number, y: number) => Math.abs(x - cx) * .8 + Math.abs(y - cy) * 1.15, lado = a.entre(-.5, .5), alto = a.entre(-.55, .15), puertas: Record<string, [number, number]> = {};
  const levanta = (I: Interior, nota: (x: number, y: number) => number) => {
    const W = I.w + 2, H = I.h + 2, /* Un techo de dos aguas tapa cuatro casillas de atrás; uno parejo, dos. */ tapa = H >= W ? 4 : 2, p = busca(W, H, (x, y) => nota(x + I.puerta + 1, y + H), tapa); if (!p) return null; const [x, y] = p; for (let b = 1; b < tapa; b++) for (let c = 0; c < W; c++) { const i = (y - b) * w + x + c; if (i >= 0 && !oc[i]) oc[i] = 3; }
    for (let b = 0; b < H; b++) for (let c = 0; c < W; c++) { const i = (y + b) * w + x + c, borde = !b || !c || b === H - 1 || c === W - 1, pta = b === H - 1 && c === I.puerta + 1; oc[i] = 1; suelo[i] = S.tierra; cosa[i] = pta ? C.puerta_p : borde ? C.muro_p : MUEBLE[I.m[b - 1][c - 1]] ?? 0; piso[i] = borde ? 0 : 2; }
    for (const [k, [q, r, m]] of Object.entries(I.sitio)) { sitio[k] = (y + 1 + r) * w + x + 1 + q; mira[k] = m; } const f: [number, number] = [x + I.puerta + 1, y + H]; return calle(f[1] * w + f[0], true) ? f : null;
  };
  // Primero la cantina, luego las casas; cada quien con su patio cerca
  const bar = cantina(e.trueque === 'barra' ? '0' : 'm', a); if (!bar || !levanta(bar, (x, y) => centro(x, y) + (y > cy ? 5 : 0))) return null;
  for (const de of e.casas) { const I = casa(de, a); if (!I) return null; const f = levanta(I, (x, y) => centro(x, y) + (x - cx) * lado + (y - cy) * alto); if (!f) return null; for (const q of de) puertas[q.id] = f; }
  const patio = (m: string[], clave: string | null, nota: (x: number, y: number) => number) => {
    const g = a.si(.5) ? voltea(m) : m, W = g[0].length, H = g.length, p = busca(W, H, (x, y) => nota(x + W / 2, y + H / 2), g.some(f => f.includes('F')) ? 1 : 0, 1, 0); if (!p) return false; const [x, y] = p; let aqui = -1;
    for (let b = 0; b < H; b++) for (let c = 0; c < W; c++) { const i = (y + b) * w + x + c, l = g[b][c]; oc[i] = 2; zona[i] = 1; suelo[i] = l === '-' || l === '@' ? S.tierra : S.pasto; cosa[i] = PATIO[l] ?? 0; if (l === '@') aqui = i; } if (clave) sitio[clave] = aqui; return calle(aqui, true);
  };
  for (const de of e.casas) for (const q of de) {
    const l = q.chamba && OFICIO[q.chamba].lugar; if (!l || l === 'casa' || l === 'cantina') continue; const [x0, y0] = puertas[q.id], orilla = l === 'faro' || l === 'panteon' || l === 'muelle' || l === 'mina', suyo = l === 'hierbas' || l === 'huerto' || l === 'pintura' || l === 'alfar' || l === 'colmenas' ? 1 : .45;
    if (!patio(a.de(TALLER[l]), `t:${q.id}`, (x, y) => l === 'guardia' ? Math.abs(x - sale) + (h - y) * .9 : (Math.abs(x - x0) + Math.abs(y - y0)) * suyo - (orilla ? centro(x, y) * .7 : 0))) return null;
  }
  const pon = (c: Ide, i: number) => { cosa[i] = c; }, vacio = (i: number) => i >= 0 && i < T && !cosa[i] && !piso[i] && !Object.values(sitio).includes(i);
  // Lo de la plaza: primero lo que no puede faltar
  const plaza: number[] = []; for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) { const i = y * w + x; if (via[i] && suelo[i] === piedra && !(Math.abs(x - sale) < 2 && y > cy)) plaza.push(i); }
  const lejosDe = (i: number, l: number[], r: number) => l.every(j => Math.abs(i % w - j % w) + Math.abs(Math.floor(i / w) - Math.floor(j / w)) >= r), puesto: number[] = [], toma = (r: number, si: (i: number) => boolean = () => true): number => { for (let k = 0; k < 60; k++) { const i = a.de(plaza); if (vacio(i) && lejosDe(i, puesto, r) && si(i)) { puesto.push(i); return i; } } return -1; };
  const arco = toma(4, i => [i + w, i + w + 1, i + w - 1, i + 1, i - 1].every(j => via[j] && vacio(j)) && Math.floor(i / w) < cy + ry); if (arco < 0) return null; pon(C.arco, arco); const reserva = new Set([arco + w, arco + w + 1, arco + w - 1]); puesto.push(arco + w);
  if (e.trueque !== 'barra') { const i = toma(4, j => [j + 1, j - 1, j + w, j + w + 1, j + 2].every(q => via[q] && vacio(q) && !reserva.has(q))); if (i < 0) return null; pon(e.trueque === 'puesto' ? C.puesto : C.yunque, i); if (e.trueque === 'yunque') { pon(C.barril, i + 2); sitio['0'] = i + 1; reserva.add(i + w + 1); } else { sitio['0'] = i + w + 1; if (a.si(.6)) pon(C.barril, i - 1); } mira['0'] = SUR; puesto.push(sitio['0']); }
  const z = (n: number) => { for (let k = 0; k < n; k++) { const i = toma(3, j => !reserva.has(j)); if (i < 0) return false; sitio[`z${k}`] = i; mira[`z${k}`] = a.de([SUR, SUR, ESTE, OESTE]); } return true; };
  { const i = toma(3, j => !reserva.has(j)); if (i >= 0) pon(C.pozo, i); } if (!z(6)) return null;
  for (let k = a.entero(1, 3); k > 0; k--) { const i = toma(2, j => !reserva.has(j) && vacio(j + 1) && !reserva.has(j + 1)); if (i >= 0) { pon(C.banca, i); if (a.si(.7)) pon(C.banca, i + 1); } }
  for (const [p, q] of [[-rx, -ry], [rx, -ry], [-rx, ry], [rx, ry]]) { const i = (cy + q) * w + cx + p; if (vacio(i) && !reserva.has(i) && a.si(.85)) pon(C.farol, i); } for (const p of [-2, 2]) { const i = (h - a.entero(2, 4)) * w + sale + p; if (vacio(i)) pon(C.farol, i); }
  // Macetas junto a las puertas, el letrero a la entrada y, si sobra lugar, algo más de vida
  for (const f of Object.values(puertas)) for (const p of [-1, 1]) { const i = f[1] * w + f[0] + p; if (vacio(i) && !via[i] && a.si(.45)) pon(C.maceta, i); } for (const p of [3, -3, 4, -4]) { const i = (h - 4) * w + sale + p; if (vacio(i) && !via[i] && !oc[i]) { pon(C.letrero, i); oc[i] = 2; break; } }
  if (!e.casas.flat().some(q => q.chamba === 'enterrador') && a.si(.45)) patio(a.de(TALLER.panteon), null, (x, y) => -centro(x, y)); if (a.si(.5)) patio(a.de([['kk@', ',k,'], ['C@k'], ['r@r'], ['vuv', 'y@v'], ['a@a', ',aa']]), null, centro);
  // Lo que es del pueblo: todo eso y un borde disparejo de pasto
  const lleno = (x: number, y: number) => en(x, y) && (oc[y * w + x] % 3 > 0 || via[y * w + x] > 0); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let d = 9; for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) if (lleno(x + c, y + b)) d = Math.min(d, Math.max(Math.abs(c), Math.abs(b))); if (y === h - 1 && Math.abs(x - sale) > 2) { zona[i] = 0; continue; } zona[i] = d <= 1 || d === 2 && fijo(x, y, (s & 1023) + 7) > .35 || d === 3 && fijo(x >> 1, y >> 1, (s & 1023) + 9) > .72 ? 1 : 0; if (zona[i] && !suelo[i]) suelo[i] = S.pasto; }
  // Árboles y flores donde no tapen nada
  /* Donde una copa taparía a alguien. */ const ocupan = new Set(Object.values(sitio).flatMap(i => [1, 2, 3].flatMap(k => [-1, 0, 1].map(a => i + k * w + a)))), verdes: number[] = []; for (let y = 3; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (zona[i] && !oc[i] && !via[i] && !cosa[i]) verdes.push(i); } for (let k = a.entero(2, 5), n = 0; k > 0 && n < 60 && verdes.length; n++) { const i = a.de(verdes); if (!cosa[i] && [1, 2, 3].every(q => i - q * w < 0 || !via[i - q * w] && !oc[i - q * w]) && !ocupan.has(i) && !via[i - 1] && !via[i + 1]) { pon(C.arbol, i); k--; } } for (let k = a.entero(3, 9); k > 0 && verdes.length; k--) { const i = a.de(verdes); if (!cosa[i]) pon(a.si(.75) ? C.flor : C.hierba, i); }
  // Que se llegue caminando a todos lados
  const puerta = (h - 1) * w + sale, ve = v(), g = [puerta]; ve[puerta] = 1; for (let k = 0; k < g.length; k++) { const x = g[k] % w, y = (g[k] - x) / w; for (const [p, q] of puntos) { const X = x + p, Y = y + q, j = Y * w + X; if (!en(X, Y) || ve[j] || !zona[j] || esSolida(cosa[j])) continue; ve[j] = 1; g.push(j); } }
  if (Object.values(sitio).some(i => i < 0 || !ve[i]) || !ve[arco + w] || !ve[arco + w + 1] || new Set(Object.values(sitio)).size !== Object.keys(sitio).length) return null;
  return { nombre: e.nombre, dice: e.dice, w, h, zona, suelo, piso, cosa, sitio, mira, puerta, arco, sale, despejado: true };
}
/** Un plano en letras, para verlo en las pruebas. */
export function enLetras(q: Plano): string {
  const de = new Map<number, string>(); for (const [l, c] of [...Object.entries(PATIO), ...Object.entries(MUEBLE)]) if (c && !de.has(c)) de.set(c, l); de.set(C.muro_p, '#'); de.set(C.puerta_p, '+'); const s = new Map(Object.entries(q.sitio).map(([k, i]) => [i, k])); let r = ''; for (let y = 0; y < q.h; y++) { for (let x = 0; x < q.w; x++) { const i = y * q.w + x; r += !q.zona[i] ? ' .' : s.has(i) ? s.get(i)!.replace(/^(\w):v?(\d+)$/, '$1$2').slice(0, 2).padStart(2) : ' ' + (q.cosa[i] ? de.get(q.cosa[i]) ?? '?' : q.piso[i] ? '_' : q.suelo[i] === S.pasto ? ',' : q.suelo[i] === S.tierra ? '-' : '='); } r += '\n'; } return r;
}
