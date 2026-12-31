// Piezas para probar el Atraco sobre el motor de verdad. Solo las usa la revisión (?auditoria=1&atraco=1).
import { GameState, OBSTACLE_BASE, RoomType } from '../game/constants';
import { WEAPONS } from '../game/data';
import { createEngine, enterRoom, getContentOf, startGame, updateEngine, type GameEngine } from '../game/engine';
import type { DifficultyMode, Enemy } from '../game/types';

export interface Informe { passed: number; failures: string[] }
export type Prueba = (nombre: string, f: () => string | string[] | null | undefined | false) => void;

/** Un atraco recién empezado, en una sala de pelea vacía y sin muebles, con el arma y los objetos que se pidan. */
export function motorDe(arma = 'quack_blaster', items: string[] = [], semilla = 'ATRACO1', dif: DifficultyMode = 'normal', nivel = 0): GameEngine {
  const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!);
  e.testing = true; e.metaLevels = {}; e.seedInput = semilla; e.difficulty = dif; startGame(e, undefined, nivel);
  enterRoom(e, [...e.map.rooms].find(([, r]) => r.type === RoomType.COMBAT)![0], null); e.floorIntroTimer = 0; e.state = GameState.PLAYING;
  const s = e.map.rooms.get(e.currentKey)!, c = getContentOf(e); s.modifier = undefined; s.cleared = true; c.clearAge = 0;
  for (const f of s.layout) for (let i = 0; i < f.length; i++) if (f[i] >= OBSTACLE_BASE) f[i] = 0;
  c.enemies.length = 0; c.pickups.length = 0; c.dangerEventDone = true; c.dangerEventActive = false; c.dangerEventStarted = true;
  e.player.weapons = [{ ...WEAPONS[arma] }, null]; e.player.activeWeapon = 0; e.player.items = [...items]; e.player.x = 113; e.player.y = 168; e.player.iFrames = 0;
  return e;
}
let num = 9000;
/** Un guardia de vida larga que no se mueve ni dispara, con el centro en (x, y). */
export function guardia(e: GameEngine, x: number, y: number, con: Partial<Enemy> = {}): Enemy {
  const size = con.size ?? 16, g = { id: ++num, type: 'policia_pato', vx: 0, vy: 0, hp: 1e6, maxHp: 1e6, speed: 1, damage: 1, size, score: 5, behavior: 'shooter', flying: false, fireRate: 9e9, fireCooldown: 9e9, projectileType: 'enemy_bullet', hurtTimer: 0, moveAngle: 0, moveTimer: 0, telegraph: 0, chargeTimer: 0, burst: 0, burstDelay: 0, slowTimer: 0, burn: 0, elite: false, isBoss: false, bossType: '', bossPhase: 0, attackTimer: 9e9, attackCooldown: 9e9, spawnAnim: 0, dmgMul: 1, shieldAngle: 0, recover: 9e9, stunned: 9e9, ...con, x: x - size / 2, y: y - size / 2 } as Enemy;
  getContentOf(e).enemies.push(g); return g;
}
/** Apunta con el ratón a un punto y aprieta (o suelta) el tiro. */
export function apunta(e: GameEngine, x: number, y: number, tira = true) { e.mouseX = x; e.mouseY = y; e.mouseDown = tira; }
/** Apunta como el celular o el control: con la palanca. */
export function palanca(e: GameEngine, x: number, y: number, tira = true) { const a = Math.atan2(y - e.player.y - 8, x - e.player.x - 7); e.mouseDown = false; e.pad = { connected: true, moveX: 0, moveY: 0, aimX: Math.cos(a), aimY: Math.sin(a), shoot: tira }; }
export function corre(e: GameEngine, cuadros: number, cada?: (i: number) => void | boolean) { for (let i = 0; i < cuadros; i++) { updateEngine(e); if (cada?.(i) === true) return i; } return cuadros; }
export const vida = (g: Enemy) => 1e6 - g.hp;
export const mias = (e: GameEngine) => e.projectiles.filter(p => p.friendly);
/** Guarda de verdad sin tocar lo que ya hubiera en este navegador. */
export function conGuardado<T>(f: () => T): T {
  const antes = Object.entries({ ...localStorage }); localStorage.clear();
  try { return f(); } finally { localStorage.clear(); for (const [k, v] of antes) localStorage.setItem(k, String(v)); }
}
