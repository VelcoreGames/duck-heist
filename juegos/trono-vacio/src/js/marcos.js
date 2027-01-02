// Marcos forjados para ventanas, botones, nichos y cartas, y el letrero del título. Se dibujan aquí y el estilo los usa como borde y fondo.
import { Pix, pinta, azar2, BAYER, plano, conLuz } from './pixel.js';
const Z = 4, INK = '#08060a', rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mez = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const BRONCE = ['#f4cf86', '#c8944c', '#8c5c2e', '#54341e', '#2a1a12'], HIERRO = ['#d8d0b8', '#94907c', '#5e5c54', '#383a3e', '#16181c'];
const metal = (c) => [mez(c, '#fff4d8', 0.55), c, mez(c, '#1a1018', 0.36), mez(c, '#140c14', 0.62), mez(c, '#0c080e', 0.84)];
const E = document.documentElement.style, pon = (k, v) => E.setProperty(k, v);
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * Z; c.height = h * Z; const x = c.getContext('2d'); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = f(i, j); if (q) { x.fillStyle = q; x.fillRect(i * Z, j * Z, Z, Z); } } return c.toDataURL(); };
// borde de s pixeles por lado; el centro queda libre para que se vea el fondo
const borde = (n, s, f) => { const N = s * 2 + 4; pon(`--m-${n}`, `url(${lienzo(N, N, (i, j) => f(i, j, Math.min(i, N - 1 - i), Math.min(j, N - 1 - j), N))}) ${s * Z} / ${s / 8}rem`); };
// escalones de color de arriba a abajo, como los degradados de un cartucho viejo
const pasos = (l) => `linear-gradient(${l.map((c, i) => `${c} ${Math.round((i / l.length) * 1000) / 10}% ${Math.round(((i + 1) / l.length) * 1000) / 10}%`).join(',')})`;

// ventana: metal biselado, filete y esquineras con remache
function ventana(n, M, bg, bg2, fil) {
  borde(n, 8, (i, j, a, b, N) => {
    const d = Math.min(a, b), arr = j < N / 2, izq = i < N / 2, luz = b <= a ? arr : izq;
    if (a + b < 1) return 0; if (a < 8 && b < 8 && !(a > 4 && b > 4)) { if (a < 1 || b < 1 || a > 6 || b > 6 || (a === 4 && b > 3) || (b === 4 && a > 3) || a + b < 3) return INK; if (a > 1 && a < 4 && b > 1 && b < 4) { const q = (izq ? a : 5 - a) + (arr ? b : 5 - b); return q < 5 ? M[0] : q < 6 ? M[1] : M[3]; } return (arr && b === 1) || (izq && a === 1) ? M[1] : M[2]; }
    return d === 0 ? INK : d === 1 ? (luz ? M[b <= a ? 0 : 1] : M[2]) : d === 2 ? (luz ? M[3] : M[3]) : d === 3 ? INK : d === 4 ? fil : 0;
  }); pon(`--f-${n}`, `var(--trama),${pasos([0, 1, 2, 3, 4, 5].map((i) => mez(bg, bg2, i / 5)))} padding-box`);
}
// botón: lingote teñido con canto de metal
function boton(n, c, M = BRONCE, k = 0.5, h = '#15121a') {
  borde(n, 3, (i, j, a, b, N) => { const d = Math.min(a, b), luz = b <= a ? j < N / 2 : i < N / 2; return a + b < 1 ? 0 : d === 0 || a + b < 2 ? INK : d === 1 ? (luz ? M[b <= a ? 0 : 1] : M[2]) : 0; }); const q = mez(c, h, k), L = '#fff0d0';
  pon(`--f-${n}`, `linear-gradient(${mez(q, L, 0.36)} 0 .125rem,#0000 0),linear-gradient(0deg,${mez(q, '#000000', 0.5)} 0 .125rem,#0000 0),var(--trama),${pasos([mez(q, L, 0.13), mez(q, L, 0.06), q, mez(q, '#000000', 0.16), mez(q, '#000000', 0.3)])} padding-box`);
}
// nicho: hueco hundido, con el color de la rareza al fondo
const nicho = (n, c, c2, l = '#7c5c38') => { borde(n, 3, (i, j, a, b, N) => { const d = Math.min(a, b), luz = b <= a ? j < N / 2 : i < N / 2; return a + b < 1 ? 0 : d === 0 ? INK : d === 1 ? (luz ? mez(l, INK, 0.45) : l) : a + b < 5 ? INK : 0; }); pon(`--f-${n}`, `var(--trama),radial-gradient(circle at 50% 46%,${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `${mez(c, c2, i / 7)} 0 ${16 + i * 9}%`).join(',')}) padding-box`); };

export function marcos() {
  pon('--trama', `url(${lienzo(32, 32, (i, j) => { const q = azar2(i, j), b = BAYER[(j & 3) * 4 + (i & 3)]; return q > 0.93 ? '#ffe8c00a' : q < 0.1 ? '#00000024' : b > 0.3 ? '#0000000e' : 0; })}) 0 0/4rem`);
  ventana('papel', BRONCE, '#241e24', '#121015', '#4a3a2c'); ventana('noche', HIERRO, '#1b202c', '#0d1017', '#343c4a'); ventana('forja', ['#f8b878', '#cc7440', '#8a4428', '#50241a', '#260f10'], '#2e1a1b', '#160c0f', '#54302a');
  boton('ambar', '#e09028', ['#fff0c0', '#f4c060', '#c07828', '#70401c'], 0.3, '#4a220c'); boton('cafe', '#a06c38'); boton('azul', '#4c84d8'); boton('verde', '#4ea05c'); boton('rojo', '#d0403c'); boton('gris', '#4a4652', ['#5c626e', '#4a4e58', '#2c2e36', '#1c1d22'], 0.55);
  nicho('nicho', '#2a242c', '#100d12'); nicho('hueco', '#201c24', '#0d0b10', '#4a4038');
  ['#8f8a86', '#3f84d6', '#9a4ce0', '#e0861e', '#dc3434'].forEach((c, i) => { ventana(`c${i}`, i ? metal(c) : HIERRO, mez('#241e24', c, 0.1), '#121015', mez(c, '#120e14', 0.68)); nicho(`r${i}`, mez(c, '#141016', i ? 0.52 : 0.68), mez(c, '#0c0a0f', 0.88), mez(c, '#140e12', 0.18)); });
}

// El nombre del juego, forjado y todavía al rojo. Cada letra: contorno y hueco, con el origen abajo a la izquierda.
const LETRA = {
  T: [27, [[0, 31], [2, 21], [6, 25], [10, 25], [10, 7], [7, 3], [13.5, -5], [20, 3], [17, 7], [17, 25], [21, 25], [25, 21], [27, 31], [13.5, 28]]],
  R: [26, [[-1, 31], [14, 31], [22, 28], [25, 21], [21, 15], [17, 12.5], [22, 4], [28, -2], [19, -1], [11, 11], [11, 5], [14, 1], [7, -5], [0, 1], [4, 5], [4, 26]], [[11, 25], [14, 25], [17.4, 21], [14, 17], [11, 17]]],
  O: [26, [[13, 32], [22, 26], [26, 15], [22, 4], [13, -2], [4, 4], [0, 15], [4, 26]], [[13, 25], [17, 21], [18.6, 15], [17, 9], [13, 5], [9, 9], [7.4, 15], [9, 21]]],
  Q: [26, [[4, 26], [2, 35], [8, 31], [13, 40], [18, 31], [24, 35], [22, 26], [26, 15], [22, 4], [13, -2], [4, 4], [0, 15]], [[13, 25], [17, 21], [18.6, 15], [17, 9], [13, 5], [9, 9], [7.4, 15], [9, 21]]],
  N: [27, [[-1, 31], [8, 31], [18, 13], [18, 25], [15, 29], [21.5, 35], [28, 29], [25, 25], [25, -3], [18, 0], [9, 17], [9, 5], [12, 1], [5.5, -5], [-1, 1], [2, 5], [2, 26]]],
  V: [28, [[-2, 30], [5, 34], [11, 28], [14.5, 11], [18, 28], [24, 34], [30, 30], [25, 25], [17, 1], [14.5, -6], [12, 1], [3, 25]]],
  A: [27, [[13.5, 36], [17, 29], [24, 5], [29, 1], [21, -4], [16, 1], [17, 5], [16.2, 8.6], [10.8, 8.6], [10, 5], [11, 1], [6, -4], [-2, 1], [3, 5], [10, 29]], [[13.5, 24], [15.4, 14], [11.6, 14]]],
  C: [25, [[24, 34], [25, 23], [20, 21], [14, 25], [9, 21], [7.4, 15], [9, 9], [14, 5], [20, 9], [26, 5], [21, -1], [13, -2], [4, 4], [0, 15], [4, 26], [13, 32], [20, 29]]],
  'Í': [14, [[3, 25], [0, 29], [7, 34], [14, 29], [10.5, 25], [10.5, 5], [14, 1], [7, -5], [0, 1], [3, 5]], null, [[5, 36], [13, 44], [11, 36]]],
};
// una: en un solo renglón, para la página
export function logo(una = false) {
  const W = una ? 300 : 150, H = una ? 54 : 88, P = new Pix(W, H, 1, 0, H - 8);
  for (const [txt, y, cx] of una ? [['TRQNO', 0, 75], ['VACÍO', 0, 225]] : [['TRQNO', 41, 75], ['VACÍO', 0, 75]]) { const an = [...txt].reduce((a, l) => a + LETRA[l][0] + 2, -2); let x = Math.round(cx - an / 2); for (const l of txt) { const [w, f, hueco, tilde] = LETRA[l], m = (q) => q.map(([a, b]) => [a + x, b + y]); P.f(m(f), '#b8b0a8', { tex: 'metal', v: 4 }); if (hueco) P.f(m(hueco), plano('#08060b')); if (tilde) P.f(m(tilde), '#b8b0a8', { tex: 'metal', v: 3 }); x += w + 2; } }
  const D = conLuz(() => P.alumbra(), { amb: 0.22, f: 0.95 }), G = [[255, 250, 226], [255, 226, 130], [250, 168, 50], [226, 92, 26], [150, 28, 22]], tinta = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = D[i]; if (!(v >>> 24)) continue; const l = ((v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11) / 168; if (l < 0.14) { D[i] = pinta(7, 5, 11); continue; } const yy = H - 8 - y, t = Math.max(0, Math.min(0.999, 1 - ((yy > 39 ? yy - 41 : yy) + 4) / 38 + BAYER[(y & 3) * 4 + (x & 3)] * 0.14)) * 4, n = Math.floor(t), c = G[n].map((q, k) => q + (G[n + 1][k] - q) * (t - n)), b = Math.min(1.25, 0.34 + l * 0.82); D[i] = pinta(...c.map((q) => Math.min(255, Math.round(q * b + Math.max(0, b - 1) * 130)))); }
  // contorno doble para que se lea sobre cualquier cielo
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (D[y * W + x] >>> 24) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, -2], [1, -1], [-1, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && D[Y * W + X] >>> 24 && !tinta[Y * W + X]) { tinta[y * W + x] = 1; break; } } }
  for (let i = 0; i < D.length; i++) if (tinta[i]) D[i] = pinta(7, 5, 11); return P.url();
}
