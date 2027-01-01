// Rudos del ring: máscara, capa y cinturón. La máscara solo se les cae cuando pierden.
import { mezcla, R, type Fin, type Pieza, type Rampa } from '../taller';
import type { Ficha } from '../estilos';
import type { Plano, Trazo } from '../rig';
import { arma } from './armas';
import { BLANCO, cabeza, esAve, esFierro, estrella, NEGRO, ORO, pielDe, sombrero } from './cabezas';

const ME = { m: 'metal' } as const, BR = { m: 'brillo' } as const;
/** Malla, filo y botas: cada quien los suyos. */
const COLOR: [string, string][] = [['#2f6fe0', '#f6f0ff'], ['#e8324e', '#ffc93c'], ['#1fa584', '#ffc93c'], ['#7a3ad0', '#ff8ac0'], ['#2b2448', '#ff5a5a'], ['#ff8a2e', '#2f2b60'], ['#c42f8a', '#7df0e0'], ['#2a9ac0', '#ffe08a']];

export function lucha(f: Ficha): Plano {
  const n = f.nivel === 'mini' ? 0 : f.nivel === 'sub' ? 1 : 2, [ma, fi] = COLOR[(f.orden * 3 + n) % COLOR.length], M = R(ma), F = R(fi), MO = R(mezcla(ma, '#1d1438', .35)), BO = f.dado % 2 ? F : R('#ffcf33', '#4a1030'), PL = esFierro(f.cabeza) && f.cabeza !== 'moneda' ? R('#f0cfae', '#4a1a3a') : f.cabeza === 'moneda' ? R('#ffd76a', '#5a1a30') : pielDe(f.cabeza), pan = (f.orden + n) % 3 === 1, O: Fin = { canto: '#ffd9a0' }, an = [35, 41, 48][n], ce = [2.7, 2.35, 2.2][n], cy = [-114, -120, -126][n] - (esAve(f.cabeza) ? 0 : 2), br = [12.5, 15, 17.5][n], pu = [12.5, 13.5, 15.5][n], HX = an + 15, my = -46, mx = -HX - 2, E = { fin: O } as const;
  const P = (p: Pieza, l: number[][], r: Rampa, o: object = {}) => p.p(l as [number, number][], r, { ...BR, bisel: 2.4, ...o });
  const capa = (p: Pieza) => { const a = an * 1.6, C = f.dado % 2 ? MO : M; P(p, [[-an * .86, -110], [an * .86, -110], [a, -22], [a * .7, -5], [a * .36, -14], [0, -3], [-a * .36, -14], [-a * .74, -4], [-a, -22]], C, { m: 'tela', curva: 1.1, bisel: 3 }); for (let i = 0; i < 21; i++) { const u = i / 20; p.e(-a + u * a * 2, -17 + Math.abs(Math.sin(u * 9.4)) * 11, 4.6, 4.6, n ? BLANCO : F); } if (n) for (const [x, y] of [[-.72, -56], [-.84, -34], [.72, -58], [.84, -36], [-.62, -78], [.64, -80]]) estrella(p, x * a, y, 5, ORO); };
  const pierna = (s: number) => (p: Pieza) => { const x = s * [13, 15.5, 19][n]; p.c(s * 13, -42, [11, 13, 15][n], x, -22, [9, 10, 11.4][n], M).q(x - 10, -25, 21, 20, BO, BR); P(p, [[x - 20, 0], [x - 10, -12], [x + 10, -12], [x + 12, 0]], BO, { bisel: 3 }); for (let i = 0; i < 3; i++) p.l(x - 7, -22 + i * 5, x - 1, -20 + i * 5, '#ffffff', 1.2); p.q(x - 11, -27, 23, 4, F, BR); };
  const brazo = (s: number) => (p: Pieza) => { p.c(s * (an - 2), -96, br, s * (HX - 1), -76, br * .9, PL, BR).c(s * (HX - 1), -76, br * .84, s * HX, -58, br * .7, PL, BR).q(s * HX - br * .8, -66, br * 1.6, 9, M, BR).e(s * HX + s, my, pu, pu * .92, PL, BR); for (const d of [-.42, 0, .42]) p.l(s * HX + s + d * pu, my - 1, s * HX + s + d * pu - .6, my + pu * .66, PL[1], 1.2); estrella(p, s * HX, -61.5, 3.8, ORO); };
  const torso = (p: Pieza) => {
    if (pan) { p.c(0, -50, an * .74, 0, -78, an * .8, PL, BR).e(-an * .34, -92, an * .46, an * .34, PL, BR).e(an * .34, -92, an * .46, an * .34, PL, BR).e(0, -60, an * .84, an * .6, PL, BR).e(0, -56, 2, 1.8, NEGRO); } else { p.c(0, -46, an * .5, 0, -82, an * .76, PL, BR).e(-an * .4, -94, an * .5, an * .37, PL, BR).e(an * .4, -94, an * .5, an * .37, PL, BR); for (const y of [-74, -65]) for (const s of [1, -1]) p.e(s * an * .18, y, an * .17, 4.8, PL, BR); }
    for (const s of [1, -1]) p.e(s * an * .96, -101, an * .36, an * .34, PL, BR); if (f.dado % 4 === 2 || pan) for (const s of [1, -1]) P(p, [[s * an * .58, -110], [s * an * .36, -110], [s * an * .2, -52], [s * an * .46, -52]], M, { bisel: 1.6 }); if (f.dado % 4 === 3) P(p, [[an * .5, -110], [an * .8, -106], [-an * .3, -50], [-an * .6, -52]], M, { bisel: 1.6 });
    P(p, [[-an * .6, -50], [an * .6, -50], [an * .46, -32], [0, -24], [-an * .46, -32]], M, { bisel: 3 }); p.q(-an * .74, -57, an * 1.48, n > 1 ? 15 : 11, NEGRO, { ...BR, bisel: 2 }); const u = [.62, .76, 1][n]; for (const s of [1, -1]) p.e(s * an * .56, -51, 6.4 * u, 6.4 * u, ORO, ME).e(s * an * .56, -51, 3.4 * u, 3.4 * u, R(fi), BR);
    P(p, [[-19, -62], [-10, -68], [0, -65], [10, -68], [19, -62], [20, -46], [10, -37], [0, -34], [-10, -37], [-20, -46]].map(([a, b]) => [a * u, -51 + (b + 51) * u]), ORO, { ...ME, bisel: 4 * u, curva: .7 }); p.e(0, -50, 12 * u, 8.6 * u, R('#e8902c'), BR); for (const d of [-6, 0, 6]) P(p, [[d - 2, -46], [d + 2, -55], [d + 4, -54], [d + 1, -45]].map(([a, b]) => [a * u, -51 + (b + 51) * u]), R('#fff0b0', '#e8902c'), { bisel: .8 });
  };
  const tr: Trazo[] = [{ de: 'atras', ej: [0, -106], haz: capa, hasta: 1, cae: true, ...E }, { de: 'brazoB', ej: [an - 2, -98], haz: brazo(1), ...E }, { de: 'pieB', ej: [14, -42], haz: pierna(1), ...E, caja: [54, -62, 6] }, { de: 'pieA', ej: [-14, -42], haz: pierna(-1), ...E, caja: [54, -62, 6] }, { de: 'torso', ej: [0, -42], haz: torso, ...E }];
  if (n > 1) tr.push({ de: 'torso', ej: [0, -106], hasta: 1, cae: true, haz: p => { for (let i = 0; i < 12; i++) { const a = -.2 + i / 11 * 3.54; p.e(Math.cos(a) * an * .86, -110 + Math.sin(a) * 10, 8, 7.6, BLANCO); } }, ...E });
  tr.push({ de: 'cabeza', ej: [0, cy + 18], haz: p => cabeza(p, 0, cy, ce, f.cabeza), si: q => q.gesto === 'muere', ...E }, { de: 'cabeza', ej: [0, cy + 18], haz: p => cabeza(p, 0, cy, ce, f.cabeza, 'mascara', { tela: f.dado % 4 === 1 ? MO : M, filo: F, marca: f.dado % 3 }), si: q => q.gesto !== 'muere', cae: true, ...E });
  if (f.sombrero !== 'nada') tr.push({ de: 'cabeza', ej: [0, cy], haz: p => sombrero(p, 0, cy, ce, f.sombrero, f.cabeza, M), hasta: [1, 1, 2][n], cae: true, ...E });
  if (f.arma !== 'nada') tr.push({ de: 'arma', ej: [mx, my], haz: p => arma(p, mx, my, [1.3, 1.25, 1.25][n], f.arma, M), ...E, caja: [160, -210, 60] });
  tr.push({ de: 'brazoA', ej: [-(an - 2), -98], haz: brazo(-1), ...E });
  return { trazos: tr, mano: [mx, my], sombra: an * 1.3, ejes: { torso: [0, -42], brazoA: [-(an - 2), -98], brazoB: [an - 2, -98], cabeza: [0, cy + 18] }, luces: [] };
}
