// El suelo: se pinta por pedazos de 8 × 8 casillas, punto por punto, con orillas suaves entre un terreno y otro. El mar lleva seis cuadros de oleaje.
import { azar, hex, mezcla, R, type Color, type Rampa } from './lienzo.ts';
import { fijo, ruido } from '../motor/azar.ts';
import { N, S, type Isla } from '../motor/datos.ts';

export const TROZO = 8, LADO = TROZO * 24, OLAS = 6, P = 192;
const c = (...q: string[]): Rampa => q.map(x => hex(x));
const PASTO: Record<Isla, [Rampa, Rampa, Rampa]> = { // pasto, bosque, tierra
  naufragio: [c('#556320', '#657523', '#76872b', '#889839', '#a0ab50'), c('#3c4a1c', '#49591f', '#576823', '#67762b', '#7b873a'), c('#744b27', '#8d602f', '#a5763b', '#b88b4e', '#cba468')],
  cobre: [c('#7b6a2b', '#917e31', '#a6913b', '#b8a44d', '#cbb968'), c('#5b5427', '#6b642b', '#7c7431', '#8e863d', '#a0984f'), c('#7a3f26', '#94522f', '#ab683b', '#bf7f4e', '#d0996a')],
  hierro: [c('#425649', '#506654', '#5f7560', '#72866f', '#8c9c84'), c('#2f4137', '#3a4e41', '#465b4b', '#546a57', '#677c67'), c('#4a4743', '#5c5853', '#6f6a64', '#837d76', '#99938a')],
  puerto: [c('#4c4e44', '#595b4f', '#686a5b', '#7a7b6a', '#8f8f7d'), c('#3a3e39', '#464a43', '#53574f', '#62665c', '#74776a'), c('#493c37', '#5b4c45', '#6e5e55', '#837267', '#99887b')],
};
const MAR: Record<Isla, Rampa> = { naufragio: c('#1c3d48', '#26525b', '#356e70', '#5c9790', '#a6cab7'), cobre: c('#23434c', '#2e5a60', '#407874', '#6a9e91', '#b0ceb7'), hierro: c('#1d323f', '#294552', '#3a5e69', '#5e848a', '#9db7b4'), puerto: c('#19242f', '#253441', '#364a56', '#556b73', '#8b9b9b') };
const ARENA: Record<Isla, Rampa> = { naufragio: R.arena, cobre: c('#925e39', '#b37d4d', '#cd9c67', '#deb783', '#edd1a5'), hierro: c('#64605d', '#817c77', '#9d978f', '#b8b1a6', '#d0c9bc'), puerto: c('#5e5553', '#776d68', '#90857e', '#a99e94', '#c1b7ab') };
/** Lo que hay tirado en el piso: piedras con su sombra, ramitas, hojas y florecitas. Cada casilla trae a lo más uno. */
const TIRADO: Record<string, string[]> = {
  piedra1: ['..pPP...', '.pPQPP..', 'oppPPpo.', 'ooppppoo', '.xoooox.'], piedra2: ['.PP.....', 'pPPp.PQ.', 'oppo.pPp', '.xx..xox'], piedra3: ['...pPPP..', '.pPPQQPp.', 'pPPPPPPpo', 'oppPPppoo', '.ooppoo..', '..xxxxx..'],
  rama1: ['......b.', '.b...bB.', '..bBBb..', 'BBb.bBb.', 'x.xx..xB'], rama2: ['B.....', '.Bb..b', '..BBb.', '.b.xBB'], hojas: ['.h...', 'hH..h', '..hHx', '.x...'],
  flor1: ['.f..', 'fyf.', '.fv.', '.v.f', 'v..v'], flor2: ['f..', 'vf.', '.v.', 'fv.'], mata1: ['...g....', '.g.Gg.g.', 'g.gGgGg.', '.GgGgG.g', 'gGdGdGG.', '.dxdxd..'], mata2: ['.g..g..', 'g.Gg.g.', '.GgGgG.', 'dGdGdx.'], losa: ['..oppppo...', '.pPPPPPPp..', 'pPQQPPPPPo.', 'oPPPPPPppo.', '.ooppppoox.', '..xxxxxxx..'],
};
/** Cuáles caen en cada terreno, y qué tan seguido. */
const CAE: Record<number, [number, string[]]> = { 3: [.34, ['mata1', 'mata1', 'mata2', 'mata2', 'mata2', 'piedra2', 'rama2', 'flor1', 'flor2', 'flor2', 'hojas']], 4: [.4, ['mata1', 'mata1', 'mata2', 'hojas', 'hojas', 'rama1', 'rama2', 'piedra1']], 5: [.3, ['piedra1', 'piedra2', 'piedra2', 'piedra3', 'losa', 'rama1', 'hojas', 'mata2']], 2: [.07, ['piedra2', 'rama2', 'piedra1']] };
function adorna(o: Uint32Array, isla: Isla, t: number, cx: number, cy: number, x0: number, y0: number, ramp: (Rampa | null)[]) {
  const D = CAE[t]; if (!D || fijo(cx, cy, 90) > D[0]) return; const K = D[1][Math.floor(fijo(cx, cy, 91) * D[1].length)], F = TIRADO[K], w = F[0].length, x = x0 + 1 + Math.floor(fijo(cx, cy, 92) * (22 - w)), y = y0 + 3 + Math.floor(fijo(cx, cy, 93) * (20 - F.length)), G = isla === 'cobre' ? R.seca : isla === 'naufragio' ? R.hoja : isla === 'hierro' ? R.selva : R.ceniza, p = ramp[6]!, H = ramp[t]!, W = R.corteza, al = fijo(cx, cy, 94) > .5, flor = [hex('#e4dcc4'), hex('#c9a244'), hex('#a8503e'), hex('#8d84a6')][Math.floor(fijo(cx >> 2, cy >> 2, 95) * 4)];
  const pal: Record<string, Color> = { o: p[1], p: p[2], P: p[3], Q: p[4], x: mezcla(H[0], hex('#1c1508'), .35), b: W[1], B: W[3], h: t === 4 ? R.seca[2] : R.seca[1], H: R.seca[3], f: flor, y: R.oro[3], v: G[2], g: t === 4 ? G[2] : G[3], G: t === 4 ? G[1] : G[2], d: G[0] };
  F.forEach((r, b) => { for (let a = 0; a < w; a++) { const q = pal[r[al ? w - 1 - a : a]]; if (q !== undefined) o[(y + b) * LADO + x + a] = q; } });
}

/** Texturas que se repiten sin costura. `base`: qué tan claro va cada punto, de 0 a 5. `det`: las matitas, piedritas y marcas, que suben o bajan el tono ya redondeado (9 = nada). */
interface Textura { base: Float32Array; det: Int8Array }
const env = (v: number) => ((v % P) + P) % P;
let listas: Record<number, Textura> | null = null, movX: Float32Array, movY: Float32Array, brizna: Int8Array;
/** Ruido que embona consigo mismo cada P puntos. */
function embona(e: number, s: number, capas = 2) { const t = new Float32Array(P * P); let a = 1, suma = 0, k = e; for (let q = 0; q < capas; q++) { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const u = x / P * k, v = y / P * k, X = Math.floor(u), Y = Math.floor(v), fx = u - X, fy = v - Y, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), h = (p: number, r: number) => fijo(p % k, r % k, s + q * 31); t[y * P + x] += a * ((h(X, Y) * (1 - sx) + h(X + 1, Y) * sx) * (1 - sy) + (h(X, Y + 1) * (1 - sx) + h(X + 1, Y + 1) * sx) * sy); } suma += a; a *= .5; k *= 2; } for (let i = 0; i < t.length; i++) t[i] /= suma; return t; }
/** Dibujitos del suelo: cada signo sube (+1, +2) o baja (-1, -2) el tono que haya ahí. */
const SUBE: Record<string, number> = { '.': 9, a: -2, b: -1, c: 0, d: 1, e: 2 };
const MATA = [['..d..', 'd.d.d', 'cdcdc', '.bbb.'], ['.e...', '.d.d.', 'dcdc.', '.bbb.'], ['d...d', '.d.d.', '.cdc.', '..b..'], ['.d.', 'ddc', '.b.']], HOJITA = [['de.', 'cdb', '.b.'], ['ed', 'bb']], GUIJA = [['de.', 'dcb', '.b.'], ['dd', 'bb'], ['.de.', 'dccb', 'bbb.']], GRIETA = [['bb....', '..bb..', '....b.'], ['...b', '.bb.', 'b...']], RIZO = [['..dddddd....', 'ddbbbbbbdd..', '........bbdd'], ['dddd....', 'bbbbddd.', '....bbb.']], CONCHA = [['.e.', 'ede', 'ddd', '.b.'], ['ee.', 'ed.', '.bb']];
function texturas() {
  if (listas) return listas; movX = embona(12, 5); movY = embona(12, 9); const o: Record<number, Textura> = {}, mancha = embona(6, 21, 2), a = azar(31);
  // Briznas: el borde del pasto baja disparejo, en mechones de uno a cuatro puntos de ancho.
  brizna = new Int8Array(P); for (let x = 0, k = 0; x < P; k++) { const w = 1 + Math.floor(fijo(k, 1, 77) * 3), h = [0, 1, 3, 1, 0, 2, 4, 1][Math.floor(fijo(k, 2, 77) * 8)]; for (let q = 0; q < w && x < P; q++, x++) brizna[x] = Math.max(0, h - Number(q === 0 && w > 1)); }
  const nueva = (base: number, fuerza: number, f: (t: Textura) => void) => { const t = { base: new Float32Array(P * P), det: new Int8Array(P * P).fill(9) }; for (let i = 0; i < P * P; i++) t.base[i] = base + (mancha[i] - .5) * fuerza; f(t); return t; };
  const sella = (t: Textura, x: number, y: number, D: string[], voltea = false) => D.forEach((r, b) => { for (let k = 0; k < r.length; k++) { const v = SUBE[r[voltea ? r.length - 1 - k : k]]; if (v !== 9) t.det[env(y + b) * P + env(x + k)] = v; } });
  /** Siembra en grupos, con claros entre uno y otro: parejo se ve a papel tapiz. */
  const grupos = (t: Textura, n: number, de: number, a1: number, r: number, D: string[][]) => { for (let k = 0; k < n; k++) { const x = a.entero(0, P), y = a.entero(0, P); for (let q = a.entero(de, a1); q > 0; q--) { const g = a.entre(0, 6.28), l = a.entre(.2, 1) * r; sella(t, x + Math.round(Math.cos(g) * l), y + Math.round(Math.sin(g) * l * .7), a.de(D), a.si(.5)); } } };
  o[S.pasto] = nueva(2.5, 1.1, t => { grupos(t, 12, 3, 6, 15, MATA); grupos(t, 14, 1, 1, 0, MATA); grupos(t, 16, 1, 3, 9, HOJITA); });
  o[S.bosque] = nueva(2.5, 1.2, t => { grupos(t, 17, 3, 6, 14, MATA); grupos(t, 20, 1, 3, 10, HOJITA); });
  o[S.tierra] = nueva(2.5, 1.2, t => { grupos(t, 17, 1, 4, 11, GUIJA); grupos(t, 9, 1, 2, 10, GRIETA); });
  o[S.arena] = nueva(3.3, .7, t => { grupos(t, 11, 1, 3, 17, RIZO); grupos(t, 9, 1, 2, 9, GUIJA.slice(1, 2)); grupos(t, 5, 1, 1, 0, CONCHA); });
  o[S.roca] = nueva(2.4, 1.4, t => { grupos(t, 17, 1, 3, 12, GRIETA); grupos(t, 14, 1, 2, 9, GUIJA); });
  const cada = (t: Textura, f: (x: number, y: number) => number) => { for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) t.base[y * P + x] = f(x, y) + .5; };
  o[S.tablas] = nueva(2, 0, t => cada(t, (x, y) => { const f = Math.floor(y / 8), q = y % 8, X = (x + f * 37) % 48, tono = 2 + Number(fijo(f % 24, Math.floor((x + f * 37) % P / 48), 4) > .5); return q === 7 ? 0 : X === 0 ? 0 : q === 0 ? 4 : (X === 3 || X === 45) && (q === 2 || q === 5) ? 1 : q === 4 && X > 12 && X < 26 ? tono - 1 : tono; }));
  o[S.empedrado] = nueva(2, 0, t => cada(t, (x, y) => { const f = Math.floor(y / 8), X = (x + (f % 2) * 6) % 12, q = y % 8, h = fijo(Math.floor(((x + (f % 2) * 6) % P) / 12), f, 3); if (q === 7 || X === 11 || (q === 0 || q === 6) && (X === 0 || X === 10)) return 0; const b = 2 + Number(h > .68) - Number(h < .2); return q === 0 || X === 0 && q < 5 ? b + 1 : q === 6 || X === 10 ? b - 1 : h > .5 && h < .6 && X > 3 && X < 7 && q === 3 ? b - 1 : b; }));
  return listas = o;
}
/** Qué terreno tapa a cuál en la orilla. */
const MANDA = [0, 0, 1, 4, 5, 3, 2, 6, 6];
const grandes = new Map<number, Float32Array>();
/** Manchas grandes, de varias casillas, para que no se note la repetición. */
function manchas(s: number) { let g = grandes.get(s); if (!g) { g = new Float32Array((N + 2) * (N + 2)); for (let y = 0; y < N + 2; y++) for (let x = 0; x < N + 2; x++) g[y * (N + 2) + x] = (ruido(x / 5, y / 5, s, 2) - .5) * 2.3; grandes.clear(); grandes.set(s, g); } return g; }

/** Pinta un pedazo. Da un cuadro si no hay agua, o seis para el oleaje, de uno en uno para no trabar el juego. */
export function* pintaSuelo(isla: Isla, suelo: Uint8Array, cx: number, cy: number): Generator<Uint32Array> {
  const X = texturas(), W = LADO, M = 8, AL = W + M * 2, tipo = new Uint8Array(W * AL), tierra = new Float32Array(W * AL), hondo = new Float32Array(W * AL), G = PASTO[isla], A = ARENA[isla], mar = MAR[isla], big = manchas(isla.length * 77 + 5);
  const que = (x: number, y: number) => x < 0 || y < 0 || x >= N || y >= N ? 0 : suelo[y * N + x]; let hayAgua = false; const peso = new Float32Array(9);
  for (let y = 0; y < AL; y++) for (let x = 0; x < W; x++) {
    const gx = cx * W + x, gy = cy * W + y - M, i = env(gy) * P + env(gx), u = gx / 24 - .5 + (movX[i] - .5) * 1.1, v = gy / 24 - .5 + (movY[i] - .5) * 1.1, x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, a = que(x0, y0), b = que(x0 + 1, y0), d = que(x0, y0 + 1), e = que(x0 + 1, y0 + 1), k = y * W + x;
    if (a === b && b === d && d === e) { tipo[k] = a; tierra[k] = a < 2 ? 0 : 1; hondo[k] = a === 0 ? 1 : 0; if (a < 2) hayAgua = true; continue; }
    const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wd = (1 - fx) * fy, we = fx * fy; peso[a] = peso[b] = peso[d] = peso[e] = 0; peso[a] += wa; peso[b] += wb; peso[d] += wd; peso[e] += we; const ho = (a === 0 ? wa : 0) + (b === 0 ? wb : 0) + (d === 0 ? wd : 0) + (e === 0 ? we : 0), ag = ho + (a === 1 ? wa : 0) + (b === 1 ? wb : 0) + (d === 1 ? wd : 0) + (e === 1 ? we : 0);
    tierra[k] = 1 - ag; hondo[k] = ho; if (ag > .5) { tipo[k] = 1; hayAgua = true; } else { let m = 2, n = -1; for (const q of [a, b, d, e]) if (q > 1 && peso[q] + MANDA[q] * .001 > n) { n = peso[q] + MANDA[q] * .001; m = q; } tipo[k] = m; }
  }
  // El pasto y el bosque terminan en briznas: cada columna toma el terreno de unos puntos más arriba.
  const verde = (t: number) => t === S.pasto || t === S.bosque, plano = tipo.slice(); for (let y = AL - 1; y >= 5; y--) for (let x = 0; x < W; x++) { const k = y * W + x, t = plano[k], s = plano[k - brizna[env(cx * W + x)] * W]; if (t !== s && t > 1 && s > 1 && (verde(t) || verde(s))) tipo[k] = s; }
  const ramp: (Rampa | null)[] = [null, null, A, G[0], G[1], G[2], isla === 'naufragio' ? G[2] : isla === 'cobre' ? R.penac : isla === 'hierro' ? R.penah : R.pena, R.tabla, c('#28282c', '#3e3f43', '#4f5053', '#616263', '#7c7c77')], fijoC = new Uint32Array(W * W), somb = hex('#2a1a14');
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const k = (y + M) * W + x, t = tipo[k]; if (t < 2) continue; const gx = cx * W + x, gy = cy * W + y, i = env(gy) * P + env(gx), r = ramp[t]!, T = X[t]; let v = T.base[i], det = T.det[i];
    if (t < 6) { const hy = verde(t) ? gy - brizna[env(gx)] : gy, q = Math.max(0, Math.min(N, gx / 24 + (movX[i] - .5) * 1.7)), w = Math.max(0, Math.min(N, hy / 24 + (movY[env(hy) * P + env(gx)] - .5) * 1.7)), a = Math.min(N, Math.floor(q)), b = Math.min(N, Math.floor(w)), fx = q - a, fy = w - b, L = N + 2, m = (big[b * L + a] * (1 - fx) + big[b * L + a + 1] * fx) * (1 - fy) + (big[(b + 1) * L + a] * (1 - fx) + big[(b + 1) * L + a + 1] * fx) * fy; if (verde(t)) v = X[t].base[env(hy) * P + env(gx)]; v += t === S.arena ? m * .35 : m * .8; v = Math.max(t === S.arena ? 2 : 1, Math.min(3.9, v)); }
    let n = Math.floor(v); if (det !== 9) n += det; let col: Color = r[Math.max(0, Math.min(4, n))];
    const ab = tipo[k + W], arr = tipo[k - W], M1 = MANDA[t];
    if (verde(t)) { // las puntas de la hierba: oscuras abajo, con luz arriba
      if (ab !== t && !verde(ab) && ab > 1) col = r[0]; else if (tipo[k + W * 2] !== t && !verde(tipo[k + W * 2]) && tipo[k + W * 2] > 1) col = r[1]; else if (arr !== t && !verde(arr)) col = r[4]; else if (t === S.bosque && ab === S.pasto) col = r[1];
      else if (x && tipo[k - 1] !== t && !verde(tipo[k - 1])) col = r[3]; else if (x < W - 1 && tipo[k + 1] !== t && !verde(tipo[k + 1])) col = r[0];
    } else if (t !== S.arena && MANDA[ab] < M1 && ab > 1) col = r[0]; else if (t > 5 && MANDA[arr] < M1) col = r[4];
    // Sombra que lo de encima echa sobre lo de abajo
    if (t === S.arena || t === S.tierra) { let d = 9; for (let q = 1; q < 4; q++) { const z = tipo[k - W * q]; if (z !== t && MANDA[z] > M1) { d = q; break; } } if (d < 4) col = mezcla(col, somb, d === 1 ? .34 : d === 2 ? .2 : .08); }
    // Arena mojada, en dos franjas limpias
    const w = tierra[k] + (movX[i] - .5) * .12; if (w < .73 && t === S.arena) col = det !== 9 && det > 0 ? A[2] : w < .6 ? mezcla(A[0], mar[1], .3) : mezcla(A[1], A[0], .35); fijoC[y * W + x] = col;
  }
  for (let b = 0; b < TROZO; b++) for (let a = 0; a < TROZO; a++) { const q = (x: number, y: number) => tipo[(b * 24 + y + M) * W + a * 24 + x], t = q(12, 12); if (q(1, 1) === t && q(22, 1) === t && q(1, 22) === t && q(22, 22) === t && q(12, 1) === t && q(12, 22) === t && q(1, 12) === t && q(22, 12) === t) adorna(fijoC, isla, t, cx * TROZO + a, cy * TROZO + b, a * 24, b * 24, ramp); }
  for (let n = 0; n < (hayAgua ? OLAS : 1); n++) {
    const o = hayAgua ? fijoC.slice() : fijoC, f = n / OLAS; if (hayAgua) for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const k = (y + M) * W + x; if (tipo[k] > 1) continue; const gx = cx * W + x, gy = cy * W + y, i = env(gy) * P + env(gx), w = tierra[k], h = hondo[k], j = movX[i] - .5;
      // Franjas de hondura con borde ondulado
      let v = h > .02 || w === 0 ? 2.25 - h * 1.75 : 2.5 + w * 2.6; v += (movY[i] - .5) * (h === 1 ? 1.05 : 1.5) + Math.sin(gx * .13 + gy * .05) * .1; const nv = Math.max(0, Math.min(3, Math.floor(v))); let col = mar[nv];
      // Crestas: rayitas con su sombra que se recorren despacio
      const q = Math.floor(gy / 7), des = fijo(q, 7, 3) * 72, u = gx + des + n * 3 + Math.sin(q) * 9, c0 = Math.floor(u / 72), pos = u - c0 * 72, largo = 5 + Math.floor(fijo(c0, q, 8) * 9), fila = gy - q * 7; if (fijo(c0, q, 5) > .52) { if (fila === 3 && pos < largo || fila === 2 && pos > 2 && pos < largo - 3) col = mar[Math.min(4, nv + 1)]; else if (fila === 4 && pos > 1 && pos < largo + 2 && nv) col = mar[nv - 1]; }
      // Espuma: una orla pegada a la arena, su borde claro, y una ola que llega
      if (w > 0) { const orla = .43 + Math.sin(f * Math.PI * 2) * .025 + j * .05, ola = .07 + f * .29 + j * .16; if (w > orla) col = mezcla(mar[4], hex('#f4f1e2'), w > orla + .045 ? .8 : .35); else if (w > orla - .05) col = mar[4]; else if (Math.abs(w - ola) < .022 + (1 - f) * .01 && f < .95 && fijo(gx >> 2, gy >> 2, 6) > .14) col = f > .6 ? mar[4] : mezcla(mar[4], hex('#ffffff'), .55); } o[y * W + x] = col;
    } yield o;
  }
}
