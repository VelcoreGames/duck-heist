// El callejón donde están pegados los carteles de Se busca: ladrillo, un farol que los alumbra y la banqueta.
import { r, type Pincel } from '../../game/sala/pincel';
import { guardada, sombraAbajo, suerte } from './telon';

/** `alto`: a qué altura empieza la banqueta, de 0 a 1. Regresa dónde pisa quien pasa. */
export function pintaCallejon(c: Pincel, w: number, h: number, alto: number) {
  const y = Math.round(h * alto), cx = Math.round(w / 2 + 4); c.imageSmoothingEnabled = false;
  c.drawImage(guardada(`callejon|${w}|${h}|${y}`, w, h, q => {
    r(q, 0, 0, w, h, '#2f2350');
    for (let j = 0; j < y; j += 9) for (let x = (j / 9 % 2) * 11 - 11; x < w; x += 22) { const a = suerte(x + 40, j); r(q, x, j, 21, 8, a > .84 ? '#44356e' : a < .2 ? '#282046' : '#372a5c'); r(q, x, j, 21, 1, a > .5 ? '#4d3d7a' : '#3f3168'); r(q, x, j + 8, 22, 1, '#211a3a'); r(q, x + 21, j, 1, 9, '#211a3a'); }
    // La luz baja en escalones desde el farol.
    for (let j = 0; j < y; j += 3) { const a = 26 + j * .62; q.globalAlpha = .1; r(q, Math.round(cx - a), j, Math.round(a * 2), 3, '#ffe08a'); q.globalAlpha = .09; r(q, Math.round(cx - a * .66), j, Math.round(a * 1.32), 3, '#ffe08a'); } q.globalAlpha = 1;
    for (const [k, j, d] of [[.1, .3, 1], [.86, .2, 0], [.9, .56, 1]] as const) { const X = Math.round(w * k), Y = Math.round(y * j); r(q, X, Y, 17, 21, '#1d1633'); r(q, X, Y, 16, 20, d ? '#8d7e7d' : '#7b6c74'); r(q, X + 3, Y + 3, 10, 2, '#5a4a57'); r(q, X + 3, Y + 7, 10, 8, '#6b5d68'); r(q, X + 10, Y + 16, 6, 4, '#2f2350'); }
    r(q, 0, y - 2, w, 2, '#1d1633'); r(q, 0, y, w, h - y, '#6a5b7e'); r(q, 0, y, w, 1, '#a596b8'); r(q, 0, y + 1, w, 1, '#8576a0');
    for (let x = -20; x < w; x += 38) for (let j = 0; j < h - y; j++) r(q, x + Math.floor(j * .5), y + j, 1, 1, '#4c3f62');
    for (let i = 0; i < 40; i++) r(q, Math.floor(suerte(i, 21) * w), y + 3 + Math.floor(suerte(i, 22) * (h - y)), 2 + i % 3, 1, i % 2 ? '#7a6b90' : '#5a4c70');
    // Y en la banqueta queda redonda, en dos tonos.
    for (const [k, a] of [[.4, .1], [.28, .1]] as const) { const m = (h - y) * k; q.globalAlpha = a; for (let j = 0; j < m; j++) { const l = Math.round(w * k * 1.1 * Math.sqrt(1 - (j / m) ** 2)); r(q, cx - l, y + 2 + j, l * 2, 1, '#ffe08a'); } } q.globalAlpha = 1; sombraAbajo(q, w, y + (h - y) * .55, h, .55, 4);
  }), 0, 0);
  return y + Math.round((h - y) * .2);
}
