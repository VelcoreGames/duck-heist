// Los personajes. Todos salen del mismo cuerpo con distinta ropa, para que se vean de la misma familia.
import { conSombra, hex, Lienzo, mezcla, R, type Color, type Rampa } from './lienzo.ts';

export const PIELES: Rampa[] = [['#6e3a2a', '#9c6144', '#c58e69', '#dfb18b', '#efceac'], ['#56291c', '#824c31', '#ab7350', '#c99570', '#dfb592'], ['#3a1c16', '#5d3524', '#85543a', '#a6755a', '#c49a7c'], ['#23130f', '#3f251b', '#5f3c2b', '#7d543e', '#9d735a']].map(f => f.map(c => hex(c)));
export const PELOS: Rampa[] = [['#15100f', '#272020', '#3a302e', '#544743', '#74655e'], ['#2a1510', '#46261a', '#673c26', '#8a5a3a', '#ab7c55'], ['#5a3a18', '#836026', '#ad8740', '#ccab65', '#e4cb93'], ['#4f4c4b', '#757270', '#9b9893', '#bebbb3', '#dcd9d0'], ['#3c120e', '#622016', '#8a3520', '#ab5531', '#c87c50']].map(f => f.map(c => hex(c)));
export const ROPAS: Rampa[] = [R.rojo, R.azul, R.verdeagua, R.trigo, R.morado, R.hoja];
export type Gorro = 'chef' | 'paja' | 'nada' | 'rancio' | 'panuelo';
export interface Traje { piel: Rampa; pelo: Rampa; ropa: Rampa; pantalon: Rampa; delantal: Rampa | null; gorro: Gorro; barba?: boolean; bigote?: boolean; parche?: boolean; ancho?: number; alto?: number; trenzas?: boolean; /** Coraza: 2 cobre, 3 hierro. */ coraza?: number; capa?: Rampa; cejas?: boolean }
export const ABAJO = 0, DERECHA = 1, ARRIBA = 2, IZQUIERDA = 3;
export const ladoDe = (a: number) => { const q = Math.round(a / (Math.PI / 2)); return [DERECHA, ABAJO, IZQUIERDA, ARRIBA][((q % 4) + 4) % 4]; };
const GRIS: Rampa = ['#3b3a34', '#5d5c4f', '#85836d', '#a8a589', '#c5c2a6'].map(c => hex(c));
export const TRAJE = {
  panadero: (piel: number, pelo: number, ropa: number, coraza = 0): Traje => ({ piel: PIELES[piel % PIELES.length], pelo: PELOS[pelo % PELOS.length], ropa: ROPAS[ropa % ROPAS.length], pantalon: R.noche, delantal: R.tela, gorro: 'chef', coraza }),
  marea: { piel: PIELES[2], pelo: PELOS[3], ropa: R.verdeagua, pantalon: R.azul, delantal: null, gorro: 'paja', trenzas: true, capa: R.baya } as Traje,
  herrero: { piel: PIELES[1], pelo: PELOS[4], ropa: R.noche, pantalon: R.corteza, delantal: R.cuero, gorro: 'panuelo', barba: true, parche: true, ancho: 2 } as Traje,
  rancio: { piel: GRIS, pelo: PELOS[0], ropa: R.morado, pantalon: R.noche, delantal: [hex('#3f3a2c'), hex('#625b42'), hex('#8a825f'), hex('#a8a07b'), hex('#c2bb98')], gorro: 'rancio', bigote: true, alto: 2, cejas: true } as Traje,
};
export type Brazos = 'lados' | 'uno' | 'alto' | 'sin';
/** Cuadro 0 a 3 es el paso; -1, parado; -2, parado respirando. Cuerpo de adulto: unas tres cabezas de alto, hombros anchos y brazos largos. */
export function persona(t: Traje, lado: number, cuadro: number, brazos: Brazos = 'lados', ojos: 'abiertos' | 'cerrados' | 'enojo' = 'abiertos'): Lienzo {
  const f = new Lienzo(40, 52, 20, 49), cx = 20, L = t.alto ?? 0, W = t.ancho ?? 0, K = t.ropa, P = t.piel, D = t.delantal, Z = t.pantalon, B = R.corteza, y0 = 48, anda = cuadro >= 0, b = anda ? cuadro % 2 : cuadro === -2 ? -1 : 0, cu = y0 - 23 - L - b, ca = y0 - 11 - L; // cu: hombros, ca: cadera
  const perfil = lado === DERECHA || lado === IZQUIERDA, esp = lado === ARRIBA, M = t.coraza === 2 ? R.cobre : R.hierro;
  /** Pierna de la cadera al piso; `d` es cuánto se abre el pie en el paso. */
  const pierna = (x: number, sube: number, tono: number, d = 0) => { const n = 9 + L - sube; for (let k = -1; k < n; k++) { const X = Math.round(x + d * (k / (n + 2))); f.caja(X, ca + k, 4, 1, Z[2 - tono]).p(X, ca + k, Z[3 - tono]).p(X + 3, ca + k, Z[Math.max(0, 1 - tono)]); } const X = Math.round(x + d), y = y0 - 3 - sube, pie = perfil ? 1 : 0; f.caja(X, y, 4, 2, B[2 - tono]).caja(X, y, 1, 2, B[3 - tono]).caja(X, y + 2, 4 + pie, 1, B[1]).caja(X, y + 3, 4 + pie, 1, B[0]).p(X + 2 + pie, y + 2, B[3 - tono]); };
  /** Brazo: manga arremangada, antebrazo y mano. */
  const brazo = (x: number, y: number, luz: number, codo = 0) => { f.caja(x, y + 1, 3, 4, K[2]).caja(x, y + 1, 1, 4, K[luz ? 3 : 2]).caja(x + 2, y + 1, 1, 4, K[1]); if (luz) f.ps(K[3], x + 1, y, x + 2, y); else f.ps(K[2], x, y, x + 1, y); const a = x + Math.round(codo / 2), m = x + codo; f.caja(a, y + 5, 3, 1, K[luz ? 4 : 3]).p(a + 2, y + 5, K[2]).caja(a, y + 6, 3, 1, P[1]); f.caja(m, y + 7, 3, 2, P[luz ? 3 : 2]).caja(m + 2, y + 7, 1, 2, P[1]).caja(m, y + 9, 3, 2, P[3]).p(m + 2, y + 9, P[2]).caja(m, y + 10, 3, 1, P[2]).p(m + 2, y + 10, P[1]); };
  /** Falda del mandil, con pliegues que caen disparejos. */
  const falda = (x: number, w: number, y: number, h: number, De: Rampa) => { for (let k = 0; k < h; k++) for (let q = 0; q < w; q++) { const pl = (q * 2 + 1) % 7; f.p(x + q, y + k, De[q === 0 ? 4 : q > w - 3 ? 1 : pl === 4 && k > 2 ? 2 : pl === 5 && k > 1 ? 4 : k === h - 1 ? 2 : 3]); } f.caja(x + 1, y + h, w - 2, 1, De[1]); };
  if (!perfil) {
    const pa = anda ? [2, 0, 0, 0][cuadro] : 0, pb = anda ? [0, 0, 2, 0][cuadro] : 0, q = anda ? [1, 0, -1, 0][cuadro] : 0; pierna(cx - 5, pa, 0); pierna(cx + 1, pb, 0); f.caja(cx - 1, ca + 1, 2, 7 + L, Z[0]);
    for (let y = 0; y < ca - cu + 1; y++) { const e = y === 0 ? 2 : y > 6 ? 1 : 0, x0 = cx - 6 - W + e, x1 = cx + 5 + W - e; for (let x = x0; x <= x1; x++) f.p(x, cu + y, K[x === x0 && y ? 3 : x > x1 - 2 ? 1 : y < 2 ? 3 : 2]); } f.ps(K[1], cx - 4, cu + 9, cx - 3, cu + 10, cx + 2, cu + 9).ps(K[3], cx - 4, cu + 4, cx - 4, cu + 5);
    if (esp) { f.caja(cx, cu + 2, 1, 8, K[1]).caja(cx - 1, cu + 3, 1, 6, K[3]); } else if (!t.barba) { f.caja(cx - 2, cu, 4, 1, P[1]).caja(cx - 1, cu + 1, 2, 2, P[2]).p(cx, cu + 1, P[1]).ps(K[4], cx - 3, cu, cx - 2, cu + 1, cx - 2, cu + 2, cx - 1, cu + 3).ps(K[3], cx + 2, cu, cx + 1, cu + 1, cx + 1, cu + 2, cx, cu + 3); }
    f.caja(cx - 5 - W, ca - 1, 10 + W * 2, 2, R.cuero[1]).caja(cx - 5 - W, ca - 1, 8 + W, 1, R.cuero[2]).p(cx, ca - 1, R.oro[3]);
    if (D && !esp) { const w = 4 + W; f.linea(cx - w, cu + 1, cx - w, cu + 4, D[3]).linea(cx + w - 1, cu + 1, cx + w - 1, cu + 4, D[2]); f.caja(cx - w, cu + 4, w * 2, 6, D[3]).caja(cx - w, cu + 4, w * 2, 1, D[4]).caja(cx - w, cu + 5, 1, 5, D[4]).caja(cx + w - 2, cu + 5, 2, 5, D[2]).ps(D[2], cx - 1, cu + 7, cx, cu + 8); falda(cx - 5 - W, 10 + W * 2, ca, 8, D); f.caja(cx - 5 - W, ca - 1, 10 + W * 2, 1, D[1]).ps(D[4], cx + 2, ca - 1).ps(D[3], cx + 3, ca, cx + 3, ca + 1); f.caja(cx - 3, ca + 2, 5, 3, D[2]).caja(cx - 3, ca + 2, 5, 1, D[1]); }
    if (D && esp) { f.linea(cx - 4, cu + 1, cx + 3, ca - 2, D[2], 1).linea(cx + 3, cu + 1, cx - 4, ca - 2, D[3], 1); f.caja(cx - 5 - W, ca - 1, 10 + W * 2, 1, D[3]).caja(cx - 5 - W, ca, 10 + W * 2, 1, D[1]); f.caja(cx - 6 - W, ca - 1, 2, 7, D[2]).caja(cx + 4 + W, ca - 1, 2, 7, D[1]); f.ps(D[4], cx - 2, ca - 1, cx + 1, ca - 1).ps(D[3], cx - 1, ca, cx - 2, ca + 1, cx - 2, ca + 2, cx - 2, ca + 3).ps(D[2], cx, ca, cx + 1, ca + 1, cx + 1, ca + 2); }
    if (brazos === 'lados' || brazos === 'uno') { brazo(cx - 9 - W, cu + 1 - q, 1); f.caja(cx - 6 - W, cu + 3 - q, 1, 6, K[0]); if (brazos === 'lados') { brazo(cx + 6 + W, cu + 1 + q, 0); f.caja(cx + 5 + W, cu + 3 + q, 1, 6, K[0]); } }
    if (t.coraza) { f.tabla(cx - 6, cu + 1, 12, 9, M, 2, 1); f.caja(cx - 5, cu + 2, 4, 3, M[3]).caja(cx - 5, cu + 2, 3, 1, M[4]).p(cx - 5, cu + 3, M[4]).caja(cx, cu + 2, 1, 7, M[1]).caja(cx - 1, cu + 2, 1, 7, M[3]).caja(cx - 5, cu + 8, 10, 1, M[0]).ps(M[4], cx - 4, cu + 9, cx + 3, cu + 9); f.tabla(cx - 9, cu, 5, 4, M, 2, 1).tabla(cx + 4, cu, 5, 4, M, 2, 1); f.caja(cx - 8, cu + 1, 3, 1, M[4]).caja(cx - 8, cu + 3, 4, 1, M[0]).caja(cx + 5, cu + 3, 3, 1, M[0]).p(cx + 5, cu + 1, M[3]); }
    if (t.capa) { const C = t.capa; for (let y = 0; y < 7; y++) { const w = [6, 8, 8, 8, 7, 6, 4][y]; for (let x = -w; x < w; x++) f.p(cx + x, cu + y, C[x < -w + 2 ? 3 : x > w - 4 ? 1 : (x + y * 2 + 20) % 5 === 0 ? 1 : 2]); } f.linea(cx - 7, cu + 4, cx - 1, cu + 7, C[4]).linea(cx + 6, cu + 4, cx, cu + 7, C[3]); if (!esp) f.ps(R.oro[3], cx - 1, cu + 2, cx, cu + 2).p(cx, cu + 3, R.oro[1]); }
    cabeza(f, t, cx, cu, lado, ojos);
  } else { // se dibuja viendo a la derecha; para la izquierda se voltea al final
    const d = anda ? [4, 1, -4, -1][cuadro] : 0, q = anda ? [-3, 0, 3, 0][cuadro] : 0, x0 = cx - 4 - (W >> 1), x1 = cx + 3 + (W >> 1); pierna(cx - 2, anda && cuadro === 1 ? 2 : 0, 1, -d); pierna(cx - 2, anda && cuadro === 3 ? 2 : 0, 0, d);
    for (let y = 0; y < ca - cu + 1; y++) for (let x = x0 + Number(y === 0 || y > 7); x <= x1 - Number(y === 0) + Number(y > 2 && y < 6); x++) f.p(x, cu + y, K[x < x0 + 2 ? 3 : x > x1 - 2 ? 1 : y < 2 ? 3 : 2]); f.caja(x0 + 1, ca - 1, x1 - x0, 2, R.cuero[1]).caja(x0 + 1, ca - 1, x1 - x0 - 1, 1, R.cuero[2]);
    if (D) { const w = 4 + (W >> 1), x = x1 - w + 1; f.linea(x + 1, cu + 1, x, cu + 4, D[3]); f.caja(x + 1, cu + 4, w, 6, D[3]).caja(x + 1, cu + 4, w, 1, D[4]).caja(x + w, cu + 5, 1, 5, D[2]); const v = anda ? Math.round(d / 4) : 0; falda(x - 1, w + 2 + Math.max(0, v), ca, 8, D); f.caja(x0 + 1, ca - 1, x1 - x0 + 1, 1, D[1]).p(x0, ca - 1, D[3]).p(x0, ca, D[3]).p(x0 - 1, ca + 1, D[2]).p(x0 - 1, ca + 2, D[2]); }
    if (t.coraza) { f.tabla(cx - 4, cu + 1, 9, 9, M, 2, 1); f.caja(cx - 3, cu + 2, 3, 1, M[4]).caja(cx - 3, cu + 3, 2, 3, M[3]).caja(cx - 3, cu + 8, 7, 1, M[0]); } if (t.capa) { const C = t.capa; for (let y = 0; y < 7; y++) for (let x = -5 + Number(y === 0); x < 5 - Math.max(0, y - 4); x++) f.p(cx + x, cu + y, C[x < -3 ? 3 : x > 2 ? 1 : (x + y * 2 + 20) % 5 === 0 ? 1 : 2]); f.linea(cx - 4, cu + 6, cx + 3, cu + 4, C[4]); } else if (!t.coraza && !t.barba) f.ps(K[4], cx, cu, cx + 1, cu + 1, cx + 2, cu + 1).ps(P[2], cx + 1, cu, cx + 2, cu);
    if (brazos === 'lados') { const x = cx - 2 + Math.round(q / 3); f.caja(x - 1, cu + 3, 1, 5, K[0]).caja(x + 3, cu + 3, 1, 4, K[0]); brazo(x, cu + 1, 1, q); if (t.coraza) { f.tabla(x - 1, cu, 5, 4, M, 2, 1); f.caja(x, cu + 1, 3, 1, M[4]).caja(x, cu + 3, 4, 1, M[0]); } }
    cabeza(f, t, cx, cu, DERECHA, ojos);
  }
  f.orilla(); const o = lado === IZQUIERDA ? f.espejo() : f; return conSombra(o, 9 + W, 3.4, 1, -1);
}
// Cabezas: de la a a la e es el pelo, del 1 al 5 la piel (de oscuro a claro) y O el ojo.
const CARA = ['...bcddcb...', '..bcdddccb..', '.bcdddcccbb.', '.bcdccccbbb.', '.bc444443bb.', '.b4bb44bb3b.', '344O4444O332', '244O4444O321', '.4444334433.', '.3442112433.', '..34443332..', '...332221...'];
const PERFIL = ['...bccdcb...', '..bccdddcb..', '.bccdddddcb.', '.bcccddcccb.', '.bcccc44443.', '.bcccb44bb4.', '.bbc3244O44.', '.abb3244O445', '..ab24444443', '...b3444411.', '....3344433.', '.....22332..'];
const NUCA = ['...bcddcb...', '..bcddddcb..', '.bcddddcccb.', '.bcdddccccb.', '.bcddcccccb.', '.bcdcccccbb.', '3bccdcccbbb2', '2bcccdccbbb1', '.bbcccbcbbb.', '.abbcbbbbba.', '..abbbabba..', '...a3332a...'];
const BARBA = ['.b........b.', '.bc......cb.', '.bccbbbbccb.', '.bcdc11cccb.', '.bccccccbbb.', '..bcdccbbb..', '..bbccbbb...', '...abbba....'], BARBAP = ['...b........', '...bc.......', '...bccbbbbb.', '...bcdcc11b.', '....bccccbb.', '....bbcdcb..', '.....bbccb..', '......abb...'];
function cabeza(f: Lienzo, t: Traje, cx: number, cu: number, lado: number, ojos: string) {
  const P = t.piel, H = t.pelo, y = cu - 12, x = cx - 6, O = hex('#1d1110'), pal: Record<string, Color> = { a: H[0], b: H[1], c: H[2], d: H[3], e: H[4], 1: P[0], 2: P[1], 3: P[2], 4: P[3], 5: P[4], O }, frente = lado === ABAJO, esp = lado === ARRIBA; if (ojos === 'cerrados') pal.O = P[1];
  f.caja(cx - 2, cu - 2, 4, 2, P[esp ? 1 : 1]); f.letras(x, y, frente ? CARA : esp ? NUCA : PERFIL, pal);
  if (frente) {
    if (ojos === 'cerrados') f.ps(P[3], cx - 3, y + 6, cx + 2, y + 6).ps(P[0], cx - 3, y + 7, cx - 2, y + 7, cx + 2, y + 7, cx + 1, y + 7); if (t.cejas || ojos === 'enojo') f.ps(P[3], cx - 3, y + 5, cx + 2, y + 5).ps(H[0], cx - 4, y + 4, cx - 3, y + 5, cx - 2, y + 5, cx + 3, y + 4, cx + 2, y + 5, cx + 1, y + 5).ps(P[1], cx - 3, y + 8, cx + 2, y + 8);
    if (t.parche) { f.linea(cx - 5, y + 4, cx + 4, y + 6, O); f.caja(cx + 1, y + 5, 3, 3, O).p(cx + 1, y + 5, hex('#4a3a35')); } if (t.barba) f.letras(x, y + 7, BARBA, pal); if (t.bigote) f.ps(H[1], cx - 2, y + 8, cx - 1, y + 8, cx, y + 8, cx + 1, y + 8, cx - 3, y + 9, cx + 2, y + 9).ps(H[0], cx - 2, y + 9, cx + 1, y + 9, cx - 4, y + 9, cx - 5, y + 8, cx + 3, y + 9, cx + 4, y + 8).ps(H[2], cx - 2, y + 8).ps(P[0], cx - 1, y + 10, cx, y + 10); if (t.trenzas) for (const q of [cx - 7, cx + 4]) trenza(f, q, y + 8, H);
  } else if (esp) { if (t.trenzas) for (const q of [cx - 4, cx + 1]) trenza(f, q, y + 10, H); } else {
    if (ojos === 'cerrados') f.p(cx + 2, y + 6, P[3]).ps(P[0], cx + 2, y + 7, cx + 3, y + 7); if (t.cejas || ojos === 'enojo') f.ps(H[0], cx + 2, y + 5, cx + 3, y + 5, cx + 4, y + 4).ps(P[1], cx + 3, y + 8); if (t.parche) { f.linea(cx - 5, y + 4, cx + 2, y + 6, O); f.caja(cx + 1, y + 5, 3, 3, O); }
    if (t.barba) f.letras(x, y + 7, BARBAP, pal); if (t.bigote) f.ps(H[1], cx + 2, y + 8, cx + 3, y + 8, cx + 4, y + 8, cx + 1, y + 9).ps(H[0], cx + 5, y + 9, cx + 6, y + 8, cx + 2, y + 9); if (t.trenzas) trenza(f, cx - 4, y + 8, H);
  }
  gorro(f, t, cx, y, lado);
}
/** Trenza gris, amarrada con un cordón. */
function trenza(f: Lienzo, x: number, y: number, H: Rampa) { for (let k = 0; k < 4; k++) { const a = y + k * 2; f.caja(x, a, 3, 2, H[2]).p(x + k % 2, a, H[3]).p(x + 2, a + 1, H[1]).p(x + 1 - k % 2, a + 1, H[1]); } f.caja(x, y + 8, 3, 1, R.rojo[2]).caja(x, y + 9, 2, 2, H[2]).p(x + 1, y + 10, H[1]); }
/** Gorro de panadero: bajo, de lino, con pliegues y caído hacia un lado. */
const CHEF = ['...33444433..', '.344444443332', '3444444444332', '3444344443322', '2443344433321', '.233334332221', '..23233323221', '..1344333322.', '..1344333321.', '..1344333321.'];
const RANCIO = ['...22..332...', '.23332333322.', '2344333g33221', '23343gG333221', '1233332332211', '.1232233g2211', '..2212323gG1.', '..1333322221.', '..1333322221.', '..1333322221.'];
function gorro(f: Lienzo, t: Traje, cx: number, y: number, lado: number) {
  const perfil = lado === DERECHA || lado === IZQUIERDA, tono = (V: Rampa) => ({ 0: V[0], 1: V[1], 2: V[2], 3: V[3], 4: V[4], g: R.hoja[3], G: R.hoja[2] });
  if (t.gorro === 'chef') { f.letras(cx - 7, y - 6, CHEF, tono(R.tela)); f.caja(cx - 5, y + 4, 10, 1, mezcla(t.piel[1], t.pelo[1], .5)); if (lado === ARRIBA) f.caja(cx - 5, y + 4, 10, 1, t.pelo[0]); }
  else if (t.gorro === 'rancio') { const V: Rampa = [hex('#38352a'), hex('#5d5842'), hex('#868060'), hex('#a8a17d'), hex('#c6c09c')]; f.letras(cx - 7, y - 6, RANCIO, tono(V), perfil); f.caja(cx - 5, y + 2, 10, 2, R.morado[1]).caja(cx - 5, y + 2, 7, 1, R.morado[2]).caja(cx - 5, y + 4, 10, 1, t.piel[0]); }
  else if (t.gorro === 'paja') { const S = R.trigo, w = perfil ? 10 : 11; f.bola(cx, y + 3.5, w, 3.3, S, { trama: 0, sube: -.2 }); for (let x = -w + 2; x < w - 1; x += 2) f.p(cx + x, y + 5 - Math.round(Math.abs(x) / 6), S[1]); f.bola(cx, y + .5, 6, 4.6, S, { trama: 0, sube: -.2 }); for (const [x, b] of [[-3, -1], [0, -2], [2, 0], [-2, 1], [3, -1]]) f.p(cx + x, y + b, S[1]); f.caja(cx - 6, y + 1, 12, 2, R.rojo[1]).caja(cx - 6, y + 1, 7, 1, R.rojo[2]); if (lado !== ARRIBA) f.caja(cx - 5, y + 6, 10, 1, t.piel[1]); }
  else if (t.gorro === 'panuelo') { const C = R.rojo; f.bola(cx, y + 2.5, 6.2, 4.4, C, { trama: 0, sube: -.1, hasta: y + 3 }); f.caja(cx - 6, y + 3, 12, 1, C[1]).caja(cx - 5, y + 4, 10, 1, lado === ARRIBA ? C[0] : t.piel[1]); f.ps(C[3], cx - 3, y, cx - 2, y - 1).ps(C[1], cx + 1, y, cx + 2, y + 1, cx - 1, y + 2); if (lado !== ABAJO) { const s = perfil ? -6 : 3; f.caja(cx + s - 1, y + 3, 3, 3, C[2]).caja(cx + s - 2, y + 5, 2, 4, C[2]).caja(cx + s, y + 6, 2, 4, C[1]); } }
}

// ---- lo que llevan en la mano, a cualquier ángulo
/** Dibuja algo inclinado: `q` dice el color en (u a lo largo, v de lado) y se gira punto por punto. */
function girado(lado: number, ang: number, q: (u: number, v: number) => Color | 0) { const f = new Lienzo(lado, lado, lado / 2, lado / 2), co = Math.cos(ang), se = Math.sin(ang); for (let y = 1; y < lado - 1; y++) for (let x = 1; x < lado - 1; x++) { const a = x + .5 - lado / 2, b = y + .5 - lado / 2, c = q(a * co + b * se, -a * se + b * co); if (c) f.d[y * lado + x] = c; } return f.orilla(); }
const METAL = [R.piedra, R.piedra, R.cobre, R.hierro];
export type Mano = 'hacha' | 'pico' | 'lanza' | 'espada' | 'pesca' | 'rodillo' | 'pala' | 'charola' | 'martillo';
export function enMano(que: Mano, nivel: number, ang: number, voltea = false): Lienzo {
  const M = METAL[nivel] ?? R.piedra, W = R.madera, k = voltea ? -1 : 1, palo = (u: number, v: number, a: number, b: number, g = 1.1) => u > a && u < b && Math.abs(v) < g ? W[v * k < 0 ? 3 : 1] : 0;
  return girado(que === 'pesca' ? 64 : que === 'lanza' ? 60 : 48, ang, (u, v) => {
    const z = v * k; switch (que) {
      case 'hacha': if (u > 9 && u < 17 && z > -2.2 && z < 7.5 - Math.abs(u - 13) * .25 && z > (Math.abs(u - 13) - 3) * -1.2 - 2) return z > 5.6 ? M[4] : z > 2.5 ? M[3] : M[1]; return palo(u, v, -4, 17);
      case 'pico': { const c = u - 14 + z * z * .045; if (Math.abs(c) < 1.7 && Math.abs(z) < 9.5 - Math.abs(c)) return Math.abs(z) > 7 ? M[4] : c > .2 ? M[3] : M[1]; return palo(u, v, -4, 15); }
      case 'martillo': if (u > 11 && u < 18 && Math.abs(z) < 5) return u > 16 ? R.hierro[4] : z < 0 ? R.hierro[3] : R.hierro[1]; return palo(u, v, -4, 12);
      case 'lanza': if (u > 17 && Math.abs(v) < (27 - u) * .42) return z < 0 ? M[4] : M[2]; if (u > 15 && u <= 17.5 && Math.abs(v) < 1.8) return R.rojo[3]; return palo(u, v, -11, 18);
      case 'espada': if (u > 3 && u < 22 && Math.abs(v) < Math.min(1.9, (22 - u) * .55)) return Math.abs(v) < .6 ? M[2] : z < 0 ? M[4] : M[3]; if (u > 1 && u <= 3.2 && Math.abs(v) < 4.4) return R.oro[z < 0 ? 3 : 2]; if (u > -4 && u <= 1 && Math.abs(v) < 1.3) return R.cuero[2]; if (u > -6 && u <= -4 && Math.abs(v) < 1.8) return R.oro[3]; return 0;
      case 'pesca': return u > -5 && u < 27 && Math.abs(v) < (u < 6 ? 1.3 : .8) ? W[u < 3 ? 1 : z < 0 ? 4 : 2] : 0;
      case 'rodillo': if (u > 4 && u < 20 && Math.abs(v) < 3.4) return v * k < -1 ? R.tabla[4] : v * k > 1.6 ? R.tabla[1] : R.tabla[3]; return palo(u, v, -3, 24, 1.3);
      case 'pala': if (u > 15 && u < 25 && Math.abs(v) < 5.6 - Math.max(0, 17.5 - u)) return z < -1 ? R.tabla[4] : z > 3 ? R.tabla[2] : R.tabla[3]; return palo(u, v, -6, 17);
      case 'charola': return Math.abs(u) < 2.4 && Math.abs(v) < 11 ? (u < -1 ? R.hierro[1] : Math.abs(v) > 9 ? R.hierro[4] : R.hierro[3]) : 0;
    }
  });
}
/** La mano que agarra, con su pedazo de manga. */
export function puno(t: Traje) { const f = new Lienzo(8, 8, 4, 4); f.tabla(1, 1, 6, 6, t.ropa, 2, 1).tabla(2, 2, 4, 4, t.piel, 3, 1); return f.orilla(); }

// ---- animales
/** Mono de bosque: anda en cuatro patas y se sienta cuando espera. El que ya es tuyo lleva un pañuelo rojo al cuello. */
const MONO = ['...bccccb...', '..bcdccccb..', '.bcdccccccb.', '.bcb2332bcb.', '2c2333332cb1', '2b3O3333O2b1', '.b233333321.', '..23344332..', '..23444432..', '...234432...', '....1221....'];
const MONOP = ['...bccccb...', '..bcdcccccb.', '.bcdccccccb.', '.bccccc2332.', '.bcb22c3333.', '.bcb21b3O33.', '.bbcbbb33333', '..bbbb234443', '...bb234422.', '.....22332..'], MONOE = ['...bccccb...', '..bcdccccb..', '.bcddcccccb.', '.bcdccccccb.', '2bcdcccccbb1', '2bcccccccbb1', '.bcccccccbb.', '.bbccccccbb.', '..bbcccbbb..', '...bbbbbb...'];
export function chango(lado: number, cuadro: number, amigo: boolean, pega = false): Lienzo {
  const f = new Lienzo(40, 38, 20, 35), C = R.chango, H = PIELES[1], cx = 20, y0 = 34, perfil = lado === DERECHA || lado === IZQUIERDA, anda = cuadro >= 0, b = anda ? cuadro % 2 : 0, d = anda ? [3, 0, -3, 0][cuadro] : 0, pal: Record<string, Color> = { a: C[0], b: C[1], c: C[2], d: C[3], 1: H[0], 2: H[1], 3: H[2], 4: H[3], O: hex('#1a0f0d') };
  const pata = (x: number, y: number, dx: number, t: number, g = 3) => { const n = y0 - y; for (let k = 0; k <= n; k++) { const X = Math.round(x + dx * k / n + Math.sin(k / n * 3.1) * .8); f.caja(X, y + k, g, 1, C[t]).p(X, y + k, C[t + 1]); } f.caja(Math.round(x + dx) - 1 + Number(perfil), y0 - 1, g + 1, 2, H[1]).caja(Math.round(x + dx) - 1 + Number(perfil), y0, g + 1, 1, H[0]); };
  const cola = (x: number, y: number, s: number) => { const m = Math.sin(cuadro * 1.57) * .8; for (let k = 0; k <= 26; k++) { const q = k / 26, X = x + s * (Math.sin(q * 2.5) * 8), Y = y - q * 17 + Math.sin(q * 5 + m) * 2; f.caja(X, Y, 2, 2, C[q > .75 ? 2 : 1]).p(X, Y, C[q > .6 ? 3 : 2]); } };
  const panuelo = (x: number, y: number, w: number) => { f.caja(x, y, w, 2, R.rojo[2]).caja(x, y, w - 2, 1, R.rojo[3]).caja(x + (w >> 1) - 1, y + 2, 3, 2, R.rojo[2]).p(x + (w >> 1), y + 4, R.rojo[1]); };
  if (perfil) {
    cola(cx - 12, y0 - 13, -.7); pata(cx - 8, y0 - 9, -d, 1); pata(cx + 4, y0 - 10, d, 1);
    f.bola(cx - 6, y0 - 11 - b * .5, 6.5, 5.6, C, { trama: .25 }).bola(cx, y0 - 12 - b * .5, 7.5, 4.8, C, { trama: .25, sube: .1 }).bola(cx + 5, y0 - 13 - b * .5, 5, 5, C, { trama: .25, sube: .2 }); for (const [x, y] of [[-8, -9], [-4, -8], [1, -9], [-2, -13], [-7, -13], [3, -11]]) f.ps(C[1], cx + x, y0 + y, cx + x + 1, y0 + y + 1).p(cx + x, y0 + y - 1, C[3]);
    pata(cx - 7, y0 - 8, d, 2, 4); if (pega) { f.linea(cx + 6, y0 - 14, cx + 13, y0 - 17, C[2], 3).linea(cx + 6, y0 - 15, cx + 13, y0 - 18, C[3]); f.caja(cx + 13, y0 - 19, 3, 3, H[2]); } else pata(cx + 5, y0 - 10, -d, 2);
    f.letras(cx + 3, y0 - 24 - b, MONOP, pal); if (amigo) panuelo(cx + 3, y0 - 15 - b, 7);
  } else {
    const esp = lado === ARRIBA, pa = Math.max(0, d), pb = Math.max(0, -d); cola(cx + 7, y0 - 6, 1); f.bola(cx, y0 - 7 - b * .5, 7.5, 6.5, C, { trama: .25 });
    for (const [x, s] of [[cx - 8, pa], [cx + 4, pb]]) { f.caja(x, y0 - 6, 4, 5 - (s >> 1), C[2]).caja(x, y0 - 6, 1, 5 - (s >> 1), C[3]).caja(x - 1, y0 - 1 - (s >> 1), 5, 2, H[1]).caja(x - 1, y0 - (s >> 1), 5, 1, H[0]); }
    f.bola(cx, y0 - 12 - b, 6.5, 5.5, C, { trama: .25, sube: .2 }); if (!esp) f.bola(cx, y0 - 9 - b, 3.6, 4.6, [C[2], C[3], C[4]], { trama: .2 }); else f.ps(C[1], cx, y0 - 13, cx, y0 - 11, cx, y0 - 9, cx - 3, y0 - 8, cx + 3, y0 - 10).ps(C[3], cx - 3, y0 - 13, cx - 2, y0 - 11);
    for (const [x, s, t] of [[cx - 8, pb, 2], [cx + 5, pa, 1]]) { if (t === 1 && pega) { f.linea(cx + 6, y0 - 14, cx + 9, y0 - 22, C[2], 3); f.caja(cx + 8, y0 - 25, 3, 3, H[2]); continue; } f.caja(x, y0 - 14 - b, 3, 10 - (s >> 1), C[t]).caja(x, y0 - 14 - b, 1, 10 - (s >> 1), C[t + 1]).caja(x, y0 - 4 - b - (s >> 1), 3, 2, H[1]); }
    f.letras(cx - 6, y0 - 25 - b, esp ? MONOE : MONO, pal); if (amigo) panuelo(cx - 4, y0 - 15 - b, 8);
  }
  f.orilla(); const o = lado === IZQUIERDA ? f.espejo() : f; return conSombra(o, perfil ? 12 : 9, 3.2, 1, -1);
}
export function jabali(lado: number, cuadro: number, est: 'anda' | 'avisa' | 'aturde' | 'carga' = 'anda', isla = 0): Lienzo {
  const f = new Lienzo(46, 38, 23, 34), C: Rampa = [R.jabali, [R.jabali[0], R.jabali[1], hex('#6b4029'), hex('#8c5a3a'), hex('#ae8058')], [hex('#1b1e22'), hex('#2e3439'), hex('#454d52'), hex('#616a6c'), hex('#868d89')], [hex('#1f1820'), hex('#352a34'), hex('#4f404a'), hex('#6d5c64'), hex('#91818a')]][isla] ?? R.jabali, cx = 23, y0 = 33, b = cuadro >= 0 ? cuadro % 2 : 0, d = cuadro >= 0 ? [2, 0, -2, 0][cuadro] : 0, s = lado === IZQUIERDA ? -1 : 1, O = est === 'avisa' || est === 'carga' ? hex('#e8a13a') : hex('#b9a27c'), N0 = hex('#1e0f18');
  if (lado === DERECHA || lado === IZQUIERDA) {
    const baja = est === 'avisa' ? 2 : est === 'carga' ? 1 : 0, pat = est === 'avisa' && cuadro % 2 ? 2 : 0; for (const [x, k, t] of [[-9, d, 0], [6, -d, 0], [-11, -d, 1], [8, d + pat, 1]]) f.caja(cx + (x as number) * s - 1 + (k as number), y0 - 7, 4, 6, C[t as number]).caja(cx + (x as number) * s - 1 + (k as number), y0 - 1, 4, 2, N0);
    f.bola(cx - 3 * s, y0 - 13 - b, 14, 9, C); f.bola(cx + 8 * s, y0 - 13 - b + baja, 9, 8, C, { sube: .2 }); for (let k = 0; k < 11; k++) f.linea(cx + (-14 + k * 2.4) * s, y0 - 19 - b - Math.sin(k / 10 * Math.PI) * 3 + (k > 8 ? baja : 0), cx + (-15 + k * 2.4) * s, y0 - 23 - b - Math.sin(k / 10 * Math.PI) * 3 + (k % 2) * 2 + (k > 8 ? baja : 0), C[0], 2);
    f.bola(cx + 16 * s, y0 - 10 - b + baja, 5, 4.4, C, { sube: .8 }).bola(cx + 19.5 * s, y0 - 10 - b + baja, 2, 3, [PIELES[1][2], PIELES[1][3]]); f.p(cx + 20 * s, y0 - 10 - b + baja, N0); f.poli(C[1], cx + 5 * s, y0 - 19 - b + baja, cx + 9 * s, y0 - 25 - b + baja, cx + 11 * s, y0 - 18 - b + baja); f.linea(cx + 14 * s, y0 - 7 - b + baja, cx + 16 * s, y0 - 12 - b + baja, R.hueso[4], 2);
    if (est === 'aturde') f.linea(cx + 10 * s, y0 - 16, cx + 13 * s, y0 - 13, N0).linea(cx + 13 * s, y0 - 16, cx + 10 * s, y0 - 13, N0); else f.caja(cx + 11 * s - 1, y0 - 15 - b + baja, 3, 2, O).p(cx + 12 * s, y0 - 15 - b + baja, N0); f.linea(cx - 16 * s, y0 - 15 - b, cx - 19 * s, y0 - 12 - b, C[1], 2);
  } else {
    const esp = lado === ARRIBA; f.caja(cx - 7, y0 - 6 - Math.max(0, d), 4, 6, C[1]).caja(cx + 3, y0 - 6 - Math.max(0, -d), 4, 6, C[1]).caja(cx - 7, y0 - 1 - Math.max(0, d), 4, 2, N0).caja(cx + 3, y0 - 1 - Math.max(0, -d), 4, 2, N0); f.bola(cx, y0 - 14 - b, 11, 10, C); for (let k = 0; k < 7; k++) f.linea(cx - 6 + k * 2, y0 - 22 - b, cx - 6 + k * 2, y0 - 26 - b + Math.abs(k - 3), C[0], 2);
    if (!esp) { f.poli(C[1], cx - 9, y0 - 19 - b, cx - 11, y0 - 26 - b, cx - 4, y0 - 21 - b).poli(C[1], cx + 9, y0 - 19 - b, cx + 11, y0 - 26 - b, cx + 4, y0 - 21 - b); f.bola(cx, y0 - 9 - b, 6.5, 5, C, { sube: .9 }).bola(cx, y0 - 8 - b, 4, 3, [PIELES[1][2], PIELES[1][3]]); f.ps(N0, cx - 2, y0 - 8 - b, cx + 1, y0 - 8 - b); f.linea(cx - 6, y0 - 6 - b, cx - 7, y0 - 11 - b, R.hueso[4], 2).linea(cx + 5, y0 - 6 - b, cx + 6, y0 - 11 - b, R.hueso[4], 2); if (est === 'aturde') for (const x of [cx - 5, cx + 4]) f.linea(x - 1, y0 - 16, x + 1, y0 - 14, N0).linea(x + 1, y0 - 16, x - 1, y0 - 14, N0); else f.caja(cx - 6, y0 - 15 - b, 3, 2, O).caja(cx + 3, y0 - 15 - b, 3, 2, O).p(cx - 4, y0 - 15 - b, N0).p(cx + 3, y0 - 15 - b, N0); }
    else f.linea(cx, y0 - 14 - b, cx + 2, y0 - 8 - b, C[0], 2);
  }
  // Cerdas: rayitas cortas que siguen el cuerpo
  for (let y = 4; y < y0 - 7; y++) for (let x = 2; x < 44; x++) { const i = C.indexOf(f.lee(x, y)); if (i < 1) continue; const q = Math.sin(x * 5.7 + y * 11.3) * Math.sin(x * 2.3 - y * 3.1); if (q > .62) f.ps(C[i - 1], x, y, x - s, y + 1); else if (q < -.74 && i < 4) f.p(x, y, C[i + 1]); }
  f.orilla(); return conSombra(f, lado % 2 ? 16 : 11, 4, 0, -2);
}
/** Don Rancio sentado en el piso, sin gorro: ya no quiere pelear. */
export function vencido(): Lienzo { const t = { ...TRAJE.rancio, gorro: 'nada' as Gorro, alto: 0 }, f = new Lienzo(44, 46, 22, 43), p = persona(t, ABAJO, -1, 'lados', 'cerrados'); f.caja(13, 36, 7, 5, t.pantalon[2]).caja(25, 36, 7, 5, t.pantalon[1]).caja(11, 38, 4, 4, R.corteza[2]).caja(30, 38, 4, 4, R.corteza[1]); const o = new Lienzo(40, 52); for (let y = 0; y < 44; y++) for (let x = 0; x < 40; x++) o.p(x, y, p.lee(x, y)); f.pega(o, 2, -4); f.orilla(); return f; }
export function bolillo() { const f = new Lienzo(16, 12, 8, 6); f.bola(8, 6, 6, 4, [hex('#3f4a35'), hex('#66754a'), hex('#94a35c'), hex('#bcc67e')], { trama: .3 }); f.ps(R.hoja[1], 6, 4, 9, 7, 11, 5); return f.orilla(); }
