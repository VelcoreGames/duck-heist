// El suelo: se pinta por pedazos de 8 × 8 casillas, punto por punto, con orillas suaves entre un terreno y otro. Donde hay agua lleva cuatro cuadros de oleaje.
import { azar, conSombra, fina, hex, Lienzo, mezcla, R, type Color, type Rampa } from './lienzo.ts';
import { matita, T } from './materiales.ts';
import { fijo, ruido } from '../motor/azar.ts';
import { N, S, type Isla } from '../motor/datos.ts';

export const TROZO = 8, LADO = TROZO * T, OLAS = 4; const P = 384;
const c = (...q: string[]): Rampa => fina(q.map(x => hex(x)));
const PASTO: Record<Isla, [Rampa, Rampa, Rampa]> = { // pasto, bosque, tierra
  naufragio: [c('#3a4820', '#4e5f27', '#647432', '#7f8d44', '#a3ad61'), c('#26331a', '#35461f', '#475a27', '#5d7133', '#7c8e47'), c('#55351f', '#75502f', '#926a40', '#ad8554', '#c8a473')],
  cobre: [c('#625022', '#80692b', '#9b8338', '#b49d50', '#cfbb74'), c('#413a1f', '#564d26', '#6e632f', '#897c3f', '#a69a5a'), c('#5c2f20', '#7e452c', '#9f613d', '#b97d54', '#d19e76')],
  hierro: [c('#324239', '#445748', '#586c57', '#70846b', '#90a287'), c('#1f2d28', '#2d3e35', '#3d5045', '#516655', '#6c816b'), c('#393637', '#504c4a', '#69645f', '#837d76', '#a09a90')],
  puerto: [c('#3b3d37', '#4d4f45', '#616354', '#787a69', '#94957f'), c('#2a2e2c', '#3a3f3a', '#4c524a', '#616759', '#7b8171'), c('#3a2f2d', '#51443f', '#6a5b52', '#827267', '#9d8d7e')],
};
const MAR: Record<Isla, Rampa> = { naufragio: c('#143039', '#1e4450', '#2c6068', '#4d8a86', '#9cc7b6'), cobre: c('#1a353d', '#25505a', '#36706f', '#5f968a', '#a8cbb4'), hierro: c('#152633', '#203845', '#30515e', '#547a82', '#94b1ae'), puerto: c('#121b24', '#1c2933', '#2c3e49', '#4a616a', '#839597') };
const ARENA: Record<Isla, Rampa> = { naufragio: c('#8d6a48', '#ad8a5f', '#c8a678', '#dbbf94', '#ecd9b5'), cobre: c('#7f4f34', '#a46f47', '#c08d61', '#d5ab80', '#e7c9a5'), hierro: c('#56524f', '#726d68', '#8f8982', '#aaa49a', '#c6c0b4'), puerto: c('#4d4645', '#665d59', '#81766f', '#9b9087', '#b6aba0') };
const ROCA = (i: Isla) => fina(i === 'naufragio' ? ['#4c4138', '#655749', '#7e6e5b', '#978671', '#b3a38c'].map(x => hex(x)) : i === 'cobre' ? R.penac : i === 'hierro' ? R.penah : R.pena);
export const VERDE: Record<Isla, Rampa> = { naufragio: R.hoja, cobre: R.seca, hierro: R.selva, puerto: R.ceniza };

// ---- lo que hay tirado en el piso
const sellos = new Map<string, Lienzo>();
function sello(isla: Isla, que: string, v: number): Lienzo {
  const k = `${isla}|${que}|${v}`, y = sellos.get(k); if (y) return y; const a = azar(v * 31 + que.length * 7 + que.charCodeAt(0)), H = VERDE[isla], PI = isla === 'cobre' ? R.penac : isla === 'hierro' ? R.penah : R.pena; let f: Lienzo;
  const piedra = (l: Lienzo, x: number, y: number, r: number) => l.mancha([[x - r, y + r * .2], [x - r * .6, y - r * .62], [x + r * .2, y - r * .8], [x + r * .95, y - r * .25], [x + r * .9, y + r * .45], [x, y + r * .7]], PI, { b: r * .7, sube: .1 });
  switch (que) {
    case 'piedras': f = new Lienzo(30, 20, 15, 16); piedra(f, 11, 11, 6.5); piedra(f, 21, 13, 4); if (v % 2) piedra(f, 24, 8, 2.6); f = conSombra(f.orilla(hex('#2a1d18'), .3), 12, 4, 1, -1, 70); break;
    case 'grava': f = new Lienzo(30, 18, 15, 12); for (let n = 0; n < 7; n++) { const x = a.entre(3, 26), y = a.entre(3, 14), r = a.entre(1.2, 2.3); f.p(x + 1, y + r, hex('#2a1d18', 110)); f.mancha([[x - r, y], [x, y - r * .7], [x + r, y], [x, y + r * .7]], PI, { b: 1.4 }); } break;
    case 'losa': f = new Lienzo(38, 24, 19, 18); f.mancha([[3, 12], [9, 4], [22, 3], [34, 8], [35, 14], [26, 20], [10, 20]], PI, { b: 2.6, sube: .1 }); f.raya([[14, 5], [17, 11], [14, 18]], .9, PI[1]); f.orilla(hex('#2a1d18'), .35); break;
    case 'rama': f = new Lienzo(34, 20, 17, 14); f.tubo([[3, 15], [13, 11], [22, 9], [31, 4]], [1.6, 1.4, 1, .5], R.corteza, { sube: .1 }).tubo([[14, 11], [18, 15], [24, 16]], [1, .8, .4], R.corteza).tubo([[21, 9], [22, 4]], [.8, .4], R.corteza); f = conSombra(f, 14, 3, 0, 1, 50); break;
    case 'hojas': f = new Lienzo(34, 24, 17, 14); { const O = isla === 'hierro' || isla === 'puerto' ? [R.cuero, R.seca] : [R.seca, R.teja, R.cuero]; for (let n = 0; n < 9; n++) { const x = a.entre(4, 30), y = a.entre(4, 20), g = a.entre(0, 6.3), l = a.entre(2, 3.2), C = a.de(O), t = a.entero(1, 3); f.p(x + 1, y + 2, hex('#1c1508', 90)); for (let q = -l; q <= l; q += .5) for (let w = -.9; w <= .9; w += .5) if (Math.abs(w) < 1.1 - Math.abs(q / l)) f.p(x + Math.cos(g) * q - Math.sin(g) * w, y + Math.sin(g) * q * .7 + Math.cos(g) * w, C[t + Number(w < 0)]); } } break;
    case 'flores': f = new Lienzo(30, 28, 15, 22); { const C = [['#d8cdb4', '#f6efdd'], ['#c08a2c', '#e6bd58'], ['#8f3a34', '#c8665a'], ['#6c6091', '#a296c2']][v % 4].map(x => hex(x)), F = fina(H); for (let n = 0; n < 5; n++) { const x = 5 + n * 5 + a.entre(-1, 1), al = a.entre(6, 13), y = 23 - (n % 2) * 3; for (let q = 0; q < al; q++) f.p(x + Math.sin(q * .2 + n) * .9, y - q, F[3 + Number(q > al / 2)]); f.p(x - 1, y - al * .4, F[5]).p(x - 2, y - al * .4 - 1, F[6]).p(x + 1, y - al * .55, F[4]).p(x + 2, y - al * .55 - 1, F[5]); const Y = y - al; f.ps(C[0], x - 1, Y, x + 1, Y, x, Y + 1).ps(C[1], x, Y - 1, x - 1, Y - 1, x + 1, Y - 1, x, Y - 2).p(x, Y, hex('#7d5a1a')); } matita(f, 15, 24, H, 6, 5, a, 1.4, 3); } break;
    case 'mata': f = new Lienzo(34, 24, 17, 20); for (const [x, y, n] of [[10, 20, 6], [22, 18, 7], [16, 22, 7]]) matita(f, x, y, H, n, a.entre(8, 12), a, 1.1, 4); break;
    case 'helecho': f = new Lienzo(44, 30, 22, 25); { const F = fina(isla === 'cobre' ? R.hoja : H); for (let n = 0; n < 7; n++) { const g = -Math.PI * (.08 + n * .14), L = 13 + (n % 3) * 3; for (let q = 0; q <= L; q++) { const r = q / L, x = 22 + Math.cos(g) * q, y = 25 + Math.sin(g) * q * .95 + r * r * 8, w = Math.sin((r * .85 + .12) * Math.PI) * 3.6; for (let d = 1; d <= w; d++) if (q % 3 !== 2) { f.p(x - Math.sin(g) * d + d * .3 * Math.cos(g), y + Math.cos(g) * d * .7, F[5 - Number(d > w * .6)]); f.p(x + Math.sin(g) * d + d * .3 * Math.cos(g), y - Math.cos(g) * d * .7, F[4 + Number(n < 4)]); } f.p(x, y, F[3]); } } f.orilla(F[0], .1); } break;
    case 'hongos': f = new Lienzo(24, 20, 12, 16); for (const [x, y, r] of [[8, 9, 4], [15, 12, 3], [17, 7, 2.2]]) { f.caja(x - 1, y, 2, 5, R.hueso[3]).caja(x, y, 1, 5, R.hueso[1]); f.mancha([[x - r, y + 1], [x - r * .6, y - r * .7], [x + r * .6, y - r * .7], [x + r, y + 1]], v % 2 ? R.teja : R.cuero, { b: 2.4, sube: .15 }); f.p(x - 1, y - 1, R.hueso[4]).p(x + 1, y - 2, R.hueso[4]); } f = conSombra(f.orilla(hex('#26110f'), .25), 8, 3, 0, -1, 70); break;
    case 'huesos': f = new Lienzo(32, 22, 16, 16); f.mancha([[6, 12], [7, 6], [13, 4], [18, 7], [18, 12], [14, 15], [9, 15]], R.hueso, { b: 4 }); f.caja(9, 9, 3, 3, R.hueso[0]).caja(14, 9, 3, 3, R.hueso[0]).ps(R.hueso[0], 12, 13, 13, 13); f.tubo([[20, 16], [29, 10]], [1.3], R.hueso).bola(20, 16, 2, 2, R.hueso).bola(29, 10, 2, 2, R.hueso); f = conSombra(f.orilla(hex('#26110f'), .3), 13, 4, 0, -2, 70); break;
    case 'concha': f = new Lienzo(16, 14, 8, 10); f.mancha([[2, 9], [3, 4], [8, 2], [13, 4], [14, 9], [8, 12]], v % 2 ? R.tela : R.pan, { b: 2.6, sube: .3 }); for (const x of [5, 8, 11]) f.linea(x, 4, 8, 11, v % 2 ? R.tela[1] : R.pan[2]); f.orilla(hex('#5a3f2c'), .4); break;
    default: f = new Lienzo(2, 2);
  } sellos.set(k, f); return f;
}
/** Cuáles caen en cada terreno, y qué tan seguido. */
const CAE: Record<number, [number, string[]]> = { [S.pasto]: [.38, ['mata', 'mata', 'mata', 'mata', 'flores', 'flores', 'flores', 'piedras', 'grava', 'hojas']], [S.bosque]: [.52, ['helecho', 'helecho', 'mata', 'hojas', 'hojas', 'hojas', 'rama', 'hongos', 'piedras']], [S.tierra]: [.34, ['grava', 'grava', 'grava', 'piedras', 'losa', 'rama', 'hojas', 'mata']], [S.arena]: [.1, ['concha', 'concha', 'grava', 'rama', 'piedras']], [S.roca]: [.3, ['grava', 'piedras', 'losa', 'mata']] };
function adorna(o: Uint32Array, isla: Isla, t: number, cx: number, cy: number, x0: number, y0: number) {
  const D = CAE[t]; if (!D || fijo(cx, cy, 90) > D[0]) return; let K = D[1][Math.floor(fijo(cx, cy, 91) * D[1].length)]; if (isla === 'puerto' && fijo(cx, cy, 97) < .08) K = 'huesos'; const v = K === 'flores' ? Math.floor(fijo(cx >> 2, cy >> 2, 95) * 4) : Math.floor(fijo(cx, cy, 94) * 4), f = sello(isla, K, v), x = x0 + 2 + Math.floor(fijo(cx, cy, 92) * Math.max(1, T - 4 - f.w)), y = y0 + 2 + Math.floor(fijo(cx, cy, 93) * Math.max(1, T - 4 - f.h)), es = fijo(cx, cy, 96) > .5;
  for (let b = 0; b < f.h; b++) for (let a = 0; a < f.w; a++) { const q = f.d[b * f.w + (es ? f.w - 1 - a : a)], al = q >>> 24; if (al) { const i = (y + b) * LADO + x + a; o[i] = al === 255 ? q : (mezcla(o[i], q | 0xff000000, al / 255) | 0xff000000) >>> 0; } }
}

// ---- texturas que se repiten sin costura
/** `base`: qué tan claro va cada punto, de 0 a 8. `det`: briznas, piedritas y marcas, que suben o bajan ese tono. */
interface Textura { base: Float32Array; det: Int8Array }
const env = (v: number) => ((v % P) + P) % P;
let listas: Textura[] | null = null, movX: Float32Array, movY: Float32Array, brizna: Int8Array;
/** Ruido que embona consigo mismo cada P puntos. */
function embona(e: number, s: number, capas = 2) { const t = new Float32Array(P * P); let a = 1, suma = 0, k = e; for (let q = 0; q < capas; q++) { const R_ = new Float32Array(k * k); for (let i = 0; i < k * k; i++) R_[i] = fijo(i % k, Math.floor(i / k), s + q * 31); for (let y = 0; y < P; y++) { const v = y / P * k, Y = Math.floor(v), fy = v - Y, sy = fy * fy * (3 - 2 * fy), A = Y * k, B = (Y + 1) % k * k; for (let x = 0; x < P; x++) { const u = x / P * k, X = Math.floor(u), fx = u - X, sx = fx * fx * (3 - 2 * fx), X1 = (X + 1) % k; t[y * P + x] += a * ((R_[A + X] * (1 - sx) + R_[A + X1] * sx) * (1 - sy) + (R_[B + X] * (1 - sx) + R_[B + X1] * sx) * sy); } } suma += a; a *= .5; k *= 2; } for (let i = 0; i < t.length; i++) t[i] /= suma; return t; }
function texturas(): Textura[] {
  if (listas) return listas; movX = embona(14, 5, 3); movY = embona(14, 9, 3); const o: Textura[] = [], mancha = embona(11, 21, 3), grano = embona(96, 41, 1), a = azar(31);
  // Briznas: el borde del pasto baja disparejo, en mechones.
  brizna = new Int8Array(P); for (let x = 0, k = 0; x < P; k++) { const w = 2 + Math.floor(fijo(k, 1, 77) * 4), h = [1, 4, 7, 3, 0, 5, 9, 2][Math.floor(fijo(k, 2, 77) * 8)]; for (let q = 0; q < w && x < P; q++, x++) brizna[x] = Math.max(0, Math.round(h * (1 - Math.abs(q - (w - 1) / 2) / w * 1.3))); }
  const nueva = (base: number, fuerza: number, fino: number, f: (t: Textura) => void) => { const t = { base: new Float32Array(P * P), det: new Int8Array(P * P) }; for (let i = 0; i < P * P; i++) t.base[i] = base + (mancha[i] - .5) * fuerza + (grano[i] - .5) * fino; f(t); return t; };
  const pon = (t: Textura, x: number, y: number, v: number) => { t.det[env(Math.round(y)) * P + env(Math.round(x))] = v; };
  const grupos = (n: number, de: number, a1: number, r: number, f: (x: number, y: number) => void) => { for (let k = 0; k < n; k++) { const x = a.entre(0, P), y = a.entre(0, P); for (let q = a.entero(de, a1); q > 0; q--) { const g = a.entre(0, 6.28), l = Math.sqrt(a.n()) * r; f(x + Math.cos(g) * l, y + Math.sin(g) * l * .75); } } };
  /** Mata chica: dos a cinco briznas con la punta clara y el pie oscuro. */
  const mata = (t: Textura, alto: number) => (x: number, y: number) => { const n = a.entero(2, 5); for (let k = 0; k < n; k++) { const q = k - (n - 1) / 2, al = alto * a.entre(.6, 1.1) - Math.abs(q) * .8, d = q * .5 + a.entre(-.3, .3); for (let s = 0; s < al; s++) { const r = s / al; pon(t, x + q * 1.6 + d * r * r * 3, y - s, r < .25 ? -2 : r < .55 ? 1 : r < .8 ? 2 : 3); } } for (let k = -n; k <= n; k++) if (a.si(.7)) pon(t, x + k * .9, y + 1, -2); };
  const guija = (t: Textura, r0: number, r1: number) => (x: number, y: number) => { const r = a.entre(r0, r1); for (let v = -Math.ceil(r); v <= r + 1; v++) for (let u = -Math.ceil(r); u <= r + 1; u++) { const d = Math.hypot(u, v * 1.3) / r; if (d <= 1) pon(t, x + u, y + v, u + v * 1.4 < -r * .3 ? 3 : u + v > r * .6 ? -1 : 1); else if (d < 1.7 && u + v > 0) pon(t, x + u, y + v, -3); } };
  const grieta = (t: Textura) => (x: number, y: number) => { let g = a.entre(0, 6.28); for (let k = a.entero(8, 22); k > 0; k--) { pon(t, x, y, -3); pon(t, x, y + 1, 1); x += Math.cos(g); y += Math.sin(g) * .7; g += a.entre(-.5, .5); } };
  const rizo = (t: Textura) => (x: number, y: number) => { const L = a.entre(16, 44), f = a.entre(0, 6); for (let k = 0; k < L; k++) { const q = Math.sin(k / L * Math.PI), Y = y + Math.sin(k * .13 + f) * 2.2; if (q > .2) { pon(t, x + k, Y, q > .5 ? 2 : 1); pon(t, x + k, Y + 1, q > .5 ? -1 : 0); if (q > .7) pon(t, x + k, Y + 2, -1); } } };
  o[S.pasto] = nueva(4, 2.1, 1.1, t => { grupos(95, 5, 11, 30, mata(t, 8)); grupos(150, 1, 4, 20, mata(t, 5)); });
  o[S.bosque] = nueva(3.8, 2.3, 1.3, t => { grupos(95, 4, 9, 28, mata(t, 7)); grupos(60, 2, 5, 22, (x, y) => { const s = a.si(.5) ? 1 : -1; for (const [p, q, v] of [[0, 0, 2], [1, 0, 2], [2, 0, 1], [1, -1, 3], [2, -1, 2], [1, 1, -2], [2, 1, -2], [3, 0, -1]] as const) pon(t, x + p * s, y + q, v); }); });
  o[S.tierra] = nueva(4, 2.3, 1.5, t => { grupos(44, 2, 7, 26, guija(t, 1, 2.6)); grupos(26, 1, 2, 18, grieta(t)); grupos(30, 3, 9, 16, (x, y) => { pon(t, x, y, 2); pon(t, x + 1, y + 1, -2); }); });
  o[S.arena] = nueva(5, 1.5, .9, t => { grupos(40, 1, 4, 32, rizo(t)); grupos(40, 2, 6, 20, (x, y) => { pon(t, x, y, a.si(.5) ? 2 : -2); }); grupos(12, 1, 3, 16, guija(t, .9, 1.8)); });
  o[S.roca] = nueva(4, 2.9, 1.3, t => { grupos(44, 1, 3, 24, grieta(t)); grupos(26, 1, 4, 18, guija(t, 1.2, 3)); });
  const cada = (f: (x: number, y: number) => number) => { const t = { base: new Float32Array(P * P), det: new Int8Array(P * P) }; for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) t.base[y * P + x] = f(x, y) + .5; return t; };
  o[S.tablas] = cada((x, y) => { const f = Math.floor(y / 16), q = y % 16, X = (x + f * 74) % 96, tr = Math.floor(((x + f * 74) % P) / 96), ve = Math.sin((q + Math.sin(x * .08 + f * 9) * 1.4) * 1.5 + f * 3); let t = 4.4 + (fijo(f % 24, tr, 4) - .5) * 2; if (q > 14) return 0; if (X < 1) return .6; if (q < 1) return t + 2; if (q > 12) t -= 1.2; if (ve > .75) t -= 1.1; if ((X === 6 || X === 90) && (q === 4 || q === 11)) return 1; return t + (grano[y * P + x] - .5); });
  // Empedrado: piedras de río encajadas, cada una con su luz.
  const E = 12, celdas = P / E, px = (i: number, j: number) => (i + .5 + (fijo(env2(i, celdas), env2(j, celdas), 61) - .5) * .62 + (env2(j, celdas) % 2) * .5) * E, py = (i: number, j: number) => (j + .5 + (fijo(env2(i, celdas), env2(j, celdas), 62) - .5) * .5) * E;
  o[S.empedrado] = cada((x, y) => { const I = Math.floor(x / E), J = Math.floor(y / E); let d1 = 1e9, d2 = 1e9, mi = 0, mj = 0, dx = 0, dy = 0; for (let b = -2; b <= 2; b++) for (let d = -2; d <= 2; d++) { const X = px(I + d, J + b) - x, Y = (py(I + d, J + b) - y) * 1.15, q = Math.hypot(X, Y); if (q < d1) { d2 = d1; d1 = q; mi = I + d; mj = J + b; dx = X; dy = Y; } else if (q < d2) d2 = q; } const borde = d2 - d1; if (borde < 1.5) return .2; const r = fijo(env2(mi, celdas), env2(mj, celdas), 63); let t = 3.9 + (r - .5) * 2.4 + (dx * .5 + dy * .66) * .24 + (grano[y * P + x] - .5) * .9; if (borde < 3) t += dx + dy > 0 ? .9 : -1.3; return t; });
  return listas = o;
}
const env2 = (v: number, n: number) => ((v % n) + n) % n;
/** Qué terreno tapa a cuál en la orilla. */
const MANDA = [0, 0, 1, 4, 5, 3, 2, 6, 6];
const grandes = new Map<number, Float32Array>();
/** Manchas grandes, de varias casillas, para que no se note la repetición. */
function manchas(s: number) { let g = grandes.get(s); if (!g) { g = new Float32Array((N + 2) * (N + 2)); for (let y = 0; y < N + 2; y++) for (let x = 0; x < N + 2; x++) g[y * (N + 2) + x] = (ruido(x / 5, y / 5, s, 2) - .5) * 4.4; grandes.clear(); grandes.set(s, g); } return g; }

/** Pinta un pedazo. Da `null` cada tantos renglones, para repartir el trabajo entre cuadros, y cada vez que acaba una imagen la entrega: una si no hay agua, o cuatro para el oleaje. */
/** Un tono parejo para cada terreno: es lo que se ve mientras se acaba de pintar. */
export const tonoSuelo = (isla: Isla, s: number): Color => s === S.hondo ? MAR[isla][1] : s === S.agua ? MAR[isla][5] : s === S.arena ? ARENA[isla][4] : s === S.pasto ? PASTO[isla][0][4] : s === S.bosque ? PASTO[isla][1][4] : s === S.tierra ? PASTO[isla][2][4] : ROCA(isla)[4];
export function* pintaSuelo(isla: Isla, suelo: Uint8Array, cx: number, cy: number): Generator<Uint32Array | null> {
  const X = texturas(), W = LADO, M = 14, AL = W + M * 2, tipo = new Uint8Array(W * AL), tierra = new Float32Array(W * AL), hondo = new Float32Array(W * AL), G = PASTO[isla], A = ARENA[isla], mar = MAR[isla], big = manchas(isla.length * 77 + 5);
  const que = (x: number, y: number) => x < 0 || y < 0 || x >= N || y >= N ? 0 : suelo[y * N + x]; let hayAgua = false; const peso = new Float32Array(9);
  for (let y = 0; y < AL; y++) { for (let x = 0; x < W; x++) {
    const gx = cx * W + x, gy = cy * W + y - M, i = env(gy) * P + env(gx), u = gx / T - .5 + (movX[i] - .5) * 1.25, v = gy / T - .5 + (movY[i] - .5) * 1.25, x0 = Math.floor(u), y0 = Math.floor(v), a = que(x0, y0), b = que(x0 + 1, y0), d = que(x0, y0 + 1), e = que(x0 + 1, y0 + 1), k = y * W + x;
    if (a === b && b === d && d === e) { tipo[k] = a; tierra[k] = a < 2 ? 0 : 1; hondo[k] = a === 0 ? 1 : 0; if (a < 2) hayAgua = true; continue; }
    const fx = u - x0, fy = v - y0, wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wd = (1 - fx) * fy, we = fx * fy; peso[a] = peso[b] = peso[d] = peso[e] = 0; peso[a] += wa; peso[b] += wb; peso[d] += wd; peso[e] += we; const ho = (a === 0 ? wa : 0) + (b === 0 ? wb : 0) + (d === 0 ? wd : 0) + (e === 0 ? we : 0), ag = ho + (a === 1 ? wa : 0) + (b === 1 ? wb : 0) + (d === 1 ? wd : 0) + (e === 1 ? we : 0);
    tierra[k] = 1 - ag; hondo[k] = ho; if (ag > .5) { tipo[k] = 1; hayAgua = true; } else { let m = 2, n = -1; for (const q of [a, b, d, e]) if (q > 1 && peso[q] + MANDA[q] * .001 > n) { n = peso[q] + MANDA[q] * .001; m = q; } tipo[k] = m; }
  } if (y % 64 === 63) yield null; }
  // El pasto y el bosque terminan en briznas: cada columna toma el terreno de unos puntos más arriba.
  const verde = (t: number) => t === S.pasto || t === S.bosque, plano = tipo.slice(); for (let y = AL - 1; y >= 10; y--) for (let x = 0; x < W; x++) { const k = y * W + x, t = plano[k], s = plano[k - brizna[env(cx * W + x)] * W]; if (t !== s && t > 1 && s > 1 && (verde(t) || verde(s))) tipo[k] = s; } yield null;
  const ramp: (Rampa | null)[] = [null, null, A, G[0], G[1], G[2], ROCA(isla), fina(R.tabla), c('#2a2928', '#45433f', '#605d56', '#7b776d', '#9b968a')], fijoC = new Uint32Array(W * W), somb = hex('#1d1216');
  for (let y = 0; y < W; y++) { for (let x = 0; x < W; x++) {
    const k = (y + M) * W + x, t = tipo[k]; if (t < 2) continue; const gx = cx * W + x, gy = cy * W + y, i = env(gy) * P + env(gx), r = ramp[t]!, tx = X[t], ve = verde(t); let v = tx.base[i];
    if (t < 7) { const q = Math.max(0, Math.min(N, gx / T + (movX[i] - .5) * 1.5)), w = Math.max(0, Math.min(N, gy / T + (movY[i] - .5) * 1.5)), a = Math.min(N, Math.floor(q)), b = Math.min(N, Math.floor(w)), fx = q - a, fy = w - b, L = N + 2, m = (big[b * L + a] * (1 - fx) + big[b * L + a + 1] * fx) * (1 - fy) + (big[(b + 1) * L + a] * (1 - fx) + big[(b + 1) * L + a + 1] * fx) * fy; v = Math.max(1.6, Math.min(6.4, v + m * (t === S.arena ? .4 : .8))); }
    const ab = tipo[k + W], ab2 = tipo[k + W * 3], arr = tipo[k - W], arr2 = tipo[k - W * 2], M1 = MANDA[t]; let n = Math.round(v + tx.det[i] * (t === S.arena ? .7 : 1));
    if (ve) { // las puntas de la hierba: oscuras abajo, con luz arriba
      if (ab !== t && !verde(ab) && ab > 1) n = 0; else if (ab2 !== t && !verde(ab2) && ab2 > 1) n -= 2; else if (arr !== t && !verde(arr)) n = 8; else if (arr2 !== t && !verde(arr2)) n += 2; else if (t === S.bosque && ab === S.pasto) n = 1; else if (t === S.bosque && ab2 === S.pasto) n -= 1;
      else if (x && tipo[k - 1] !== t && !verde(tipo[k - 1])) n += 2; else if (x < W - 1 && tipo[k + 1] !== t && !verde(tipo[k + 1])) n -= 3;
    } else if (t !== S.arena && MANDA[ab] < M1 && ab > 1) n = 0; else if (t > 5 && MANDA[arr] < M1) n = 7; else if (t > 6 && MANDA[ab2] < M1 && ab2 > 1) n -= 2;
    let col: Color = r[Math.max(0, Math.min(8, n))];
    // Sombra que lo de encima echa sobre lo de abajo
    if (!ve && t !== S.tablas) { let d = 9; for (let q = 1; q < 9; q++) { const z = tipo[k - W * q]; if (z !== t && z > 1 && MANDA[z] > M1) { d = q; break; } } if (d < 9) col = mezcla(col, somb, .44 - d * .05); }
    // Arena mojada
    const w = tierra[k] + (movX[i] - .5) * .14; if (w < .76 && t === S.arena) col = w < .58 ? mezcla(A[2], mar[2], .42) : w < .67 ? mezcla(A[2], mar[2], .22) : mezcla(col, A[2], .5); fijoC[y * W + x] = col;
  } if (y % 48 === 47) yield null; }
  for (let b = 0; b < TROZO; b++) for (let a = 0; a < TROZO; a++) { const q = (x: number, y: number) => tipo[(b * T + y + M) * W + a * T + x], t = q(24, 24); if (q(2, 2) === t && q(45, 2) === t && q(2, 45) === t && q(45, 45) === t && q(24, 2) === t && q(24, 45) === t && q(2, 24) === t && q(45, 24) === t) adorna(fijoC, isla, t, cx * TROZO + a, cy * TROZO + b, a * T, b * T); }
  for (let n = 0; n < (hayAgua ? OLAS : 1); n++) {
    const o = hayAgua ? fijoC.slice() : fijoC, f = n / OLAS, blanco = hex('#eef3e6'); if (hayAgua) for (let y = 0; y < W; y++) { for (let x = 0; x < W; x++) {
      const k = (y + M) * W + x; if (tipo[k] > 1) continue; const gx = cx * W + x, gy = cy * W + y, i = env(gy) * P + env(gx), w = tierra[k], h = hondo[k], j = movX[i] - .5;
      // Franjas de hondura con borde ondulado
      let v = h > .02 || w === 0 ? 4 - h * 3.1 : 4.4 + w * 4.4; v += (movY[i] - .5) * (h === 1 ? 2.1 : 2.6) + Math.sin(gx * .07 + gy * .03 + f * 6.28) * .22; const nv = Math.max(0, Math.min(6, Math.round(v))); let col = mar[nv];
      // Crestas: rayas que se adelgazan, con su sombra, y se recorren despacio
      const q = Math.floor(gy / 13), des = fijo(q, 7, 3) * 130, u = gx + des + n * 7 + Math.sin(q) * 17, c0 = Math.floor(u / 130), pos = u - c0 * 130, largo = 14 + Math.floor(fijo(c0, q, 8) * 26); if (fijo(c0, q, 5) > .45 && pos < largo) { const s = Math.sin(pos / largo * Math.PI), fila = gy - q * 13 - 5 - Math.round(Math.sin(pos * .22) * 1.3); if (fila === 0 && s > .15 || fila === -1 && s > .7) col = mar[Math.min(8, nv + 2)]; else if ((fila === 1 || fila === 2 && s > .5) && nv) col = mar[nv - 1]; }
      // Espuma: una orla pegada a la arena, con burbujas, y una ola que llega
      if (w > 0) { const orla = .41 + Math.sin(f * 6.28) * .035 + j * .09, ola = .06 + f * .3 + j * .2, bur = fijo(gx >> 1, gy >> 1, 6); if (w > orla) col = mezcla(mar[7], blanco, w > orla + .035 ? (bur > .82 ? .45 : .88) : .45); else if (w > orla - .045) col = bur > .6 ? mar[7] : mar[6]; else { const d = Math.abs(w - ola); if (d < .02 + (1 - f) * .008 && f < .9 && bur > .16) col = f > .6 ? mar[7] : mezcla(mar[7], blanco, .6); else if (w < ola && ola - w < .05) col = mar[Math.max(0, nv - 1)]; } } o[y * W + x] = col;
    } if (y % 48 === 47) yield null; } yield o;
  }
}
