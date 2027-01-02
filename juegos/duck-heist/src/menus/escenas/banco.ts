// El banco cortado a la mitad, para el plan. Sirenas, guardias y prisa salen de la dificultad.
import { drawKawaiiDuck } from '../../game/kawaiiDuck';
import { DE_PISO } from '../../atraco/guardias';
import { pintaChico } from '../../guardias/chico';
import { COMUNES, estiloDePiso, ESTILOS } from '../../guardias/quien';
import { drawItemIcon } from '../../game/itemArt';
import { disco, r, type Pincel } from '../../game/sala/pincel';
import { PALETAS } from '../../game/sala/paletas';
import { mueble } from '../../game/sala/muebles';
import { pintaFondo } from '../../game/sala/suelo';
import { pintaPared, ventanasDe } from '../../game/sala/pared';
import { pintaAfuera } from '../../tren/pinta/vagon';
import { RoomType } from '../../game/constants';
import { pintaCartelPared } from '../../sebusca/cartel';
import { ALTO_FACHADA, pintaFachada } from '../../sucursal/fachada';
import { equivale, PISOS_SUCURSAL, seVeComo, SUCURSAL } from '../../tren/tren';
import { guardada, suerte } from './telon';

const MUEBLES: [number, number][][] = [[[9, .12], [9, .82]], [[1, .1], [2, .78]], [[1, .1], [2, .8]], [[1, .12], [2, .82]], [[1, .1], [2, .82]], []];
const NOCHE = ['#1b1440', '#241a52', '#33205f', '#4a2768', '#6a2f6b', '#8a3b66'], ALARMA = ['#24103c', '#371343', '#521844', '#742042', '#972c3f', '#b83e3c'];

/** Lo que tapan el borde en escalones (a la izquierda) y el botón (abajo), en puntos del dibujo. */
export interface Tapado { izq: number; abajo: number }
/** Medidas del corte: dónde empieza la calle y cuánto mide cada piso. Los letreros usan las mismas. */
export function corte(w: number, h: number, { izq, abajo }: Tapado, sucursal = false) {
  const calle = sucursal ? Math.max(ALTO_FACHADA + 14, Math.round(h * .32)) : Math.round(h * .22), alto = Math.floor((h - calle - 4 - abajo) / (sucursal ? PISOS_SUCURSAL.length : 6)), x = izq + 6, ancho = w - x - 8;
  return { calle, alto, ancho, x };
}
/** Qué tan grande se dibuja la fachada: un número entero, para que no se deforme. */
const talla = (calle: number) => Math.max(1, Math.round(calle / 40)), tallaLocal = (calle: number) => Math.max(1, Math.floor(calle / (ALTO_FACHADA + 4)));
export function pintaBanco(c: Pincel, w: number, h: number, t: number, o: { /** La sucursal: otra fachada y solo tres pisos. */ sucursal?: boolean; nivel: number; aspecto: string; piso?: number; tapado: Tapado; /** Nivel de Se busca. */ busca?: number; /** Ancho de los nombres de los pisos: los guardias rondan después de ellos. */ letrero?: number; /** Ancho del nombre del piso donde vas: el pollito se para junto a él. */ suyo?: number }) {
  const suc = !!o.sucursal, PISOS = suc ? [0, 1, 2].map(i => SUCURSAL + i) : [0, 1, 2, 3, 4, 5], { calle, alto, ancho, x } = corte(w, h, o.tapado, suc), z = (suc ? tallaLocal : talla)(calle), W = Math.ceil(w / z), C = Math.floor(calle / z), cx = Math.round((x + ancho / 2) / z);
  c.imageSmoothingEnabled = false;
  c.drawImage(guardada(`${suc ? 'sucursal' : 'banco'}|${w}|${h}|${x}|${alto}|${o.nivel > 2}`, w, h, q => {
    const cielo = o.nivel > 2 ? ALARMA : NOCHE;
    q.save(); q.scale(z, z);
    cielo.forEach((f, i) => { const y = Math.round(C * i / 6); r(q, 0, y, W, Math.ceil(C / 6) + 2, f); if (i) for (let k = 0; k < W; k += 2) r(q, k + i % 2, y - 1, 1, 1, f); });
    for (let i = 0; i < 26; i++) r(q, Math.floor(suerte(i, 1) * W), Math.floor(suerte(i, 2) * C * .6), 1, 1, i % 3 ? '#fff3d877' : '#fff3d8');
    disco(q, W - 14, 10, 7, '#fff3d8'); disco(q, W - 11, 8, 6, cielo[1]);
    for (let i = 0, k = 0; i < W; k++) { const a = 11 + Math.floor(suerte(k, 4) * 10), H = 8 + Math.floor(suerte(k, 6) * C * .4); r(q, i, C - H, a, H + 1, '#1d1026'); for (let y = C - H + 3; y < C - 2; y += 5) for (let m = i + 3; m < i + a - 2; m += 5) if (suerte(m, y) > .62) r(q, m, y, 2, 2, '#ffc23a'); i += a; }
    if (suc) { pintaFachada(q, cx, C, false); q.restore(); } else {
    const f = Math.min(Math.round(ancho / z) - 24, 124), fx = Math.round(cx - f / 2), fy = C - Math.round(C * .52), col = '#dfe6f4', som = '#9fb0d0';
    for (let i = 0; i < 10; i++) r(q, Math.round(cx - (f / 2) * (i + 1) / 10), fy - 10 + i, Math.round(f * (i + 1) / 10), 1, i > 7 ? som : col);
    r(q, fx, fy, f, 9, col); r(q, fx, fy + 8, f, 1, som); r(q, fx + 4, fy + 9, f - 8, C - fy - 9, '#4a68a8');
    for (let i = 0; i < 6; i++) { const X = Math.round(fx + 6 + i * (f - 18) / 5); if (Math.abs(X + 3 - cx) < 12) continue; r(q, X, fy + 9, 6, C - fy - 9, col); r(q, X + 4, fy + 9, 2, C - fy - 9, som); r(q, X - 1, C - 2, 8, 2, col); }
    r(q, cx - 8, fy + 10, 16, C - fy - 10, '#1d1026'); r(q, cx - 6, fy + 12, 12, C - fy - 12, '#ffe08a'); r(q, cx - 1, fy + 12, 2, C - fy - 12, '#1d1026');
    q.restore();
    q.fillStyle = '#2f4a82'; q.font = `${9 * z}px "Jersey 15",sans-serif`; q.textAlign = 'center'; q.fillText('Banco del Pan', cx * z, (fy + 7) * z); }
    // Bajo la calle: tierra con piedras.
    r(q, 0, calle, w, h - calle, '#33201c'); for (let i = 0; i < 120; i++) { const X = Math.floor(suerte(i, 11) * w), Y = calle + 6 + Math.floor(suerte(i, 12) * (h - calle)); r(q, X, Y, 2 + i % 4, 2, i % 2 ? '#46302a' : '#27171a'); }
    r(q, 0, calle, w, 4, '#5f4a55'); r(q, 0, calle, w, 1, '#8a7180');
    for (let i = 0; i < PISOS.length; i++) {
      const v = seVeComo(PISOS[i]), p = PALETAS[v], y = calle + 4 + i * alto, H = alto - 3, s = Math.round(H * .28);
      r(q, x - 2, y - 2, ancho + 4, alto + 1, '#1d1026'); q.save(); q.beginPath(); q.rect(x, y, ancho, H); q.clip();
      r(q, x, y, ancho, H, p.cara); r(q, x, y, ancho, 1, p.caraL);
      for (let k = x + 16; k < x + ancho; k += 32) r(q, k, y + 1, 1, H - s, p.caraS);
      for (let k = x + 30; k < x + ancho - 8; k += 64) { r(q, k, y, 8, 2, p.foco); for (let m = 1; m < H - s; m++) r(q, k - Math.floor(m / 2), y + 1 + m, 8 + Math.floor(m / 2) * 2, 1, p.foco + '1c'); }
      r(q, x, y + H - s - 3, ancho, 3, p.zoc); r(q, x, y + H - s - 3, ancho, 1, p.filo); r(q, x, y + H - s, ancho, s, p.a); for (let k = x; k < x + ancho; k += 24) r(q, k, y + H - s, 12, s, p.b); r(q, x, y + H - 1, ancho, 1, p.j);
      for (const [fam, k] of suc && i === 2 ? MUEBLES[v].slice(0, 1) : MUEBLES[v]) { const m = mueble(v, fam, 0); if (m) { const e = Math.min(1, (H + 1) / m.height); q.imageSmoothingEnabled = false; q.drawImage(m, Math.round(x + ancho * k), y + H - Math.round(m.height * e) - 1, Math.round(m.width * e), Math.round(m.height * e)); } }
      q.restore();
    }
  }), 0, 0);
  // Las sirenas del techo: tantas como la dificultad.
  const fy = suc ? C - 60 : C - Math.round(C * .52);
  c.save(); c.scale(z, z);
  for (let i = 0; i < 4; i++) {
    const X = suc ? cx + [-72, -42, 42, 72][i] : Math.round(cx - 39 + i * 26), y = suc ? fy - 5 : fy - 4 + Math.round(Math.abs(i - 1.5) * 4), on = i < o.nivel, luz = on && Math.floor(t * 3 + i) % 2 === 0;
    if (on) disco(c, X, y - 2, luz ? 13 : 8, luz ? '#ff4a5a38' : '#ff4a5a18');
    r(c, X - 4, y + 1, 8, 2, '#1d1026'); r(c, X - 3, y - 4, 6, 5, on ? luz ? '#ff8a90' : '#d83a4a' : '#3b4a7a'); r(c, X - 2, y - 5, 4, 1, on ? '#ffb0b0' : '#5a6a9a');
  }
  if (o.busca) { c.translate(cx + 12, fy + 10); c.scale(.42, .42); c.translate(-11, -2); pintaCartelPared(c, 0, o.busca, o.aspecto); }
  c.restore();
  // Del tamaño que quepan en su piso, con el estilo que traen ahí.
  const k0 = Math.min(1, Math.round((alto - 9) / 58 * 20) / 20), lado = 38 * k0;
  for (let i = 0; i < PISOS.length; i++) {
    const y = calle + 4 + (i + 1) * alto - 5, n = Math.min(4, o.nivel + (i > 2 ? 1 : 0)), aqui = o.piso === PISOS[i];
    // Lo que vienen a llevarse está hasta el fondo: ahí no se para nadie.
    const fondo = i === PISOS.length - 1 ? 38 : 0;
    if (fondo) { const b = Math.sin(t * 2) * 1.2, X = Math.round(x + ancho - 20); disco(c, X, y - 13, Math.min(18, alto / 2 - 2) + b, '#ffe08a33'); drawItemIcon(c, X - 13, Math.round(y - 27 + b * .5), suc ? 'los_ahorros' : 'el_pan_dorado', 26); }
    // Cada guardia ronda su tramo, del final del letrero a la pared.
    const nombre = aqui ? Math.min(ancho - 34, Math.max(o.letrero ?? 0, o.suyo ?? 0)) : o.letrero ?? 0, desde = nombre + (aqui ? 28 : 0), libre = ancho - desde - 6 - fondo, caben = Math.max(aqui ? 0 : 1, Math.min(n, Math.floor(libre / (lado * .95)))), tramo = (libre - lado * .8) / caben;
    for (let k = 0; k < caben; k++) {
      const largo = Math.max(8, tramo * .8), m = (t * (8 + o.nivel * 4) + k * 47 + i * 23) % (largo * 2), ida = m < largo;
      pintaChico(c, DE_PISO[equivale(PISOS[i])][k % 4], Math.round(x + desde + lado * .4 + tramo * k + (ida ? m : largo * 2 - m)), y + 1, { t: t + k * .3, camina: true, mira: ida ? 1 : -1, estilo: estiloDePiso(PISOS[i]), escala: k0 });
    }
    if (aqui) { const Y = y - alto + 5; r(c, x, Y, ancho, 2, '#ffc23a'); r(c, x, y, ancho, 2, '#ffc23a'); r(c, x, Y, 2, alto - 4, '#ffc23a'); r(c, x + ancho - 2, Y, 2, alto - 4, '#ffc23a'); pato(c, o.aspecto, Math.round(x + nombre + 2), y, 30, t); }
  }
  if (o.piso === undefined) pato(c, o.aspecto, cx * z - (suc ? 46 : 28 * z), calle + 1, 30 * Math.max(1, suc ? z : z - 1), t);
}
export function pato(c: Pincel, aspecto: string, x: number, y: number, lado: number, t: number) {
  c.save(); c.translate(Math.round(x), Math.round(y - lado)); c.scale(lado / 30, lado / 30); drawKawaiiDuck(c, 0, 0, t * 30, 'down-right', { aspecto }); c.restore();
}

/** Una sala de verdad del piso que se pida, sin paredes a los lados. */
export function salon(c: Pincel, w: number, h: number, piso: number) {
  const ancho = Math.ceil(w / 32) + 5;
  c.imageSmoothingEnabled = false;
  c.drawImage(guardada(`salon|${piso}|${w}|${h}`, w, h, q => {
    const layout = Array.from({ length: 11 }, (_, y) => Array.from({ length: ancho }, (_, x) => !x || !y || x === ancho - 1 || y === 10 ? 1 : 0)), sala = { layout, piso, semilla: 5, tipo: RoomType.COMBAT };
    q.setTransform(1, 0, 0, 1, -80, 0); pintaFondo(q, sala); if (piso > 5) pintaAfuera(q, sala, ventanasDe(sala), 90); pintaPared(q, sala, 0, false); q.setTransform(1, 0, 0, 1, 0, 0);
  }), 0, 0);
}
/** El atraco sin fin: ustedes en medio y cada vez más guardias alrededor, de los cinco estilos. */
export function pintaCerco(c: Pincel, w: number, h: number, t: number, o: { nivel: number; aspecto: string }) {
  salon(c, w, h, [0, 1, 3, 4][o.nivel - 1] ?? 0);
  const cx = Math.round(w / 2), cy = Math.round(h * .5), n = 4 + o.nivel * 3;
  const gente = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + t * (.12 + o.nivel * .05), R = Math.min(w * .42, 88) - (i % 3) * 9; return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * .72, id: COMUNES[i * 5 % 14], d: Math.cos(a) > 0 ? -1 : 1, i }; });
  const pinta = (l: typeof gente) => l.sort((a, b) => a.y - b.y).forEach(g => { pintaChico(c, g.id, g.x, g.y + 2, { t: t + g.i * .17, camina: true, mira: g.d, estilo: ESTILOS[g.i % 5], escala: .75 }); });
  pinta(gente.filter(g => g.y < cy)); disco(c, cx, cy + 6, 22, '#ffc23a44', .4); pato(c, o.aspecto, cx - 22, cy + 8, 44, t); pinta(gente.filter(g => g.y >= cy));
}
