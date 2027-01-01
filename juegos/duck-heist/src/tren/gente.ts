// La gente del tren: quién cuida cada tramo y cómo pelea cada uno. Mismo trato que src/atraco/guardias.ts:
// cada guardia lleva su rutina en `turno`, y lo que puede hacer en la sala se lo presta el motor.
import type { Manos } from '../atraco/guardias';
import { CANVAS_HEIGHT, CANVAS_WIDTH, TILE_SIZE as T } from '../game/constants';
import type { Enemy, Projectile, RoomContent } from '../game/types';

/** Los dos de cada tramo. La mitad o más de cada pelea sale de aquí; el resto, del banco. */
export const GENTE: string[][] = [['cargador', 'cartera'], ['revisor', 'dormilon'], ['mesero', 'gallo_sarten'], ['carbonero', 'guardagujas']];
export const TODOS = GENTE.flat();
const CG = 'cargador', CT = 'cartera', RV = 'revisor', DO = 'dormilon', MS = 'mesero', GS = 'gallo_sarten', CB = 'carbonero', GU = 'guardagujas',
  P = 'policia_pato', R = 'policia_rapido', PA = 'security_pigeon', RO = 'rolling_bagel', CU = 'evil_croissant', GA = 'guard_goose', ES = 'policia_escopeta', PO = 'policia_porra', TT = 'toaster_turret', GB = 'banker_chicken', RC = 'robot_cajero', K9 = 'ganso_k9', FR = 'policia_francotirador', GR = 'policia_granadero', CA = 'policia_capitan', CM = 'camara_movil';
export const PELEAS: string[][][] = [
  [[CG, CT, R], [CT, CT, CT, P], [CG, CT, PA], [CG, CT, CT], [CT, CT, RO, RO], [CG, CG, P], [CT, CT, P, PA], [CG, CT, RO], [CG, CT, PO], [CG, CT, GB], [CT, CT, CA]],
  [[RV, RV, R], [DO, RV, PO], [RV, DO, DO, R], [RV, RV, P], [RV, DO, RO], [RV, DO, R, P], [ES, RV, DO], [RV, RV, PA], [RV, DO, FR], [RV, RV, GR], [RV, DO, CA], [RV, RV, GB, R], [RV, RV, CU, CU]],
  [[MS, MS, CU, CU], [GS, MS, R], [GS, MS, MS], [GS, GS, CU], [MS, MS, TT], [GS, MS, CU, CU], [MS, MS, MS, R], [GS, MS, GB], [MS, GS, FR], [MS, MS, CA], [GS, MS, CM, R]],
  [[CB, CB, GU, GA], [CB, GU, CB, K9], [CB, CB, CB, GA], [CB, CB, GU, CU, CU], [CB, CB, GB, GU], [CB, CB, CB, GU], [CB, CB, GU, ES], [CB, CB, RC, R], [CB, CB, GU, GR], [CB, CB, GU, CA]],
];
export const VISITAS: string[][] = [[P, R, PA], [P, R, RO], [R, CU, P], [R, CU, GA]];
/** Con estos no se rellena una pelea: dormidos no pelean y dos faroles no apuran el doble. */
export const NO_SUMAN = [DO, GU];
/** Si en una pelea se juntan de más, quién entra en su lugar. */
export const DE_MAS: Record<string, { tope: number; otro: string }> = { [GU]: { tope: 1, otro: CB }, [DO]: { tope: 2, otro: RV } };

const gira = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const medio = (q: Enemy) => ({ x: q.x + q.size / 2, y: q.y + q.size / 2 });
const mira = (q: Enemy, m: Manos) => { const c = medio(q), dx = m.x - c.x, dy = m.y - c.y; return { c, a: Math.atan2(dy, dx), d: Math.hypot(dx, dy) }; };
/** Su reloj, que con el farol verde corre más. Dice si en este cuadro pasó por ese punto. */
const avanza = (q: Enemy, m: Manos) => { const antes = q.turno ?? 0, t = q.turno = antes + (m.ritmo ?? 1); return { t, pasa: (en: number) => antes < en && t >= en }; };
/** Se queda más o menos a esa distancia, rondándote. */
function ronda(q: Enemy, m: Manos, lejos: number, cuanto = 1) {
  const { a, d, c } = mira(q, m), r = entre((d - lejos) / 40, -1, 1); if (!q.burstDelay || Math.abs(q.burstDelay) !== 1) q.burstDelay = q.id % 2 ? 1 : -1;
  if (c.x < T * 1.8 || c.y < T * 1.8 || c.x > CANVAS_WIDTH - T * 1.8 || c.y > CANVAS_HEIGHT - T * 1.8) { if (q.moveTimer <= 0) { q.burstDelay *= -1; q.moveTimer = 50; } }
  const lado = Math.abs(r) > .8 ? .35 : .8; m.mueve((Math.cos(a) * r - Math.sin(a) * q.burstDelay * lado) * m.paso * cuanto, (Math.sin(a) * r + Math.cos(a) * q.burstDelay * lado) * m.paso * cuanto);
}

// ---- Cargador: el diablito va por delante. Aguanta cinco tiros, o le das por la espalda.
export const CARGA = { tiros: 5, frente: .3, gira: .034, aviso: 34, corre: 30, cansa: 56, espera: 90, junta: 5 };
export const conMaletas = (q: Enemy) => q.behavior === 'cargador' && (q.aguante ?? 0) < CARGA.tiros;
function cargador(q: Enemy, m: Manos) {
  const { a, d } = mira(q, m); if (!q.turno) { q.turno = 1; q.shieldAngle = a; } if (q.burstDelay > 0) q.burstDelay--;
  if (q.recover > 0) { q.recover--; q.telegraph = 0; return; }
  if ((q.windup ?? 0) > 0) { q.windup!--; q.telegraph = 1 - q.windup! / CARGA.aviso; if (!q.windup) q.chargeTimer = CARGA.corre; return; }
  if (q.chargeTimer > 0) {
    q.chargeTimer--; q.telegraph = 0; m.mueve(Math.cos(q.shieldAngle) * 4.2, Math.sin(q.shieldAngle) * 4.2); if (q.chargeTimer) return;
    if (q.elite && !q.burst) { q.burst = 1; q.shieldAngle = a; q.windup = 20; m.avisa('charge'); } else { q.burst = 0; q.recover = CARGA.cansa; q.moveTimer = CARGA.cansa + CARGA.espera / (m.ritmo ?? 1); } return;
  }
  const g = gira(q.shieldAngle, a); q.shieldAngle += entre(g, -CARGA.gira, CARGA.gira);
  if (d > 22) m.mueve(Math.cos(q.shieldAngle) * m.paso, Math.sin(q.shieldAngle) * m.paso);
  if (d < 165 && Math.abs(g) < .3 && q.moveTimer <= 0) { q.windup = CARGA.aviso; m.avisa('charge'); }
}

// ---- Cartera: cartas que van y regresan por el mismo camino.
export const CARTA = { espera: 104, aviso: 28 };
function cartera(q: Enemy, m: Manos) {
  const { a } = mira(q, m), { t, pasa } = avanza(q, m), avisa = t >= CARTA.espera; q.telegraph = avisa ? (t - CARTA.espera) / CARTA.aviso : 0;
  if (pasa(CARTA.espera)) m.avisa('aim'); if (!avisa) { ronda(q, m, 135); return; }
  if (pasa(CARTA.espera + CARTA.aviso)) { for (const d of q.elite ? [-.42, -.14, .14, .42] : [-.15, .15]) m.tira(a + d, 4.6, 'carta'); q.turno = 0; q.telegraph = 0; }
}

// ---- Revisor: corre a perforarte el boleto. Además del golpe, prende una sirena (una sola vez).
export const BOLETO = { cerca: 170, aviso: 24, corre: 44, vel: 3.3, cansa: 48, espera: 70 };
function revisor(q: Enemy, m: Manos) {
  const { a, d } = mira(q, m); if (!q.turno) { q.turno = 1; q.moveTimer = Math.min(q.moveTimer, 40); }
  if (q.recover > 0) { q.recover--; q.telegraph = 0; if (q.turno === 2) { m.mueve(-Math.cos(a) * m.paso, -Math.sin(a) * m.paso); if (!q.recover) q.turno = 1; } return; }
  if ((q.windup ?? 0) > 0) { q.windup!--; q.telegraph = 1 - q.windup! / BOLETO.aviso; q.moveAngle = a; if (!q.windup) q.chargeTimer = BOLETO.corre; return; }
  if (q.chargeTimer > 0) { q.chargeTimer--; q.telegraph = 0; q.moveAngle += entre(gira(q.moveAngle, a), -.028, .028); m.mueve(Math.cos(q.moveAngle) * BOLETO.vel, Math.sin(q.moveAngle) * BOLETO.vel); if (!q.chargeTimer) { q.recover = BOLETO.cansa; q.moveTimer = BOLETO.cansa + BOLETO.espera / (m.ritmo ?? 1); } return; }
  m.mueve(Math.cos(a) * m.paso, Math.sin(a) * m.paso); if (d < BOLETO.cerca && q.moveTimer <= 0) { q.windup = BOLETO.aviso; m.avisa('charge'); }
}
/** Te alcanzó: se echa para atrás, contento. Dice si con eso prende la sirena. */
export function perfora(q: Enemy) { if (q.behavior !== 'revisor') return false; q.chargeTimer = 0; q.windup = 0; q.turno = 2; q.recover = 60; q.moveTimer = 130; const primera = !q.teVio; q.teVio = true; return primera; }

// ---- Dormilón: duerme hasta que disparas cerca o le pegas. Dormido no cuenta para abrir la puerta.
export const SUENO = { oye: 4 * T, espera: 112, aviso: 28, bosteza: 34 };
export const dormido = (q: Enemy) => q.behavior === 'dormilon' && !q.turno;
export function despierta(q: Enemy) { if (!dormido(q)) return false; q.turno = 1; q.recover = SUENO.bosteza; return true; }
/** Un tiro del pollito en ese punto: despierta a los que lo oyen. */
export const seOye = (c: RoomContent, x: number, y: number) => c.enemies.filter(q => q.hp > 0 && dormido(q) && Math.hypot(q.x + q.size / 2 - x, q.y + q.size / 2 - y) < SUENO.oye && despierta(q));
/** ¿Queda alguien que cuide la sala? Ni los dormidos ni las cosas de un jefe cuentan. */
export const cuidan = (c: RoomContent) => c.enemies.some(q => !dormido(q) && !q.cosa);
function dormilon(q: Enemy, m: Manos) {
  q.telegraph = 0; if (dormido(q)) return; if (q.recover > 0) { q.recover--; return; }
  const { a } = mira(q, m), { t, pasa } = avanza(q, m), avisa = t >= SUENO.espera; if (pasa(SUENO.espera)) m.avisa('aim'); if (!avisa) { ronda(q, m, 125, .9); return; }
  q.telegraph = (t - SUENO.espera) / SUENO.aviso; if (pasa(SUENO.espera + SUENO.aviso)) { const n = q.elite ? 3 : 2; for (let i = -n; i <= n; i++) m.tira(a + i * .2, 2.7, 'pluma_buho'); q.turno = 1; q.telegraph = 0; }
}

// ---- Mesero: se barre de panza en línea recta y se queda tirado; entre barridas lanza platos que rebotan una vez.
export const BARRIDA = { espera: 84, aviso: 36, corre: 58, vel: 5.4, tirado: 60, plato: 22 };
export const depanza = (q: Enemy) => q.behavior === 'mesero' && (q.chargeTimer > 0 || q.recover > 0);
function mesero(q: Enemy, m: Manos) {
  const { a, d } = mira(q, m); if (q.recover > 0) { q.recover--; q.telegraph = 0; return; }
  if (q.chargeTimer > 0) {
    q.chargeTimer--; q.telegraph = 0; const { x, y } = q, v = BARRIDA.vel * (q.chargeTimer < 12 ? q.chargeTimer / 12 : 1), dx = Math.cos(q.moveAngle) * v, dy = Math.sin(q.moveAngle) * v, rumbo = q.moveAngle; m.mueve(dx, dy); q.moveAngle = rumbo;
    // Al topar con algo se queda ahí: no se resbala por la orilla.
    if (Math.hypot(q.x - x - dx, q.y - y - dy) > .4) { q.x = x; q.y = y; q.chargeTimer = 0; } if (!q.chargeTimer) { q.recover = BARRIDA.tirado; q.turno = 0; } return;
  }
  if ((q.windup ?? 0) > 0) { q.windup!--; q.telegraph = 1 - q.windup! / BARRIDA.aviso; if (!q.windup) q.chargeTimer = BARRIDA.corre; return; }
  const { t, pasa } = avanza(q, m); q.telegraph = 0; if (t < BARRIDA.espera) { ronda(q, m, 120); return; }
  if (!(q.burst % 2)) {
    q.telegraph = Math.min(1, (t - BARRIDA.espera) / BARRIDA.plato); if (pasa(BARRIDA.espera)) m.avisa('aim');
    if (pasa(BARRIDA.espera + BARRIDA.plato)) { for (const g of q.elite ? [-.22, 0, .22] : [0]) m.tira(a + g, 3.1, 'plato'); q.burst = 1; q.turno = 0; }
  } else if (d < 260) { q.burst = 0; q.moveAngle = a; q.windup = BARRIDA.aviso; m.avisa('charge'); } else ronda(q, m, 120);
}

// ---- Gallo del sartén: con el sartén arriba regresa las balas; luego lo baja y lanza un crepé que deja lumbre.
export const SARTEN = { arriba: 150, aviso: 34, abajo: 74, frente: .2, junta: 12 };
export const sartenArriba = (q: Enemy) => q.behavior === 'gallo_sarten' && (q.turno ?? 0) < SARTEN.arriba && !((q.stunned ?? 0) > 0);
function gallo(q: Enemy, c: RoomContent, m: Manos) {
  const { a, c: yo } = mira(q, m), { t, pasa } = avanza(q, m); if (t < 3) q.shieldAngle = a; if (q.burst > 0) q.burst--;
  q.shieldAngle += entre(gira(q.shieldAngle, a), -.05, .05); q.telegraph = 0;
  if (t < SARTEN.arriba) { ronda(q, m, 92, .9); return; }
  if (t < SARTEN.arriba + SARTEN.aviso) { q.telegraph = (t - SARTEN.arriba) / SARTEN.aviso; if (pasa(SARTEN.arriba)) m.avisa('aim'); return; }
  if (pasa(SARTEN.arriba + SARTEN.aviso)) enciende(c, m.x, m.y, { r: q.elite ? 34 : 26, avisa: 42, dura: 180, de: 'crepa', desde: { x: yo.x, y: yo.y - 8 } });
  if (t >= SARTEN.arriba + SARTEN.aviso + SARTEN.abajo) q.turno = 0;
}

// ---- Carbonero: cinco brasas alrededor de donde estás.
export const BRASAS = { espera: 150, aviso: 26, dura: 120 };
function carbonero(q: Enemy, c: RoomContent, m: Manos) {
  const { a, c: yo } = mira(q, m), { t, pasa } = avanza(q, m); q.telegraph = 0; if (t < BRASAS.espera) { ronda(q, m, 118); return; }
  q.telegraph = (t - BRASAS.espera) / BRASAS.aviso; if (pasa(BRASAS.espera)) m.avisa('aim'); if (!pasa(BRASAS.espera + BRASAS.aviso)) return;
  const n = q.elite ? 6 : 4, desde = { x: yo.x, y: yo.y - 8 }; enciende(c, m.x, m.y, { r: 13, avisa: 40, dura: BRASAS.dura, de: 'brasa', desde });
  for (let i = 0; i < n; i++) { const g = a + Math.PI / n + i * Math.PI * 2 / n; enciende(c, m.x + Math.cos(g) * 42, m.y + Math.sin(g) * 38, { r: 13, avisa: 40, dura: BRASAS.dura, de: 'brasa', desde }); } q.turno = 0; q.telegraph = 0;
}

// ---- Guardagujas: no ataca. Con el farol verde los demás corren y disparan más.
export const FAROL = { verde: 280, rojo: 120, camina: 1.3, dispara: 1.6 };
export const verde = (q: Enemy) => q.behavior === 'guardagujas' && (q.turno ?? 0) % (FAROL.verde + FAROL.rojo) < FAROL.verde;
function guardagujas(q: Enemy, c: RoomContent, m: Manos) {
  const { a, d } = mira(q, m); q.turno = (q.turno ?? 0) + 1; q.telegraph = 0; if (verde(q) && !((q.stunned ?? 0) > 0)) for (const o of c.enemies) if (o !== q && !o.isBoss && o.behavior !== 'guardagujas') o.prisa = 3;
  if (d < 150) m.mueve(-Math.cos(a) * m.paso, -Math.sin(a) * m.paso); else ronda(q, m, 200, .6);
}

// ---- Lo que queda ardiendo en el piso: primero avisa dónde cae, luego quema un rato.
type Prende = { r: number; avisa: number; dura: number; de: 'crepa' | 'brasa' | 'masa' | 'aceite'; desde?: { x: number; y: number } };
export function enciende(c: RoomContent, x: number, y: number, con: Prende) { (c.lumbre ??= []).push({ x: entre(x, T * 1.3, CANVAS_WIDTH - T * 1.3), y: entre(y, T * 1.3, CANVAS_HEIGHT - T * 1.3), total: con.avisa, ...con }); if (c.lumbre.length > 48) c.lumbre.shift(); }
/** Un cuadro de la lumbre. Cada aparato revisa a su propio pollito. */
export function pasoLumbre(c: RoomContent, x: number, y: number, quema: () => void) {
  if (!c.lumbre?.length) return; for (const l of c.lumbre) if (l.avisa > 0) l.avisa--; else { l.dura--; if (Math.hypot(l.x - x, l.y - y) < l.r + 3) quema(); }
  c.lumbre = c.lumbre.filter(l => l.dura > 0);
}

// ---- Lo que vuela.
/** Cuánto dura en el aire y cuántas veces rebota. */
export const BALAS: Record<string, { vida: number; rebota?: number }> = { carta: { vida: 150 }, plato: { vida: 190, rebota: 1 }, pluma_buho: { vida: 130 }, boleto: { vida: 190 }, carbon: { vida: 170 }, palanca: { vida: 190, rebota: 2 }, silla: { vida: 210, rebota: 2 }, estrella: { vida: 170 }, perno: { vida: 170 }, pluma_acero: { vida: 170 }, bola_masa: { vida: 190 } };
/** La carta pierde vuelo hasta pararse y se regresa por donde vino. */
export function vuelve(p: Projectile) { p.ida ??= { x: p.vx, y: p.vy }; const k = 2 * p.lifetime / p.maxLifetime - 1; p.vx = p.ida.x * k; p.vy = p.ida.y * k; }

/** Un cuadro de la gente del tren. Devuelve `false` si ese guardia es del banco. */
export function piensaGente(q: Enemy, c: RoomContent, m: Manos): boolean {
  switch (q.behavior) {
    case 'cargador': cargador(q, m); break; case 'cartera': cartera(q, m); break; case 'revisor': revisor(q, m); break; case 'dormilon': dormilon(q, m); break;
    case 'mesero': mesero(q, m); break; case 'gallo_sarten': gallo(q, c, m); break; case 'carbonero': carbonero(q, c, m); break; case 'guardagujas': guardagujas(q, c, m); break; default: return false;
  }
  return true;
}
/** Lo que tapa: las maletas paran la bala; el sartén arriba la regresa (no más de cinco por segundo). */
export function frenaGente(q: Enemy, p: Projectile): false | 'para' | 'regresa' {
  const v = Math.hypot(p.vx, p.vy) || 1, frente = (Math.cos(q.shieldAngle) * -p.vx + Math.sin(q.shieldAngle) * -p.vy) / v;
  if (conMaletas(q)) {
    if (frente <= CARGA.frente) return false; if (q.burstDelay > 0) return 'para'; q.burstDelay = CARGA.junta; q.aguante = (q.aguante ?? 0) + 1;
    if (!conMaletas(q)) { q.recover = 60; q.windup = 0; q.chargeTimer = 0; q.telegraph = 0; } return 'para';
  }
  if (!sartenArriba(q) || frente <= SARTEN.frente) return false; if (q.burst > 0 || p.piercing || p.boomerang) return 'para'; q.burst = SARTEN.junta; return 'regresa';
}
/** A estos los tocas y no pasa nada. */
export const noLastima = (q: Enemy) => q.behavior === 'guardagujas' || dormido(q);
