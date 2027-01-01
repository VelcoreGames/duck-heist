// Pesos pesados: espalda ancha, cabeza hundida y puños. Trajeados, uniformados, con abrigo de piel o de mandil.
import { mezcla, R, type Fin, type Pieza } from '../taller';
import type { Ficha } from '../estilos';
import type { Plano, Trazo } from '../rig';
import { arma } from './armas';
import { BLANCO, cabeza, esAve, estrella, materialDe, NEGRO, ORO, pielDe, sombrero } from './cabezas';

const ME = { m: 'metal' } as const, BR = { m: 'brillo' } as const;
/** El color del traje, bajado de tono para que luzca la cabeza. */
export const tela = (c: string, k = .3) => R(mezcla(c, '#241c40', k));
type Ropa = 'traje' | 'abrigo' | 'uniforme' | 'mandil';
const ROPA: Record<string, Ropa> = { finance: 'traje', wealth: 'abrigo', vault: 'abrigo', tech: 'traje', war: 'uniforme', command: 'uniforme', riot: 'uniforme', bakery: 'mandil' };

export function pesados(f: Ficha): Plano {
  const chico = f.nivel === 'mini', medio = f.nivel === 'sub', n = chico ? 0 : medio ? 1 : 2, ropa = ROPA[f.familia] ?? 'uniforme', O: Fin = { canto: '#8fb4ff' }, A = ropa === 'mandil' ? R('#ece4f0') : tela(f.a, .22), AO = ropa === 'mandil' ? R('#b9acc8') : tela(f.a, .5), B = R(f.b), D = ropa === 'mandil' ? tela(f.a, .1) : B, P = pielDe(f.cabeza), pm = materialDe(f.cabeza), CAM = R('#f0e9f6'), CINTO = R('#2c2444');
  const an = [38, 44, 50][n], ce = [2.75, 2.35, 2][n], cy = [-116, -120, -122][n] - (esAve(f.cabeza) ? 0 : 2), br = [14, 16.5, 19][n], pu = [13, 14, 15.5][n], fin = [1, 1, 2][n], HX = an + 9, SY = [-86, -90, -92][n], HY = -48, mx = -(HX + 2), my = HY + 2;
  const puno = (p: Pieza, x: number, y: number) => { p.e(x, y, pu, pu * .93, P, pm); for (const d of [-.42, 0, .42]) p.l(x + d * pu - 1, y + pu * .1, x + d * pu - 1.6, y + pu * .68, P[1], 1.2); if (ropa === 'abrigo' || ropa === 'traje' && n > 1) p.q(x - pu * .55, y + pu * .12, 7, 4.4, ORO, ME).e(x - pu * .32, y + pu * .28, 2.4, 2.4, R(n > 1 ? '#ff4f6d' : f.b), BR); };
  const brazo = (s: number, saco: boolean) => (p: Pieza) => {
    if (saco) { p.c(s * (an - 7), SY + 2, br, s * HX, -64, br * .76, A); if (ropa === 'uniforme') { p.e(s * (an - 3), SY - 9, br * .95, 6, ORO, ME); for (let i = 0; i < 5; i++) p.q(s * (an - 3) - br * .8 + i * br * .36, SY - 5, 2.4, 6, ORO, ME); } p.q(s * HX - br * .72, -66, br * 1.45, 7, ropa === 'uniforme' ? D : CAM); }
    else { p.c(s * (an - 7), SY + 2, br * .98, s * (HX - 2), -74, br * .9, CAM).q(s * HX - br * .9 - 1, -76, br * 1.8, 6, CAM).c(s * HX, -68, br * .78, s * HX, -58, br * .68, P, pm); } puno(p, s * HX, HY);
  };
  const torso = (p: Pieza) => {
    p.c(0, -44, an * .56, 0, -74, an * .84, A).e(0, -86, an, an * .46, A);
    if (ropa === 'traje' || ropa === 'abrigo') { p.p([[-an * .36, -106], [an * .36, -106], [4, -44], [-4, -44]], CAM).p([[-5, -98], [5, -98], [7.4, -64], [0, -54], [-7.4, -64]], D, BR).p([[-an * .52, -106], [-an * .3, -106], [-2, -42], [-an * .62, -72]], AO).p([[an * .52, -106], [an * .3, -106], [2, -42], [an * .62, -72]], AO); for (const y of [-40, -27]) for (const s of [-1, 1]) p.e(s * 9, y, 2.8, 2.8, ORO, ME); if (n > 1 || ropa === 'abrigo') { for (let i = 0; i <= 26; i++) p.e(-an * .62 + i * an * .0477, -80 + Math.sin(i / 26 * 3.14) * 22, 2.1, 2.1, ORO, ME); p.e(0, -53, 8, 6.4, ORO, ME); p.l(-3, -51, 3, -56, ORO[1]); } }
    if (ropa === 'uniforme') { p.p([[-an * .28, -106], [an * .28, -106], [an * .2, -96], [-an * .2, -96]], AO).p([[-7, -102], [7, -102], [0, -92]], D, BR); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.e(s * an * .2, -88 + i * 11, 2.5, 2.5, ORO, ME); p.q(-an * .74, -46, an * 1.48, 8, CINTO, BR).q(-8, -48, 15, 12, ORO, ME).q(-4, -45, 7, 6, CINTO); if (n) { p.c(-an * .62, -100, 2.4, an * .5, -50, 2.4, D); for (let i = 0; i < 2 + n; i++) p.q(an * .3 + i * 7, -84, 5, 4, R(['#ff5a72', '#58cfff', '#ffd45e', '#7de0a0'][i]), BR).e(an * .3 + i * 7 + 2.5, -76, 3, 3, ORO, ME); } else p.e(an * .48, -80, 5, 5.4, ORO, ME); }
    if (ropa === 'mandil') { p.p([[-an * .3, -106], [an * .3, -106], [0, -90]], D, BR); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.e(s * an * .18, -88 + i * 10, 2.4, 2.4, NEGRO); p.p([[-an * .5, -62], [an * .5, -62], [an * .6, -14], [-an * .6, -14]], D, { bisel: 3 }).q(-an * .74, -64, an * 1.48, 6, D).q(-9, -50, 18, 12, D).e(an * .2, -28, 5, 3.6, BLANCO).e(-an * .24, -38, 3.4, 4.4, R('#ffb04a')); }
  };
  const camisa = (p: Pieza) => { p.c(0, -44, an * .54, 0, -74, an * .8, CAM).e(0, -86, an * .97, an * .44, CAM); for (const s of [-1, 1]) p.p([[s * an * .5, -104], [s * an * .32, -104], [s * an * .26, -42], [s * an * .42, -42]], D, { bisel: 1.6 }); p.p([[-6, -100], [6, -100], [9, -72], [-3, -60], [-8, -72]], B, BR); for (const y of [-52, -64, -78]) p.e(4, y, 1.5, 1.5, CINTO); p.q(-an * .7, -46, an * 1.4, 7, CINTO, BR).q(-7, -47, 13, 10, ORO, ME); for (const [x, y] of [[-an * .5, -60], [an * .44, -70], [an * .3, -54]]) p.l(x, y, x + 5, y + 4, CAM[1]).l(x + 2, y - 1, x + 6, y + 3, CAM[1]); };
  const pierna = (s: number) => (p: Pieza) => p.c(s * 16, -32, [12, 13, 14][n], s * 19, -13, 10, ropa === 'mandil' ? R('#4a4460') : AO).p([[s * 19 - 15, -15], [s * 19 + 13, -15], [s * 19 + 15, 0], [s * 19 - 20, 0]], R('#2a2140'), { ...BR, bisel: 4 }).q(s * 19 - 13, -16, 25, 4, ropa === 'traje' || ropa === 'abrigo' ? BLANCO : D);
  const saco = n ? fin : 9, tr: Trazo[] = [];
  if (n > 1 || ropa === 'abrigo') tr.push({ de: 'atras', ej: [0, -104], hasta: saco, cae: true, haz: p => p.p([[-an * .8, -106], [an * .8, -106], [an * 1.24, -20], [an, -4], [an * .6, -13], [an * .16, -2], [-an * .28, -13], [-an * .72, -2], [-an * 1.2, -18]], ropa === 'mandil' ? D : tela(f.a, .42), { curva: .8, bisel: 3 }), fin: O });
  tr.push({ de: 'brazoB', ej: [an - 8, SY], hasta: saco, haz: brazo(1, true), fin: O }, { de: 'brazoB', ej: [an - 8, SY], desde: saco, haz: brazo(1, false), fin: O });
  tr.push({ de: 'pieB', ej: [17, -34], haz: pierna(1), fin: O, caja: [50, -50, 6] }, { de: 'pieA', ej: [-17, -34], haz: pierna(-1), fin: O, caja: [50, -50, 6] });
  tr.push({ de: 'torso', ej: [0, -36], hasta: saco, cae: true, haz: torso, fin: O }, { de: 'torso', ej: [0, -36], desde: saco, haz: camisa, fin: O });
  if (ropa === 'abrigo') tr.push({ de: 'torso', ej: [0, -96], hasta: saco, cae: true, haz: p => { for (let i = 0; i < 11; i++) { const a = -.15 + i / 10 * 3.44; p.e(Math.cos(a) * an * .8, -100 + Math.sin(a) * 12, 8.6, 8, R('#f4eefb')); } for (let i = 0; i < 12; i++) p.raya(Math.round(-an * .8 + i * an * .14), -98 + i * 7 % 11, '#3b3354', true); }, fin: O });
  tr.push({ de: 'cabeza', ej: [0, cy + 16], haz: p => cabeza(p, 0, cy, ce, f.cabeza), fin: O });
  if (f.sombrero !== 'nada') tr.push({ de: 'cabeza', ej: [0, cy + 16], hasta: f.sombrero === 'monoculo' ? 9 : 1, cae: true, haz: p => sombrero(p, 0, cy, ce, f.sombrero, f.cabeza, tela(f.a, .12)), fin: O });
  if (f.arma !== 'nada') tr.push({ de: 'arma', ej: [mx, my], haz: p => arma(p, mx, my, [1.35, 1.25, 1.15][n], f.arma, R(f.b)), fin: O, caja: [150, -210, 60] });
  tr.push({ de: 'brazoA', ej: [-(an - 8), SY], hasta: saco, haz: brazo(-1, true), fin: O }, { de: 'brazoA', ej: [-(an - 8), SY], desde: saco, haz: brazo(-1, false), fin: O });
  if (n > 1 && f.dado % 2) tr.splice(tr.findIndex(t => t.de === 'cabeza'), 0, { de: 'torso', ej: [0, -96], hasta: saco, haz: p => estrella(p, an * .5, -62, 7, ORO), fin: O });
  return { trazos: tr, mano: [mx, my], sombra: an * 1.15, ejes: { brazoA: [-(an - 8), SY], brazoB: [an - 8, SY], cabeza: [0, cy + 16] }, luces: [{ de: 'cabeza', x: -5 * ce, y: cy - 2 * ce, r: 9, color: '#ff3050', a: .3, desde: n ? 1 : 1 }, { de: 'cabeza', x: 4 * ce, y: cy - 2 * ce, r: 9, color: '#ff3050', a: .3, desde: 1 }] };
}
