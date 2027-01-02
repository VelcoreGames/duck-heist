// Quién cuida cada piso, y los cuatro guardias de los pisos hondos: caja fuerte andante, gemelos láser, guardia real y cisne de gala.
import { CANVAS_HEIGHT, CANVAS_WIDTH, TILE_SIZE } from '../game/constants';
import { gameRandom } from '../game/random';
import type { Enemy, Projectile, RoomContent } from '../game/types';
import { DE_MAS, frenaGente, GENTE, NO_SUMAN as NO_SUMAN_TREN, PELEAS as PELEAS_TREN, piensaGente, VISITAS as VISITAS_TREN } from '../tren/gente';
import { equivale, esTren, tramo } from '../tren/tren';

/** La gente de cada piso. La mitad o más de cada pelea sale de aquí. */
export const DE_PISO: string[][] = [
  ['policia_pato', 'policia_rapido', 'security_pigeon', 'policia_porra'],
  ['policia_antidisturbios', 'dron_policial', 'policia_francotirador', 'camara_movil'],
  ['guard_goose', 'rolling_bagel', 'ganso_k9', 'policia_escopeta'],
  ['evil_croissant', 'toaster_turret', 'policia_medico', 'policia_granadero'],
  ['caja_fuerte', 'gemelo_laser', 'robot_cajero', 'torreta_banco'],
  ['policia_capitan', 'banker_chicken', 'guardia_real', 'cisne_gala'],
];
export const NUEVOS = ['caja_fuerte', 'gemelo_laser', 'guardia_real', 'cisne_gala'];
/** Ronda del Atraco sin fin desde la que salen los nuevos. */
export const RONDA_NUEVOS = 12;

const P = 'policia_pato', R = 'policia_rapido', PA = 'security_pigeon', PO = 'policia_porra', AN = 'policia_antidisturbios', DR = 'dron_policial', FR = 'policia_francotirador', CM = 'camara_movil', GA = 'guard_goose', RO = 'rolling_bagel', K9 = 'ganso_k9', ES = 'policia_escopeta',
  CU = 'evil_croissant', TT = 'toaster_turret', ME = 'policia_medico', GR = 'policia_granadero', CF = 'caja_fuerte', GL = 'gemelo_laser', RC = 'robot_cajero', TB = 'torreta_banco', CA = 'policia_capitan', GB = 'banker_chicken', RE = 'guardia_real', CI = 'cisne_gala';
/** Las últimas de cada piso traen invitados de otros: así cada guardia común sale con la facha de cada estilo. */
export const PELEAS: Record<number, string[][]> = {
  0: [[P, P, P], [P, P, PO], [R, R, R, P], [PA, PA, P], [PO, R, R], [PA, R, PO]],
  1: [[DR, DR, P], [CM, DR, R], [AN, DR, P], [FR, DR, R], [DR, CM, PA], [AN, CM, R], [FR, CM, P], [CM, DR, P], [AN, CM, PO], [DR, FR, PO]],
  2: [[RO, RO, GA, P], [GA, ES, R, P], [K9, RO, RO, R], [ES, ES, RO], [GA, GA, R, P], [K9, GA, P], [ES, RO, DR], [RO, RO, RO, PO], [K9, ES, P], [GA, RO, AN], [ES, GA, CM]],
  3: [[CU, CU, CU, TT], [TT, TT, GA, R], [ME, GA, CU, CU], [GR, CU, R, CU], [GR, TT, R, CU], [ME, CU, ES, R], [GR, CU, CU, R], [ME, GR, R, R], [CU, CU, TT, GA], [ME, CU, CU, K9], [CU, CU, PO, PA], [GR, CU, DR], [TT, CU, AN]],
  4: [[GL, GL, R], [GL, GL, R, P], [CF, R], [CF, DR], [RC, R], [TB, R], [GL, GL, CU, CU], [TB, GA], [CF, CU, RC], [CF, PO], [RC, ES], [TB, K9], [GL, GL, AN], [GL, GL, FR], [CF, GR], [TB, CM]],
  5: [[CA, GB, GA], [GB, GB, CA, R], [RE, GB, R, GA], [CI, GB, R, GA], [CA, GB, R, R], [RE, CI, GB], [CI, GB, GA], [GB, GB, GA, R], [RE, GB, GA], [CA, RE, GB], [CA, GB, ES], [GB, GB, AN], [CI, GB, K9], [CA, GB, FR], [RE, GB, GR], [GB, CA, CU, CU], [GB, GB, DR, DR], [CA, GB, CM]],
};
/** Los ligeros que acompañan cuando la pelea ya tiene suficiente gente de su piso. */
const VISITAS = [[P, R], [P, R, PA], [P, R, PO], [R, R, GA], [R, CU, P], [R, R, GA]];
/** Con estos no se rellena: dos médicos se curan entre ellos y un gemelo sin pareja no hace nada. */
const NO_SUMAN = [ME, GL];

/** Quién cuida ese piso o ese tramo, sus peleas y quién los visita. */
const mesa = (piso: number) => esTren(piso) ? { suyos: GENTE[tramo(piso)], peleas: PELEAS_TREN[tramo(piso)], visitas: VISITAS_TREN[tramo(piso)], solos: NO_SUMAN_TREN } : { suyos: DE_PISO[equivale(piso)], peleas: PELEAS[equivale(piso)], visitas: VISITAS[equivale(piso)], solos: NO_SUMAN };
/** Arma la pelea de una sala: una lista del piso (dos si es reto) y los que se suman, siempre con la mitad o más de ese piso. */
export function armaPelea(piso: number, suma: number, reto: boolean, elige: <T>(l: readonly T[]) => T): string[] {
  const { suyos, peleas } = mesa(piso), l = [...elige(peleas)]; if (reto) l.push(...elige(peleas));
  for (let i = l.lastIndexOf(ME); i > l.indexOf(ME); i = l.lastIndexOf(ME)) l[i] = CU;
  for (const [t, { tope, otro }] of Object.entries(DE_MAS)) for (let n = l.filter(x => x === t).length; n > tope; n--) l[l.lastIndexOf(t)] = otro;
  for (let i = 0; i < suma && l.length < 9; i++) l.push(sumaUno(piso, l, elige));
  return l.length > 9 ? l.filter((t, i) => i < 9 || suyos.includes(t)) : l;
}
/** Uno más para esa pelea, del piso o de visita según haga falta. */
export function sumaUno(piso: number, l: readonly string[], elige: <T>(l: readonly T[]) => T): string {
  const { suyos, visitas, solos } = mesa(piso), n = l.filter(t => suyos.includes(t)).length;
  if (n * 2 > l.length) return elige(visitas);
  const ya = l.filter(t => suyos.includes(t) && !solos.includes(t)); return elige(ya.length ? ya : suyos.filter(t => !solos.includes(t)));
}

/** Lo que un guardia puede hacer en la sala; se lo presta el motor. */
export interface Manos { mueve(dx: number, dy: number): void; tira(ang: number, vel: number, tipo: string): void; golpea(): void; avisa(que: 'aim' | 'charge'): void; x: number; y: number; paso: number; /** Qué tan rápido corre su reloj: más con el farol verde del tren. */ ritmo?: number }

const gira = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const medio = (q: Enemy) => ({ x: q.x + q.size / 2, y: q.y + q.size / 2 });

// ---- Caja fuerte andante: tres segundos cerrada, abre, escupe y vuelve a cerrar.
export const CAJA = { cerrada: 180, aviso: 36, abierta: 100 };
export const cajaAbierta = (q: Enemy) => q.behavior === 'caja' && (q.turno ?? 0) >= CAJA.cerrada;
function caja(q: Enemy, m: Manos) {
  const t = q.turno = (q.turno ?? 0) + 1, c = medio(q), a = Math.atan2(m.y - c.y, m.x - c.x);
  if (t < CAJA.cerrada) { q.telegraph = Math.max(0, 1 - (CAJA.cerrada - t) / CAJA.aviso); if (t === CAJA.cerrada - CAJA.aviso) m.avisa('aim'); if (!q.telegraph) m.mueve(Math.cos(a) * m.paso, Math.sin(a) * m.paso); return; }
  q.telegraph = 0; const va = t - CAJA.cerrada;
  if (va === 10 || va === 36 || va === 62) for (const d of va === 36 || q.elite ? [-.5, -.25, 0, .25, .5] : [-.3, 0, .3]) m.tira(a + d, 2.6, 'coin_proj');
  if (va >= CAJA.abierta) q.turno = 0;
}

// ---- Gemelos láser: el de número menor lleva la cuenta de los dos.
export const RAYO = { espera: 120, aviso: 30, prendido: 160, paso: .75, ancho: 6 };
const viva = (c: RoomContent, q: Enemy) => c.enemies.find(o => o.id === q.par?.id && o.hp > 0);
const orilla = TILE_SIZE * 1.1;
function gemelo(q: Enemy, c: RoomContent, m: Manos) {
  if (!q.par) {
    const otro = c.enemies.find(o => o !== q && o.behavior === 'gemelo' && !o.par && o.hp > 0); if (!otro) return;
    // El segundo par de la sala va acostado: su rayo cruza de arriba abajo.
    const echado = c.enemies.some(o => o.par && !o.par.echado), antes = echado ? q.x <= otro.x : q.y <= otro.y; q.par = { id: otro.id, lado: antes ? 0 : 1, echado }; otro.par = { id: q.id, lado: antes ? 1 : 0, echado };
  }
  const par = viva(c, q); q.telegraph = 0; if (!par) { q.turno = 0; return; }
  const jefe = q.id < par.id ? q : par, otro = jefe === q ? par : q, { lado, echado } = q.par;
  const largo = echado ? CANVAS_HEIGHT : CANVAS_WIDTH, fondo = echado ? CANVAS_WIDTH : CANVAS_HEIGHT, eje = (p: { x: number; y: number }) => echado ? p.y : p.x;
  if (!jefe.blanco) { const v = entre((eje(medio(jefe)) + eje(medio(otro))) / 2, orilla * 1.6, largo - orilla * 1.6); jefe.blanco = { x: v, y: v }; }
  const linea = jefe.blanco.x, t = jefe.turno ?? 0, meta = echado ? { x: lado ? fondo - orilla - q.size / 2 : orilla + q.size / 2, y: linea } : { x: linea, y: lado ? fondo - orilla - q.size / 2 : orilla + q.size / 2 };
  const p = medio(q), dx = meta.x - p.x, dy = meta.y - p.y, d = Math.hypot(dx, dy), v = Math.min(d, t >= RAYO.espera ? 3 : 2.2); if (d > .3) m.mueve(dx / d * v, dy / d * v);
  if (q !== jefe) return;
  // Hasta que los dos llegan a su lugar no empieza la cuenta del aviso.
  const o = medio(otro), listos = Math.abs(eje(p) - linea) < 6 && Math.abs(eje(o) - linea) < 6 && Math.abs((echado ? p.x - o.x : p.y - o.y)) > fondo - orilla * 2 - q.size - 12;
  if (t < RAYO.espera - 1 || listos) jefe.turno = t + 1;
  if (jefe.turno === RAYO.espera) { m.avisa('aim'); jefe.burst = (echado ? m.y : m.x) >= linea ? 1 : -1; }
  if ((jefe.turno ?? 0) < RAYO.espera + RAYO.aviso) return;
  let n = linea + jefe.burst * RAYO.paso; if (n < orilla * 1.4 || n > largo - orilla * 1.4) { jefe.burst *= -1; n = linea + jefe.burst * RAYO.paso; } jefe.blanco = { x: n, y: n };
  if (jefe.turno! >= RAYO.espera + RAYO.aviso + RAYO.prendido) { jefe.turno = 0; return; }
  const r = rayos(c).find(r => r.de === jefe.id); if (r?.prendido && lejos(m.x, m.y, r) < RAYO.ancho + 4) m.golpea();
}
export interface Rayo { de: number; x1: number; y1: number; x2: number; y2: number; prendido: boolean; avisa: number }
const lejos = (x: number, y: number, r: Rayo) => { const dx = r.x2 - r.x1, dy = r.y2 - r.y1, t = entre(((x - r.x1) * dx + (y - r.y1) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - r.x1 - dx * t, y - r.y1 - dy * t); };
/** Los rayos que hay ahora en la sala: avisando o ya prendidos. Se apagan si a uno de los dos lo marean o lo tumban. */
export function rayos(c: RoomContent): Rayo[] {
  const l: Rayo[] = [];
  for (const q of c.enemies) {
    if (q.behavior !== 'gemelo' || q.hp <= 0 || !q.par || q.par.id < q.id || (q.turno ?? 0) < RAYO.espera) continue;
    const par = viva(c, q); if (!par || (q.stunned ?? 0) > 0 || (par.stunned ?? 0) > 0) continue;
    const a = medio(q), b = medio(par), va = q.turno! - RAYO.espera; l.push({ de: q.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, prendido: va >= RAYO.aviso, avisa: Math.min(1, va / RAYO.aviso) });
  }
  return l;
}
/** Un gemelo cuya pareja ya cayó: se queda flotando, sin hacer nada. */
export const gemeloApagado = (c: RoomContent, q: Enemy) => q.behavior === 'gemelo' && !!q.par && !viva(c, q);

// ---- Guardia real: camina de frente, gira despacio y su alabarda desvía lo que llega por delante.
export const FRENTE = .5;
function real(q: Enemy, m: Manos) {
  const c = medio(q), a = Math.atan2(m.y - c.y, m.x - c.x), d = Math.hypot(m.x - c.x, m.y - c.y);
  if (!q.turno) { q.turno = 1; q.shieldAngle = a; }
  if (q.recover > 0) { q.recover--; q.telegraph = 0; return; }
  if ((q.windup ?? 0) > 0) { q.windup!--; q.telegraph = 1 - q.windup! / 30; if (!q.windup) q.chargeTimer = 12; return; }
  if (q.chargeTimer > 0) { q.chargeTimer--; q.telegraph = 0; m.mueve(Math.cos(q.shieldAngle) * 4.4, Math.sin(q.shieldAngle) * 4.4); if (!q.chargeTimer) { q.recover = q.elite ? 34 : 54; q.moveTimer = 80; } return; }
  const g = gira(q.shieldAngle, a); q.shieldAngle += entre(g, -.026, .026);
  if (d > 20) m.mueve(Math.cos(q.shieldAngle) * m.paso, Math.sin(q.shieldAngle) * m.paso);
  if (d < 92 && Math.abs(g) < .6 && q.moveTimer <= 0) { q.windup = 30; m.avisa('charge'); }
}

// ---- Cisne de gala: cruza la sala en curvas y al girar suelta cinco plumas.
function cisne(q: Enemy, m: Manos) {
  const c = medio(q);
  if (!q.blanco) {
    // Cruza al otro lado pasando cerca de donde estabas; si no quedas de camino, por donde caiga.
    const izq = c.x < CANVAS_WIDTH / 2, x = izq ? CANVAS_WIDTH * .84 : CANVAS_WIDTH * .16, paso = (m.x - c.x) * (izq ? 1 : -1) > 40, y = paso ? c.y + (m.y - c.y) * (x - c.x) / (m.x - c.x) : TILE_SIZE * 2 + gameRandom() * (CANVAS_HEIGHT - TILE_SIZE * 4);
    q.blanco = { x, y: entre(y, TILE_SIZE * 2, CANVAS_HEIGHT - TILE_SIZE * 2) }; q.turno = 0;
  }
  const dx = q.blanco.x - c.x, dy = q.blanco.y - c.y, d = Math.hypot(dx, dy), rumbo = Math.atan2(dy, dx);
  if (q.recover > 0) {
    q.recover--; q.telegraph = q.recover > 10 ? 1 - (q.recover - 10) / 26 : 0; m.mueve(Math.cos(q.shieldAngle) * m.paso * .35, Math.sin(q.shieldAngle) * m.paso * .35);
    if (q.recover === 10) { const a = Math.atan2(m.y - c.y, m.x - c.x); const n = q.elite ? 3 : 2; for (let i = -n; i <= n; i++) m.tira(a + i * .22, 2.9, 'pluma_cisne'); }
    if (!q.recover) q.blanco = undefined; return;
  }
  const t = q.turno = (q.turno ?? 0) + 1; q.shieldAngle = rumbo + Math.sin(t * .05 + q.id) * .95 * Math.min(1, d / 110); q.telegraph = 0;
  m.mueve(Math.cos(q.shieldAngle) * m.paso, Math.sin(q.shieldAngle) * m.paso);
  if (d < 26 || t > 330) { q.recover = 36; m.avisa('aim'); }
}

/** Un cuadro de los guardias nuevos. Devuelve `false` si ese guardia lo lleva el motor de siempre. */
export function piensaGuardia(q: Enemy, c: RoomContent, m: Manos): boolean {
  if (q.behavior === 'caja') caja(q, m); else if (q.behavior === 'gemelo') gemelo(q, c, m); else if (q.behavior === 'real') real(q, m); else if (q.behavior === 'cisne') cisne(q, m); else return piensaGente(q, c, m);
  return true;
}
/** Cuánto le hace un golpe a la caja fuerte: abierta, el doble; cerrada, la mitad (solo le llegan las explosiones). */
export const fuerza = (q: Enemy) => q.behavior !== 'caja' ? 1 : cajaAbierta(q) ? 2 : .5;
/** ¿Lo tapa? La caja cerrada tapa todo; el guardia real, lo que le llega de frente. La bala sencilla sale rebotada y dura poco. */
export function frenaBala(q: Enemy, p: Projectile): false | 'para' | 'rebota' | 'regresa' {
  // Un jefe de acero con la guardia arriba: de frente no le entra nada (src/jefes/ataques/acero.ts).
  if (q.cubre) { const v = Math.hypot(p.vx, p.vy) || 1; return (Math.cos(q.moveAngle) * -p.vx + Math.sin(q.moveAngle) * -p.vy) / v > .2 ? 'para' : false; }
  if (q.behavior === 'cargador' || q.behavior === 'gallo_sarten') return frenaGente(q, p);
  const v = Math.hypot(p.vx, p.vy) || 1;
  if (q.behavior === 'caja') { if (cajaAbierta(q)) return false; }
  else if (q.behavior !== 'real' || q.recover > 0 || (Math.cos(q.shieldAngle) * -p.vx + Math.sin(q.shieldAngle) * -p.vy) / v <= FRENTE) return false;
  if (p.piercing || p.rayo || p.boomerang) return 'para';
  const c = medio(q), a = q.behavior === 'caja' ? Math.atan2(p.y - c.y, p.x - c.x) + (gameRandom() - .5) * .9 : q.shieldAngle + (gameRandom() < .5 ? -1 : 1) * (1 + gameRandom() * .4);
  p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.lifetime = Math.min(p.lifetime, 22); p.damage *= .5; p.busca = false; return 'rebota';
}
