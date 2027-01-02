// De qué está hecho todo: tablones, sillares, repello, teja, hojas y matas. Las cosas del mundo se arman con estas piezas.
import { azar, curva, fina, hex, Lienzo, mezcla, type Color, type Forma, type Mascara, type Rampa } from './lienzo.ts';

/** Puntos de arte por casilla. */
export const T = 48;
type Dado = ReturnType<typeof azar>;
const az = (x: number, y: number, s: number) => { let n = (x * 374761393 + y * 668265263 + s * 974634777) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
/** Ruido suave de dos capas, para manchas de humedad y luz. */
export function nube(x: number, y: number, s: number) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (az(X, Y, s) * (1 - a) + az(X + 1, Y, s) * a) * (1 - b) + (az(X, Y + 1, s) * (1 - a) + az(X + 1, Y + 1, s) * a) * b; }
/** El mismo ruido, pero se repite cada `px` × `py` celdas: así embonan las casillas vecinas. */
export const nubeP = (x: number, y: number, s: number, px: number, py: number) => { const m = (v: number, n: number) => ((v % n) + n) % n, X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i: number, j: number) => az(m(X + i, px), m(Y + j, py), s); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; };
/** Lajas quebradas que se repiten cada `n` celdas: dice cuál laja es (0 a 1), qué tan cerca está la grieta y hacia dónde cae la luz. */
export function laja(x: number, y: number, E: number, n: number, s: number): [cual: number, grieta: number, luz: number] { const m = (v: number) => ((v % n) + n) % n, I = Math.floor(x / E), J = Math.floor(y / E); let d1 = 1e9, d2 = 1e9, mi = 0, mj = 0, dx = 0, dy = 0; for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { const X = (I + d + .5 + (az(m(I + d), m(J + b), s) - .5) * .9) * E - x, Y = ((J + b + .5 + (az(m(I + d), m(J + b), s + 1) - .5) * .9) * E - y) * 1.2, q = Math.hypot(X, Y); if (q < d1) { d2 = d1; d1 = q; mi = m(I + d); mj = m(J + b); dx = X; dy = Y; } else if (q < d2) d2 = q; } return [az(mi, mj, s + 2), d2 - d1, (dx * .5 + dy * .66) / E]; }
const tono = (F: Rampa, k: number): Color => F[Math.max(0, Math.min(F.length - 1, Math.round(k)))];

/** Tablones con veta, nudos y canto: acostados, o parados con `parada`. `luz` sube o baja todo (en medios tonos), `sombra` es cuántos puntos de arriba quedan a oscuras. */
export function tablones(f: Lienzo, x0: number, y0: number, w: number, h: number, R: Rampa, o: { ancho?: number; parada?: boolean; v?: number; luz?: number; sombra?: number; clavos?: boolean; corta?: number; en?: (x: number, y: number) => boolean } = {}) {
  const { ancho = 8, parada = false, v = 0, luz = 0, sombra = 0, clavos = true, corta = 46, en } = o, F = fina(R);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (en && !en(x0 + x, y0 + y)) continue; const l = parada ? y : x, q = parada ? x : y, k = Math.floor(q / ancho), u = q - k * ancho, des = Math.floor(az(k, v, 5) * corta), tr = Math.floor((l + des) / corta), pos = (l + des) % corta, base = 4 + (az(k, tr, v + 9) - .5) * 1.8 + luz;
    let t = base + (u === 0 ? 1.4 : u === 1 ? .5 : u >= ancho - 2 ? -1 : 0); const onda = l * .1 + az(k, tr, 3) * 40, nudo = az(k, tr, v + 21), nx = nudo < .34 ? pos - corta * (.25 + nudo) : 99, ny = u - ancho / 2 + .5, dn = Math.hypot(nx * .55, ny * 1.15);
    const veta = Math.sin((u + Math.sin(onda) * .9 + (nx < 99 ? Math.exp(-nx * nx / 60) * (ny > 0 ? 1 : -1) * 1.6 : 0)) * 2.1 + k * 2.3); if (veta > .74) t -= .9; else if (veta < -.9) t += .5; if (dn < 1.3) t -= 2.4; else if (dn < 2.3) t -= .8;
    if (u === ancho - 1) t = Math.min(t - 2.4, 1); if (pos === 0) t = Math.min(t, 1); else if (pos === 1) t += .8; if (clavos && (pos === 3 || pos === corta - 3) && u === (ancho >> 1)) t = .6; else if (clavos && (pos === 3 || pos === corta - 3) && u === (ancho >> 1) - 1) t += 1;
    if (y < sombra) t -= 2.2 * (1 - y / sombra) + .6; f.p(x0 + x, y0 + y, tono(F, t));
  }
}
/** Una viga sola, con aristas vivas: postes, dinteles, patas. */
export function viga(f: Lienzo, x0: number, y0: number, w: number, h: number, R: Rampa, luz = 0, v = 0) {
  const F = fina(R), pa = h >= w; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = pa ? x : y, g = pa ? w : h, l = pa ? y : x; let t = 4 + luz + (u === 0 ? 2 : u < g * .3 ? 1 : u >= g - 1 ? -2.6 : u > g * .68 ? -1.2 : 0); if (Math.sin(l * .32 + u * 1.7 + v) > .8) t -= .8; if (Math.sin(l * .11 + u * 2.9 + v * 3) > .94) t -= 1.4; if (!pa && x === 0) t += .6; if (pa && y === 0) t += 1; if (pa && y === h - 1) t -= 1.4; f.p(x0 + x, y0 + y, tono(F, t)); }
}
/** Sillares: hiladas de piedra de distinto largo, con canto claro, junta oscura, alguna picadura y musgo si se pide. */
export function sillares(f: Lienzo, x0: number, y0: number, w: number, h: number, R: Rampa, o: { alto?: number; largo?: number; v?: number; luz?: number; musgo?: Rampa; sombra?: number; en?: (x: number, y: number) => boolean; redonda?: boolean } = {}) {
  const { alto = 10, largo = 16, v = 0, luz = 0, musgo, sombra = 0, en, redonda = true } = o, F = fina(R), M = musgo && fina(musgo);
  for (let b = 0, fila = 0; b < h; b += alto, fila++) { let x = -Math.floor(az(fila, v, 7) * largo); while (x < w) { const an = Math.round(largo * (.7 + az(fila, x + 99, v) * .65)), al = Math.min(alto, h - b), base = 4 + (az(fila, x, v + 3) - .5) * 2.4 + luz, pic = az(x, fila, v + 11); for (let y = 0; y < al; y++) for (let a = 0; a < an; a++) { const X = x + a; if (X < 0 || X >= w || en && !en(x0 + X, y0 + b + y)) continue; const esq = redonda && (a < 1 || a >= an - 2) && (y < 1 || y >= al - 2); let t = base + (nube((X + v * 9) / 5, (b + y) / 4, v) - .5) * 2.2; if (y === al - 1 || a === an - 1 || esq) t = Math.min(t - 3, .7); else { if (y === 0) t += 1.6; else if (a === 0) t += 1; if (y >= al - 3) t -= 1.1; else if (a >= an - 3) t -= .8; if (pic < .3 && Math.hypot(a - an * .6, (y - al * .5) * 1.4) < 1.6) t -= 1.8; if (pic > .8 && Math.abs(a - an * .35 - (y - 2) * .8) < .7 && y > 1 && y < al - 2) t -= 2; } if (b + y < sombra) t -= 2 * (1 - (b + y) / sombra) + .4; let c = tono(F, t); if (M && y < 4 && nube(X / 6, fila * 3.1, v + 40) > .62 && y < 2 + az(X, fila, 4) * 3) c = M[Math.max(1, 5 - y)]; f.p(x0 + X, y0 + b + y, c); } x += an; } }
}
/** Repello de cal, con manchas de humedad, grietas y ladrillo asomado. */
export function repello(f: Lienzo, x0: number, y0: number, w: number, h: number, R: Rampa, o: { v?: number; sombra?: number; ladrillo?: Rampa; luz?: number } = {}) {
  const { v = 0, sombra = 0, ladrillo, luz = 0 } = o, F = fina(R), L = ladrillo && fina(ladrillo); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = nube((x + v * 37) / 9, y / 8, v) * .7 + nube((x + v * 37) / 3.4, y / 3, v + 5) * .3; let t = 5.4 + (n - .5) * 2.4 + luz - (y / h > .72 ? (y / h - .72) * 7 : 0); if (y < sombra) t -= 2.4 * (1 - y / sombra) + .5; if (L && nube((x + v * 21) / 8, (y + v * 13) / 7, v + 60) > .76) { const fi = Math.floor(y / 4), q = (x + (fi % 2) * 4) % 9; f.p(x0 + x, y0 + y, tono(L, y % 4 === 3 || q === 8 ? 1 : 3.5 + az(Math.floor((x + (fi % 2) * 4) / 9), fi, v) * 2 + Number(y % 4 === 0) - (y < sombra ? 1.5 : 0))); continue; } f.p(x0 + x, y0 + y, tono(F, t)); }
  const a = azar(v * 13 + 7); for (let k = 0; k < Math.floor(w / 30); k++) { let x = a.entre(4, w - 4), y = a.entre(2, h * .6); for (let q = a.entero(5, 11); q > 0; q--) { f.p(x0 + x, y0 + y, tono(F, 2)); x += a.entre(-1.2, 1.2); y += 1; } }
}
/** Briznas que nacen juntas y se abren: la mata de pasto que se repite por todo el mapa. */
export function matita(f: Lienzo, x: number, y: number, H: Rampa, n: number, alto: number, a: Dado, abre = 1, t0 = 3) {
  const F = fina(H); for (let k = 0; k < n; k++) { const q = (k + .5) / n * 2 - 1, al = alto * (1 - Math.abs(q) * .35) * a.entre(.7, 1.1), dx = q * abre * alto * .55 + a.entre(-1, 1), t = t0 + (q < 0 ? 1 : 0) + a.entero(-1, 1), N = Math.ceil(al); for (let s = 0; s <= N; s++) { const r = s / N, X = x + q * n * .55 + dx * r * r, Y = y - al * (r - r * r * Math.abs(q) * .25); f.p(X, Y, tono(F, t - 2 + r * 3.4)); if (r < .5) f.p(X + 1, Y, tono(F, t - 3 + r * 2)); } }
}
/** Hojas encimadas sobre racimos. `q`: [x, y, rx, ry, tonos?]. Cada racimo se hace de sombra, cuerpo y luz, con la orilla hecha de hojas. */
export function follaje(f: Lienzo, B: readonly (readonly [number, number, number, number, Rampa?])[], H0: Rampa, a: Dado, o: { hoja?: number; sube?: number } = {}) {
  const { hoja = 4.6, sube = 0 } = o, arr = Math.min(...B.map(b => b[1] - b[3])), ab = Math.max(...B.map(b => b[1] + b[3]));
  const una = (x: number, y: number, g: number, l: number, c: Color, luz: Color, som: Color) => { const co = Math.cos(g), se = Math.sin(g), n = Math.ceil(l) + 1; for (let b = -n; b <= n; b++) for (let d = -n; d <= n; d++) { const u = (d * co + b * se) / l, v = (-d * se + b * co) / (l * .52); if (Math.abs(u) > 1) continue; const e = Math.abs(v) / Math.max(.12, 1 - u * u); if (e > 1) continue; f.p(x + d, y + b, v > .45 ? som : Math.abs(v) < .2 && l > 3.4 ? mezcla(c, som, .45) : v < -.35 ? luz : c); } };
  for (const [x, y, rx, ry, HH] of [...B].sort((p, q) => q[1] - p[1])) {
    const F = fina(HH ?? H0), baja = (y - arr) / Math.max(1, ab - arr), de = new Map(F.map((c, i) => [c, i]));
    // Sombra que este racimo le echa al de abajo
    for (let v = -ry; v <= ry + 7; v++) for (let u = -rx; u <= rx; u++) if ((u / rx) ** 2 + ((v - 6) / ry) ** 2 <= .95) { const c = f.lee(Math.round(x + u + 2), Math.round(y + v)), i = de.get(c); if (i) f.p(x + u + 2, y + v, F[Math.max(0, i - 2)]); }
    for (let v = -ry; v <= ry; v++) for (let u = -rx; u <= rx; u++) { const g = Math.atan2(v / ry, u / rx), k = 1 + .07 * Math.sin(g * 7 + x) + .05 * Math.sin(g * 13 + y); if ((u / rx) ** 2 + (v / ry) ** 2 <= k * k * .8) f.p(x + u, y + v, F[Math.max(0, 1 - Number(v > ry * .5))]); }
    for (let v = ry - 1, n = 0; v >= -ry - 1; v -= hoja * .62, n++) for (let u = -rx - 1 + (n % 2) * hoja * .6; u <= rx + 1; u += hoja * 1.15) {
      const X = x + u + a.entre(-1.6, 1.6), Y = y + v + a.entre(-1.3, 1.3), nx = (X - x) / rx, ny = (Y - y) / ry, q = nx * nx + ny * ny; if (q > .98) continue; const luz = -.52 * nx - .8 * ny + .34 * Math.sqrt(Math.max(0, 1 - q)) - baja * .42, t = 3.9 + luz * 3.7 + a.entre(-.9, .9) + sube;
      una(X, Y, Math.atan2(ny + .5, nx) + a.entre(-.7, .7), hoja * a.entre(.72, 1.05), tono(F, t), tono(F, t + 1.3), tono(F, t - 1.9));
    }
  }
}
const MUSGO = hex('#3f4a29');
/** Hilera de tejas de barro hacia abajo: da el tono del punto (u a lo ancho, q a lo largo). */
export function teja(C: Rampa, v: number) { const F = fina(C); return (u0: number, q0: number, luz: number, an = 11, al = 13): Color => { const c = Math.floor(u0 / an), u = u0 - c * an, r0 = az(c, 1, v), q = q0 + r0 * 3 + (Math.abs(u - (an - 1) / 2) > an * .3 ? 1.6 : 0) * 1, fila = Math.floor(q / al), y = q - fila * al, r = az(c, fila, v + 2), x = u / (an - 1) * 2 - 1, lomo = Math.sqrt(Math.max(0, 1 - x * x)); let t = 1.2 + lomo * 4.3 - x * 1.5 + luz + (r - .5) * 1.5; if (y < 1) t = Math.min(t - 2.6, 1.4); else if (y < 3) t -= 1.3; else if (y > al - 2) t += 1; if (u < 1 || u > an - 1.01) t = Math.min(t, .6); if (r > .93) t -= 1.6; const mu = nube(u0 / 15, q0 / 21, v + 31) * .62 + nube(u0 / 5, q0 / 6, v + 32) * .38; if (mu > .69 && (y > al - 5 || y < 3 || mu > .75)) return mezcla(tono(F, t), MUSGO, .5); return tono(F, t + (nube(u0 / 40, q0 / 46, v + 8) - .5) * 1.8); }; }
/** Ventana de dos hojas con su alféizar. `prendida`: con vela adentro. */
export function ventana(f: Lienzo, x: number, y: number, w: number, h: number, M: Rampa, o: { prendida?: boolean; contras?: Rampa; flores?: boolean } = {}) {
  const V = o.prendida ? ['#6b3414', '#a85d1e', '#dd9a3c', '#f6cf73'].map(c => hex(c)) : ['#14161f', '#232a3a', '#3a475c', '#7f93a6'].map(c => hex(c)); f.caja(x - 2, y - 2, w + 4, h + 4, M[0]); viga(f, x - 1, y - 1, w + 2, 3, M, 1); viga(f, x - 1, y, 3, h, M, 1); viga(f, x + w - 2, y, 3, h, M, -1); f.caja(x + 2, y + 2, w - 4, h - 2, V[1]);
  for (let b = 0; b < h - 2; b++) for (let a = 0; a < w - 4; a++) { const k = o.prendida ? Math.hypot(a - (w - 4) / 2, b - h * .62) / (w * .5) : 0; f.p(x + 2 + a, y + 2 + b, o.prendida ? V[k < .35 ? 3 : k < .7 ? 2 : k < 1 ? 1 : 0] : b < 2 ? V[0] : (a + b) % 17 < 3 && b < h * .6 ? V[2] : (a + b) % 17 === 3 && b < h * .5 ? V[3] : V[1]); }
  const mx = x + (w >> 1) - 1, my = y + Math.round(h * .46); f.caja(mx, y + 2, 2, h - 2, M[2]).caja(mx, y + 2, 1, h - 2, M[3]).caja(x + 2, my, w - 4, 2, M[2]).caja(x + 2, my, w - 4, 1, M[3]); viga(f, x - 3, y + h, w + 6, 4, M, 1.6); f.caja(x - 2, y + h + 4, w + 4, 1, M[0]);
  if (o.contras) for (const s of [-1, 1]) { const cx = s < 0 ? x - 2 - 8 : x + w + 2; tablones(f, cx, y - 1, 8, h + 1, o.contras, { parada: true, ancho: 4, clavos: false, luz: s < 0 ? .6 : -.6, corta: 99 }); f.caja(cx, y + 3, 8, 2, o.contras[1]).caja(cx, y + h - 5, 8, 2, o.contras[1]).caja(cx, y + 3, 8, 1, o.contras[3]); }
}
/** Rellena una silueta curva con una textura. */
export function enForma(f: Lienzo, q: Forma): Mascara { return f.silueta(curva(q)); }
