// Lo que hay detrás de cada menú: una pared con su dibujo, el piso, un reflector y polvo en la luz.
// Se pinta en píxeles del juego y se agranda sin suavizar.
import { azar, disco, r, type Pincel } from '../../game/sala/pincel';

/** El mismo número entre 0 y 1 para cada lugar. */
export const suerte = (x: number, y: number) => azar(Math.round(x), Math.round(y)) / 4294967296;

export type Motivo = 'azulejo' | 'ladrillo' | 'duela' | 'boveda' | 'picado';
export interface Tono { motivo: Motivo; pared: string; claro: string; oscuro: string; piso: string; piso2: string; luz: string }
export const TONOS = {
  banda: { motivo: 'azulejo', pared: '#5a2447', claro: '#74305a', oscuro: '#431a37', piso: '#6e2f3f', piso2: '#5c2535', luz: '#ffd0a0' },
  armario: { motivo: 'azulejo', pared: '#432a6b', claro: '#573a86', oscuro: '#301d50', piso: '#4a2c5e', piso2: '#3e234f', luz: '#f0d8ff' },
  mejoras: { motivo: 'ladrillo', pared: '#7d2c22', claro: '#9a3d2c', oscuro: '#571a18', piso: '#5a2822', piso2: '#4a1f1c', luz: '#ffc27a' },
  coleccion: { motivo: 'boveda', pared: '#145059', claro: '#1d6a72', oscuro: '#0d3a43', piso: '#1c4a55', piso2: '#163d48', luz: '#b8fff2' },
  carrera: { motivo: 'duela', pared: '#26406f', claro: '#325389', oscuro: '#1a2d53', piso: '#4a3a5e', piso2: '#3c2f4f', luz: '#cfe4ff' },
  ajustes: { motivo: 'boveda', pared: '#33502f', claro: '#44683d', oscuro: '#243a24', piso: '#3a4a34', piso2: '#2f3d2c', luz: '#e6ffc4' },
  como: { motivo: 'ladrillo', pared: '#5b3a24', claro: '#7a5030', oscuro: '#432a1b', piso: '#4b2f2a', piso2: '#3d2522', luz: '#ffe2a0' },
  diario: { motivo: 'picado', pared: '#6b2338', claro: '#87304a', oscuro: '#4c182a', piso: '#4a1c30', piso2: '#3d1628', luz: '#ffd0c0' },
  pausa: { motivo: 'azulejo', pared: '#2b1939', claro: '#3b2450', oscuro: '#1d1026', piso: '#2b1939', piso2: '#241431', luz: '#ffe08a' },
} satisfies Record<string, Tono>;
export type NombreTono = keyof typeof TONOS;

const MOTIVO: Record<Motivo, (c: Pincel, w: number, h: number, t: Tono) => void> = {
  azulejo(c, w, h, t) {
    for (let y = 0; y < h; y += 20) for (let x = (y / 20 % 2) * 10 - 10; x < w; x += 20) {
      for (let i = 0; i < 7; i++) { r(c, x + 9 - i, y + 3 + i, 1 + i * 2, 1, t.claro); r(c, x + 9 - i, y + 16 - i, 1 + i * 2, 1, t.oscuro); }
      r(c, x + 7, y + 8, 5, 4, t.pared); r(c, x + 9, y + 9, 1, 2, t.claro);
    }
  },
  ladrillo(c, w, h, t) {
    for (let y = 0; y < h; y += 9) for (let x = (y / 9 % 2) * 11 - 11; x < w; x += 22) {
      const a = suerte(x + 40, y); r(c, x, y, 21, 8, a > .82 ? t.claro : a < .2 ? t.oscuro : t.pared); r(c, x, y, 21, 1, a > .5 ? t.claro : t.pared); r(c, x, y + 8, 22, 1, t.oscuro); r(c, x + 21, y, 1, 9, t.oscuro);
    }
  },
  duela(c, w, h, t) {
    for (let x = 0; x < w; x += 16) { r(c, x, 0, 1, h, t.claro); r(c, x + 15, 0, 1, h, t.oscuro); for (let y = 8 + suerte(x, 3) * 40; y < h; y += 46) { r(c, x + 5, y, 6, 1, t.oscuro); r(c, x + 7, y + 2, 3, 1, t.oscuro); } }
  },
  boveda(c, w, h, t) {
    for (let y = 0; y < h; y += 36) for (let x = 0; x < w; x += 44) {
      r(c, x, y, 44, 1, t.claro); r(c, x, y, 1, 36, t.claro); r(c, x, y + 35, 44, 1, t.oscuro); r(c, x + 43, y, 1, 36, t.oscuro);
      for (const [a, b] of [[4, 4], [37, 4], [4, 29], [37, 29]]) { r(c, x + a, y + b, 3, 3, t.oscuro); r(c, x + a, y + b, 2, 2, t.claro); }
      if (suerte(x, y) > .7) for (let i = 0; i < 4; i++) r(c, x + 14, y + 12 + i * 4, 16, 1, t.oscuro);
    }
  },
  picado(c, w, h, t) {
    for (let y = 0; y < h; y += 26) for (let x = 0; x < w; x += 26) { const s = (x + y) / 26 % 2 ? t.claro : t.oscuro; r(c, x + 12, y + 6, 2, 14, s); r(c, x + 6, y + 12, 14, 2, s); r(c, x + 9, y + 9, 2, 2, s); r(c, x + 15, y + 9, 2, 2, s); r(c, x + 9, y + 15, 2, 2, s); r(c, x + 15, y + 15, 2, 2, s); }
  },
};
/** Sombra por escalones, con una fila de puntos entre uno y otro. */
export function sombraAbajo(c: Pincel, w: number, y0: number, y1: number, fuerza = .8, pasos = 6) {
  const alto = (y1 - y0) / pasos;
  for (let i = 0; i < pasos; i++) {
    const y = Math.round(y0 + i * alto); r(c, 0, y, w, Math.round(y0 + (i + 1) * alto) - y, `rgba(18,10,26,${(i + 1) / pasos * fuerza})`);
    for (let x = i % 2; x < w; x += 2) r(c, x, y - 1, 1, 1, `rgba(18,10,26,${(i + 1) / pasos * fuerza * .6})`);
  }
}
const quietos = new Map<string, HTMLCanvasElement>();
/** La parte que no se mueve se pinta una vez por tamaño. */
export function guardada(clave: string, w: number, h: number, pinta: (c: Pincel) => void) {
  let l = quietos.get(clave);
  if (!l) { if (quietos.size > 24) quietos.clear(); l = document.createElement('canvas'); l.width = w; l.height = h; pinta(l.getContext('2d')!); quietos.set(clave, l); }
  return l;
}
/** `cx`: dónde cae el reflector. Regresa la altura del piso donde se para la gente. */
export function pintaTelon(c: Pincel, w: number, h: number, t: number, nombre: NombreTono, cx = w / 2, suelo = Math.round(h * .66)) {
  const tono: Tono = TONOS[nombre], radio = Math.min(w * .4, 74);
  c.imageSmoothingEnabled = false;
  c.drawImage(guardada(`${nombre}|${w}|${h}|${cx}|${suelo}`, w, h, q => {
    r(q, 0, 0, w, h, tono.pared); q.save(); q.beginPath(); q.rect(0, 0, w, suelo - 8); q.clip(); MOTIVO[tono.motivo](q, w, suelo, tono); q.restore();
    r(q, 0, suelo - 8, w, 8, tono.oscuro); r(q, 0, suelo - 8, w, 1, tono.claro); r(q, 0, suelo - 1, w, 1, '#120a1a');
    for (let y = suelo, k = 0, a = 5; y < h; y += a, a += 3, k++) { r(q, 0, y, w, a, k % 2 ? tono.piso2 : tono.piso); r(q, 0, y, w, 1, tono.oscuro); }
    // Todo se va a la sombra menos lo que alcanza el reflector.
    r(q, 0, 0, w, h, 'rgba(18,10,26,.42)');
    for (let y = 0; y < suelo + 14; y++) { const m = 9 + (radio - 9) * y / (suelo + 14); r(q, Math.round(cx - m), y, Math.round(m * 2), 1, tono.luz + '17'); r(q, Math.round(cx - m * .72), y, Math.round(m * 1.44), 1, tono.luz + '14'); }
    disco(q, cx, suelo + 14, radio, tono.luz + '22', .22); disco(q, cx, suelo + 14, radio * .74, tono.luz + '26', .22);
    sombraAbajo(q, w, suelo + 24, h, .92);
  }), 0, 0);
  for (let i = 0; i < 16; i++) { const v = .3 + suerte(i, 7) * .5, y = suelo - ((t * v * 9 + suerte(i, 2) * 200) % (suelo + 10)), m = (radio - 9) * y / suelo + 9, x = cx + (suerte(i, 5) * 2 - 1) * m * .9 + Math.sin(t * v + i) * 2; if (y > 0) r(c, Math.round(x), Math.round(y), 1, 1, tono.luz + (suerte(i, 9) > .5 ? 'aa' : '55')); }
  return suelo + 14;
}
/** El horno encendido. `fuerza` de 0 a 1: qué tan alto arde. Regresa dónde queda la charola. */
export function pintaHorno(c: Pincel, w: number, t: number, cx: number, base: number, fuerza: number) {
  const R = Math.round(Math.min(w * .34, base * .6, 74)), tope = base - Math.round(R * 1.35), lomo = tope + R;
  const arco = (g: number, f: string) => { for (let y = -(R + g); y <= base - lomo; y++) { const m = y < 0 ? Math.round(Math.sqrt(Math.max(0, (R + g) ** 2 - y * y))) : R + g; if (m) r(c, cx - m, lomo + y, m * 2, 1, f); } };
  arco(13, '#1d1026'); arco(11, '#e3a684'); arco(8, '#b9745a'); for (let i = 0; i < 9; i++) { const a = Math.PI * (i + .5) / 9; for (let g = 1; g < 11; g++) r(c, Math.round(cx - Math.cos(a) * (R + g)), Math.round(lomo - Math.sin(a) * (R + g)), 1, 1, '#7d3f33'); }
  arco(1, '#1d1026'); arco(0, '#3a0f12');
  const capas: [string, number, number][] = [['#8f1d16', 1, 0], ['#d63a1c', .8, 1.7], ['#ff7a2f', .58, 3.1], ['#ffc23a', .36, 4.6], ['#fff0b0', .16, 6]], H = R * (.85 + fuerza * .45);
  for (const [f, k, d] of capas) for (let x = -R + 1; x < R - 1; x += 2) {
    const o = (Math.sin(x * .16 + t * 3.1 + d) + Math.sin(x * .29 - t * 4.7 + d * 2) + Math.sin(x * .07 + t * 1.7)) / 6 + .5, centro = 1 - (x / R) ** 2 * .75, alto = Math.round(H * k * centro * (.6 + o * .7)), techo = lomo - Math.sqrt(Math.max(0, R * R - x * x)) + 2, y = Math.max(techo, base - alto); r(c, cx + x, Math.round(y), 2, base - Math.round(y), f);
  }
  for (let i = 0; i < 8 + fuerza * 10; i++) { const v = (t * (.35 + suerte(i, 3) * .4) + suerte(i, 8)) % 1, x = (suerte(i, 5) * 2 - 1) * R * .7 + Math.sin(t * 2 + i) * 3; r(c, Math.round(cx + x), Math.round(base - v * R * 1.5), 1, 1, v > .6 ? '#ff7a2f' : '#ffe08a'); }
  r(c, cx - R - 18, base, R * 2 + 36, 8, '#1d1026'); r(c, cx - R - 16, base + 1, R * 2 + 32, 5, '#e3a684'); r(c, cx - R - 16, base + 5, R * 2 + 32, 2, '#b9745a');
  r(c, cx - 32, base - 4, 64, 4, '#1d1026'); r(c, cx - 30, base - 3, 60, 2, '#7a6a88');
}
/** La tarima donde se para lo que estás viendo. */
export function tarima(c: Pincel, cx: number, y: number, radio: number, color: string) {
  disco(c, cx, y + 9, radio + 2, '#120a1a', .24); disco(c, cx, y + 6, radio, '#3b2450', .24); disco(c, cx, y + 3, radio, color, .24); disco(c, cx, y + 1, radio, '#54356f', .24); disco(c, cx, y + 1, radio * .82, '#6a4588', .24);
}
