// El Cochinito: una alcancía de barro pintada a mano, del tamaño de una camioneta. Con cada fase se cuartea más, y al final se rompe en pedazos.
import { R, type Fin, type Pieza, type Rampa } from '../taller';
import type { Ficha } from '../estilos';
import type { Plano, Trazo } from '../rig';
import { NEGRO, ORO } from './cabezas';

const BR = { m: 'brillo' } as const, ME = { m: 'metal' } as const, FRIO = '#3a0f3c';
const BARRO = R('#f08aa8', FRIO, '#fff0f4'), HOCICO = R('#ffb3c4', FRIO, '#fffafa'), ATRAS = R('#c4587e', FRIO, '#ffc8d6'), ADENTRO = R('#8a3350', '#1a0620'), AZUL = R('#3a6fd8', '#1a1040'), VERDE = R('#3fa56a', '#10203a'), AMAR = R('#ffcf4a', '#7a2a30'), BLANCO = R('#fff4ea', '#5a2a50'), FIELTRO = R('#33406e', '#120a2c'), RAJA = '#4a1030';
type P2 = [number, number];
/** Una flor de las que pintan en Tonalá: ocho pétalos y su centro. */
const flor = (p: Pieza, x: number, y: number, r: number, c: Rampa) => { for (let i = 0; i < 8; i++) { const a = i * .7854 + .2; p.e(x + Math.cos(a) * r, y + Math.sin(a) * r * .94, r * .46, r * .4, c, { ...BR, rot: a, sobre: true }); } p.e(x, y, r * .5, r * .48, AMAR, { ...BR, sobre: true }); };
const hoja = (p: Pieza, x: number, y: number, a: number, l: number) => p.e(x, y, l, l * .36, VERDE, { ...BR, rot: a, sobre: true });
const moneda = (p: Pieza, x: number, y: number, r: number, chata = 1) => { p.e(x, y, r, r * chata, ORO, ME).e(x, y, r * .68, r * .68 * chata, R('#e09a2e'), { ...ME, luz: .1 }); };
/** Una rajada: negra, con su orilla clara para que se vea hundida. */
function rajada(p: Pieza, l: P2[], g = 2.2) { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [x, y] = l[i]; p.l(a + 1.4, b + 1.4, x + 1.4, y + 1.4, '#ffc9d6', 1.2); p.l(a, b, x, y, RAJA, g); } return p; }
/** Dónde va la rajada de arriba abajo, y la que cruza la panza: por ahí se parte. */
const quiebra = (l: number[], u: number) => { const i = Math.floor(u), k = u - i; return l[i & 7] * (1 - k) + l[i + 1 & 7] * k; }, parte = (y: number) => 4 + quiebra([6, -5, 7, -6, 5, -4, 7, -5], (y + 140) / 12), cruza = (x: number) => -56 + quiebra([5, -6, 7, -5, 6, -7, 4, -5], (x + 70) / 11);

export function alcancia(_f: Ficha): Plano {
  const O: Fin = { canto: '#ffd6e4', fuerza: .5, tinta: '#1c0a20' }, E = { fin: O } as const, ENTERO = (q: { gesto?: string }) => q.gesto !== 'roto';
  const pata = (x: number, lejos: boolean) => (p: Pieza) => { const C = lejos ? ATRAS : BARRO; p.c(x, -36, 15, x, -12, 12, C, BR).p([[x - 13, -13], [x + 12, -13], [x + 13, 0], [x - 14, 0]], R('#5a2f4a', '#140820'), { ...BR, bisel: 3 }); p.l(x - 1, -12, x - 1, 0, '#1c0a20', 1.6); };
  const panza = (p: Pieza) => {
    p.e(6, -70, 58, 51, BARRO, BR); p.e(2, -46, 42, 24, HOCICO, { ...BR, sobre: true, luz: -.28 });
    // Lo pintado: una faja de florecitas y dos flores grandes, como las de feria.
    p.e(6, -70, 58, 51, AZUL, { ...BR, sobre: true, si: (x, y) => Math.abs(y + 31 + (x - 6) ** 2 * .006) < 3.4 }); for (let i = 0; i < 9; i++) { const x = -36 + i * 10.6; p.e(x, -31 - (x - 6) ** 2 * .006, 2, 2, AMAR, { sobre: true }); }
    hoja(p, 12, -60, .5, 9); hoja(p, 46, -66, 2.5, 9); hoja(p, 30, -48, 1.3, 8); flor(p, 29, -72, 11.5, BLANCO); flor(p, 50, -88, 6.4, AZUL); flor(p, -4, -52, 6.4, AZUL); hoja(p, 47, -48, .9, 6); flor(p, 42, -42, 4.6, BLANCO);
    // La ranura, arriba del lomo.
    p.e(24, -113, 17, 5.4, ATRAS, { ...BR, rot: .2 }).e(24, -114.6, 15.4, 3.2, NEGRO, { rot: .2, m: 'mate' });
  };
  const cacho = (cual: number) => (p: Pieza) => { panza(p); p.borra((x, y) => (x < parte(y) ? 0 : y < cruza(x) ? 1 : 2) !== cual); };
  const oreja = (x: number, y: number, s: number, rota = false) => (p: Pieza) => { const l: P2[] = rota ? [[x - 11, y + 6], [x - 9 - s * 2, y - 7], [x - 3, y - 3], [x + 2, y - 9], [x + 11, y + 6]] : [[x - 12, y + 7], [x - 10 - s * 5, y - 13], [x - s * 9, y - 24], [x + 7, y - 13], [x + 12, y + 7]]; p.p(l, BARRO, { ...BR, bisel: 3.4 }); if (!rota) p.p([[x - 6, y + 2], [x - 5 - s * 4, y - 9], [x - s * 7, y - 16], [x + 3, y - 8], [x + 6, y + 2]], ADENTRO, { bisel: 2 }); };
  const cara = (p: Pieza) => {
    p.e(-28, -92, 35, 32, BARRO, BR).e(-40, -76, 22, 13, HOCICO, { ...BR, sobre: true, luz: -.2 });
    // El ceño: dos cejas gruesas que se juntan, y los ojos chiquitos de quien cuida su dinero.
    for (const [x, s] of [[-45, 1], [-19, -1]] as const) { p.e(x, -99, 6.8, 7.4, BLANCO, BR).e(x - 1.6, -97.4, 3.5, 4.2, NEGRO, BR); p.raya(Math.round(x - 3), -100, '#ffffff'); p.p([[x - 9, -103 - s * 4.5], [x + 9, -103 + s * 4.5], [x + 9, -108 + s * 4.5], [x - 9, -109 - s * 4.5]], R('#6a2444', '#140820'), { bisel: 1.6 }); }
    p.e(-5, -86, 6.4, 4.4, R('#ff6f94', FRIO), { ...BR, sobre: true });
    p.p([[-48, -68], [-30, -64], [-18, -70], [-22, -61], [-34, -57], [-46, -61]], ADENTRO, { bisel: 1.4 }); p.q(-38, -65, 5, 5, ORO, ME).q(-29, -66, 4.4, 4.4, BLANCO, BR);
    p.e(-50, -83, 17, 14, HOCICO, BR).e(-51, -83, 13.4, 10.6, HOCICO, { ...BR, luz: -.16 }); for (const d of [-6, 5]) p.e(-51 + d, -83, 2.9, 5, ADENTRO, { m: 'mate' });
  };
  const sombrero = (p: Pieza) => { p.p([[-44, -150], [-15, -154], [-13, -128], [-40, -125]], FIELTRO, { ...BR, bisel: 3 }).p([[-42, -136], [-14, -139], [-13, -130], [-40, -127]], R('#d83a5a', '#2a0820'), { bisel: 1.4 }); p.e(-27, -126, 23, 5.4, FIELTRO, { ...BR, rot: -.08 }); moneda(p, -20, -133.6, 4.4); };
  const tr: Trazo[] = [
    { de: 'atras', ej: [60, -76], haz: p => { let X = 58, Y = -74; for (let i = 0; i < 26; i++) { const a = -.5 + i * .42, r = 9 - i * .16, x = 69 + Math.cos(a + 2.7) * r, y = -80 + Math.sin(a + 2.7) * r * .9 - i * .3; p.c(X, Y, 3.6 - i * .05, x, y, 3.5 - i * .05, ATRAS, BR); X = x; Y = y; } }, si: ENTERO, cae: true, ...E },
    { de: 'pieB', ej: [20, -34], haz: p => { pata(40, true)(p); }, si: ENTERO, caja: [70, -60, 6], ...E }, { de: 'pieA', ej: [-20, -34], haz: p => { pata(-8, true)(p); }, si: ENTERO, caja: [70, -60, 6], ...E },
    // La moneda que no le cupo: se asoma por la ranura.
    { de: 'torso', ej: [22, -112], haz: p => { p.e(25, -127, 13.4, 13.4, ORO, ME).e(25, -127, 10.6, 10.6, R('#e0962a'), { ...ME, luz: .2 }); p.l(25, -136, 25, -118, '#fff0a8', 1.6); for (const [x, y] of [[21, -131], [21, -129], [22, -128], [24, -127], [27, -126], [28, -125], [28, -123], [26, -121], [23, -121], [28, -132], [26, -133], [23, -133]]) p.e(x, y, 1.5, 1.4, ORO); }, si: ENTERO, cae: true, gira: (t: number) => Math.sin(t * 2.4) * .08, ...E },
    { de: 'torso', ej: [6, -40], haz: panza, hasta: 2, ...E },
    ...[0, 1, 2].map((n): Trazo => ({ de: 'torso', ej: [6, -40], haz: cacho(n), desde: 2, cae: true, si: ENTERO, ...E })),
    { de: 'torso', ej: [6, -40], desde: 1, hasta: 2, haz: p => { rajada(p, [[18, -106], [11, -98], [17, -89], [8, -80], [12, -71]]); rajada(p, [[17, -89], [27, -86], [31, -91]], 1.8); rajada(p, [[56, -66], [46, -62], [42, -54], [34, -53]]); rajada(p, [[46, -62], [44, -70]], 1.6); }, fin: { sinOrilla: true } },
    // En la última fase se le ve el dinero por un agujero.
    { de: 'torso', ej: [6, -40], desde: 2, si: ENTERO, haz: p => { p.p([[18, -94], [30, -98], [41, -90], [47, -76], [40, -62], [27, -58], [17, -66], [13, -80]], R('#3a0f2c', '#0c0412'), { bisel: 3, curva: -.6 }); for (const [x, y] of [[23, -68], [33, -66], [28, -74], [38, -74], [21, -78], [33, -81], [27, -86]]) moneda(p, x, y, 5.6, .8); }, fin: { tinta: '#1c0a20' } },
    { de: 'pieB', ej: [20, -34], haz: pata(28, false), si: ENTERO, caja: [70, -60, 6], ...E }, { de: 'pieA', ej: [-20, -34], haz: pata(-24, false), si: ENTERO, caja: [70, -60, 6], ...E },
    { de: 'cabeza', ej: [-20, -74], haz: oreja(-4, -116, -1), si: ENTERO, cae: true, ...E }, { de: 'cabeza', ej: [-20, -74], haz: oreja(-52, -114, 1), hasta: 2, cae: true, si: ENTERO, ...E }, { de: 'cabeza', ej: [-20, -74], haz: oreja(-52, -114, 1, true), desde: 2, si: ENTERO, ...E },
    { de: 'cabeza', ej: [-20, -74], haz: cara, si: ENTERO, cae: true, ...E },
    { de: 'cabeza', ej: [-20, -74], desde: 1, si: ENTERO, haz: p => { rajada(p, [[-34, -122], [-31, -114], [-36, -108]]); rajada(p, [[-31, -114], [-24, -110]], 1.6); rajada(p, [[-6, -100], [-11, -94], [-5, -88]], 1.8); }, fin: { sinOrilla: true } },
    { de: 'cabeza', ej: [-20, -74], desde: 2, si: ENTERO, haz: p => { rajada(p, [[-36, -108], [-30, -92], [-35, -84]], 2.4); rajada(p, [[-30, -92], [-22, -88]], 1.8); }, fin: { sinOrilla: true } },
    { de: 'cabeza', ej: [-28, -124], hasta: 1, cae: true, haz: sombrero, ...E },
    // Lo que queda cuando se rompe: un montón de monedas.
    { de: 'raiz', ej: [0, 0], si: q => q.gesto === 'roto', haz: p => { for (let i = 0; i < 46; i++) { const u = (i * .618) % 1 * 2 - 1, alto = 1 - i / 46; moneda(p, u * (54 - (1 - alto) * 30), -4 - (1 - alto) * 30 * (1 - Math.abs(u) * .6), 7.4, .72); } for (const [x, y] of [[-46, -8], [38, -6], [-14, -2], [52, -2]]) p.p([[x - 7, y + 2], [x - 2, y - 8], [x + 8, y - 3], [x + 5, y + 4]], BARRO, { ...BR, bisel: 2 }); }, ...E },
  ];
  return { trazos: tr, mano: [-50, -83], sombra: 62, ejes: { torso: [6, -34], cabeza: [-20, -74], atras: [56, -74], pieA: [-20, -34], pieB: [20, -34] }, luces: [{ de: 'torso', x: 29, y: -77, r: 30, color: '#ffc23a', a: .5, late: .4, desde: 2, si: ENTERO }, { de: 'torso', x: 22, y: -114, r: 34, color: '#ffd45e', a: .6, pecho: true }, { de: 'cabeza', x: -46, y: -98, r: 11, color: '#ff3050', a: .4, desde: 1, si: ENTERO }, { de: 'cabeza', x: -20, y: -98, r: 11, color: '#ff3050', a: .4, desde: 1, si: ENTERO }] };
}
