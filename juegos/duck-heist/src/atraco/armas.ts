// Lo que hace distinta a cada arma: el gatillo, la carga, el calor, los empujones y lo que dejan en el piso.
// El vuelo y los golpes siguen en el motor (pasoBala); aquí solo está lo que cambia de un arma a otra.
import { WEAPONS, type WeaponDef } from '../game/data';
import { combo } from './combos';
import type { BuildEffects } from '../game/itemRules';
import type { Enemy, GameEngine, Projectile, RoomContent } from '../game/types';

type Caminar = (dx: number, dy: number) => boolean;
const arma = (e: GameEngine) => { const p = e.player; return p.weapons[p.activeWeapon] ?? p.weapons[0] ?? WEAPONS.quack_blaster; };

/** Suelta la carga y apaga el rayo sin disparar: al pausar, cambiar de arma o de sala, y al morir. */
export function sueltaArma(e: GameEngine) { e.player.charge = 0; e.player.cargando = null; e.player.tajo = null; e.player.repite = null; e.rayo = null; }

/** Calor por disparo, y cuánto baja en cada cuadro sin disparar. */
const CALOR: Record<string, number> = { feather_gun: 2.6, quack_laser: 2.1, mixer_saw: 1.9, brulee_torch: 1.7 }, ENFRIA = 1.2, DESCANSO = 44;
export const seCalienta = (id: string) => id in CALOR;
/** Estas, llenas de calor, descansan un rato. La metralleta nada más se abre. */
const SE_AHOGA = new Set(['quack_laser', 'mixer_saw', 'brulee_torch']);
export const seAhoga = (id: string) => SE_AHOGA.has(id);

/**
 * El gatillo, igual para ratón, teclas, control y celular. Recibe hacia dónde se aprieta (0, 0 si está suelto)
 * y dice hacia dónde disparar en este cuadro, si es que toca.
 */
export function gatillo(e: GameEngine, b: BuildEffects, x: number, y: number): { x: number; y: number; carga: number } | null {
  const p = e.player, w = arma(e), aprieta = !!(x || y), lista = p.fireCooldown <= 0 && p.switchAnim <= 6;
  if (!aprieta && p.heat > 0) p.heat = Math.max(0, p.heat - ENFRIA);
  if (e.rayo && --e.rayo.vida <= 0) e.rayo = null;
  // Si algo cortó la carga (otra arma, una pausa, otra sala), se pierde: nunca dispara sola.
  const c = p.cargando; if (c && (c.arma !== w.id || e.frame - c.cuadro > 1)) sueltaArma(e);
  if (!w.carga) { p.charge = 0; p.cargando = null; return aprieta && lista && cabe(e, w.enElAire) ? { x, y, carga: 1 } : null; }
  if (aprieta) {
    if (!lista) return null;
    p.charge = Math.min(w.carga, p.charge + b.fireRate * (p.fireBoost > 0 ? p.fireBoostPower : 1) * (w.id === 'plasma_baker' && combo(e, 'horno_de_gas') ? 1.3 : 1)); p.cargando = { x, y, arma: w.id, cuadro: e.frame };
    if (p.charge < w.carga) return null;
  }
  if (!p.cargando) { p.charge = 0; return null; }
  const tiro = { x: p.cargando.x, y: p.cargando.y, carga: p.charge / w.carga }; p.charge = 0; p.cargando = null; return tiro;
}
const cabe = (e: GameEngine, max?: number) => !max || e.projectiles.reduce((n, q) => n + (q.principal ? 1 : 0), 0) < max;

/** Calienta el arma con cada tiro y dice cuánto se abre (en radianes). */
export function calienta(e: GameEngine, w: WeaponDef): number {
  const p = e.player, id = w.id; if (!seCalienta(id) || w.hace?.frio) return 0;
  p.heat = Math.min(100, p.heat + CALOR[id] * (id === 'mixer_saw' && combo(e, 'masa_aguada') ? .5 : 1));
  if (seAhoga(id)) { if (p.heat >= 100) { p.overheat = DESCANSO; p.heat = 0; } return 0; }
  return .13 * p.heat / 100;
}
/** Un toque pega .4 del tiro completo. */
export const fuerzaDe = (carga: number) => .4 + .6 * carga;

/** Hace lento a un guardia. Se queda con lo más fuerte mientras dure; cuando se le pasa, empieza de cero. */
export function frena(g: Enemy, poder: number, cuadros: number) {
  g.slowPower = Math.max(g.slowTimer > 0 ? g.slowPower ?? 0 : 0, poder); g.slowTimer = Math.max(g.slowTimer, cuadros);
}

/** Lo propio de cada arma sobre la bala recién hecha. `tiro` es el número de disparo y `n` el lugar de la bala en él. */
export function visteBala(q: Projectile, w: WeaponDef, tiro: number, n: number, carga: number) {
  const id = w.id, h = w.hace;
  if (w.busca) q.busca = true;
  if (w.enElAire) q.principal = n === 0;
  if (id === 'quack_blaster' && tiro % (h?.graznido ?? 6) === 0) { if (h?.graznido) q.damage *= 2; q.graznido = true; q.type = 'graznido'; q.radius = (q.radius ?? 3) + 4; }
  if (id === 'egg_cannon') q.alRomper = 'huevo';
  if (id === 'bread_boomerang') q.radius = (q.radius ?? 3) + 3;
  if (id === 'popcorn_pot') { q.alRomper = 'palomitas'; q.radius = (q.radius ?? 3) + 3; }
  if (w.salta) q.salta = w.salta;
  if (id === 'brulee_torch') q.radius = 4;
  if (id === 'plasma_baker') { q.alRomper = 'brasa'; q.radius = 4 + carga * 6; }
  if (!h) return; q.hace = h; if (h.talla) q.radius = (q.radius ?? 3) * h.talla; if (h.lumbre) q.alRomper = 'brasa';
}

/** Avienta a un guardia. A los jefes no; los pesados se mueven la mitad. */
export function avienta(g: Enemy, dx: number, dy: number, v: number, t: number, topa = 0) {
  if (g.isBoss || g.stationaryBoss || g.behavior === 'camera' || g.behavior === 'turret') return;
  if (g.behavior === 'shielded' || g.size >= 22) v *= .5;
  const d = g.desliza, junto = d?.choca ? Math.hypot(d.x, d.y) : 0, fuerza = Math.min(topa ? 11 : 9, junto + v), l = Math.hypot(dx, dy) || 1;
  g.desliza = { x: dx / l * fuerza, y: dy / l * fuerza, t, choca: true, cae: 0, ...(topa ? { topa } : null) };
}
/** Un cuadro de deslizarse. Devuelve true mientras el guardia no manda en sus pies. */
export function desliza(g: Enemy, camina: Caminar, choco: (topa: number) => void): boolean {
  const d = g.desliza; if (!d) return false;
  const libre = camina(d.x, d.y); d.x *= .88; d.y *= .88; d.t--;
  if (!libre && d.choca) { g.stunned = Math.max(g.stunned ?? 0, 48); const topa = d.topa ?? 0; g.desliza = undefined; choco(topa); return true; }
  if (d.t <= 0) { if (d.cae) g.stunned = Math.max(g.stunned ?? 0, d.cae); g.desliza = undefined; }
  return true;
}
/** El guardia pisó un huevo: sigue de largo hacia donde iba y se cae. Los que vuelan y los jefes no resbalan. */
export function resbala(g: Enemy): boolean {
  if (g.isBoss || g.flying || g.desliza || (g.resbalaEspera ?? 0) > 0 || (g.stunned ?? 0) > 0) return false;
  let x = g.x - (g.antes?.x ?? g.x), y = g.y - (g.antes?.y ?? g.y); const l = Math.hypot(x, y); if (l < .15) return false;
  x /= l; y /= l; g.desliza = { x: x * 4.2, y: y * 4.2, t: 22, choca: false, cae: 26 }; g.resbalaEspera = 150; g.windup = 0; g.chargeTimer = 0; return true;
}

/** Charco de huevo o brasas donde se rompe la bala. Hay un máximo y no se enciman. */
export function rompe(content: RoomContent, q: Projectile) {
  if (!q.alRomper || q.deOtro || q.alRomper === 'palomitas') return;
  const kind = q.alRomper === 'huevo' ? 'huevo' as const : 'fire' as const, radius = kind === 'huevo' ? q.hace?.charco ?? 26 : 18, life = kind === 'huevo' ? 300 : 150;
  const mios = content.puddles.filter(p => !p.ajeno && p.kind === kind && p.radius === radius), cerca = mios.find(p => Math.hypot(p.x - q.x, p.y - q.y) < radius * 1.5);
  if (cerca) { cerca.life = life; return; }
  if (mios.length >= 4) content.puddles.splice(content.puddles.indexOf(mios[0]), 1);
  content.puddles.push({ x: q.x, y: q.y, life, kind, radius, ...(q.hace?.lumbre ? { golpe: 10 } : null) });
}

/** La olla truena: palomitas para todos lados. A quien le dio la olla ya no le vuelven a dar. */
export function* palomitas(cuantas: number, azar: () => number): Generator<{ a: number; v: number; vida: number }> {
  const gira = azar() * Math.PI; for (let i = 0; i < cuantas; i++) yield { a: gira + i / cuantas * Math.PI * 2 + (azar() - .5) * .3, v: 4.6 + azar() * 1.6, vida: 15 + Math.floor(azar() * 7) };
}
/** El guardia más cercano al que todavía no le da este chispazo. */
export function aQuienBrinca(q: Projectile, enemigos: Enemy[], lejos = 118): Enemy | undefined {
  let cerca: Enemy | undefined, mejor = lejos * lejos;
  for (const g of enemigos) { if (g.hp <= 0 || g.spawnAnim > 0 || q.hitEnemies.has(g.id)) continue; const x = g.x + g.size / 2 - q.x, y = g.y + g.size / 2 - q.y, d = x * x + y * y; if (d < mejor) { mejor = d; cerca = g; } }
  return cerca;
}

/** Dobla la bala hacia el guardia más cercano que tenga delante o a un lado. */
export function busca(q: Projectile, enemigos: Enemy[]) {
  let cerca: Enemy | undefined, mejor = 260 * 260;
  for (const g of enemigos) { if (g.hp <= 0 || g.spawnAnim > 0 || q.hitEnemies.has(g.id)) continue; const x = g.x + g.size / 2 - q.x, y = g.y + g.size / 2 - q.y, d = x * x + y * y; if (d < mejor) { mejor = d; cerca = g; } }
  if (!cerca) return;
  const v = q.baseSpeed ?? 7, a = Math.atan2(cerca.y + cerca.size / 2 - q.y, cerca.x + cerca.size / 2 - q.x), x = q.vx * .84 + Math.cos(a) * v * .16, y = q.vy * .84 + Math.sin(a) * v * .16, l = Math.hypot(x, y) || 1;
  q.vx = x / l * v; q.vy = y / l * v;
}
