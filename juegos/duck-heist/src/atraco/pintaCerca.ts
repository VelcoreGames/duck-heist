// Cómo se mueven las armas de cerca: dónde va la mano en cada cuadro y la estela que deja el golpe.
// Solo dibujo. A quién le pega y cuándo lo dice cerca.ts.
import type { WeaponDef } from '../game/data';
import { esVuelta, type Tajo } from './cerca';

type Ctx = CanvasRenderingContext2D;
const en = (x: number, a: number, b: number) => Math.max(0, Math.min(1, (x - a) / (b - a || 1))), mezcla = (a: number, b: number, k: number) => a + (b - a) * k, frena = (k: number) => 1 - (1 - k) ** 3, TAU = Math.PI * 2;
/** Cuánto gira la mano desde la mira (en menos, hacia arriba) y cuánto se adelanta. */
export interface Pose { giro: number; fuera: number }
/** Sin pegar: al hombro, de punta o al frente. */
const DESCANSA = { tajo: -.95, mazo: -1.05, pica: -.16, tritura: .02 };
/** Cuadros que tarda en volver a su lugar. */
const VUELVE = 11;

/** Hasta dónde va abierto el golpe: de un lado al otro, y el siguiente, de regreso. */
const lado = (j: Tajo) => j.n % 2 ? -1 : 1, abierto = (j: Tajo) => Math.min(j.arco, 2.7);
const filo = (j: Tajo, k: number) => esVuelta(j) ? lado(j) * (-1.2 + TAU * k) : lado(j) * abierto(j) * (k - .5);

/** `mano` es 0 la de siempre y 1 la otra: solo los cuchillos usan las dos. */
export function poseDe(w: WeaponDef, j: Tajo | null | undefined, f: number, mano = 0): Pose {
  const m = w.cerca!.modo, quieta: Pose = { giro: DESCANSA[m] + (w.id === 'butter_knives' ? (mano ? .55 : -.25) : 0), fuera: 0 };
  if (!j || j.arma !== w.id) return m === 'tritura' ? { giro: quieta.giro, fuera: 0 } : quieta;
  const t = j.t, pega = j.tarda + j.dura, regresa = frena(en(t, Math.max(pega + 3, j.total), Math.max(pega + 3, j.total) + VUELVE)), vuelve = (p: Pose): Pose => ({ giro: mezcla(p.giro, quieta.giro, regresa), fuera: mezcla(p.fuera, 0, regresa) });
  if (m === 'tritura') return t > j.total ? quieta : { giro: Math.sin(f * 2.3) * .05, fuera: 2 + Math.sin(f * 1.7) * 1.2 };
  if (m === 'pica') {
    if (w.id === 'butter_knives' && j.n % 2 !== mano) return quieta;
    const largo = w.id === 'butter_knives' ? 9 : 27, va = t < j.tarda ? -5 * en(t, 0, j.tarda) : mezcla(-5, largo, frena(en(t, j.tarda - 1, j.tarda + 2)));
    return vuelve({ giro: mezcla(quieta.giro, 0, en(t, 0, j.tarda)), fuera: t > pega ? mezcla(largo, 0, en(t, pega, j.total)) : va });
  }
  if (m === 'mazo') {
    if (t < j.tarda) return { giro: mezcla(quieta.giro, -2.35, frena(en(t, 0, j.tarda * .8))), fuera: -2 };
    return vuelve({ giro: mezcla(-2.35, .22, frena(en(t, j.tarda - 1, j.tarda + 2))), fuera: 3 });
  }
  const sale = filo(j, 0); if (t < j.tarda) return { giro: mezcla(quieta.giro, sale * 1.12, en(t, 0, j.tarda)), fuera: 0 };
  return vuelve({ giro: filo(j, frena(en(t, j.tarda - 1, pega))), fuera: 2 });
}

/** Cuánto más grandes se ven en la mano que las de disparo. */
export const TALLA = 1.34;
/** Al estirarse, el tenedor sigue agarrado: el mango llega hasta la mano. Se pinta ya girado, con la mano en el origen. */
export function pintaMango(c: Ctx, w: WeaponDef, fuera: number) {
  if (w.id !== 'giant_fork' || fuera < 3) return; const l = Math.round(fuera) + 6;
  c.fillStyle = '#2b1d2e'; c.fillRect(-l, -2, l, 4); c.fillStyle = '#a9acd2'; c.fillRect(-l, -1, l, 2); c.fillStyle = '#e3e4f6'; c.fillRect(-l, -1, l, 1); c.fillStyle = '#ffd45e'; c.fillRect(-l - 1, -2, 2, 4);
}

/** Orilla, cuerpo y fondo de la estela. */
const TINTE: Record<string, [string, string, string]> = {
  bread_sword: ['#fffaf0', '#ffe2a8', '#f2b765'], quack_katana: ['#ffffff', '#bfe6ff', '#5f93d9'], rolling_bat: ['#fff1d6', '#ffd59a', '#e8a463'],
  dough_hammer: ['#fff0a3', '#ffd59a', '#b8703e'], butter_knives: ['#ffffff', '#e3e4f6', '#a9acd2'], giant_fork: ['#ffffff', '#e3e4f6', '#8c86b4'], mixer_saw: ['#ffffff', '#ffb3bd', '#f2566d'],
};
const punto = (c: Ctx, x: number, y: number, l = 2) => c.fillRect(Math.round(x - l / 2), Math.round(y - l / 2), l, l);

/** La estela del golpe, con el centro del pollito en (x, y). `voltea` es -1 cuando apunta a la izquierda. */
export function pintaEstela(c: Ctx, w: WeaponDef, j: Tajo, x: number, y: number, voltea: number, f: number) {
  const m = w.cerca!.modo, [luz, cuerpo, fondo] = TINTE[w.id] ?? TINTE.quack_katana, t = j.t - j.tarda, apaga = 1 - en(t, j.dura, j.dura + 6); if (t < 0 || apaga <= 0) return;
  c.save();
  if (m === 'tajo') {
    const k = frena(en(t, -1, j.dura)), cola = frena(en(t, 1.5, j.dura + 5)), a0 = filo(j, cola), a1 = filo(j, k), pasos = Math.max(6, Math.ceil(Math.abs(a1 - a0) * j.alcance / 2)), R = j.alcance + 1;
    for (let i = 0; i <= pasos; i++) {
      const u = i / pasos, a = j.a + mezcla(a0, a1, u) * voltea, ancho = 13 * Math.sin(Math.PI * Math.min(1, u * .62 + .06)), C = Math.cos(a), S = Math.sin(a);
      for (let d = 0; d < ancho; d += 2) { c.globalAlpha = apaga * (.25 + .7 * u) * (d ? 1 - d / 17 : 1); c.fillStyle = d < 2 ? luz : d < 6 ? cuerpo : fondo; punto(c, x + C * (R - d), y + S * (R - d)); }
      c.globalAlpha = apaga * .35 * u; c.fillStyle = '#2b1d2e'; punto(c, x + C * (R + 2), y + S * (R + 2));
    }
    if (k < 1 || t < j.dura + 2) { const a = j.a + a1 * voltea; c.globalAlpha = apaga; c.fillStyle = '#ffffff'; punto(c, x + Math.cos(a) * R, y + Math.sin(a) * R, 4); }
  } else if (m === 'pica') {
    const tenedor = w.id === 'giant_fork', C = Math.cos(j.a), S = Math.sin(j.a), lejos = mezcla(16, j.alcance, frena(en(t, -1, 2))), desde = mezcla(10, j.alcance - 6, en(t, 1, j.dura + 5)), chueco = tenedor ? 0 : (j.n % 2 ? 3 : -3);
    for (const l of tenedor ? [-5, 0, 5] : [-2, 1]) for (let d = desde; d < lejos; d += 2) { const u = (d - desde) / (lejos - desde || 1), L = l + chueco; c.globalAlpha = apaga * (.15 + .75 * u) * (l ? .7 : 1); c.fillStyle = u > .8 ? luz : cuerpo; punto(c, x + C * d - S * L, y + S * d + C * L, tenedor && !l || u > .9 ? 2 : 1.5); }
  } else if (m === 'mazo') {
    const gx = x + Math.cos(j.a) * 26, gy = y + Math.sin(j.a) * 26 + 4, k = frena(en(t, 0, j.dura + 6)), R = mezcla(8, 30, k);
    // La onda que corre por el piso, pareja; adentro, la loseta estrellada.
    c.globalAlpha = apaga * .7; c.fillStyle = '#2b1d2e'; for (let i = 0; i < 7; i++) { const a = i * .9 + j.a, l = 7 + (i * 7) % 9; for (let d = 2; d < l; d += 2) punto(c, gx + Math.cos(a + d * .05) * d, gy + Math.sin(a + d * .05) * d * .55); }
    for (const [r, color, alfa] of [[R + 2, '#2b1d2e', .5], [R - 2, cuerpo, .75], [R, luz, 1]] as const) for (let i = 0, k2 = Math.ceil(r * 3); i < k2; i++) { const a = i / k2 * TAU; c.globalAlpha = apaga * alfa; c.fillStyle = color; punto(c, gx + Math.cos(a) * r, gy + Math.sin(a) * r * .55); }
  } else {
    const gx = x + Math.cos(j.a) * (j.alcance - 7), gy = y + Math.sin(j.a) * (j.alcance - 7);
    for (let i = 0; i < 16; i++) { const a = i * .55 + f * .9, r = 4 + (i % 4) * 2.4; c.globalAlpha = .35 + (i % 3) * .2; c.fillStyle = i % 3 ? cuerpo : luz; punto(c, gx + Math.cos(a) * r, gy + Math.sin(a) * r); }
  }
  c.restore();
}
