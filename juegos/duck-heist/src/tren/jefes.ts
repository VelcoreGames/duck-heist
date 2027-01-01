// Los cuatro jefes del tren. Cada uno con su idea: las maletas que tapan y vuelan, el boleto con tu fila, las tres campanas y las
// palancas de la máquina. Lo que sacan (maletas, campanas, palancas) son cosas de la sala con vida propia: se les tira igual que a un
// guardia, pero no cuentan como guardias. El motor presta lo que se puede hacer en la sala; aquí solo se decide.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../game/constants';
import { gameRandom as azar } from '../game/random';
import type { Enemy, RoomContent } from '../game/types';
import type { Golpe } from '../jefes/golpes';
import { dormido, enciende } from './gente';

export type Palanca = 'vapor' | 'freno' | 'silbato';
/** Una cosa de un jefe. `t` es su reloj; `de` y `a`, el camino que va recorriendo. */
export interface Cosa {
  que: 'maleta' | 'campana' | 'palanca'; hace: 'quieta' | 'vuela' | 'sirve' | 'tapa' | 'mueve' | 'lista' | 'truena'; t: number;
  /** Maleta: qué trae, si trae algo, y de qué color es. */ premio?: 'monedas' | 'corazon'; color?: number;
  /** Campana: si es la que echó humo. */ buena?: boolean; de?: { x: number; y: number }; a?: { x: number; y: number }; arriba?: number; total?: number;
  cual?: Palanca;
}
/** Lo que un jefe tiene andando en la sala y es de todos los que juegan. */
export interface Acto {
  /** La fila que te tocó, cuánto falta para el silbatazo y cuánto le queda al golpe. `cambio` marca que se acaba de cambiar. */
  boleto?: { fila: number; falta: number; total: number; pega: number; cambia: number; cambio: number; /** A qué fila se va a cambiar. Se decide al darlo, para que a todos les cambie a la misma. */ otra?: number };
  /** Campanas malas que ya van a tronar. */ truenos?: { x: number; y: number; r: number; avisa: number; total: number; dura: number }[];
  /** `suyo`: lo soltó él, y a él no le quema. */ vapor?: { lineas: number[]; avisa: number; total: number; dura: number; suyo?: boolean; dados?: number[] }[];
  freno?: { avisa: number; total: number; dura: number; dados?: number[] };
  /** El silbato que está sonando y de quién es. */ silba?: { t: number; tuyo: boolean };
  caldera?: { x: number; y: number; w: number; h: number }; palancas?: { cual: Palanca; x: number; y: number }[]; sinFreno?: boolean;
  /** Lo que avisa y pega un jefe de los de siempre (src/jefes/golpes.ts). */ golpes?: Golpe[];
  /** Corazones que ya soltaron las maletas. */ corazones?: number;
  /** Cuadros desde lo último que aventó mientras tanto, y cuántas van. */ fondo?: number; van?: number;
}

/** Lo que el motor le presta al jefe. */
export interface ManosJefe {
  x: number; y: number; /** Hacia dónde va caminando a quien persigue. */ vx: number; vy: number; paso: number; /** Qué tan largo descansa entre una cosa y otra. */ ritmo: number; /** Qué tan seguido ataca según la dificultad: 1 en Normal. */ prisa: number;
  mueve(dx: number, dy: number): void; tira(ang: number, vel: number, tipo: string): void; avisa(que: 'aim' | 'charge'): void; suena(que: Suena): void; tiembla(n: number): void;
  chispa(x: number, y: number, n: number, color: string): void; nace(size: number, vida: number, x: number, y: number, cosa: Cosa): Enemy; llama(quienes: string[], tope: number): void;
  lastima(q: Enemy, dmg: number): void; suelta(x: number, y: number, que: 'monedas' | 'corazon'): void; /** ¿Le falta vida a alguien? */ herido: boolean;
}
export type Suena = 'maletas' | 'tope' | 'silbatazo' | 'perfora' | 'campana' | 'destapa' | 'truena' | 'vapor' | 'silbato' | 'freno' | 'caldera' | 'palanca';

const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), entero = (n: number) => Math.floor(azar() * n);
export const medio = (q: Enemy) => ({ x: q.x + q.size / 2, y: q.y + q.size / 2 });
const mira = (q: Enemy, m: ManosJefe) => { const c = medio(q), dx = m.x - c.x, dy = m.y - c.y; return { c, a: Math.atan2(dy, dx), d: Math.hypot(dx, dy) }; };

/** A dónde tirarle: una sí a donde está y otra no, a donde va a estar. */
const tino = (q: Enemy, m: ManosJefe, i: number, vel: number) => { const { a, c, d } = mira(q, m); if (i % 2) return a; const k = Math.min(70, d / vel) * .85; return Math.atan2(entre(m.y + m.vy * k, T, AL - T) - c.y, entre(m.x + m.vx * k, T, AN - T) - c.x); };

// ---- las cosas de los jefes
export const esCosa = (q: Pick<Enemy, 'behavior'>) => q.behavior === 'cosa';
export const cosasDe = (c: RoomContent, que?: Cosa['que']) => c.enemies.filter(q => q.cosa && (!que || q.cosa.que === que));
/** Ahorita no le pasa nada: los tiros la cruzan. */
export const intocable = (q: Enemy) => !!q.cosa && (q.cosa.que === 'campana' ? q.cosa.hace !== 'lista' : q.cosa.que === 'palanca' && q.cosa.t > 0);
/** A esto no se le apunta solo, ni lo siguen las balas: hay que escogerlo. */
export const noSeApunta = (q: Enemy) => dormido(q) || q.cosa?.que === 'campana' || q.cosa?.que === 'palanca';
/** Tocarla no lastima: solo la maleta que va volando. */
export const noPega = (q: Enemy) => !!q.cosa && q.cosa.hace !== 'vuela';

/** Empieza otra cosa, desde cero. */
export const empieza = (q: Enemy, hace: string) => { q.hace = hace; q.turno = 0; q.telegraph = 0; };
const PLAN: Record<string, string[][]> = {
  el_maletero: [['pared', 'lanza', 'embiste'], ['pared', 'embiste', 'lanza'], ['pared', 'lanza', 'embiste']],
  la_inspectora: [['boleto', 'abanico', 'perfora'], ['boleto', 'perfora', 'abanico'], ['boleto', 'abanico', 'perfora']],
  chef_campana: [['campanas', 'crepas', 'platos'], ['campanas', 'platos', 'crepas'], ['campanas', 'crepas', 'platos']],
  el_maquinista: [['jala', 'paletea', 'escupe'], ['jala', 'escupe', 'jala', 'paletea'], ['jala', 'avienta', 'paletea', 'jala', 'escupe']],
};
export const planDe = (tipo: string, fase: number) => PLAN[tipo]?.[fase] ?? [];
/** Lo que descansa entre una cosa y otra, por fase. */
export const PAUSA = [38, 30, 24];
/** Haga lo que haga, cada tantos cuadros te avienta algo. En Normal, uno cada segundo y medio; en Loco, dos y medio. */
export const FONDO = { cada: 95, sube: 3.4 };
export const cadaFondo = (prisa: number) => Math.round(FONDO.cada / Math.max(.4, 1 + FONDO.sube * (prisa - 1)));
const TIRA: Record<string, string> = { el_maletero: 'carta', la_inspectora: 'boleto', chef_campana: 'plato', el_maquinista: 'carbon' }, CALLA = ['embiste', 'perfora'];
function fondo(q: Enemy, c: RoomContent, m: ManosJefe) {
  const a = c.acto!, n = a.fondo = (a.fondo ?? 0) + 1; if (CALLA.includes(q.hace!) || n < cadaFondo(m.prisa)) return; a.fondo = 0; a.van = (a.van ?? 0) + 1;
  const r = tino(q, m, a.van, 2.9); for (const g of [-.1, .1]) m.tira(r + g, 2.9, TIRA[q.bossType!]);
}
/** Con el jefe abierto, cada golpe vale más. */
export const ABIERTO = { doble: 1.5, campana: 130, caldera: 240 };
export const abierto = (q: Enemy) => (q.abierto ?? 0) > 0;
const abre = (q: Enemy, cuanto: number) => { q.turnoAbierto = q.abierto = Math.max(q.abierto ?? 0, cuanto); empieza(q, 'abierto'); };

/** Se queda más o menos a esa distancia, dándote la vuelta. */
function ronda(q: Enemy, m: ManosJefe, lejos: number, cuanto = 1) {
  const { a, d, c } = mira(q, m), r = entre((d - lejos) / 50, -1, 1); if (Math.abs(q.burstDelay) !== 1) q.burstDelay = q.id % 2 ? 1 : -1;
  if (c.x < T * 2.2 || c.y < T * 2.2 || c.x > AN - T * 2.2 || c.y > AL - T * 2.2) { if (q.moveTimer <= 0) { q.burstDelay *= -1; q.moveTimer = 60; } } if (q.moveTimer > 0) q.moveTimer--;
  const lado = Math.abs(r) > .8 ? .35 : .8; m.mueve((Math.cos(a) * r - Math.sin(a) * q.burstDelay * lado) * m.paso * cuanto, (Math.sin(a) * r + Math.cos(a) * q.burstDelay * lado) * m.paso * cuanto);
}
/** Camina a un punto. Dice si ya llegó. */
function va(q: Enemy, m: ManosJefe, x: number, y: number, vel: number) { const c = medio(q), d = Math.hypot(x - c.x, y - c.y); if (d < vel + 2) return true; m.mueve((x - c.x) / d * vel, (y - c.y) / d * vel); return false; }

/** La pose de cada cosa que hacen: cómo se prepara, cómo la suelta y en cuántos cuadros. */
const POSE: Record<string, [string, string, number]> = {
  pared: ['alza', 'pega', 26], lanza: ['atrasa', 'suelta', 20], embiste: ['rasca', 'corre', 40], boleto: ['alza', 'pega', 26], abanico: ['atrasa', 'suelta', 18], perfora: ['junta', 'clava', 26],
  campanas: ['alza', 'pose', 60], crepas: ['atrasa', 'suelta', 22], platos: ['lado', 'barre', 20], jala: ['jala', 'jala', 40], paletea: ['alza', 'pega', 24], escupe: ['atrasa', 'suelta', 22], avienta: ['atrasa', 'suelta', 18],
};
/** Un cuadro de un jefe del tren: lo que hace y la pose en la que va. */
export function piensaJefe(q: Enemy, c: RoomContent, m: ManosJefe) {
  piensa(q, c, m); const p = POSE[q.hace!], x = medio(q).x; if (q.abierto) { q.gesto = 'mareo'; q.gestoK = 1 - q.abierto / Math.max(1, q.turnoAbierto ?? q.abierto); return; }
  if (!p) { q.gesto = undefined; q.gestoK = 0; if (Math.abs(m.x - x) > 14) q.voltea = m.x > x; return; }
  if (q.telegraph > 0) { q.gesto = p[0]; q.gestoK = Math.min(1, q.telegraph); if (Math.abs(m.x - x) > 14) q.voltea = m.x > x; return; }
  q.gestoK = q.gesto === p[1] ? (q.gestoK ?? 0) + 1 / p[2] : 0; if (q.gestoK > 1) q.gestoK = p[2] > 22 && q.hace !== 'jala' ? 1 : 0; q.gesto = p[1]; if (q.gesto === 'corre' && Math.abs(Math.cos(q.moveAngle)) > .2) q.voltea = Math.cos(q.moveAngle) > 0;
}
/** Lo corre solo quien abrió la sala. */
function piensa(q: Enemy, c: RoomContent, m: ManosJefe) {
  const f = q.bossPhase, acto = c.acto ??= {};
  // Abierto se queda abierto: ganarse otra fase no te quita los segundos que te ganaste.
  if (q.abierto) { q.abierto--; q.telegraph = 0; if (!q.abierto) empieza(q, 'pasea'); return; }
  // Fase nueva: guarda lo que traía a medias y arranca de nuevo.
  if (q.burst !== f || !q.hace) { if (q.burst !== f && q.hace) recoge(c, m); q.burst = f; q.bossAttackIndex = -1; empieza(q, 'pasea'); if (f === 2 && q.bossType === 'el_maquinista') sinFreno(c, m); }
  fondo(q, c, m); const t = q.turno = (q.turno ?? 0) + 1;
  if (q.hace === 'pasea') {
    ronda(q, m, 150, .8 + f * .15); q.telegraph = 0; if (t < PAUSA[f] * m.ritmo) return;
    const l = planDe(q.bossType, f); q.bossAttackIndex = (q.bossAttackIndex ?? -1) + 1; empieza(q, l[q.bossAttackIndex % l.length]); return;
  }
  if (HACE[q.hace!]?.(q, c, m, t, f, acto)) empieza(q, 'pasea');
}
type Hace = (q: Enemy, c: RoomContent, m: ManosJefe, t: number, f: number, acto: Acto) => boolean | void;

// ---- El Maletero: una pared de maletas que para tus tiros y luego se te viene encima. Rómpele una y pasas; una brilla y trae premio.
export const PARED = { aviso: 44, espera: [100, 88, 76], vel: [3, 3.2, 3.4], vida: 18, talla: 30, hueco: [2, 1, 1] };
export const LANZA = { aviso: 26, cada: 20, cuantas: [6, 7, 8], vel: 4.4 };
export const EMBISTE = { aviso: 38, corre: 40, vel: 4.7, cansa: 58, veces: [2, 2, 3] };
const FILAS_MALETA = 9, CORAZONES = 2;
function columna(c: RoomContent, m: ManosJefe, x: number, dir: number, hueco: number, premio: boolean) {
  const en = entero(FILAS_MALETA - hueco + 1), filas = [...Array(FILAS_MALETA).keys()].filter(i => i < en || i >= en + hueco), con = premio ? filas[entero(filas.length)] : -1;
  for (const i of filas) {
    const q = m.nace(PARED.talla, PARED.vida, x, T + T / 2 + i * T, { que: 'maleta', hace: 'quieta', t: 0, color: entero(4) }); q.vx = dir;
    if (i === con) { const corazon = m.herido && (c.acto!.corazones ?? 0) < CORAZONES && azar() < .4; q.cosa!.premio = corazon ? 'corazon' : 'monedas'; if (corazon) c.acto!.corazones = (c.acto!.corazones ?? 0) + 1; }
  }
}
const pared: Hace = (q, c, m, t, f) => {
  const x = medio(q).x, dir = m.x < x ? -1 : 1, sale = PARED.aviso, vuela = sale + PARED.espera[f]; q.telegraph = t < sale ? t / sale : 0; if (t === 1) m.avisa('charge');
  if (t === sale) {
    const cerca = entre(x + dir * (q.size / 2 + 26), T * 2, AN - T * 2); columna(c, m, cerca, dir, PARED.hueco[f], true); m.suena('maletas'); m.tiembla(3);
    if (f === 1) columna(c, m, entre(cerca + dir * 64, T * 2, AN - T * 2), dir, 1, false);
    if (f === 2) { const otra = dir < 0 ? T * 1.6 : AN - T * 1.6; if (Math.abs(m.x - otra) > 90) columna(c, m, otra, -dir, 1, false); }
  }
  // Mientras la pared espera, te avienta otras por encima.
  if (t > sale && t < vuela - 10 && (t - sale) % 34 === 0) avienta1(q, m, (t - sale) / 34 + 1);
  if (t === vuela - 24) m.avisa('charge');
  if (t !== vuela) return t > vuela + 26; for (const g of cosasDe(c, 'maleta')) if (g.cosa!.hace === 'quieta') { g.cosa!.hace = 'vuela'; g.cosa!.t = 0; g.vx = Math.sign(g.vx) * PARED.vel[f]; } m.suena('maletas');
};
function avienta1(q: Enemy, m: ManosJefe, i: number) { const { c } = mira(q, m), a = tino(q, m, i, LANZA.vel), g = m.nace(24, 14, c.x + Math.cos(a) * 24, c.y + Math.sin(a) * 24, { que: 'maleta', hace: 'vuela', t: 0, color: entero(4) }); g.vx = Math.cos(a) * LANZA.vel; g.vy = Math.sin(a) * LANZA.vel; m.suena('maletas'); }
const lanza: Hace = (q, _c, m, t, f) => {
  const n = LANZA.cuantas[f], i = (t - LANZA.aviso) / LANZA.cada; q.telegraph = t < LANZA.aviso ? t / LANZA.aviso : 0; if (t === 1) m.avisa('aim'); if (t > LANZA.aviso) ronda(q, m, 160, .5);
  if (i >= 0 && i < n && Number.isInteger(i)) avienta1(q, m, i);
  return i >= n + 1;
};
const embiste: Hace = (q, _c, m, t, f) => {
  const ida = EMBISTE.aviso + EMBISTE.corre + 14, n = Math.floor((t - 1) / ida), k = (t - 1) % ida + 1; if (n >= EMBISTE.veces[f]) { q.telegraph = 0; q.recover = 2; return t > ida * EMBISTE.veces[f] + EMBISTE.cansa; }
  if (k === 1) m.avisa('charge'); if (k <= EMBISTE.aviso) { q.telegraph = k / EMBISTE.aviso; if (k < EMBISTE.aviso - 8) q.moveAngle = mira(q, m).a; return; }
  q.telegraph = 0; if (k > EMBISTE.aviso + EMBISTE.corre) return; const { x, y } = q, r = q.moveAngle; m.mueve(Math.cos(r) * EMBISTE.vel, Math.sin(r) * EMBISTE.vel); q.moveAngle = r;
  if (Math.hypot(q.x - x, q.y - y) < 1 && k < EMBISTE.aviso + EMBISTE.corre) { m.suena('tope'); m.tiembla(4); q.turno = (n + 1) * ida; }
};

// ---- La Inspectora: tu boleto trae una fila. Al silbatazo perfora las demás.
export const FILAS = 3, LETRAS = ['A', 'B', 'C'];
export const BOLETO = { falta: [165, 135, 150], otra: 104, pega: 26, cambia: .46 };
/** En qué fila del vagón está esa altura. */
export const filaDe = (y: number) => entre(Math.floor((y - T) / ((AL - T * 2) / FILAS)), 0, FILAS - 1);
export const altoFila = () => (AL - T * 2) / FILAS;
const boleto: Hace = (q, _c, m, t, f, acto) => {
  const dame = (fila: number, falta: number) => { acto.boleto = { fila, falta, total: falta, pega: 0, cambia: f === 2 ? Math.round(falta * BOLETO.cambia) : 0, cambio: 0, otra: f < 2 ? undefined : fila === 1 ? (azar() < .5 ? 0 : 2) : 1 }; m.avisa('aim'); };
  if (t === 1) { const ya = filaDe(m.y), otras = [0, 1, 2].filter(i => i !== ya); dame(azar() < .75 ? otras[entero(2)] : ya, Math.round(BOLETO.falta[f] * Math.max(.88, Math.min(1.15, m.ritmo)))); q.recover = 0; return; }
  const b = acto.boleto; if (!b) return true; ronda(q, m, 170, .6); q.telegraph = b.falta > 0 && b.falta < 34 ? 1 - b.falta / 34 : 0;
  // Mientras esperas, te distrae con unos cuantos papelitos.
  if (t % (f ? 36 : 44) === 0 && b.falta > 24) { const a = tino(q, m, t / (f ? 36 : 44) + 1, 2.7); for (const g of [[-.12, .12], [-.24, 0, .24], [-.36, -.12, .12, .36]][f]) m.tira(a + g, 2.7, 'boleto'); }
  if (b.pega > 0 || b.falta > 0) return; if (f === 1 && q.recover !== 1) { q.recover = 1; dame((b.fila + (azar() < .5 ? 1 : 2)) % FILAS, BOLETO.otra + (b.fila !== 1 ? 14 : 0)); return; }
  acto.boleto = undefined; q.recover = 0; return true;
};
const abanico: Hace = (q, _c, m, t, f) => {
  const cada = 30 - f * 3, i = (t - 26) / cada, n = 4 + (f ? 1 : 0); q.telegraph = t < 26 ? t / 26 : 0; if (t === 1) m.avisa('aim'); ronda(q, m, 170, .7);
  if (i >= 0 && i < n && Number.isInteger(i)) { const a = tino(q, m, i, 3.1), k = 2 + f; for (let j = -k; j <= k; j++) m.tira(a + (j + (i % 2 ? .5 : 0)) * .19, 3.1, 'boleto'); }
  if (f === 2 && i === n) for (let j = 0; j < 14; j++) m.tira(j / 14 * Math.PI * 2, 2.4, 'boleto'); return i >= n + .7;
};
export const PERFORA = { aviso: 28, corre: 24, vel: 5.2, veces: [2, 3, 3], cansa: 46 };
const perfora: Hace = (q, _c, m, t, f) => {
  const ida = PERFORA.aviso + PERFORA.corre, n = Math.floor((t - 1) / ida), k = (t - 1) % ida + 1; if (n >= PERFORA.veces[f]) { q.telegraph = 0; return t > ida * PERFORA.veces[f] + PERFORA.cansa; }
  if (k === 1) m.avisa('charge'); if (k <= PERFORA.aviso) { q.telegraph = k / PERFORA.aviso; if (k < PERFORA.aviso - 6) q.moveAngle = mira(q, m).a; return; }
  q.telegraph = 0; const r = q.moveAngle; m.mueve(Math.cos(r) * PERFORA.vel, Math.sin(r) * PERFORA.vel); q.moveAngle = r; if (k === ida) m.suena('perfora');
};

// ---- Chef Campana: la que echa humo antes de taparse es la buena. Las otras dos truenan.
export const CAMPANAS = { sirve: 78, tapa: 16, vueltas: [3, 5, 7], tarda: [38, 29, 22], lista: 290, separa: 96, vida: 20, talla: 30, quita: .1, avisa: 30, r: 58 };
const campanas: Hace = (q, c, m, t, f, acto) => {
  const y = AL / 2 + 14, tapa = CAMPANAS.sirve + CAMPANAS.tapa, tarda = CAMPANAS.tarda[f], gira = tapa + tarda * CAMPANAS.vueltas[f], l = cosasDe(c, 'campana');
  if (t === 1) { const cx = entre(m.x, T * 2.4 + CAMPANAS.separa, AN - T * 2.4 - CAMPANAS.separa), buena = entero(3); for (let i = 0; i < 3; i++) m.nace(CAMPANAS.talla, CAMPANAS.vida, cx + (i - 1) * CAMPANAS.separa, y, { que: 'campana', hace: 'sirve', t: 0, buena: i === buena }); m.suena('campana'); return; }
  if (!l.length) return true; const cx = l.reduce((s, g) => s + medio(g).x, 0) / l.length; if (t < gira) va(q, m, cx, T * 2.9, 2.4); q.telegraph = 0;
  if (t === CAMPANAS.sirve) { for (const g of l) g.cosa!.hace = 'tapa'; m.suena('destapa'); }
  if (t >= tapa && t < gira && (t - tapa) % tarda === 0) {
    const [a, b] = [[0, 1], [1, 2], [0, 2]][entero(3)].map(i => [...l].sort((p, o) => p.x - o.x)[i]); if (a && b) for (const [g, h, s] of [[a, b, -1], [b, a, 1]] as const) Object.assign(g.cosa!, { hace: 'mueve', t: 0, total: tarda, de: { x: g.x, y: g.y }, a: { x: h.x, y: h.y }, arriba: s });
    m.suena('campana');
  }
  if (t === gira) for (const g of l) g.cosa!.hace = 'lista';
  if (t > 30 && t < gira) { if (t % [46, 40, 34][f] === 0) { const a = tino(q, m, Math.floor(t / 40), 2.7); for (const g of f ? [-.24, 0, .24] : [-.12, .12]) m.tira(a + g, 2.7, 'plato'); } return; }
  if (t < gira) return; const va2 = t - gira, tira = [48, 40, 34][f]; ronda(q, m, 190, .6); q.telegraph = va2 % tira > tira - 20 ? (va2 % tira - tira + 20) / 20 : 0;
  if (va2 % tira === 0 && va2) { const a = tino(q, m, va2 / tira + 1, 2.9); for (const g of f ? [-.36, -.12, .12, .36] : [-.24, 0, .24]) m.tira(a + g, 2.9, 'plato'); }
  // Se acabó el tiempo: la buena se la lleva y las malas truenan.
  if (va2 >= CAMPANAS.lista) { for (const g of l) if (g.cosa!.buena) quita(c, g, m, '#dfe4f2'); else truena(c, g, acto, m); return true; }
  return !l.some(g => g.cosa!.buena);
};
function truena(c: RoomContent, g: Enemy, acto: Acto, m: ManosJefe) { const p = medio(g); (acto.truenos ??= []).push({ ...p, r: CAMPANAS.r, avisa: CAMPANAS.avisa, total: CAMPANAS.avisa, dura: 16 }); m.avisa('charge'); fuera(c, g); }
const crepas: Hace = (q, c, m, t, f) => {
  const n = 2 + f, i = (t - 30) / 34; q.telegraph = t < 30 ? t / 30 : 0; if (t === 1) m.avisa('aim'); ronda(q, m, 170, .5); if (!(i >= 0 && i < 4 && Number.isInteger(i))) return i >= 5;
  const p = medio(q), g = azar() * Math.PI * 2; enciende(c, m.x, m.y, { r: 25, avisa: 46, dura: 170, de: 'crepa', desde: { x: p.x, y: p.y - 16 } });
  for (let k = 1; k < n; k++) enciende(c, m.x + Math.cos(g + k * Math.PI * 2 / (n - 1)) * 78, m.y + Math.sin(g + k * Math.PI * 2 / (n - 1)) * 66, { r: 23, avisa: 46, dura: 170, de: 'crepa', desde: { x: p.x, y: p.y - 16 } });
};
const platos: Hace = (q, _c, m, t, f) => {
  const cada = 34 - f * 4, i = (t - 26) / cada, n = 4 + f; q.telegraph = t < 26 ? t / 26 : 0; if (t === 1) m.avisa('aim'); ronda(q, m, 160, .8);
  if (i >= 0 && i < n && Number.isInteger(i)) { const a = tino(q, m, i, 3), k = f ? 3 : 2; for (let j = -k; j <= k; j++) m.tira(a + j * .22, 3, 'plato'); } return i >= n + .7;
};

// ---- El Maquinista: vapor, freno y silbato. Las palancas son de quien las jale primero, y lo que hacen le toca a todos.
export const PALANCA = { vida: 20, talla: 24, jala: 34, descansa: 430, camina: 150 };
export const VAPOR = { lineas: 5, alto: 40, avisa: 56, dura: 66, jefe: .05, guardia: 26 };
export const FRENO = { avisa: 50, tuyo: 24, dura: 30, vel: 5.4, jefe: 10, alcance: 9 * T, quita: .05 };
export const SILBATO = { aturde: 190, dura: 60 };
export const altoLinea = () => (AL - T * 2) / VAPOR.lineas;
export const lineaDe = (y: number) => entre(Math.floor((y - T) / altoLinea()), 0, VAPOR.lineas - 1);
/** La cabina, lista desde que entras: la caldera al frente y las tres palancas en la pared. */
export function preparaJefe(tipo: string, c: RoomContent, nace: ManosJefe['nace']) {
  if (tipo !== 'el_maquinista') return; const cx = AN / 2, sep = entre(AN * .16, 84, 150), acto = c.acto ??= {};
  acto.caldera = { x: AN - T - 70, y: AL / 2 - 50, w: 70, h: 96 }; acto.palancas = (['vapor', 'freno', 'silbato'] as const).map((cual, i) => ({ cual, x: cx - 26 + (i - 1) * sep, y: T + 20 }));
  for (const p of acto.palancas) nace(PALANCA.talla, PALANCA.vida, p.x, p.y, { que: 'palanca', hace: 'lista', t: 0, cual: p.cual });
}
/** ¿Está parado frente a la caldera? Ahí el freno lo estampa. */
export function frenteCaldera(q: Enemy, acto?: Acto) { const k = acto?.caldera; if (!k) return false; const p = medio(q); return p.x < k.x && k.x - p.x < FRENO.alcance && p.y > k.y - 4 && p.y < k.y + k.h + 4; }
const palancas = (c: RoomContent) => cosasDe(c, 'palanca');
function jalon(c: RoomContent, g: Enemy, tuyo: boolean, m: ManosJefe) {
  const acto = c.acto ??= {}, jefe = c.enemies.find(q => q.isBoss), otras = (sin: number[]) => [...Array(VAPOR.lineas).keys()].filter(i => !sin.includes(i)); g.cosa!.t = PALANCA.descansa; g.hp = g.maxHp; m.suena('palanca');
  if (g.cosa!.cual === 'vapor') {
    const el = jefe ? lineaDe(medio(jefe).y) : 0, tu = lineaDe(m.y), f = jefe?.bossPhase ?? 0, l = acto.vapor ??= [], echa = (lineas: number[], avisa: number) => l.push({ lineas, avisa, total: avisa, dura: VAPOR.dura, ...tuyo ? {} : { suyo: true } });
    // El tuyo va a donde está él. El suyo, a donde estás tú, y siempre deja libre una línea de junto; luego viene lo contrario.
    if (tuyo) echa([el, el === 0 ? 1 : el === 4 ? 3 : el + (azar() < .5 ? -1 : 1)], VAPOR.avisa - 20);
    else { const libre = tu === 0 ? 1 : tu === VAPOR.lineas - 1 ? tu - 1 : tu + (azar() < .5 ? -1 : 1), una = [tu, ...otras([tu, libre]).sort(() => azar() - .5).slice(0, f ? 2 : 1)]; echa(una, VAPOR.avisa); if (f) echa(otras(una), VAPOR.avisa + VAPOR.dura + 10); }
  } else if (g.cosa!.cual === 'silbato') {
    acto.silba = { t: SILBATO.dura, tuyo }; m.suena('silbato');
    if (tuyo) { for (const q of c.enemies) if (!q.isBoss && !q.cosa) { q.stunned = Math.max(q.stunned ?? 0, SILBATO.aturde); q.telegraph = 0; q.windup = 0; q.chargeTimer = 0; } if (jefe && !abierto(jefe)) { jefe.stunned = Math.max(jefe.stunned ?? 0, 50); jefe.telegraph = 0; } }
    else for (let i = 0; i < 2; i++) m.llama(i ? ['policia_rapido', 'policia_porra'] : ['carbonero', 'policia_rapido'], 3 + (jefe?.bossPhase ?? 0));
  } else { acto.freno = { avisa: tuyo ? FRENO.tuyo : FRENO.avisa, total: tuyo ? FRENO.tuyo : FRENO.avisa, dura: FRENO.dura, dados: [] }; m.avisa('charge'); }
}
const jala: Hace = (q, c, m, t) => {
  const libres = palancas(c).filter(g => !g.cosa!.t); let g = c.enemies.find(o => o.id === q.par?.id);
  if (t === 1 || !g) { if (!libres.length) return true; g = libres[(q.bossAttackIndex ?? 0) % libres.length]; q.par = { id: g.id, lado: 0, echado: false }; q.recover = 0; }
  // Se la ganaste: se queda con las ganas.
  if (g.cosa!.t) { q.telegraph = 0; q.par = undefined; return true; }
  const p = medio(g); if (!q.recover) { if (t % (52 - q.bossPhase * 8) === 0) { const a = tino(q, m, Math.floor(t / 30), 3); for (const s of q.bossPhase ? [-.2, 0, .2] : [-.1, .1]) m.tira(a + s, 3, 'carbon'); } if (va(q, m, p.x, p.y + q.size / 2 + 18, Math.max(2.3, m.paso * 1.7)) || t > PALANCA.camina) { q.recover = 1; q.turno = 2; m.avisa('charge'); } return; }
  q.telegraph = Math.min(1, t / PALANCA.jala); if (t < PALANCA.jala) return; q.recover = 0; q.par = undefined; q.telegraph = 0; jalon(c, g, false, m); return true;
};
const paletea: Hace = (q, c, m, t, f) => {
  const i = (t - 30) / 40, n = 2 + (f ? 1 : 0); q.telegraph = t < 30 ? t / 30 : 0; if (t === 1) m.avisa('aim'); ronda(q, m, 160, .5); if (!(i >= 0 && i < n && Number.isInteger(i))) return i >= n;
  const p = medio(q), k = 5 + f, desde = { x: p.x + 14, y: p.y - 18 }, g = azar() * Math.PI; enciende(c, m.x, m.y, { r: 14, avisa: 44, dura: 140, de: 'brasa', desde });
  for (let j = 0; j < k; j++) enciende(c, m.x + Math.cos(g + j / k * Math.PI * 2) * (48 + i * 26), m.y + Math.sin(g + j / k * Math.PI * 2) * (42 + i * 20), { r: 14, avisa: 44, dura: 140, de: 'brasa', desde });
};
const escupe: Hace = (q, _c, m, t, f) => {
  const cada = 16, i = (t - 30) / cada, n = 7 + f * 2; q.telegraph = t < 30 ? t / 30 : 0; if (t === 1) { m.avisa('aim'); q.moveAngle = mira(q, m).a; } if (!(i >= 0 && i < n && Number.isInteger(i))) return i >= n + 1;
  const a = tino(q, m, i, 3.3) + Math.sin(i * 1.3) * .4; for (const g of [-.22, 0, .22]) m.tira(a + g, 3.3, 'carbon');
};
const avienta: Hace = (q, _c, m, t) => { q.telegraph = t < 34 ? t / 34 : 0; if (t === 1) m.avisa('charge'); if (t === 34 || t === 64 || t === 94) { m.tira(tino(q, m, t === 64 ? 1 : 0, 5.6), 5.6, 'palanca'); m.suena('palanca'); } return t > 150; };
/** Fase tres: arranca el freno. El tren ya no se detiene. */
function sinFreno(c: RoomContent, m: ManosJefe) { const g = palancas(c).find(q => q.cosa!.cual === 'freno'); if (g) { const p = medio(g); m.chispa(p.x, p.y, 16, '#ffd45e'); fuera(c, g); m.suena('caldera'); m.tiembla(5); } c.acto!.sinFreno = true; c.acto!.freno = undefined; }

const HACE: Record<string, Hace> = { pared, lanza, embiste, boleto, abanico, perfora, campanas, crepas, platos, jala, paletea, escupe, avienta };

// ---- lo que les pasa a las cosas
const fuera = (c: RoomContent, g: Enemy) => { const i = c.enemies.indexOf(g); if (i >= 0) c.enemies.splice(i, 1); g.hp = 0; };
const quita = (c: RoomContent, g: Enemy, m: ManosJefe, color: string) => { const p = medio(g); m.chispa(p.x, p.y, 10, color); fuera(c, g); };
const PIEL = ['#a87452', '#a8405e', '#9cc4f0', '#4f9a6c'];
/** Se le acabó la vida a una cosa. */
export function rompeCosa(c: RoomContent, g: Enemy, m: ManosJefe) {
  const k = g.cosa!, p = medio(g), jefe = c.enemies.find(q => q.isBoss);
  if (k.que === 'palanca') { if (!k.t) jalon(c, g, true, m); g.hp = g.maxHp; return; }
  if (k.que === 'maleta') { quita(c, g, m, PIEL[k.color ?? 0]); m.suena('tope'); if (k.premio) { m.chispa(p.x, p.y, 14, '#ffd45e'); m.suelta(p.x, p.y, k.premio); } return; }
  if (!k.buena) { truena(c, g, c.acto ??= {}, m); return; }
  m.suena('destapa'); quita(c, g, m, '#ffd45e'); for (const o of cosasDe(c, 'campana')) quita(c, o, m, '#dfe4f2'); if (!jefe) return; m.tiembla(5); m.lastima(jefe, Math.round(jefe.maxHp * CAMPANAS.quita)); if (jefe.hp > 0) abre(jefe, ABIERTO.campana);
}
/** En el aparato de un invitado solo se ve cómo desaparece: lo que eso provoca lo cuenta quien abrió la sala. */
export function seQuita(c: RoomContent, g: Enemy, m: ManosJefe) {
  const k = g.cosa!; quita(c, g, m, k.que === 'maleta' ? PIEL[k.color ?? 0] : k.que === 'campana' && k.buena ? '#ffd45e' : '#dfe4f2');
  if (k.que === 'maleta') m.suena('tope'); else if (k.que === 'palanca') m.suena('caldera'); else if (k.buena) m.suena('destapa');
}
/** Un cuadro de una cosa. */
export function pasoCosa(q: Enemy, c: RoomContent, m: ManosJefe) {
  const k = q.cosa!; if (k.que === 'palanca') { if (k.t > 0) k.t--; return; } k.t++; if (k.que === 'maleta') {
    if (k.hace !== 'vuela') return; q.x += q.vx; q.y += q.vy; const p = medio(q), r = q.size / 2 - 3;
    if (p.x < T + r || p.x > AN - T - r || p.y < T + r - 6 || p.y > AL - T - r + 6) { quita(c, q, m, PIEL[k.color ?? 0]); m.suena('tope'); } return;
  }
  if (k.hace !== 'mueve' || !k.de || !k.a) return; const n = Math.min(1, k.t / k.total!), s = (1 - Math.cos(Math.PI * n)) / 2; q.x = k.de.x + (k.a.x - k.de.x) * s; q.y = k.de.y + Math.sin(Math.PI * n) * 30 * k.arriba!; if (n >= 1) { q.y = k.a.y; k.hace = 'tapa'; }
}
/** Lo que traía a medias se guarda: al cambiar de fase y al caer. Las palancas se quedan. */
function recoge(c: RoomContent, m?: ManosJefe) {
  for (const g of cosasDe(c)) if (g.cosa!.que !== 'palanca') { if (m) quita(c, g, m, '#dfe4f2'); else fuera(c, g); }
  limpiaActo(c);
}
function limpiaActo(c: RoomContent) { if (c.acto) { c.acto.boleto = undefined; c.acto.truenos = undefined; c.acto.vapor = undefined; c.acto.freno = undefined; c.acto.golpes = undefined; } }
/** El jefe cambió de fase en el aparato que lo mueve: aquí también se corta lo que traía a medias. */
export function otraFase(c: RoomContent, q: Enemy) { limpiaActo(c); if (c.acto && q.bossType === 'el_maquinista' && q.bossPhase === 2) c.acto.sinFreno = true; }
export function acabaJefe(c: RoomContent) { recoge(c); for (const g of palancas(c)) fuera(c, g); if (c.acto) c.acto.silba = undefined; c.lumbre = undefined; }

// ---- lo que le toca a cada quien: esto lo revisa cada aparato con su propio pollito
export interface ManosActo { x: number; y: number; golpea(parte?: number): void; corre(dx: number, dy: number): boolean; chispa: ManosJefe['chispa']; suena: ManosJefe['suena']; tiembla(n: number): void }
export function pasoActo(c: RoomContent, m: ManosActo) {
  const a = c.acto; if (!a) return; const b = a.boleto;
  // La pared de maletas parada no lastima, pero tampoco se cruza.
  for (const q of c.enemies) if (q.cosa?.que === 'maleta' && q.cosa.hace === 'quieta') { const p = medio(q), dx = m.x - p.x, dy = m.y - p.y, r = q.size / 2 + 7; if (Math.abs(dx) < r && Math.abs(dy) < r) m.corre(Math.sign(dx || q.vx) * Math.min(3, r - Math.abs(dx)), 0); }
  if (b) {
    if (b.cambio > 0) b.cambio--; if (b.pega > 0) b.pega--;
    else if (b.falta > 0) {
      b.falta--; if (b.cambia && b.falta === b.cambia) { b.fila = b.otra ?? b.fila; b.cambio = 30; b.cambia = 0; m.suena('silbatazo'); }
      if (b.falta === 0) { b.pega = BOLETO.pega; m.suena('perfora'); m.tiembla(6); if (filaDe(m.y) !== b.fila) m.golpea(); }
    }
  }
  for (const v of a.truenos ?? []) if (v.avisa > 0) { if (!--v.avisa) { m.suena('truena'); m.tiembla(5); m.chispa(v.x, v.y, 18, '#ff9a3d'); if (Math.hypot(m.x - v.x, m.y - v.y) < v.r) m.golpea(); } } else v.dura--;
  if (a.truenos) { a.truenos = a.truenos.filter(v => v.dura > 0); if (!a.truenos.length) a.truenos = undefined; }
  for (const v of a.vapor ?? []) if (v.avisa > 0) { if (!--v.avisa) { m.suena('vapor'); m.tiembla(2); } } else { v.dura--; if (enVapor(v.lineas, m.y)) m.golpea(); }
  if (a.vapor) { a.vapor = a.vapor.filter(v => v.dura > 0); if (!a.vapor.length) a.vapor = undefined; }
  const f = a.freno; if (f) {
    if (f.avisa > 0) { if (!--f.avisa) { m.suena('freno'); m.tiembla(7); } }
    else { const va = FRENO.vel * Math.min(1, f.dura / 10), k = a.caldera; if (!m.corre(va, 0) && k && m.x + 10 >= k.x - 6 && m.y > k.y - 8 && m.y < k.y + k.h + 8 && !f.dados!.includes(-1)) { f.dados!.push(-1); m.golpea(); } if (--f.dura <= 0) a.freno = undefined; }
  }
  if (a.silba && --a.silba.t <= 0) a.silba = undefined;
}
/** ¿A esa altura pega el vapor? Entre línea y línea queda un hueco donde cabes. */
export const enVapor = (lineas: number[], y: number) => lineas.some(i => Math.abs(y - (T + (i + .5) * altoLinea())) < VAPOR.alto / 2 - 2);

/** Lo mismo, para los que cuida quien abrió la sala: el vapor y el freno también le tocan al jefe y a los guardias. El jefe está grande y no cabe entre dos líneas. */
export function actoParaTodos(c: RoomContent, m: ManosJefe, libre: (x: number, y: number, w: number, h: number) => boolean) {
  const a = c.acto; if (!a) return;
  for (const v of a.vapor ?? []) if (v.avisa <= 0) for (const q of [...c.enemies]) { const ya = v.dados ??= []; if (q.cosa || q.hp <= 0 || v.suyo && q.isBoss || ya.includes(q.id) || !(q.isBoss ? [-12, 0, 12] : [0]).some(d => enVapor(v.lineas, medio(q).y + d))) continue; ya.push(q.id); const p = medio(q); m.chispa(p.x, p.y, 8, '#e8fbff'); if (!q.isBoss) q.stunned = Math.max(q.stunned ?? 0, 40); m.lastima(q, q.isBoss ? Math.round(q.maxHp * VAPOR.jefe) : VAPOR.guardia); }
  const f = a.freno; if (!f || f.avisa > 0) return;
  for (const q of [...c.enemies]) {
    if (q.cosa || q.hp <= 0 || f.dados!.includes(q.id)) continue; const fuerte = q.isBoss && frenteCaldera(q, a) || q.hace === 'resbala', v = fuerte ? FRENO.jefe : FRENO.vel * Math.min(1, f.dura / 10); if (fuerte) q.hace = 'resbala';
    if (libre(q.x + v, q.y, q.size, q.size)) { q.x += v; continue; } if (!fuerte) continue; f.dados!.push(q.id); const p = medio(q);
    m.suena('caldera'); m.tiembla(9); m.chispa(p.x + q.size / 2, p.y, 26, '#ff9a3d'); m.lastima(q, Math.round(q.maxHp * FRENO.quita)); if (q.hp > 0) abre(q, ABIERTO.caldera);
  }
}
