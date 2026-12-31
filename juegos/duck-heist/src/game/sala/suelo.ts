// El suelo y los muros de cada piso. Se pinta una sola vez por sala (escenario.ts).
import { TILE_DOOR, TILE_SIZE as T, type RoomType } from '../constants';
import { MARGEN, PALETAS, type Paleta } from './paletas';
import { ANCHO, reparto } from './pared';
import { esEspecial, pintaEspecial } from './especiales';
import { aro, azar, disco, marco, r, TINTA, type Pincel } from './pincel';
import { LUZ_VENTANA, pintaVagon } from '../../tren/pinta/vagon';

export interface DatosSala { layout: number[][]; piso: number; semilla: number; tipo: RoomType; /** Sala de evento que es un café. */ cafe?: boolean; /** Lados con puerta secreta sin descubrir: no se les pinta camino. */ ocultas?: string; /** En el tren: el vagón visto por arriba. */ techo?: boolean; /** En el tren: al centro de la pared va la escalera al techo. */ escalera?: boolean; /** Quién sale en el cartel de Se busca y su nivel: cuelga en la primera sala. */ busca?: { aspecto: string; nivel: number } }

function baldosa(c: Pincel, x: number, y: number, p: Paleta, piso: number) {
  const X = x * T, Y = y * T, k = azar(x, y, piso);
  if (piso === 2) { // duela
    for (let j = 0; j < 4; j++) {
      const oy = Y + j * 8, n = azar(x, y * 4 + j, 3);
      r(c, X, oy, T, 8, n % 3 ? p.a : p.b); r(c, X, oy + 7, T, 1, p.j);
      if (n % 2) r(c, X + (n >> 4) % 30, oy, 1, 7, p.j);
      if (n % 5 === 0) r(c, X + (n >> 6) % 20, oy + 3, 7, 1, p.b);
    }
    return;
  }
  if (piso === 3) { // barro de media baldosa
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const claro = azar(x * 2 + i, y * 2 + j, 5) % 4 > 0, ox = X + i * 16, oy = Y + j * 16;
      r(c, ox, oy, 16, 16, p.j); r(c, ox, oy, 15, 15, claro ? p.a : p.b); r(c, ox, oy, 15, 1, claro ? p.luz : p.a);
    }
    return;
  }
  r(c, X, Y, T, T, (x + y) & 1 ? p.b : p.a);
  if (piso === 0 || piso === 5) { // mármol: un rombo en cada cruce y pocas vetas
    for (let i = 0; i < 4; i++) for (const [ox, oy] of [[X, Y + i], [X + T - 4 + i, Y + i], [X, Y + T - 1 - i], [X + T - 4 + i, Y + T - 1 - i]]) r(c, ox, oy, 4 - i, 1, p.cen);
    if (k % 4 === 0) { const sx = X + 6 + k % 14, sy = Y + 8 + (k >> 5) % 12; for (let i = 0; i < 8; i++) r(c, sx + i, sy + (i >> 1), 1, 1, p.luz); }
  } else if (piso === 1) { // loseta de oficina con puntitos
    for (let i = 0; i < 7; i++) { const n = azar(x * 9 + i, y, 7); r(c, X + n % 31, Y + (n >> 6) % 31, 1, 1, n & 1 ? p.luz : p.j); }
  } else { // placas de acero de dos baldosas, con remaches
    r(c, X, Y, T, T, ((x >> 1) + y) & 1 ? p.a : p.b); r(c, X, Y + T - 1, T, 1, p.j); r(c, X, Y, T, 1, p.luz);
    if (x & 1) r(c, X + T - 1, Y, 1, T, p.j); else r(c, X, Y, 1, T, p.luz);
    const ex = x & 1 ? X + T - 5 : X + 3;
    for (const oy of [Y + 4, Y + T - 6]) { r(c, ex, oy, 2, 2, p.j); r(c, ex, oy, 1, 1, p.luz); }
    if (k % 3 === 0) for (let i = 0; i < 5; i++) r(c, X + 10 + i * 3, Y + 12 + (i & 1) * 3, 2, 1, p.luz);
  }
}

function cenefa(c: Pincel, W: number, H: number, p: Paleta, piso: number) {
  const x = T + 9, y = T + 13, w = (W - 2) * T - 18, h = (H - 2) * T - 22, m = (d: number, g: number, col: string) => marco(c, x, y, w, h, d, g, col);
  if (piso === 0) { m(0, 5, p.cen); m(1, 1, p.luz); m(7, 1, p.cen2); }
  if (piso === 1) m(0, 2, p.cen);
  if (piso === 3) { m(0, 6, p.cen2); m(1, 4, p.cen); for (let i = x + 4; i < x + w - 4; i += 12) { r(c, i, y + 2, 4, 2, p.j); r(c, i, y + h - 4, 4, 2, p.j); } }
  if (piso === 4) { m(0, 1, p.cen2); m(2, 1, p.viaF); m(4, 1, p.cen2); }
  if (piso === 5) { m(0, 1, p.cen); m(3, 3, p.cen2); m(4, 1, p.cen); m(8, 1, p.cen); }
}

const HOGAZA = ['.......aaaaaaaaaa.......', '....aaabbbbbbbbbbaaa....', '..aabbbbbbbbbbbbbbbbaa..', '.abbbabbbbabbbbabbbbbba.', '.abbabbbbabbbbabbbbabba.', 'abbbabbbbabbbbabbbbabbba', 'abbbbabbbbabbbbabbbbabba', 'abbbbbabbbbabbbbabbbbbba', '.abbbbbbbbbbbbbbbbbbbba.', '.aabbbbbbbbbbbbbbbbbbaa.', '...aaaaaaaaaaaaaaaaaa...'];
function centro(c: Pincel, cx: number, cy: number, p: Paleta, piso: number) {
  const R = 50;
  if (piso === 0 || piso === 5) { // medallón de pan
    disco(c, cx, cy, R, p.b); aro(c, cx, cy, R, 4, p.cen); aro(c, cx, cy, R - 8, 1, p.cen);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; r(c, Math.round(cx + Math.cos(a) * (R - 6)) - 1, Math.round(cy + Math.sin(a) * (R - 6)) - 1, 2, 2, p.cen); }
    HOGAZA.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] !== '.') r(c, cx - 36 + i * 3, cy - 16 + j * 3, 3, 3, f[i] === 'a' ? p.cen : p.luz); });
  }
  if (piso === 2) for (const s of [-1, 1]) for (const v of [-1, 1]) { // zona de tarimas
    r(c, cx + s * 78 - (s > 0 ? 22 : 0), cy + v * 48 - (v > 0 ? 3 : 0), 22, 3, p.viaF); r(c, cx + s * 78 - (s > 0 ? 3 : 0), cy + v * 48 - (v > 0 ? 22 : 0), 3, 22, p.viaF);
  }
}

/** Camino hacia cada puerta: alfombra, desgaste, hule o líneas, según el piso. `W` y `H` en baldosas. */
function caminos(c: Pincel, { layout, piso, ocultas = '' }: DatosSala, p: Paleta) {
  const W = layout[0].length, H = layout.length, cx = W * T / 2, cy = H * T / 2, g = 20, mx = (W - 1) / 2, my = (H - 1) / 2;
  const tramo = (x: number, y: number, w: number, h: number, parado: boolean) => {
    if (piso === 2 || piso === 4) { // dos líneas pintadas
      const G = 2; c.globalAlpha = piso === 2 ? .7 : .5;
      if (parado) { r(c, x, y, G, h, p.viaF); r(c, x + w - G, y, G, h, p.viaF); } else { r(c, x, y, w, G, p.viaF); r(c, x, y + h - G, w, G, p.viaF); }
      c.globalAlpha = 1; return;
    }
    if (piso === 1) { c.globalAlpha = .55; r(c, x, y, w, h, p.via); c.globalAlpha = 1; return; } // loseta gastada
    r(c, x, y, w, h, p.via);
    if (piso === 3) { // hule acanalado
      if (parado) for (let i = y + 2; i < y + h; i += 5) r(c, x + 3, i, w - 6, 2, p.viaS); else for (let i = x + 2; i < x + w; i += 5) r(c, i, y + 3, 2, h - 6, p.viaS);
      return;
    }
    if (parado) {
      for (const [d, col] of [[0, p.viaS], [w - 1, p.viaS], [3, p.viaF], [w - 4, p.viaF]] as const) r(c, x + d, y, 1, h, col);
      for (let i = y + 6; i < y + h - 4; i += 12) { r(c, x + w / 2 - 1, i, 2, 4, p.viaL); r(c, x + w / 2 - 2, i + 1, 4, 2, p.viaL); }
    } else {
      for (const [d, col] of [[0, p.viaS], [h - 1, p.viaS], [3, p.viaF], [h - 4, p.viaF]] as const) r(c, x, y + d, w, 1, col);
      for (let i = x + 6; i < x + w - 4; i += 12) { r(c, i, y + h / 2 - 1, 4, 2, p.viaL); r(c, i + 1, y + h / 2 - 2, 2, 4, p.viaL); }
    }
  };
  const hay = (lado: string, celda: number) => celda === TILE_DOOR && !ocultas.includes(lado);
  // Hasta dónde llega cada camino: al medallón, a la zona pintada o al centro.
  const fin = piso === 0 || piso === 5 ? 40 : piso === 2 || piso === 4 ? 78 : 0, finV = piso === 0 || piso === 5 ? 40 : piso === 2 || piso === 4 ? 48 : 0;
  if (hay('N', layout[0][mx])) tramo(cx - g, T, g * 2, cy - finV - T, true);
  if (hay('S', layout[H - 1][mx])) tramo(cx - g, cy + finV, g * 2, (H - 1) * T - cy - finV, true);
  if (hay('W', layout[my][0])) tramo(T, cy - g, cx - fin - T, g * 2, false);
  if (hay('E', layout[my][W - 1])) tramo(cx + fin, cy - g, (W - 1) * T - cx - fin, g * 2, false);
}

/** Harina, monedas y raspones que no se mueven. Los papeles y las migajas sueltas son de reacciones.ts. */
function manchas(c: Pincel, W: number, H: number, piso: number, semilla: number) {
  for (let i = 0; i < 16; i++) {
    const n = azar(i, semilla, 11), x = T + 20 + n % ((W - 2) * T - 40), y = T + 24 + (n >> 9) % ((H - 2) * T - 44);
    if (piso === 2 || piso === 3) { if (i % 3 === 0) { c.globalAlpha = .16; r(c, x, y, 14, 4, '#fff6e2'); r(c, x + 3, y - 2, 8, 8, '#fff6e2'); r(c, x - 3, y + 1, 20, 2, '#fff6e2'); c.globalAlpha = 1; } }
    else if (piso === 4 && i % 4 === 0) { r(c, x, y, 3, 3, '#a9791f'); r(c, x, y, 2, 2, '#ffd45e'); }
    else if (piso === 5 && i % 5 === 0) { r(c, x, y - 1, 1, 3, '#8fa4e6'); r(c, x - 1, y, 3, 1, '#8fa4e6'); }
  }
}

function muros(c: Pincel, W: number, H: number, p: Paleta, piso: number) {
  const x1 = (W - 1) * T, y1 = (H - 1) * T, w = (W - 2) * T;
  r(c, T, 0, w, 5, p.tapa); r(c, T, 4, w, 1, TINTA); r(c, T, 5, w, 25, p.cara);
  if (piso === 0) for (let x = T; x < x1; x += 8) for (let y = 6; y < 22; y += 8) { r(c, x, y, 7, 7, (x / 8 + y / 8) & 1 ? p.cara : p.caraS); r(c, x, y, 7, 1, p.caraL); r(c, x + 3, y + 3, 1, 1, p.caraL); } // azulejo
  else if (piso === 3) for (let j = 0; j < 4; j++) for (let x = T + (j & 1) * 5; x + 9 <= x1; x += 10) { r(c, x, 6 + j * 5, 9, 4, azar(x, j, 2) % 3 ? p.cara : p.caraS); r(c, x, 6 + j * 5, 9, 1, p.caraL); } // ladrillo
  else if (piso === 2) for (let x = T; x < x1; x += 8) { r(c, x, 5, 1, 20, p.caraS); r(c, x + 1, 5, 1, 20, p.caraL); } // tablas
  else { r(c, T, 6, w, 1, p.caraL); for (let x = T; x < x1; x += 16) r(c, x, 7, 1, 17, p.caraS); } // tableros
  r(c, T, 24, w, 1, p.filo); r(c, T, 25, w, 5, p.zoc); for (let x = T + 3; x < x1; x += 16) r(c, x, 26, 10, 3, p.zocL); r(c, T, 30, w, 2, TINTA);
  // Los otros tres muros se ven desde arriba.
  r(c, T - 4, 0, 4, y1 + 4, p.tapaL); r(c, x1, 0, 4, y1 + 4, p.tapaL); r(c, T - 4, y1, w + 8, 4, p.tapaL); r(c, T - 4, -1, w + 8, 1, p.tapaL);
  r(c, T - 1, 0, 1, y1, TINTA); r(c, x1, 0, 1, y1, TINTA); r(c, T - 1, y1, w + 2, 1, TINTA);
  for (let i = 0; i < 60; i++) { // despostilladas sueltas alrededor
    const n = azar(i, 5, piso), X = -MARGEN + n % (W * T + 2 * MARGEN), Y = -MARGEN + (n >> 10) % (H * T + 2 * MARGEN);
    if (X > T - 40 && X < x1 + 6 && Y > -8 && Y < y1 + 8) continue; r(c, X, Y, 18, 1, p.tapaL); r(c, X, Y, 1, 5, p.tapaL);
  }
}

/** Charcos de luz que caen de lo que alumbra en la pared, y sombra al pie de los muros. */
function luces(c: Pincel, sala: DatosSala, p: Paleta) {
  const W = sala.layout[0].length, H = sala.layout.length, w = (W - 2) * T, h = (H - 2) * T;
  for (const q of reparto(sala)) {
    const chica = q.pieza === 'luz', tibia = q.pieza === 'horno', cielo = q.pieza === 'ventana'; if (!chica && !tibia && !cielo && !['caja', 'vitrina', 'persiana'].includes(q.pieza)) continue;
    const cx = q.x + ANCHO[q.pieza] * 16, ancho = chica ? 12 : 26, largo = chica ? 90 : 60;
    for (let y = 0; y < largo; y += 2) { c.globalAlpha = (chica ? .13 : .2) * (1 - y / largo) ** 1.6; const a = ancho + y * .34; r(c, Math.round(cx - a), T + y, Math.round(a * 2), 2, tibia ? '#ff9a3c' : cielo ? LUZ_VENTANA[sala.piso - 6] : p.foco); }
  }
  c.globalAlpha = .3; r(c, T, T, w, 3, TINTA); c.globalAlpha = .16; r(c, T, T + 3, w, 5, TINTA); r(c, T, T, 3, h, TINTA); r(c, T + w - 3, T, 3, h, TINTA); c.globalAlpha = 1;
}

/** Todo lo que no se mueve de una sala, con sus muros hasta MARGEN puntos alrededor. */
export function pintaFondo(c: Pincel, sala: DatosSala) {
  const { layout, piso, semilla, tipo } = sala, p = PALETAS[piso], W = layout[0].length, H = layout.length;
  if (piso > 5) { pintaVagon(c, sala, () => { if (esEspecial(tipo)) pintaEspecial(c, sala); }); if (!sala.techo) luces(c, sala, p); return; }
  r(c, -MARGEN, -MARGEN, W * T + 2 * MARGEN, H * T + 2 * MARGEN, p.tapa);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) baldosa(c, x, y, p, piso);
  manchas(c, W, H, piso, semilla); cenefa(c, W, H, p, piso); caminos(c, sala, p);
  if (esEspecial(tipo)) pintaEspecial(c, sala); else centro(c, W * T / 2, H * T / 2, p, piso);
  muros(c, W, H, p, piso); luces(c, sala, p);
}
