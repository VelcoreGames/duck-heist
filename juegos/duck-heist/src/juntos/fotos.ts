// Cómo se escribe cada cosa para mandarla a los otros aparatos, lo más corto posible, y cómo se vuelve a armar allá.
import { DOOR_TILE, type Dir, type RoomType } from '../game/constants';
import { WEAPONS } from '../game/data';
import { key, type GameMap, type MapRoom } from '../game/mapgen';
import type { RoscaDeSala } from '../rosca/rosca';
import type { Enemy, GameEngine, Projectile, RoomContent } from '../game/types';
import type { Quien } from '../banda/banda';
import type { Cosa } from '../tren/jefes';

export type Pollito = GameEngine['player'];
export const r1 = (n: number) => Math.round(n * 10) / 10, r2 = (n: number) => Math.round(n * 100) / 100;
export const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
export const giro = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// ---- los pollitos
export type FotoPollito = number[];
const DIRS = ['up', 'down', 'left', 'right'] as const, ARMAS = Object.keys(WEAPONS);
/** `ayuda` es qué tanto lleva levantando a alguien y `aQuien`, el lugar de ese alguien. */
export const dePollito = (p: Pollito, ayuda: number, aQuien: number, parpadea: boolean): FotoPollito => [
  r1(p.x), r1(p.y), r2(p.vx), r2(p.vy), r2(p.facingAngle), p.hp, p.maxHp, ARMAS.indexOf(p.weapons[p.activeWeapon]?.id ?? ''), p.dashTimer, r2(p.dashDir.x), r2(p.dashDir.y),
  p.shootFlash, p.hurtTimer, p.switchAnim, p.moving ? 1 : 0, DIRS.indexOf(p.dir as never), r2(ayuda), aQuien, parpadea ? 1 : 0, p.dashCooldown];
/** Lo pone donde iba entre dos fotos. `pasado` son los milisegundos que ya se siguió de largo. */
export function ponPollito(p: Pollito, a: FotoPollito, b: FotoPollito, k: number, pasado: number) {
  const lejos = Math.hypot(b[0] - a[0], b[1] - a[1]) > 90, m = lejos ? 1 : k, sigue = pasado / 16.7;
  p.x = mezcla(a[0], b[0], m) + a[2] * sigue; p.y = mezcla(a[1], b[1], m) + a[3] * sigue; p.vx = a[2]; p.vy = a[3]; p.facingAngle = giro(a[4], b[4], m);
  const id = ARMAS[a[7]]; if (id && p.weapons[0]?.id !== id) p.weapons = [{ ...WEAPONS[id] }, null]; p.activeWeapon = 0;
  p.dashTimer = a[8]; p.dashDir = { x: a[9], y: a[10] }; p.shootFlash = a[11]; p.hurtTimer = a[12]; p.switchAnim = a[13]; p.moving = !!a[14]; p.dir = DIRS[a[15]] ?? 'down'; p.dashCooldown = a[19];
}
/** El cuerpo de un amigo en este aparato: nadie de aquí le pega. */
export function cuerpo(de: Pollito): Pollito {
  const p = structuredClone(de); Object.assign(p, { items: [], companions: [], tupper: [], iFrames: 999, vx: 0, vy: 0, quackWave: 0, moving: false, charge: 0, cargando: null, tajo: null }); return p;
}

// ---- los guardias
export type FotoGuardia = (number | (number | string | boolean | object)[])[];
/** Un guardia recién hecho trae todo esto; en cero no se manda. */
const CEROS = { x: 0, y: 0, vx: 0, vy: 0, hp: 0, maxHp: 0, speed: 0, damage: 0, size: 0, score: 0, flying: false, fireRate: 0, fireCooldown: 0, projectileType: '', hurtTimer: 0, moveAngle: 0, moveTimer: 0, telegraph: 0, chargeTimer: 0, burst: 0, burstDelay: 0, slowTimer: 0, burn: 0, elite: false, isBoss: false, bossType: '', bossPhase: 0, attackTimer: 0, attackCooldown: 0, spawnAnim: 0, dmgMul: 0, shieldAngle: 0, recover: 0 };
/** Lo que va cambiando, además de dónde está y su vida. El orden es parte del trato entre versiones. */
const CAMBIA = ['spawnAnim', 'telegraph', 'chargeTimer', 'recover', 'fireCooldown', 'slowTimer', 'burst', 'burstDelay', 'bossPhase', 'attackTimer', 'attackCooldown', 'shieldAngle', 'burn', 'aguante', 'stunned', 'sinCorriente', 'resbalaEspera', 'radio', 'teVio', 'turno',
  'slowPower', 'windup', 'stickyStacks', 'healTimer', 'buffTimer', 'phaseTransition', 'bossAttackIndex', 'bossPreparedAttack', 'bossAttackRecovery', 'bossAttackRecoveryMax', 'bossSequenceAttack', 'bossSequenceStep', 'bossSequenceTimer', 'blanco', 'par', 'prisa', 'hace', 'abierto', 'gesto', 'gestoK', 'alto', 'voltea', 'cubre', 'mira', 'turnoAbierto', 'patea'] as const;
/** La pose de un jefe va suave entre foto y foto; de una pose a otra, no. */
const GESTO = CAMBIA.indexOf('gesto'), GESTO_K = CAMBIA.indexOf('gestoK'), ALTO = CAMBIA.indexOf('alto'), leeDe = (f: FotoGuardia, c: number) => { const m = (f[8] ?? []) as unknown[]; for (let i = 0; i < m.length; i += 2) if (m[i] === c) return m[i + 1]; return undefined; };
const PARTES = CAMBIA.length, COSA = PARTES + 1, CERO_CUENTA = new Set<string>(['bossPreparedAttack', 'bossSequenceAttack', 'bossAttackIndex']);
type Suelto = Record<string, unknown>;
const corto = (v: unknown): unknown => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;

/** Uno completo, para cuando entra. */
export function ficha(g: Enemy): Partial<Enemy> {
  const f: Suelto = {}; for (const [k, v] of Object.entries(g)) if (v !== undefined && k !== 'antes' && (v !== (CEROS as Suelto)[k])) f[k] = corto(v); return f as Partial<Enemy>;
}
export const guardia = (f: Partial<Enemy>): Enemy => ({ ...CEROS, ...structuredClone(f) } as Enemy);
/** [id, x, y, vx, vy, vida, tras quién va, hacia dónde ve, [campo, valor, …]] */
export function deGuardia(g: Enemy, tras: number): FotoGuardia {
  const m: (number | string | boolean | object)[] = [], q = g as unknown as Suelto;
  CAMBIA.forEach((k, i) => { const v = q[k]; if (v === undefined || v === null || v === false || v === 0 && !CERO_CUENTA.has(k)) return; m.push(i, typeof v === 'object' && 'x' in v ? { x: r1((v as { x: number }).x), y: r1((v as unknown as { y: number }).y) } : typeof v === 'number' ? r2(v) : v as string); });
  if (g.bossParts) m.push(PARTES, g.bossParts.map(p => r1(p.hp))); if (g.cosa) m.push(COSA, [g.cosa.hace, g.cosa.t]);
  return [g.id, r1(g.x), r1(g.y), r2(g.vx), r2(g.vy), r2(g.hp), tras, r2(g.moveAngle), ...(m.length ? [m] : [])];
}
/** Pone lo que cambia. Las piezas de un jefe se regresan aparte, para restarles lo que todavía no cuenta el otro lado. */
export function ponGuardia(g: Enemy, a: FotoGuardia, b: FotoGuardia, k: number): number[] | null {
  const n = a as number[], z = b as number[], q = g as unknown as Suelto; let partes: number[] | null = null;
  const x = mezcla(n[1], z[1], k), y = mezcla(n[2], z[2], k); if (Math.hypot(x - g.x, y - g.y) > .05) g.antes = { x: g.x, y: g.y }; g.x = x; g.y = y; g.vx = n[3]; g.vy = n[4]; g.moveAngle = giro(n[7], z[7], k);
  const m = (a[8] ?? []) as (number | string | boolean | object)[], hay = new Set<number>();
  for (let i = 0; i < m.length; i += 2) { const c = m[i] as number; hay.add(c); if (c === PARTES) partes = m[i + 1] as number[]; else if (c === COSA) { if (g.cosa) [g.cosa.hace, g.cosa.t] = m[i + 1] as [Cosa['hace'], number]; } else q[CAMBIA[c]] = m[i + 1]; }
  CAMBIA.forEach((c, i) => { if (!hay.has(i)) q[c] = c in CEROS ? 0 : undefined; });
  if (g.isBoss && a !== b) { const u = (g.alto ?? 0), v = (leeDe(b, ALTO) as number) ?? 0; if (u || v) g.alto = mezcla(u, v, k); const de = g.gestoK ?? 0, va = (leeDe(b, GESTO_K) as number) ?? 0; if (g.gesto && leeDe(b, GESTO) === g.gesto && va > de) g.gestoK = mezcla(de, va, k); }
  return partes;
}

// ---- las balas
const SON = ['type', 'friendly', 'damage', 'sourceWeapon', 'graznido', 'maxLifetime', 'radius', 'piercing', 'baseSpeed', 'boomerang', 'bounces', 'penetration', 'busca', 'burning', 'nuclear', 'alRomper', 'principal', 'alza', 'hace', 'hija'] as const;
export type Tanda = [Suelto, number[][]];
/** Las balas que salieron juntas viajan juntas: una vez lo que comparten y luego dónde va cada una. */
export function deBalas(l: Projectile[]): Tanda[] {
  const m = new Map<string, Tanda>();
  for (const b of l) {
    const f: Suelto = {}; for (const c of SON) { const v = b[c as keyof Projectile]; if (v) f[c] = corto(v); }
    const k = JSON.stringify(f); let g = m.get(k); if (!g) m.set(k, g = [f, []]); g[1].push([r1(b.x), r1(b.y), r2(b.vx), r2(b.vy), Math.round(b.lifetime), b.orbit ?? 0]);
  }
  return [...m.values()];
}
export const aBalas = ([f, t]: Tanda): Projectile[] => t.map(([x, y, vx, vy, lifetime, orbit]) => ({
  friendly: false, damage: 0, bounces: 0, piercing: false, boomerang: false, boomerangPhase: 0, burning: false, focusTarget: -1, focusTime: 0, maxLifetime: lifetime, type: 'crumb', ...f,
  // Lo que explota lo cuenta aparte quien la tiró, en el lugar donde de verdad tronó.
  explode: 0, x, y, vx, vy, lifetime, ...(orbit ? { orbit } : null), hitEnemies: new Set<number>(), deOtro: true,
} as unknown as Projectile));

// ---- las salas
/** Un plano es una letra por baldosa y la lista de qué baldosa es cada letra. Se brincan la diagonal, que separa los renglones, y la diagonal al revés, que se escribe doble. */
class Letras {
  readonly son: number[] = [];
  escribe(l: number[][]) { return l.map(f => f.map(v => { let i = this.son.indexOf(v); if (i < 0) i = this.son.push(v) - 1; return String.fromCharCode(35 + i + (i > 11 ? 1 : 0) + (i > 55 ? 1 : 0)); }).join('')).join('/'); }
  static lee(t: string, son: number[]) { return t.split('/').map(f => [...f].map(c => { const n = c.charCodeAt(0) - 35; return son[n - (n > 12 ? 1 : 0) - (n > 57 ? 1 : 0)] ?? 0; })); }
}
export type Plano = [string, number[]];
export const dePlano = (l: number[][]): Plano => { const q = new Letras(), t = q.escribe(l); return [t, q.son]; };
export const aPlano = ([t, son]: Plano) => Letras.lee(t, son);

/** Lo último es si ya quedó en su versión de arriba: el techo de un vagón. */
type FotoSala = [string, RoomType, string, number, number, number, number, string, string, string, string, (0 | 1)?];
export interface FotoMapa { f: number; s: string; i: string; b: string; r: FotoSala[]; p: number[] }
export function deMapa(m: GameMap): FotoMapa {
  const q = new Letras();
  return { f: m.floorIndex, s: m.startKey, i: m.itemRoomKey, b: m.bossKey, r: [...m.rooms].map(([k, r]) => [k, r.type, r.doors.join(''), r.distance, (r.visited ? 1 : 0) | (r.cleared ? 2 : 0) | (r.revealed ? 4 : 0) | (r.keyUnlocked ? 8 : 0), r.floorIndex ?? -1, r.piso ?? -1, r.modifier ?? '', r.template ?? '', r.preso ?? '', q.escribe(r.layout), ...(r.techo ? [1 as const] : [])] as FotoSala), p: q.son };
}
export function aMapa(q: FotoMapa): GameMap {
  const rooms = new Map<string, MapRoom>();
  for (const [k, type, puertas, distance, m, floorIndex, piso, modifier, template, preso, plano, techo] of q.r) {
    const [gx, gy] = k.split(',').map(Number);
    rooms.set(k, { gx, gy, type, doors: [...puertas] as Dir[], visited: !!(m & 1), cleared: !!(m & 2), generated: false, layout: Letras.lee(plano, q.p), distance, revealed: !!(m & 4), ...(m & 8 ? { keyUnlocked: true } : null), ...(floorIndex >= 0 ? { floorIndex } : null), ...(piso >= 0 ? { piso } : null), ...(modifier ? { modifier: modifier as MapRoom['modifier'] } : null), ...(template ? { template } : null), ...(preso ? { preso: preso as Quien } : null), ...(techo ? { techo: true } : null) });
  }
  return { rooms, startKey: q.s, itemRoomKey: q.i, bossKey: q.b, floorIndex: q.f };
}

/** Lo que cambia en una sala y es de todos. Va en cada foto, solo lo que haya. */
const DE_LA_SALA = ['securityTimer', 'alarmTimer', 'modifierResolved', 'dangerEventStarted', 'dangerEventActive', 'dangerEventDone', 'dangerEventTotal', 'dangerEventTimer', 'dangerEventWave', 'dangerEventPressure', 'seDanCuenta', 'refuerzos'] as const;
export function deCampos(c: RoomContent): unknown[] { const l: unknown[] = []; DE_LA_SALA.forEach((k, i) => { const v = c[k]; if (v) l.push(i, corto(v)); }); return l; }
export function ponCampos(c: RoomContent, l: unknown[]) {
  const q = c as unknown as Suelto, hay = new Set<number>(); for (let i = 0; i < l.length; i += 2) { hay.add(l[i] as number); q[DE_LA_SALA[l[i] as number]] = l[i + 1]; }
  DE_LA_SALA.forEach((k, i) => { if (!hay.has(i) && q[k]) q[k] = typeof q[k] === 'number' ? 0 : typeof q[k] === 'boolean' ? false : undefined; });
}
/** Una sala como la acaba de encontrar quien abrió: `n` es su número, que solo sube. */
export interface FotoLugar { n: number; k: string; de: Dir | null; lim: boolean; pl: Plano; g: Partial<Enemy>[]; c: unknown[]; sob?: RoomContent['soborno']; ev?: RoomContent['event']; cafe?: boolean; reto?: RoomContent['challenge']; esc?: RoomContent['stairs']; pan?: boolean; charcos?: RoomContent['puddles']; r?: FotoRonda;
  /** Del tren: el plano si es un techo, lo que esté pasando en el viaje, el puente que viene, lo que arde y lo que tiene andando el jefe. */
  techo?: string; viaje?: RoomContent['suceso']; viga?: RoomContent['viga']; lumbre?: RoomContent['lumbre']; acto?: RoomContent['acto'];
  /** De la Rosca de Reyes: la rebanada, la olla y cómo va. */
  rosca?: RoscaDeSala }
/** Sin fin: qué ronda es, si todavía se pelea y, si va empezando, el jefe que se presenta. */
export interface FotoRonda { r: number; va: boolean; jefe?: [string, string, number] }
export const deLugar = (n: number, k: string, de: Dir | null, r: MapRoom, c: RoomContent): FotoLugar => ({ n, k, de, lim: r.cleared, pl: dePlano(r.layout), g: c.enemies.map(ficha), c: deCampos(c), sob: c.soborno, ev: c.event, cafe: c.cafe, reto: c.challenge, esc: c.stairs, pan: !!c.pan, charcos: c.puddles.length ? c.puddles.map(p => ({ ...p, x: r1(p.x), y: r1(p.y) })) : undefined,
  techo: r.techo ? r.template : undefined, viaje: c.suceso?.que ? { ...c.suceso, dados: undefined } : undefined, viga: c.viga && (c.viga.avisa || c.viga.pasa) ? { ...c.viga, dados: undefined } : undefined, lumbre: c.lumbre?.length ? c.lumbre : undefined, acto: c.acto && { ...c.acto, freno: c.acto.freno && { ...c.acto.freno, dados: [] } } });
export function ponLugar(f: FotoLugar, r: MapRoom, c: RoomContent) {
  r.layout = aPlano(f.pl); r.cleared = f.lim; c.obstacleHp = undefined; c.enemies = f.g.map(guardia); c.airStrikes = []; ponCampos(c, f.c); c.cafe = f.cafe; c.challenge = f.reto; c.soborno = f.sob;
  // Cada quien usa la máquina o el trato por su cuenta; lo que cambia es cuál le tocó a la sala.
  if (f.ev?.kind !== c.event?.kind) c.event = f.ev; if (f.charcos) c.puddles = f.charcos.map(p => ({ ...p, ajeno: true })); if (f.esc) c.stairs ??= f.esc;
  if (f.techo) techar(r, f.techo); c.suceso = f.viaje; c.viga = f.viga; c.lumbre = f.lumbre; c.acto = f.acto;
}
/** Este vagón se cruza por arriba: ya lo escogió alguien. */
export function techar(r: MapRoom, plano: string) { r.techo = true; r.template = plano; }
/** Una bóveda secreta que encontró alguien: se abre la pared de ese lado. */
export function abreBoveda(m: GameMap, r: MapRoom, d: Dir, v: { x: number; y: number }, puerta: number): boolean {
  const s = m.rooms.get(key(r.gx + v.x, r.gy + v.y)); if (!s || s.revealed) return false; s.revealed = true; r.layout[DOOR_TILE[d].y][DOOR_TILE[d].x] = puerta; return true;
}
