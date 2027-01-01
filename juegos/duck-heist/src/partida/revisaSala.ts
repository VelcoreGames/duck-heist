// Revisión de los escenarios: que todo lo que lastima se distinga del suelo, que cada piso y cada
// sala especial se reconozcan, y que el fondo no se vuelva a pintar en cada cuadro.
import { TIPOS_PAN } from '../game/balasPan';
import { RoomType, TILE_DOOR, TILE_SIZE as T } from '../game/constants';
import { pintaBala } from '../game/balas';
import { drawKawaiiEnemy } from '../game/kawaiiEnemies';
import { pintaChico } from '../guardias/chico';
import { filoDe } from '../guardias/filo';
import { casaDe, COMUNES, DIBUJOS, ESTILOS, estiloDePiso, MOMENTO } from '../guardias/quien';
import { PALETAS } from '../game/sala/paletas';
import { pintaFondo, type DatosSala } from '../game/sala/suelo';
import { TABLON } from '../tren/pinta/techo';
import { ANCHO, pintaPieza, reparto, type Pieza } from '../game/sala/pared';
import { pintaCharco, type Charco } from '../game/sala/peligros';
import { pintaSala, repintadas } from '../game/sala/escenario';

type Prueba = (nombre: string, f: () => string | string[] | null | undefined | false) => void;
type RGB = [number, number, number];
const BALAS = [...TIPOS_PAN, 'breadcrumb', 'briefcase', 'buckshot', 'coin_proj', 'dough_ball', 'drone_shot', 'enemy_bullet', 'pistol', 'quack', 'quack_power', 'toast', 'carta', 'plato', 'pluma_buho', 'boleto', 'carbon', 'palanca'];
const CHARCOS: Charco[] = ['fire', 'radiation', 'butter', 'water', 'huevo'];

const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
const luz = (c: RGB) => { const [a, b, d] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a + .7152 * b + .0722 * d; };
export const contraste = (a: RGB, b: RGB) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mezcla = (a: RGB, b: RGB, k: number) => a.map((v, i) => v + (b[i] - v) * k) as RGB;
const lienzo = (w: number, h: number) => { const l = document.createElement('canvas'); l.width = w; l.height = h; return l.getContext('2d', { willReadFrequently: true })!; };

/** Sala vacía con puertas en los lados pedidos. */
export const salaDe = (puertas: string, piso = 0, tipo = RoomType.COMBAT, ancho = 17, semilla = 3): DatosSala => {
  const H = 11, W = ancho, layout = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x): number => !x || !y || x === W - 1 || y === H - 1 ? 1 : 0));
  if (puertas.includes('N')) layout[0][(W - 1) / 2] = TILE_DOOR; if (puertas.includes('S')) layout[H - 1][(W - 1) / 2] = TILE_DOOR;
  if (puertas.includes('W')) layout[(H - 1) / 2][0] = TILE_DOOR; if (puertas.includes('E')) layout[(H - 1) / 2][W - 1] = TILE_DOOR;
  return { layout, piso, semilla, tipo };
};
const pinta = (s: DatosSala) => { const c = lienzo(s.layout[0].length * T, 11 * T); pintaFondo(c, s); return c; };
const pixeles = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => c.getImageData(x, y, w, h).data;
const distintos = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 18) n++; return n / (a.length / 4); };

/** ¿Qué parte del dibujo (relleno o contorno) se distingue de ese suelo? Se mide a dos pixeles por punto, lo mínimo con que se juega. */
function seDistingue(dibuja: (c: CanvasRenderingContext2D, filo?: string) => void, fondo: RGB, filo?: string) {
  const c = lienzo(192, 192); c.fillStyle = `rgb(${fondo.map(Math.round)})`; c.fillRect(0, 0, 192, 192); const antes = pixeles(c, 0, 0, 192, 192); c.scale(2, 2); c.imageSmoothingEnabled = false; dibuja(c, filo);
  const d = pixeles(c, 0, 0, 192, 192); let toca = 0, bien = 0;
  for (let i = 0; i < d.length; i += 4) { if (Math.abs(d[i] - antes[i]) + Math.abs(d[i + 1] - antes[i + 1]) + Math.abs(d[i + 2] - antes[i + 2]) < 12) continue; toca++; if (contraste([d[i], d[i + 1], d[i + 2]], fondo) >= 3) bien++; }
  return toca ? bien / toca : 0;
}

export function revisaSala(prueba: Prueba) {
  const cosas: [string, (c: CanvasRenderingContext2D, filo?: string) => void][] = [
    ...BALAS.map(b => [`bala ${b}`, (c: CanvasRenderingContext2D) => { c.translate(48, 48); pintaBala(c, b, 30); }] as [string, (c: CanvasRenderingContext2D) => void]),
    ...[...ESTILOS.flatMap(e => Object.keys(DIBUJOS[e]).map(q => [q, e])), ...Object.keys(MOMENTO).map(q => [q, '']), ['shop_pigeon', '']].map(([q, e]) => [`enemigo ${q} ${e}`, (c: CanvasRenderingContext2D, filo?: string) => { q === 'shop_pigeon' ? drawKawaiiEnemy(c, q, 38, 38, 20, 30, false, 1, {}) : pintaChico(c, q, 48, 59, { t: 30 / 34, estilo: e || undefined, orilla: filo }); }] as [string, (c: CanvasRenderingContext2D, filo?: string) => void]),
    ...CHARCOS.map(q => [`charco ${q}`, (c: CanvasRenderingContext2D) => pintaCharco(c, 48, 48, 30, q, 160, 30)] as [string, (c: CanvasRenderingContext2D) => void]),
  ];
  // Cada suelo contra quien de verdad lo pisa: la guardia de ese lugar y los que siempre visten igual. Sin fin se juega en la entrada, y ahí pasan todos.
  const pisa = (n: string, i: number) => { const [que, q, e] = n.split(' '); return que !== 'enemigo' || !e || !i || e === estiloDePiso(i < 6 ? i : i + 4) || (!COMUNES.includes(q) && casaDe(q) === e); };
  PALETAS.slice(6).forEach((p, i) => prueba(`techo del tramo ${i + 1}, todo se distingue`, () => { const suelos = [p.cara, p.caraS, TABLON].flatMap(h => [hex(h), mezcla(hex(h), hex('#1d1a5a'), .13)]); return cosas.filter(([n, f]) => pisa(n, i + 6) && suelos.some(s => seDistingue(f, s, filoDe(i + 6, true)) < .12)).map(([n]) => n); }));
  PALETAS.forEach((p, i) => {
    // Con la luz normal y con la sala a media luz de la pelea.
    const suelos = [p.a, p.b, p.via].flatMap(h => [hex(h), mezcla(hex(h), hex('#1d1a5a'), .13)]);
    prueba(`suelo del piso ${i + 1}, todo se distingue`, () => cosas.filter(([n, f]) => pisa(n, i) && suelos.some(s => seDistingue(f, s, filoDe(i)) < .12)).map(([n]) => n));
    prueba(`suelo del piso ${i + 1}, colores apagados`, () => (['a', 'b', 'j', 'via'] as const).filter(k => { const c = hex(p[k]), M = Math.max(...c) / 255, m = Math.min(...c) / 255, l = (M + m) / 2; return M > m && (M - m) / (1 - Math.abs(2 * l - 1)) > .45; }).map(k => `${k} ${p[k]}`));
    prueba(`suelo del piso ${i + 1}, un camino a cada puerta`, () => {
      const W = 17 * T, zonas: Record<string, [number, number, number, number]> = { N: [W / 2 - 30, T + 14, 60, 34], S: [W / 2 - 30, 10 * T - 48, 60, 34], W: [T + 14, 5.5 * T - 30, 34, 60], E: [W - T - 48, 5.5 * T - 30, 34, 60] }, sin = pinta(salaDe('', i));
      return Object.entries(zonas).filter(([d, z]) => distintos(pixeles(pinta(salaDe(d, i)), ...z), pixeles(sin, ...z)) < .04).map(([d]) => `falta el de la puerta ${d}`);
    });
  });
  prueba('los seis pisos y los cuatro tramos se reconocen', () => {
    const media = PALETAS.map((_, i) => { const d = pixeles(pinta(salaDe('NSEW', i)), 0, 0, 17 * T, 11 * T), s = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) { s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; } return s.map(v => v / (d.length / 4)); }), mal: string[] = [];
    // Dentro de cada lugar se comparan los colores: del banco al tren no se pasa nunca.
    media.forEach((a, i) => media.forEach((b, j) => { if (j > i && i > 5 === j > 5 && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 26) mal.push(`${i + 1} y ${j + 1}`); })); return mal;
  });
  prueba('una puerta secreta no se delata con un camino', () => {
    const secreta = { ...salaDe('NE', 0), ocultas: 'E' }, x = 13 * T, y = 4.5 * T, zona = [x, y, 2 * T, 2 * T] as const;
    if (distintos(pixeles(pinta(secreta), ...zona), pixeles(pinta(salaDe('N', 0)), ...zona)) > 0) return 'se ve el camino';
    const c = lienzo(17 * T, 11 * T); pintaSala(c, secreta, 0, false); const a = repintadas.fondo; pintaSala(c, { ...secreta, ocultas: '' }, 0, false); return repintadas.fondo === a && 'al descubrirla no aparece el camino';
  });
  prueba('cada sala especial tiene su suelo', () => {
    const pisos = [0, 3, 5, 6, 8], normal = pisos.map(p => pinta(salaDe('W', p)));
    return [RoomType.SHOP, RoomType.ITEM, RoomType.TREASURE, RoomType.GUN_VAN, RoomType.CHALLENGE, RoomType.CHOICE, RoomType.BOSS, RoomType.SUBBOSS, RoomType.MINIBOSS, RoomType.SECRET, RoomType.EVENT].filter(t => pisos.some((p, k) => distintos(pixeles(pinta(salaDe('W', p, t)), T, T, 15 * T, 9 * T), pixeles(normal[k], T, T, 15 * T, 9 * T)) < .02));
  });
  prueba('lo de la pared cabe en la pared', () => {
    const mal: string[] = [];
    for (const k of Object.keys(ANCHO) as Pieza[]) for (const alarma of [false, true]) for (let f = 0; f < 320; f += 40) {
      const w = ANCHO[k] * T, c = lienzo(w + 64, 96); pintaPieza(c, k, 32, k === 'luz' ? 2 : 0, f, alarma, 1); const d = pixeles(c, 0, 0, w + 64, 96); let algo = false;
      for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % (w + 64), y = Math.floor((i >> 2) / (w + 64)); algo = true; if (x < 32 || x >= 32 + w || y > 31) mal.push(`${k} se sale`); }
      if (!algo) mal.push(`${k} vacía`);
    }
    return mal;
  });
  prueba('nada se encima en la pared', () => {
    const mal: string[] = [];
    for (let W = 15; W <= 41; W += 2) for (let p = 0; p < 10; p++) for (const puertas of ['N', '']) for (const tipo of [RoomType.COMBAT, RoomType.START, RoomType.BOSS]) {
      const l = reparto(salaDe(puertas, p, tipo, W)), ocupa = new Set<number>(); if (l.length < (W > 19 ? 6 : 4)) mal.push(`pared vacía en el piso ${p + 1} con ${W} de ancho`);
      if (puertas) ocupa.add((W - 1) / 2);
      for (const q of l) for (let i = 0; i < ANCHO[q.pieza]; i++) { const x = q.x / T + i; if (x < 1 || x > W - 2) mal.push(`${q.pieza} en la esquina`); if (ocupa.has(x)) mal.push(`${q.pieza} encimada en el piso ${p + 1} con ${W} de ancho`); ocupa.add(x); }
    }
    return mal;
  });
  prueba('el fondo se pinta una vez y la pared ocho por segundo', () => {
    const c = lienzo(17 * T, 11 * T), s = salaDe('NE'), a = { ...repintadas }; for (let f = 0; f < 120; f++) pintaSala(c, s, f, false);
    const fondo = repintadas.fondo - a.fondo, pared = repintadas.pared - a.pared; if (fondo !== 1) return `el fondo se pintó ${fondo} veces`; if (pared < 12 || pared > 17) return `la pared se pintó ${pared} veces en dos segundos`;
    pintaSala(c, salaDe('S', 3), 121, false); return repintadas.fondo - a.fondo !== 2 && 'al cambiar de sala no se repinta';
  });
  const marco = (s: DatosSala, f: number) => { const c = lienzo(s.layout[0].length * T + 320, 11 * T + 320); c.translate(160, 160); pintaSala(c, s, f, false); return c; };
  prueba('en el tren pasa el paisaje por las ventanas y el suelo por fuera', () => [6, 7, 8, 9].flatMap(p => {
    const s = salaDe('WE', p), v = reparto(s).filter(q => q.pieza === 'ventana'), a = marco(s, 200), b = marco(s, 212), mal: string[] = []; if (v.length < 3) mal.push(`tramo ${p - 5}: solo ${v.length} ventanas`);
    const cambia = (x: number, y: number, w: number, h: number) => distintos(pixeles(a, x + 160, y + 160, w, h), pixeles(b, x + 160, y + 160, w, h));
    if (v.some(q => cambia(q.x + 12, 13, 40, 8) < .05)) mal.push(`tramo ${p - 5}: ventana quieta`); if (cambia(0, -60, 544, 40) < .2 || cambia(0, 11 * T + 20, 544, 40) < .2) mal.push(`tramo ${p - 5}: el suelo de afuera no corre`);
    if (cambia(T + 4, T + 8, 15 * T - 8, 9 * T - 16) > 0) mal.push(`tramo ${p - 5}: se mueve algo adentro`); return mal;
  }));
  prueba('una puerta secreta tampoco se delata desde fuera del vagón', () => { const a = marco({ ...salaDe('WEN', 7), ocultas: 'N' }, 90), b = marco(salaDe('WE', 7), 90); return distintos(pixeles(a, 0, 0, 864, 150), pixeles(b, 0, 0, 864, 150)) > 0 && 'se ve el techo del compartimento'; });
  prueba('el paisaje del tren cuesta menos de medio milisegundo', () => {
    const mide = (p: number, techo = false) => { const c = lienzo(29 * T + 320, 11 * T + 320), s = { ...salaDe('WENS', p, RoomType.COMBAT, 29), techo }; c.translate(160, 160); for (let f = 0; f < 60; f++) pintaSala(c, s, f, false); const t = performance.now(); for (let f = 60; f < 660; f++) pintaSala(c, s, f, false); return (performance.now() - t) / 600; };
    const banco = Math.min(mide(3), mide(3)); return [6, 7, 8, 9].map(p => [p, Math.min(mide(p), mide(p)) - banco] as const).filter(([, ms]) => ms > .5).map(([p, ms]) => `tramo ${p - 5}: ${ms.toFixed(2)} ms`)
      .concat([6, 7, 8, 9].map(p => [p, Math.min(mide(p, true), mide(p, true)) - banco] as const).filter(([, ms]) => ms > .5).map(([p, ms]) => `techo del tramo ${p - 5}: ${ms.toFixed(2)} ms`));
  });
  prueba('en el techo se ve pasar el horizonte y el piso se queda quieto', () => [6, 7, 8, 9].flatMap(p => {
    const s = { ...salaDe('WE', p), techo: true }, a = marco(s, 200), b = marco(s, 224), mal: string[] = [], cambia = (x: number, y: number, w: number, h: number) => distintos(pixeles(a, x + 160, y + 160, w, h), pixeles(b, x + 160, y + 160, w, h));
    if (cambia(0, -60, 544, 72) < .05) mal.push(`tramo ${p - 5}: horizonte quieto`); if (cambia(0, 11 * T + 20, 544, 40) < .2) mal.push(`tramo ${p - 5}: el suelo de afuera no corre`); if (cambia(T, T, 15 * T, 9 * T) > 0) mal.push(`tramo ${p - 5}: se mueve el techo`); if (reparto(s).length) mal.push('cuelgan cosas de una pared que no hay'); return mal;
  }));
  prueba('la escalera al techo tiene libre su pedazo de pared', () => [17, 29].flatMap(W => [6, 7, 8, 9].filter(p => reparto({ ...salaDe('WE', p, RoomType.COMBAT, W), escalera: true }).some(q => Math.abs(q.x / T + (ANCHO[q.pieza] - 1) / 2 - (W - 1) / 2) < (ANCHO[q.pieza] + 1) / 2)).map(p => `tramo ${p - 5} con ${W} de ancho`)));
}
