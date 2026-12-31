// Los cuatro jefes del tren y lo que sacan: las maletas, el boleto con sus filas, las tres campanas y la cabina con su caldera.
// Lo que va a lastimar se avisa en el piso con orilla roja y con forma, no solo con color.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../../game/constants';
import type { Enemy, RoomContent } from '../../game/types';
import { abierto, altoFila, altoLinea, CAMPANAS, filaDe, FILAS, PALANCA, PARED, SILBATO, VAPOR, type Palanca } from '../jefes';
import { JEFE_ANCHO, JEFES_DIBUJO } from './jefesDatos';
import { KAWAII_ENEMY_CHARS as LETRA } from '../../game/kawaiiEnemyData';
import { caja, disco, INK, lienzo, r, TINTA, una, type Pincel } from './pluma';

const ROJO = '#c8324a', ROSA = '#ff6b7f', CREMA = '#fff3d8', ORO = '#ffc23a', LUZ = '#ffe98a', PLATA = ['#ffffff', '#dfe4f2', '#a9b0cc', '#767d9e'], LATON = ['#fff0a3', '#f0c052', '#c98a2e'];
const elipse = (c: Pincel, x: number, y: number, rx: number, ry: number, color: string) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); c.fill(); };
export const esDelTren = (tipo: string) => !!JEFES_DIBUJO[tipo];

// ---- los jefes
const cuadro = (tipo: string, paso: number, blanco: boolean) => una(`jefe:${tipo}:${paso}:${blanco}`, () => {
  const l = lienzo(JEFE_ANCHO, JEFE_ANCHO), d = JEFES_DIBUJO[tipo]; d.frames[paso].forEach((fila, y) => { for (let x = 0; x < fila.length; x++) if (fila[x] !== '.') { l.fillStyle = blanco ? '#fff6f8' : d.colores[LETRA.indexOf(fila[x])]; l.fillRect(x, y, 1, 1); } }); return l.canvas;
}, 48);
function ojos(c: Pincel, tipo: string, paso: number, f: number, fase: number, cara: 'normal' | 'golpe' | 'mareado' | 'caido') {
  const cierra = cara === 'normal' && f % 230 < 8; JEFES_DIBUJO[tipo].eyes[paso].forEach(([x, y], i) => {
    if (cara === 'caido' || cara === 'mareado') { const g = cara === 'mareado' && Math.floor(f / 9) % 2 ? 1 : 0; for (const [a, b] of g ? [[1, -1], [1, 3], [-1, 1], [3, 1], [1, 1]] : [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) r(c, x + a, y + b, 1, 1, INK); return; }
    if (cara === 'golpe') { for (const [a, b] of i ? [[2, 0], [1, 1], [0, 1], [2, 2]] : [[0, 0], [1, 1], [2, 1], [0, 2]]) r(c, x + a, y + b, 1, 1, INK); return; }
    if (cierra) r(c, x, y + 2, 3, 1, INK); else { r(c, x, y, 3, 3, INK); r(c, x, y, 1, 1, '#ffffff'); r(c, x + (fase > 1 ? 1 : 2), y + (fase > 1 ? 1 : 2), 1, 1, fase > 1 ? '#ff5a72' : '#7d74a8'); }
    const s = fase ? 1 : 0; if (i) { r(c, x + 2, y - 3 - s, 2, 1, INK); r(c, x, y - 2 - s, 2, 1, INK); r(c, x - 1, y - 1, 1, 1, INK); } else { r(c, x - 1, y - 3 - s, 2, 1, INK); r(c, x + 1, y - 2 - s, 2, 1, INK); r(c, x + 3, y - 1, 1, 1, INK); }
  });
}
type Visto = Pick<Enemy, 'x' | 'y' | 'size' | 'bossType'> & Partial<Pick<Enemy, 'bossPhase' | 'telegraph' | 'hace' | 'abierto' | 'moveAngle' | 'stunned'>>;
/** El jefe, con los pies donde caen los del banco. Voltea hacia donde va cuando embiste. */
export function pintaJefe(c: Pincel, q: Visto, f: number, herido: boolean, vida: number) {
  const fase = q.bossPhase ?? 0, prepara = q.telegraph ?? 0, muerto = vida <= 0, flojo = (q.abierto ?? 0) > 0 || (q.stunned ?? 0) > 0, x = Math.round(q.x + q.size / 2), piso = Math.round(q.y + q.size / 2 + 17), paso = Math.floor(f * .05) % 2, liso = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  if (fase && !muerto) { c.save(); c.globalAlpha *= .2 + .07 * Math.sin(f * .16); elipse(c, x, piso - 21, 25 + fase * 5, 20 + fase * 4, fase > 1 ? '#ff3b45' : '#ff8a55'); c.restore(); }
  c.save(); c.globalAlpha *= .42; elipse(c, x, piso - 1, 19, 5, '#0b0f1a'); c.restore(); c.save(); c.translate(x, piso);
  const lado = (q.hace === 'embiste' || q.hace === 'perfora') && Math.cos(q.moveAngle ?? 0) < 0 && q.bossType === 'la_inspectora' ? -1 : 1, baja = prepara > .3 && !muerto ? .05 : flojo && !muerto ? .06 + .02 * Math.sin(f * .2) : 0; c.scale(1.06 * (1 + baja) * lado, 1.06 * (1 - baja + Math.sin(f * .06) * .012)); c.translate(-36, -62);
  c.drawImage(cuadro(q.bossType, flojo ? 0 : paso, false), 0, 0); ojos(c, q.bossType, flojo ? 0 : paso, f, fase, muerto ? 'caido' : flojo ? 'mareado' : herido ? 'golpe' : 'normal');
  if (herido && !muerto && Math.floor(f * .5) % 2 === 0) { c.save(); c.globalAlpha *= .65; c.drawImage(cuadro(q.bossType, flojo ? 0 : paso, true), 0, 0); c.restore(); }
  c.restore();
  if (prepara > .3 && !muerto) { const y = piso - 76 - Math.round(Math.abs(Math.sin(f * .35)) * 2); r(c, x - 3, y, 7, 10, '#fff7fb'); r(c, x - 4, y + 1, 9, 8, '#fff7fb'); r(c, x - 1, y + 1, 2, 5, '#ff4f6d'); r(c, x - 1, y + 7, 2, 2, '#ff4f6d'); }
  c.imageSmoothingEnabled = liso;
}

// ---- las letras del boleto y los dibujos de las palancas
const LETRAS: Record<string, string[]> = { A: ['.##.', '#..#', '####', '#..#', '#..#'], B: ['###.', '#..#', '###.', '#..#', '###.'], C: ['.###', '#...', '#...', '#...', '.###'] };
const letra = (c: Pincel, i: number, x: number, y: number, s: number, color: string) => LETRAS['ABC'[i]].forEach((l, b) => { for (let a = 0; a < 4; a++) if (l[a] === '#') r(c, x + a * s, y + b * s, s, s, color); });
const ICONO: Record<Palanca, string[]> = { vapor: ['..#..#..', '.#..#...', '..#..#..', '.#..#...', '..#..#..'], freno: ['..####..', '.######.', '.#....#.', '.######.', '..####..'], silbato: ['.....##.', '######..', '#.####..', '######..', '.####...'] };
const COLOR: Record<Palanca, string[]> = { vapor: ['#ffffff', '#dfe4f2', '#8f97bd'], freno: ['#ffb0b4', '#ff5a5f', '#a3283c'], silbato: ['#fff6c4', '#ffd45e', '#b07c1c'] };

/** Una palanca de la cabina: la caja con su dibujo, el brazo y la bola de su color. Abajo, si ya la jalaron; mientras descansa, se llena. */
function pintaPalanca(c: Pincel, q: Enemy, f: number, jefe: Enemy | undefined, quieto: boolean) {
  const k = q.cosa!, x = Math.round(q.x + q.size / 2), y = Math.round(q.y + q.size / 2), usada = k.t > 0, [l, b, s] = COLOR[k.cual!], suya = jefe?.hace === 'jala' && jefe.par?.id === q.id;
  c.globalAlpha = .35; elipse(c, x, y + 23, 19, 4, '#0b0f1a'); c.globalAlpha = 1; caja(c, x - 17, y - 1, 34, 24, ['#8388b0', '#565a80', '#3a3d5c']); r(c, x - 13, y + 2, 26, 13, INK); ICONO[k.cual!].forEach((fila, j) => { for (let i = 0; i < 8; i++) if (fila[i] === '#') r(c, x - 8 + i * 2, y + 4 + j * 2, 2, 2, usada ? '#6b6f96' : b); });
  r(c, x - 13, y + 17, 26, 3, INK); r(c, x - 13, y + 17, usada ? 26 * (1 - k.t / PALANCA.descansa) : 26, 3, usada ? '#8388b0' : b);
  const d = usada ? 11 : -9, tope = usada ? y - 6 : y - 18, m = suya && jefe!.recover ? Math.round(Math.sin(f * .9) * 1.5) : 0; for (let i = 0; i <= 14; i++) r(c, x - 2 + (d + m) * i / 14, y - 2 + (tope - y + 1) * i / 14, 5, 3, INK); for (let i = 0; i <= 14; i++) r(c, x - 1 + (d + m) * i / 14, y - 1 + (tope - y + 1) * i / 14, 3, 2, '#b4b8d8');
  disco(c, x + d + m, tope, 7, INK); disco(c, x + d + m, tope, 6, usada ? '#6b6f96' : b); if (!usada) { r(c, x + d + m - 3, tope - 4, 3, 2, l); r(c, x + d + m, tope + 4, 3, 1, s); }
  if (!usada && !quieto && Math.floor(f / 26 + x) % 5 === 0) { r(c, x + d + 6, tope - 7, 1, 3, CREMA); r(c, x + d + 5, tope - 6, 3, 1, CREMA); }
  if (suya) { c.strokeStyle = Math.floor(f / 6) % 2 ? ROSA : CREMA; c.lineWidth = 1.5; c.strokeRect(x - 20.5, y - 27.5, 41, 53); }
}

const PIEL = [['#d9a77a', '#a87452', '#70492f'], ['#d98aa0', '#a8405e', '#6d2440'], ['#dff0ff', '#9cc4f0', '#5f88c4'], ['#8fd0a0', '#4f9a6c', '#2c6247']];
const maleta = (n: number, lado: number, brilla: boolean) => una(`maleta:${n}:${lado}:${brilla}`, () => {
  const c = lienzo(lado + 2, lado + 6), p = PIEL[n], w = lado, h = Math.round(lado * .78), y = lado - h + 3; r(c, w / 2 - 5, y - 4, 12, 2, INK); r(c, w / 2 - 5, y - 4, 3, 5, INK); r(c, w / 2 + 4, y - 4, 3, 5, INK); r(c, w / 2 - 4, y - 3, 10, 1, p[2]);
  caja(c, 1, y, w, h, brilla ? [LUZ, p[1], p[2]] : p); r(c, 2, y + Math.round(h * .42), w - 2, 1, p[2]); for (const x of [Math.round(w * .2), Math.round(w * .72)]) { r(c, x, y + 1, 3, h - 2, '#4f3020'); r(c, x, y + Math.round(h * .42) - 1, 3, 3, LATON[1]); }
  if (brilla) { r(c, 2, y + 1, w - 2, 1, LUZ); r(c, 2, y + h - 2, w - 2, 1, ORO); r(c, 2, y + 1, 1, h - 2, LUZ); r(c, w - 1, y + 1, 1, h - 2, ORO); disco(c, w / 2 + 1, y + h / 2, 5, INK); disco(c, w / 2 + 1, y + h / 2, 4, ORO); r(c, w / 2 - 1, y + h / 2 - 3, 2, 2, CREMA); } else { r(c, w / 2 - 1, y + Math.round(h * .42) - 1, 4, 4, LATON[1]); r(c, w / 2 - 1, y + Math.round(h * .42) - 1, 4, 1, LATON[0]); }
  return c.canvas;
}, 48);
function pintaMaleta(c: Pincel, q: Enemy, f: number, jefe: Enemy | undefined, golpe: boolean, quieto: boolean) {
  const k = q.cosa!, x = Math.round(q.x + q.size / 2), y = Math.round(q.y + q.size / 2), vuela = k.hace === 'vuela', falta = PARED.espera[jefe?.bossPhase ?? 0] - k.t, ya = !vuela && falta < 24, d = ya && !quieto ? Math.round(Math.sin(f * 1.3 + q.id)) : 0, cae = Math.min(1, k.t / 9), alto = vuela || quieto ? 0 : Math.round((1 - cae) * 26), img = maleta(k.color ?? 0, q.size - 2, !!k.premio);
  if (vuela) { c.save(); c.globalAlpha = .5; const a = Math.atan2(q.vy, q.vx); for (let i = 1; i < 4; i++) { r(c, x - Math.cos(a) * (12 + i * 7) - 4, y - Math.sin(a) * (12 + i * 7) - 6 + (i % 2) * 8, 8, 2, CREMA); } c.restore(); }
  c.globalAlpha = .35; elipse(c, x, y + q.size / 2 - 1, q.size * .5, 4, '#0b0f1a'); c.globalAlpha = 1; c.save(); c.translate(x + d, y - alto); if (vuela && !k.premio && q.size < 28) c.rotate(Math.floor(k.t / 5) % 4 * Math.PI / 2);
  if (vuela || ya) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { c.globalAlpha = 1; c.drawImage(roja(img), -img.width / 2 + a * 1.5, -img.height / 2 + b * 1.5); } c.drawImage(img, -Math.round(img.width / 2), -Math.round(img.height / 2)); if (golpe) { c.globalAlpha = .6; c.globalCompositeOperation = 'source-over'; c.drawImage(roja(img, '#fff6f8'), -Math.round(img.width / 2), -Math.round(img.height / 2)); } c.restore();
  if (q.hp < q.maxHp * .67) { r(c, x - 5, y - 5, 2, 5, TINTA); r(c, x - 3, y - 1, 2, 4, TINTA); if (q.hp < q.maxHp * .34) { r(c, x + 5, y - 6, 2, 6, TINTA); r(c, x + 3, y, 2, 5, TINTA); } }
  if (k.premio && !quieto) { const g = Math.floor(f / 7) % 4, [a, b] = [[-11, -9], [10, -11], [12, 6], [-12, 7]][g]; r(c, x + a, y + b - 2, 1, 5, CREMA); r(c, x + a - 2, y + b, 5, 1, CREMA); }
}
/** La misma silueta de un solo color, para la orilla de aviso y el destello. */
const roja = (img: HTMLCanvasElement, color = ROJO) => una(`tinta:${color}:${marca(img)}`, () => { const l = lienzo(img.width, img.height); l.drawImage(img, 0, 0); l.globalCompositeOperation = 'source-in'; l.fillStyle = color; l.fillRect(0, 0, img.width, img.height); return l.canvas; }, 48);
const marcas = new WeakMap<HTMLCanvasElement, number>(); let sigue = 0; const marca = (i: HTMLCanvasElement) => { if (!marcas.has(i)) marcas.set(i, ++sigue); return marcas.get(i)!; };

const tapa = () => una('campana:tapa', () => {
  const c = lienzo(38, 28); for (let q = 0; q < 20; q++) { const w = Math.round(Math.sqrt(1 - (q / 20) ** 2) * 16); r(c, 18 - w, 26 - q, w * 2 + 2, 1, INK); if (q < 19) { r(c, 19 - w, 26 - q, w * 2, 1, PLATA[1]); r(c, 19 + w * .35, 26 - q, w * .62, 1, PLATA[2]); r(c, 19 + w * .72, 26 - q, w * .24, 1, PLATA[3]); r(c, 19 - w * .72, 26 - q, w * .3, 1, PLATA[0]); } }
  r(c, 3, 25, 32, 1, PLATA[3]); r(c, 15, 2, 8, 6, INK); r(c, 16, 3, 6, 4, LATON[1]); r(c, 16, 3, 6, 1, LATON[0]); return c.canvas;
}, 48);
/** Una campana del chef: plato, lo que trae y la tapa. La buena trae pan que humea; las otras, un petardo. */
function pintaCampana(c: Pincel, q: Enemy, f: number, jefe: Enemy | undefined, golpe: boolean, quieto: boolean) {
  const k = q.cosa!, x = Math.round(q.x + q.size / 2), y = Math.round(q.y + q.size / 2) + 10, t = jefe?.turno ?? 0, sube = k.hace === 'sirve' ? Math.min(22, k.t * 2.4) : k.hace === 'tapa' && t < CAMPANAS.sirve + CAMPANAS.tapa ? Math.max(0, 22 * (1 - (t - CAMPANAS.sirve) / (CAMPANAS.tapa - 6))) : 0;
  const fase = jefe?.bossPhase ?? 0, lleva = t - (CAMPANAS.sirve + CAMPANAS.tapa + CAMPANAS.tarda[fase] * CAMPANAS.vueltas[fase]), falta = CAMPANAS.lista - lleva, prisa = k.hace === 'lista' && falta < 90, d = prisa && !quieto ? Math.round(Math.sin(f * (falta < 40 ? 1.4 : .8) + q.id)) : 0;
  c.globalAlpha = .35; elipse(c, x, y + 4, 21, 5, '#0b0f1a'); c.globalAlpha = 1; elipse(c, x, y + 1, 20, 5, INK); elipse(c, x, y, 19, 4, PLATA[1]); elipse(c, x, y, 13, 2.5, PLATA[2]);
  if (sube > 1) {
    if (k.buena) { disco(c, x, y - 5, 12, INK, .72); disco(c, x, y - 5, 11, '#c98a3e', .72); disco(c, x, y - 7, 10, '#e8b062', .66); r(c, x - 6, y - 12, 8, 2, '#ffe2a8'); for (const a of [-6, -1, 4]) for (let i = 0; i < 4; i++) r(c, x + a + i, y - 9 + i, 2, 1, '#a86a2c'); }
    else { disco(c, x, y - 7, 8, INK); disco(c, x, y - 7, 7, '#45405f'); r(c, x - 4, y - 11, 3, 2, '#8a85b0'); r(c, x + 3, y - 17, 2, 4, '#a86a2c'); if (Math.floor(f / 4) % 2) { r(c, x + 2, y - 20, 4, 3, ORO); r(c, x + 3, y - 21, 2, 1, CREMA); } }
  }
  c.save(); if (k.hace === 'mueve') c.globalAlpha = .92; const img = tapa(); c.drawImage(img, x - 19 + d, Math.round(y - 27 - sube)); if (golpe) { c.globalAlpha = .6; c.drawImage(roja(img, '#fff6f8'), x - 19 + d, Math.round(y - 27)); } c.restore();
  // El humo de la buena se ve por encima de la tapa, para que no se pierda.
  if (k.buena && sube > 1) for (let i = 0; i < 6; i++) { const u = quieto ? .2 + i * .13 : (f * .016 + i / 6) % 1, X = x + (i % 2 ? -1 : 1) * (15 + u * 6) + Math.sin(f * .07 + i * 2) * 2, Y = y - 10 - u * 46, R = 4 + u * 5; c.globalAlpha = Math.min(1, (1 - u) * 1.5); disco(c, X, Y, R + 1, '#6c668a'); disco(c, X, Y, R, '#ffffff'); c.globalAlpha = 1; }
  if (k.hace === 'lista') { const b = quieto ? 0 : Math.round(Math.sin(f * .14 + q.x) * 2), color = prisa && Math.floor(f / 5) % 2 ? ROSA : LUZ; for (const [e, w] of [[INK, 9], [color, 7]] as const) { const m = w === 9 ? 1 : 0; for (let i = 0; i < 4 + m; i++) r(c, x - (w >> 1) + i, y - 42 + b + i * 1.5 - m, w - i * 2, 2 + m, e); } }
}
/** Una cosa de un jefe en la sala. */
export function pintaCosa(c: Pincel, q: Enemy, sala: RoomContent, f: number, golpe: boolean, quieto: boolean) {
  const jefe = sala.enemies.find(e => e.isBoss); c.globalAlpha = 1; const que = q.cosa!.que; if (que === 'maleta') pintaMaleta(c, q, f, jefe, golpe, quieto); else if (que === 'campana') pintaCampana(c, q, f, jefe, golpe, quieto); else pintaPalanca(c, q, f, jefe, quieto); c.globalAlpha = 1;
}

// ---- lo que va en el piso
/** La caldera de la cabina: el horno encendido mirando hacia el vagón, su reloj y el tubo al techo. */
export function pintaCaldera(c: Pincel, sala: RoomContent, f: number, quieto: boolean) {
  const k = sala.acto?.caldera; if (!k) return; const { x, y, w, h } = k, freno = sala.acto!.freno, late = quieto ? 0 : Math.sin(f * .1);
  c.globalAlpha = .16 + late * .03; elipse(c, x - 4, y + h - 18, 62, 34, '#ff9a3d'); c.globalAlpha = .4; elipse(c, x + w / 2, y + h, w / 2 + 4, 7, '#0b0f1a'); c.globalAlpha = 1;
  caja(c, x + 26, y - 58, 22, 50, ['#8388b0', '#45405f', '#2b2742']); r(c, x + 29, y - 56, 3, 46, '#8a85b0'); for (const b of [y - 48, y - 28]) { r(c, x + 25, b, 24, 4, INK); r(c, x + 26, b + 1, 22, 2, LATON[1]); }
  caja(c, x + 4, y - 14, w - 4, h + 12, ['#8388b0', '#45405f', '#2b2742']); r(c, x + 6, y - 12, 5, h + 7, '#6a6486'); for (const b of [y - 7, y + h - 11]) { r(c, x + 5, b, w - 6, 5, INK); r(c, x + 5, b + 1, w - 6, 3, LATON[1]); r(c, x + 5, b + 1, w - 6, 1, LATON[0]); } for (let i = 0; i < 6; i++) for (const b of [y + 1, y + h - 16]) r(c, x + 12 + i * 9, b, 2, 2, '#8a85b0');
  r(c, x - 2, y + 24, 42, 52, INK); r(c, x, y + 26, 38, 48, '#96301f'); r(c, x + 3, y + 30, 32, 42, '#e0502c'); for (let i = 0; i < 5; i++) { const a = 16 + Math.round(Math.sin(f * (quieto ? 0 : .16) + i * 1.7) * 6); r(c, x + 4 + i * 6, y + 72 - a, 6, a, '#ff9a3d'); r(c, x + 5 + i * 6, y + 72 - a * .55, 4, a * .55, LUZ); } for (let i = 0; i < 4; i++) r(c, x + 7 + i * 8, y + 26, 2, 48, INK); r(c, x - 2, y + 48, 42, 3, INK); r(c, x - 1, y + 49, 40, 1, LATON[1]);
  disco(c, x + 53, y + 42, 11, INK); disco(c, x + 53, y + 42, 9, CREMA); const a = -2.2 + (freno ? 1.9 : late * .25 + .7); for (let i = 0; i < 8; i++) r(c, x + 53 + Math.cos(a) * i, y + 42 + Math.sin(a) * i, 1, 1, ROJO); for (let i = 0; i < 5; i++) { const g = -2.4 + i * .8; r(c, x + 53 + Math.cos(g) * 7, y + 42 + Math.sin(g) * 7, 1, 1, INK); }
}
const flechas = (c: Pincel, y0: number, y1: number, corre: number, color: string) => { for (let x = T + 20; x < AN - T - 24; x += 74) for (let y = y0; y < y1; y += 64) { const X = x + corre; for (const [k, d] of [[INK, 2], [color, 0]] as const) for (let i = 0; i < 9; i++) { r(c, X + i, y + i + d, 5, 2, k); r(c, X + i, y + 18 - i + d, 5, 2, k); } } };
/** Debajo de todos: las filas del boleto, las líneas de vapor, dónde va a tronar, hacia dónde te avienta el freno y por dónde embiste. */
export function pintaPisoJefe(c: Pincel, sala: RoomContent, f: number, quieto: boolean) {
  const a = sala.acto; if (!a) return; const late = quieto ? .5 : .5 + .5 * Math.sin(f * .16), W = AN - T * 2; pintaCaldera(c, sala, f, quieto);
  const b = a.boleto; if (b) {
    const h = altoFila(), p = b.pega > 0 ? 1 : 1 - b.falta / b.total, cerca = b.falta < 45 && b.falta > 0, sale = b.pega > 0 ? b.pega / 26 : 1;
    for (let i = 0; i < FILAS; i++) {
      const y = T + i * h, tuya = i === b.fila; if (tuya) { c.globalAlpha = .16 + late * .06; r(c, T, y, W, h, LUZ); c.globalAlpha = .95 * sale; for (const [d, k] of [[0, INK], [1, ORO]] as const) { const g = 3 - d * 2; r(c, T + d, y + 1 + d, W - d * 2, g, k); r(c, T + d, y + h - 4 + d, W - d * 2, g, k); r(c, T + d, y + 1 + d, g, h - 2 - d * 2, k); r(c, AN - T - g - d, y + 1 + d, g, h - 2 - d * 2, k); } }
      else { c.globalAlpha = (cerca ? .24 + late * .14 : .1 + p * .12) * sale; r(c, T, y + 2, W, h - 4, ROJO); }
      // Los agujeros: primero la marca de dónde van a caer y, al silbatazo, el hoyo.
      if (!tuya) for (let x = T + 40; x < AN - T - 12; x += 34) for (const v of [.3, .72]) { const X = x + (v > .5 ? 17 : 0), Y = y + h * v; if (b.pega > 0) { c.globalAlpha = Math.min(1, sale * 1.6); disco(c, X, Y, 10, '#ffffff', .8); disco(c, X, Y, 9, TINTA, .8); disco(c, X, Y + 1, 7, '#050308', .8); } else { c.globalAlpha = .3 + p * .5; c.strokeStyle = cerca ? CREMA : ROSA; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.beginPath(); c.ellipse(X, Y, 9, 7, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); if (p > .5) { disco(c, X, Y, 6 * (p - .5) * 2, ROJO, .8); } } }
      c.globalAlpha = 1; const Y = Math.round(y + h / 2 - 11); caja(c, T + 6, Y, 20, 22, tuya ? [CREMA, ORO, LATON[2]] : ['#ffb0b4', ROJO, '#7c1c30']); letra(c, i, T + 12, Y + 6, 2, tuya ? INK : CREMA);
    } c.globalAlpha = 1;
  }
  const jefe = sala.enemies.find(q => q.isBoss); for (const q of sala.enemies) if (q.cosa?.que === 'palanca') pintaPalanca(c, q, f, jefe, quieto);
  for (const v of a.vapor ?? []) if (v.avisa > 0 && v.avisa < 90) { const p = 1 - v.avisa / v.total, h = VAPOR.alto; for (const i of v.lineas) { const y = T + (i + .5) * altoLinea() - h / 2; c.globalAlpha = .12 + p * .2; r(c, T, y, W, h, ROJO); c.globalAlpha = .55 + late * .4; const corre = quieto ? 0 : Math.floor(f / 2) % 16; for (let x = T - corre; x < AN - T; x += 16) for (const Y of [y, y + h - 3]) { r(c, Math.max(T, x), Y, 9, 3, INK); r(c, Math.max(T, x) + 1, Y + 1, 8, 1, p > .6 ? CREMA : ROSA); } c.globalAlpha = 1; for (const X of [T, AN - T - 14]) { caja(c, X, y + h / 2 - 8, 14, 16, LATON); r(c, X + 4, y + h / 2 - 4, 6, 8, INK); if (p > .3) { c.globalAlpha = .7; disco(c, X + 7 + (X > T ? -12 : 12), y + h / 2, 3 + p * 6 * (quieto ? .7 : Math.abs(Math.sin(f * .3))), '#ffffff'); c.globalAlpha = 1; } } } }
  const fr = a.freno; if (fr) { c.globalAlpha = fr.avisa > 0 ? quieto || Math.floor(f / 6) % 2 ? .9 : .4 : Math.min(.8, fr.dura / 14); flechas(c, T + 46, AL - T - 30, fr.avisa > 0 || quieto ? 0 : (30 - fr.dura) * 2.4, ORO); c.globalAlpha = 1; }
  for (const v of a.truenos ?? []) if (v.avisa > 0) { const p = 1 - v.avisa / v.total; c.globalAlpha = .2 + p * .16; elipse(c, v.x, v.y, v.r, v.r, ROJO); c.globalAlpha = 1; for (const [g, k] of [[3.5, TINTA], [2, Math.floor(f / 4) % 2 ? ORO : ROSA]] as const) { c.strokeStyle = k; c.lineWidth = g; c.beginPath(); c.arc(v.x, v.y, v.r, 0, Math.PI * 2); c.stroke(); } disco(c, v.x, v.y - 2, 9, INK); disco(c, v.x, v.y - 2, 8, '#45405f'); r(c, v.x - 4, v.y - 7, 3, 2, '#8a85b0'); r(c, v.x + 3, v.y - 13, 2, 4, '#a86a2c'); r(c, v.x + 1, v.y - 17, 5, 4, Math.floor(f / 3) % 2 ? ORO : CREMA); }
  for (const q of sala.enemies) if (q.isBoss && (q.hace === 'embiste' || q.hace === 'perfora') && q.telegraph > .05) {
    const p = q.telegraph, largo = q.hace === 'embiste' ? 188 : 125, corre = quieto ? 0 : Math.floor(f / 2) % 16, m = q.size / 2; c.save(); c.translate(q.x + m, q.y + m); c.rotate(q.moveAngle); c.globalAlpha = .12 + p * .16; r(c, 12, -m, largo - 12, m * 2, ROJO); c.globalAlpha = .5 + p * .45; for (const s of [-m - 1, m - 2]) for (let i = 12 + corre; i < largo - 6; i += 16) { r(c, i, s, 10, 3, INK); r(c, i + 1, s + 1, 8, 1, p > .6 ? CREMA : ROSA); }
    for (let k = 0; k < 3; k++) { const i = largo * (.34 + k * .28); for (let j = 0; j < 9; j++) { r(c, i - j, -j, 3, 2, CREMA); r(c, i - j, j, 3, 2, CREMA); } } if (q.hace === 'perfora') { c.globalAlpha = .9; disco(c, largo + 12, 0, 13, ROJO); disco(c, largo + 12, 0, 10, TINTA); } c.restore();
  }
}

// ---- lo que va encima
const globo = (c: Pincel, x: number, y: number, cual: number, p: number, cambio: boolean, f: number, va: number) => {
  const X = Math.round(x) - 18, Y = Math.round(y), k = cambio && Math.floor(f / 4) % 2 ? LUZ : CREMA; r(c, X + 1, Y, 34, 23, INK); r(c, X, Y + 1, 36, 21, INK); r(c, X + 1, Y + 1, 34, 21, k); for (const b of [5, 11, 17]) { r(c, X, Y + b, 2, 3, INK); r(c, X + 34, Y + b, 2, 3, INK); } r(c, X + 16, Y + 23, 5, 2, INK); r(c, X + 17, Y + 25, 3, 1, INK); r(c, X + 17, Y + 21, 3, 3, k);
  for (let i = 0; i < 3; i++) { r(c, X + 5, Y + 4 + i * 5, 8, 4, i === cual ? ROJO : '#d9b98a'); if (i === cual) r(c, X + 6, Y + 5 + i * 5, 6, 1, ROSA); } letra(c, cual, X + 18, Y + 3, 3, ROJO); r(c, X + 4, Y + 19, 28, 2, '#d9b98a'); r(c, X + 4, Y + 19, 28 * (1 - p), 2, ROJO);
  // Para dónde queda tu fila, por si en el celular no la alcanzas a ver; ya en ella, una palomita.
  const n = Math.floor(f / 8) % 2; if (va) { for (const [m, e] of [[1, INK], [0, ORO]] as const) for (let i = 0; i < 6; i++) r(c, X + 43 - i - m, Y + (va < 0 ? 5 + i * 2 - n : 17 - i * 2 + n) - m, i * 2 + 2 + m * 2, 2 + m * 2, e); }
  else { disco(c, X + 43, Y + 11, 8, INK); disco(c, X + 43, Y + 11, 7, '#43c677'); for (const [a, b] of [[-3, 0], [-2, 1], [-1, 2], [0, 1], [1, 0], [2, -1], [3, -2]]) r(c, X + 43 + a, Y + 10 + b, 2, 3, '#ffffff'); }
};
/** Encima de los guardias y de los pollitos: el vapor, los truenos, las rayas del freno, el silbato, las estrellas del jefe abierto y tu boleto. */
export function pintaEncimaJefe(c: Pincel, sala: RoomContent, f: number, quieto: boolean, yo: { x: number; y: number }) {
  const a = sala.acto; if (!a) return; c.save();
  for (const v of a.vapor ?? []) if (v.avisa <= 0) { const p = Math.min(1, (VAPOR.dura - v.dura) / 10, v.dura / 14); for (const i of v.lineas) { const y = T + (i + .5) * altoLinea(); c.globalAlpha = .42 * p; r(c, T, y - VAPOR.alto / 2 + 3, AN - T * 2, VAPOR.alto - 6, '#ffffff'); for (let x = T + 8; x < AN - T; x += 15) { const g = quieto ? 0 : Math.sin(f * .28 + x * .7 + i) * 4; c.globalAlpha = .8 * p; disco(c, x, y + g, 13 + (x % 2) * 3, x % 4 < 2 ? '#ffffff' : '#e3e0f4'); } c.globalAlpha = .9 * p; r(c, T, y - VAPOR.alto / 2, AN - T * 2, 2, ROSA); r(c, T, y + VAPOR.alto / 2 - 2, AN - T * 2, 2, ROSA); } }
  for (const v of a.truenos ?? []) if (v.avisa <= 0) { const p = 1 - v.dura / 16; c.globalAlpha = 1 - p * .8; disco(c, v.x, v.y, v.r * (.5 + p * .5), ROJO); disco(c, v.x, v.y, v.r * (.42 + p * .46), '#ff9a3d'); disco(c, v.x, v.y, v.r * (.3 + p * .3), LUZ); if (p < .5) disco(c, v.x, v.y, v.r * .22, '#ffffff'); }
  if (a.freno && a.freno.avisa <= 0 && !quieto) { c.globalAlpha = .5; for (let i = 0; i < 16; i++) r(c, T + ((i * 137 + f * 23) % (AN - T * 2)), T + 14 + (i * 53) % (AL - T * 2 - 20), 34, 2, CREMA); }
  if (a.silba) { const p = 1 - a.silba.t / SILBATO.dura, k = a.silba.tuyo ? LUZ : ROSA, l = sala.enemies.find(q => q.cosa?.cual === 'silbato'); if (l) { const x = l.x + l.size / 2, y = l.y; for (const d of [0, .3]) { const u = p - d; if (u <= 0) continue; c.globalAlpha = (1 - u) * .7; c.strokeStyle = k; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 14 + u * 150, 0, Math.PI * 2); c.stroke(); } } }
  c.globalAlpha = 1; for (const q of sala.enemies) if (q.isBoss && abierto(q)) {
    const x = q.x + q.size / 2, y = q.y + q.size / 2 - 50; for (let i = 0; i < 4; i++) { const g = (quieto ? 0 : f * .07) + i * Math.PI / 2, X = x + Math.cos(g) * 24, Y = y + Math.sin(g) * 7; r(c, X - 1, Y - 4, 3, 9, INK); r(c, X - 4, Y - 1, 9, 3, INK); r(c, X, Y - 3, 1, 7, LUZ); r(c, X - 3, Y, 7, 1, LUZ); r(c, X - 1, Y - 1, 3, 3, ORO); }
    const d = 34 + (quieto ? 0 : Math.sin(f * .2) * 3); c.globalAlpha = .9; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const X = x + sx * d, Y = q.y + q.size / 2 + sy * d * .8; for (const [w, k] of [[4, INK], [2, LUZ]] as const) { r(c, X - (sx > 0 ? 9 : 0), Y - w / 2, 9, w, k); r(c, X - w / 2, Y - (sy > 0 ? 9 : 0), w, 9, k); } } c.globalAlpha = 1;
  }
  const b = a.boleto; if (b && b.pega <= 0) globo(c, yo.x, Math.max(T - 20, yo.y - 50), b.fila, 1 - b.falta / b.total, b.cambio > 0, f, Math.sign(b.fila - filaDe(yo.y + 8))); c.restore();
}

/** Las balas de los jefes, centradas en (0, 0). Dice si era una de ellas. */
export function pintaBalaJefe(c: Pincel, tipo: string, f: number): boolean {
  if (tipo === 'boleto') { r(c, -7, -5, 14, 10, ROJO); r(c, -6, -4, 12, 8, CREMA); r(c, -6, -1, 1, 2, ROJO); r(c, 5, -1, 1, 2, ROJO); r(c, -4, -2, 4, 1, '#d9b98a'); r(c, -4, 0, 3, 1, '#d9b98a'); r(c, 1, -2, 3, 4, ROSA); return true; }
  if (tipo === 'carbon') { const g = Math.floor(f / 4) % 2; elipse(c, 0, 0, 7, 7, ROJO); elipse(c, 0, 0, 5.8, 5.8, '#ffb04a'); elipse(c, 0, 0, 4.6, 4.6, CREMA); r(c, -3 + g, -2, 3, 2, '#3c3654'); r(c, 1, g, 2, 2, '#3c3654'); r(c, -1, 2, 2, 1, '#3c3654'); return true; }
  if (tipo === 'palanca') { c.save(); c.rotate(f * .32); r(c, -12, -4, 22, 8, ROJO); r(c, -11, -3, 20, 6, INK); r(c, -10, -2, 18, 4, '#b4b8d8'); r(c, -10, -2, 18, 1, '#ffffff'); disco(c, 11, 0, 7, ROJO); disco(c, 11, 0, 5, ROSA); r(c, 8, -3, 3, 2, '#ffffff'); c.restore(); return true; }
  return false;
}
