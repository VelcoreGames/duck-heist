// Charcos y fuego en el piso. Todos llevan orilla oscura y un filo claro para que se
// distingan de cualquier suelo; el humo no lastima, así que va sin orilla.
import { aro, disco, r, TINTA, type Pincel } from './pincel';

export type Charco = 'fire' | 'radiation' | 'smoke' | 'butter' | 'water' | 'huevo';
/** Relleno, filo y detalle de cada charco. */
const COLOR: Record<Charco, [string, string, string]> = {
  fire: ['#d9531e', '#ffd45e', '#ff9a2e'], radiation: ['#5f9a3c', '#d6ff9a', '#a8e066'], butter: ['#e0b23c', '#fff3b8', '#f7d873'], water: ['#2f73b8', '#cfeeff', '#6fb4e8'], smoke: ['#8d9aa0', '#b9c4c8', '#a5b1b5'], huevo: ['#f7ecd2', '#ffffff', '#ffc23a'],
};
const PLANO = .45;

export function pintaCharco(c: Pincel, x: number, y: number, radio: number, tipo: Charco, vida: number, f: number) {
  const [fondo, filo, detalle] = COLOR[tipo], X = Math.round(x), Y = Math.round(y), R = Math.round(radio), k = Math.min(1, vida / 45);
  if (tipo === 'smoke') {
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + f * .01; c.globalAlpha = .34 * k; disco(c, Math.round(X + Math.cos(a) * R * .5), Math.round(Y + Math.sin(a) * R * .2 - 3), Math.round(R * (.42 + .08 * Math.sin(f * .07 + i))), i % 2 ? filo : fondo, .7); }
    c.globalAlpha = 1; return;
  }
  c.globalAlpha = .6 * k; disco(c, X, Y, R, fondo, PLANO); c.globalAlpha = .9 * k; aro(c, X, Y, R, 2, TINTA, PLANO); aro(c, X, Y, R - 2, 2, filo, PLANO);
  if (tipo === 'fire') { // lenguas que suben y bajan
    const n = Math.max(3, Math.round(R / 6));
    for (let i = 0; i < n; i++) { const px = X - R * .62 + i / (n - 1) * R * 1.24, h = Math.round(5 + R * .12 + 3 * Math.sin(f * .22 + i * 1.9)), b = Math.round(Y + (i % 2 ? 3 : -1)), q = Math.round(px); r(c, q - 3, b - h, 6, h + 2, TINTA); r(c, q - 2, b - h + 1, 4, h, detalle); r(c, q - 1, b - Math.round(h * .6), 2, Math.round(h * .6), '#fff3b8'); }
  } else if (tipo === 'huevo') { // clara con la yema en medio y pedazos de cascarón
    c.globalAlpha = k; disco(c, X, Y - 1, Math.round(R * .34), TINTA, .7); disco(c, X, Y - 1, Math.round(R * .34) - 1, '#ffc23a', .7); r(c, X - 4, Y - 5, 3, 2, '#fff3a8');
    for (const [dx, dy] of [[-.7, .1], [.62, -.12], [.35, .25]]) { r(c, Math.round(X + R * dx) - 2, Math.round(Y + R * dy) - 1, 5, 3, TINTA); r(c, Math.round(X + R * dx) - 1, Math.round(Y + R * dy) - 1, 3, 2, '#e6cfa6'); }
  } else for (let i = 0; i < 4; i++) { // burbujas, brillo u ondas
    const a = i * 1.7 + X, bx = Math.round(X + Math.cos(a) * R * .5), by = Math.round(Y + Math.sin(a) * R * .2);
    if (tipo === 'radiation') { const s = 1 + Math.floor((f / 14 + i * 1.3) % 3); disco(c, bx, by, s + 1, TINTA); disco(c, bx, by, s, filo); }
    else { r(c, bx - 4, by, 8, 1, tipo === 'water' && (f >> 4) % 2 === i % 2 ? detalle : filo); r(c, bx - 2, by + 2, 4, 1, detalle); }
  }
  c.globalAlpha = 1;
}
