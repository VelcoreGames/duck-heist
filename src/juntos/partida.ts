// PRUEBA de jugar juntos: dos pollitos en la misma sala, por oleadas. El aparato que abrió la sala mueve a los
// guardias. Cada quien manda en lo suyo: su pollito, los golpes que recibe y los que da. Así lo tuyo responde al
// instante y lo que viaja es lo del otro. Usa el motor de siempre con el enganche `engine.juntos`.
import { drawDizzyStars, drawDuckSkin } from '../game/sprites';
import { aspectoDe } from '../banda/banda';
import { initAudio, playShoot, setMusic } from '../game/audio';
import { CANVAS_HEIGHT as H, CANVAS_WIDTH as W, GameState, PLAYER_ART_SCALE, PLAYER_SPEED, ROOM_HEIGHT, ROOM_WIDTH, RoomType, TILE_SIZE } from '../game/constants';
import { SKINS, WEAPONS } from '../game/data';
import { createEngine, damageEnemy, damageObstacleTile, empujon, floorScale, handleActiveItem, killEnemy, makeEnemy } from '../game/engine';
import { generateRoomLayout, type MapRoom } from '../game/mapgen';
import { drawArmedPlayer, duckAimDir } from '../game/render';
import type { Enemy, GameEngine, Juntos, Projectile, RoomContent } from '../game/types';
import type { Cable } from './cable';
import { Enlace, type Paquete, type Suceso } from './red';

type Pollito = GameEngine['player'];
export type Fase = 'cuenta' | 'pelea' | 'fin';
const FASES: Fase[] = ['cuenta', 'pelea', 'fin'], DIRS = ['up', 'down', 'left', 'right'] as const;
const VIDA = 6, AL_LEVANTARSE = 2, TARDA_LEVANTAR = 105, CERCA = 34, SALAS = ['pillars', 'islands', 'scatter', 'crossCover', 'splitIslands'];
/** Quién entra desde cada oleada. */
const ENTRAN: [number, string][] = [[1, 'policia_pato'], [1, 'policia_rapido'], [2, 'guard_goose'], [3, 'dron_policial'], [3, 'rolling_bagel'], [4, 'policia_escopeta'], [5, 'banker_chicken'], [6, 'evil_croissant']];

type FotoPollito = number[];
type FotoGuardia = number[];
/** `z`: partida, fase, oleada y cuadros que faltan. */
interface Foto { y: FotoPollito; z: [number, number, number, number]; g?: FotoGuardia[] }
const r1 = (n: number) => Math.round(n * 10) / 10, r2 = (n: number) => Math.round(n * 100) / 100;
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
const giro = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** Lo que cambia de un guardia en cada foto; lo demás viaja una vez, cuando entra. */
const deGuardia = (g: Enemy, conAmigo: boolean): FotoGuardia => [g.id, r1(g.x), r1(g.y), r2(g.vx), r2(g.vy), r2(g.hp), g.spawnAnim, g.telegraph, r2(g.moveAngle), g.chargeTimer, g.recover, g.fireCooldown, g.slowTimer, g.burst, conAmigo ? 1 : 0];
function ponGuardia(g: Enemy, f: FotoGuardia) { [, , , g.vx, g.vy, , g.spawnAnim, g.telegraph, g.moveAngle, g.chargeTimer, g.recover, g.fireCooldown, g.slowTimer, g.burst] = f; }

export interface Estado { fase: Fase; oleada: number; falta: number; corre: boolean; callado: 'no' | 'esperando' | 'perdido' | 'escondido'; seFue: boolean; caido: boolean; amigoCaido: boolean; amigoVida: number; ayuda: number; meAyudan: number; ms: number; via: Cable['via'] }

/** Un motor aparte: no lee ni toca lo guardado, y los dos empiezan iguales. */
export function motorJuntos(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): GameEngine {
  const e = createEngine(canvas, ctx); e.testing = true; e.metaLevels = {}; e.difficulty = 'normal'; e.gameMode = e.pendingMode = 'endless'; e.fuga = null; e.alert = 0;
  const p = e.player; p.speed = PLAYER_SPEED; p.damageMultiplier = 1; p.crumbs = 0; p.hp = p.maxHp = VIDA; p.weapons = [{ ...WEAPONS.quack_blaster }, { ...WEAPONS.breadcrumb_shotgun }];
  e.swap = null; e.activeSwap = null; e.pickupCard = null; e.keys = {}; e.mouseDown = false; e.tutorialRun = false; e.tutorialHint = null;
  return e;
}

export class PartidaJuntos implements Juntos {
  readonly espejo: boolean;
  seFue = false;
  private enlace: Enlace<Foto> | null = null; private pendientes: Suceso[] = [];
  private plantilla: Pollito; private vez = 0; private fase: Fase = 'cuenta'; private oleada = 1; private falta = 0; private faltan: string[] = [];
  /** El pollito del otro, como se ve aquí. El motor lo usa para que los guardias lo busquen; con `iFrames` llenos nadie le pega desde este aparato. */
  private amigo: Pollito; private amigoAspecto = 'robber'; private amigoLevanta = 0; private amigoParpadea = false;
  private conAmigo = new Set<number>(); private vistas = new WeakSet<Projectile>(); private onda = 0;
  private fichas = new Map<number, Enemy>(); private nacio = new Map<number, number>(); private golpes: { id: number; de: number; dmg: number }[] = []; private ultimo: { e: Enemy; s: Suceso } | null = null; private ajeno = false; private masReciente = -1;
  private ayuda = 0; private esperaAyuda = 0; private mandado = -1e9;

  constructor(private e: GameEngine, private cable: Cable) {
    this.espejo = cable.papel === 'entra'; this.plantilla = structuredClone(e.player); this.amigo = structuredClone(e.player); this.amigo.iFrames = 999;
    e.juntos = this; this.sala([], SALAS[0]);
  }
  private get c(): RoomContent { return this.e.contents.get(this.e.currentKey)!; }
  private get room(): MapRoom { return this.e.map.rooms.get(this.e.currentKey)!; }

  // ---- la sala
  private sala(layout: number[][], plano: string) {
    const e = this.e, room: MapRoom = { gx: 0, gy: 0, type: RoomType.COMBAT, doors: [], visited: true, cleared: true, generated: true, layout, distance: 0, floorIndex: 0, revealed: true, template: plano };
    if (!layout.length) room.layout = generateRoomLayout(room, Math.random, plano);
    e.map = { rooms: new Map([['0,0', room]]), startKey: '0,0', itemRoomKey: '0,0', bossKey: '0,0', floorIndex: 0 }; e.currentKey = '0,0';
    e.contents = new Map([['0,0', { enemies: [], pickups: [], items: [], puddles: [], doorAnim: {}, lockFlash: 0, combatTimer: 0, ambient: 0, magnet: 0 } as RoomContent]]);
    e.projectiles = []; e.particles = []; e.damageNumbers = []; e.deathEchoes = []; e.grenades = []; e.roomLabelTimer = 0; e.toastTimer = 0; e.hitStop = 0;
    e.player = structuredClone(this.plantilla); this.coloca(e.player, this.espejo ? 1 : -1); this.coloca(this.amigo, this.espejo ? -1 : 1); this.amigo.hp = VIDA;
    this.conAmigo.clear(); this.fichas.clear(); this.nacio.clear(); this.golpes = []; this.ultimo = null; this.ayuda = 0; this.onda = 0; this.masReciente = -1;
    e.state = GameState.PLAYING; e.endless.round = this.oleada;
  }
  private coloca(p: Pollito, lado: number) { p.x = W / 2 - 8 + lado * TILE_SIZE; p.y = H * .7; p.vx = p.vy = 0; }

  /** Ya están los dos (o alguno regresó). Quien abrió la sala le cuenta al otro cómo va todo. */
  listo(sesion: number) {
    this.enlace = new Enlace<Foto>(sesion); this.pendientes = []; this.seFue = false; this.golpes = []; this.enlace.ultimo = performance.now(); initAudio(); setMusic('run', 0);
    this.enlace.pasa('soy', aspectoDe(this.e));
    if (!this.espejo) { if (!this.vez) this.empieza(); else this.cuenta(); }
  }
  private empieza() { this.vez++; this.oleada = 1; this.fase = 'cuenta'; this.falta = 200; this.faltan = []; this.sala([], SALAS[(this.vez - 1) % SALAS.length]); this.cuenta(); }
  private cuenta() { this.enlace?.pasa('sala', this.vez, this.room.layout, this.room.template, this.c.enemies); }
  otraVez() { if (this.fase !== 'fin') return; if (this.espejo) this.enlace?.pasa('otra'); else this.empieza(); }

  // ---- lo que el motor pregunta
  blanco(g: Enemy) { return this.conAmigo.has(g.id) ? this.amigo : this.e.player; }
  pega(g: Enemy, dmg: number, crit: boolean) { if (this.ajeno || !this.espejo || !this.enlace) return; const s = this.enlace.pasa('g', g.id, r2(dmg), crit ? 1 : 0); this.golpes.push({ id: s.id, de: g.id, dmg }); this.ultimo = { e: g, s: s.v }; }
  empuja(g: Enemy, p: Projectile) { if (this.ultimo?.e === g) this.ultimo.s.push([r2(p.vx), r2(p.vy), p.type, p.knockback ?? 0, p.graznido ? 1 : 0]); }
  rompe(tx: number, ty: number) { if (!this.ajeno) this.enlace?.pasa('o', tx, ty); }

  // ---- lo que llega
  llega(p: Paquete) {
    if (!this.enlace || p.s !== this.enlace.sesion) return;
    const nuevos = this.enlace.llega(p); if (nuevos) for (const s of nuevos) this.sucede(s);
    const z = this.enlace.reciente?.z; if (this.espejo && z && z[0] === this.vez) this.ponFase(FASES[z[1]], z[2], z[3]);
  }
  /** Lo que se hace apenas llega. Lo que se ve espera su turno, a la hora del otro, para que cuadre con su pollito. */
  private sucede(s: Suceso) {
    const [que, , a, b, c, d] = s as [string, number, never, never, never, never];
    if (que === 'soy') this.amigoAspecto = SKINS.some(k => k.id === a) ? a : 'robber';
    else if (que === 'sala' && this.espejo) { this.vez = a; this.fase = 'cuenta'; this.pendientes = []; this.sala(b, c); for (const g of d as Enemy[]) this.nace(g, s[1]); }
    else if (que === 'g' && !this.espejo) this.golpeDelAmigo(a, b, !!c, d);
    else if (que === 'o') { this.ajeno = true; if (this.room.layout[b]?.[a]) damageObstacleTile(this.e, this.room, this.c, a, b, 1e6); this.ajeno = false; }
    else if (que === 'arriba') { const p = this.e.player; if (p.hp <= 0) { p.hp = AL_LEVANTARSE; p.iFrames = 110; } }
    else if (que === 'otra' && !this.espejo) this.otraVez();
    else this.pendientes.push(s);
  }
  private golpeDelAmigo(id: number, dmg: number, crit: boolean, k?: [number, number, string, number, number]) {
    const g = this.c.enemies.find(q => q.id === id); if (!g) return;
    this.ajeno = true; damageEnemy(this.e, g, dmg, crit, this.c); this.ajeno = false;
    if (k && g.hp > 0) empujon(this.amigo, g, this.room, { vx: k[0], vy: k[1], type: k[2], knockback: k[3], graznido: !!k[4] });
  }
  private nace(g: Enemy, t: number) { this.fichas.set(g.id, structuredClone(g)); this.nacio.set(g.id, t); if (!this.c.enemies.some(q => q.id === g.id)) this.c.enemies.push(g); }
  private seVe([que, t, ...d]: Suceso) {
    const e = this.e;
    if (que === 'n') for (const g of d[0] as Enemy[]) this.nace(g, t);
    else if (que === 'b') {
      const base = d[0] as Partial<Projectile>, tiros = d[1] as number[][];
      for (const [x, y, vx, vy, lifetime] of tiros) { const b = { bounces: 0, piercing: false, boomerang: false, boomerangPhase: 0, burning: false, explode: 0, focusTarget: -1, focusTime: 0, damage: 0, ...base, x, y, vx, vy, lifetime, hitEnemies: new Set<number>(), deOtro: true } as Projectile; this.vistas.add(b); e.projectiles.push(b); }
      if (base.friendly && base.sourceWeapon) playShoot(base.sourceWeapon);
    } else if (que === 'q') {
      // Su cuac: el mismo del motor, dado desde donde está.
      const yo = e.player, p = this.amigo; p.activeItem = 'quack'; p.activeItemCooldown = 0; e.player = p; this.ajeno = true; handleActiveItem(e); this.ajeno = false; e.player = yo;
    }
  }

  // ---- cada cuadro dibujado, corra o no la partida
  cuadro() {
    const l = this.enlace; if (!l) return; const h = l.hora(), ya = this.pendientes.filter(s => s[1] <= h);
    if (ya.length) { this.pendientes = this.pendientes.filter(s => s[1] > h); }
    const q = l.par(h);
    if (q) {
      const ya2 = q.a.f.z[0] === (this.espejo ? this.vez : q.a.f.z[0]); this.mueveAmigo(q.a.f.y, q.b.f.y, q.k, q.pasado);
      ya.forEach(s => this.seVe(s)); if (this.espejo && ya2 && q.a.f.g) this.mueveGuardias(q.a, q.b.f.g ?? q.a.f.g, q.k);
    } else ya.forEach(s => this.seVe(s));
  }
  private mueveAmigo(a: FotoPollito, b: FotoPollito, k: number, pasado: number) {
    const p = this.amigo, lejos = Math.hypot(b[0] - a[0], b[1] - a[1]) > 90, m = lejos ? 1 : k, sigue = pasado / 16.7;
    p.x = mezcla(a[0], b[0], m) + a[2] * sigue; p.y = mezcla(a[1], b[1], m) + a[3] * sigue; p.vx = a[2]; p.vy = a[3]; p.facingAngle = giro(a[4], b[4], m); p.activeWeapon = a[7]; p.dashTimer = a[8]; p.dashDir = { x: a[9], y: a[10] }; p.shootFlash = a[11]; p.hurtTimer = a[12]; p.switchAnim = a[13]; p.moving = !!a[14]; p.dir = DIRS[a[15]] ?? 'down'; this.amigoLevanta = a[16]; this.amigoParpadea = !!a[17]; p.dashCooldown = a[18];
    if (p.quackWave > 0) p.quackWave--;
    const v = this.enlace!.reciente!.y; p.hp = v[5]; p.maxHp = v[6];
  }
  private mueveGuardias(a: { t: number; a: number; f: Foto }, b: FotoGuardia[], k: number) {
    const c = this.c, siguiente = new Map(b.map(f => [f[0], f])), vivos = new Set<number>();
    if (a.a > this.masReciente) { this.masReciente = a.a; this.golpes = this.golpes.filter(g => g.id > a.a); }
    for (const f of a.f.g!) {
      const id = f[0], n = siguiente.get(id) ?? f; vivos.add(id);
      // Tus golpes que todavía no cuenta el otro aparato se restan aquí, para que la vida no brinque.
      const hp = f[5] - this.golpes.reduce((s, g) => g.de === id ? s + g.dmg : s, 0); let g = c.enemies.find(q => q.id === id);
      if (!g) { const ficha = this.fichas.get(id); if (hp <= 0 || !ficha) continue; g = structuredClone(ficha); c.enemies.push(g); }
      if (hp < g.hp - .05) g.hurtTimer = 8;
      g.hp = Math.max(.01, hp); g.x = mezcla(f[1], n[1], k); g.y = mezcla(f[2], n[2], k); ponGuardia(g, f); g.moveAngle = giro(f[8], n[8], k); if (f[14]) this.conAmigo.delete(id); else this.conAmigo.add(id);
    }
    for (const g of [...c.enemies]) if (!vivos.has(g.id) && (this.nacio.get(g.id) ?? 0) <= a.t) { g.hp = 0; this.ajeno = true; killEnemy(this.e, g, c); this.ajeno = false; }
  }

  /** ¿Avanza el mundo? Solo con los dos presentes: si uno se queda sin red, los dos esperan. */
  get corre() { return this.callado === 'no' && this.fase !== 'fin' && !this.seFue && !document.hidden; }
  private get callado(): Estado['callado'] { const l = this.enlace; if (!l) return 'esperando'; const t = performance.now() - l.ultimo; return t > 7000 ? 'perdido' : l.oculto ? 'escondido' : t > 1000 ? 'esperando' : 'no'; }

  // ---- cada paso del motor, después de avanzar
  paso() {
    const e = this.e, l = this.enlace; if (!l) return; const p = e.player, c = this.c;
    // Balas nuevas: las tuyas y, si mueves a los guardias, las de ellos. Las que salen juntas viajan juntas.
    const grupos = new Map<string, { base: Partial<Projectile>; t: number[][] }>();
    for (const b of e.projectiles) {
      if (this.vistas.has(b)) continue; this.vistas.add(b); if (b.deOtro || !b.friendly && this.espejo) continue;
      const k = `${b.type}|${b.friendly}|${b.sourceWeapon}|${b.damage}|${b.graznido}`; let g = grupos.get(k);
      if (!g) grupos.set(k, g = { base: { type: b.type, friendly: b.friendly, damage: b.damage, sourceWeapon: b.sourceWeapon, graznido: b.graznido, maxLifetime: b.maxLifetime, radius: b.radius, piercing: b.piercing, baseSpeed: b.baseSpeed }, t: [] });
      g.t.push([r1(b.x), r1(b.y), r2(b.vx), r2(b.vy), b.lifetime]);
    }
    for (const g of grupos.values()) l.pasa('b', g.base, g.t);
    if (p.quackWave > this.onda) l.pasa('q'); this.onda = p.quackWave;
    // Levantar al otro: junto a él un par de segundos.
    if (this.esperaAyuda > 0) this.esperaAyuda--;
    const cerca = p.hp > 0 && this.amigo.hp <= 0 && !this.esperaAyuda && Math.hypot(p.x - this.amigo.x, p.y - this.amigo.y) < CERCA;
    this.ayuda = cerca ? this.ayuda + 1 / TARDA_LEVANTAR : Math.max(0, this.ayuda - .03); if (this.ayuda >= 1) { this.ayuda = 0; this.esperaAyuda = 90; l.pasa('arriba'); }
    if (p.hp <= 0) p.iFrames = 60;
    if (!this.espejo) this.dirige(p, c);
  }
  private dirige(p: Pollito, c: RoomContent) {
    for (const g of c.enemies) {
      const da = Math.hypot(this.amigo.x - g.x, this.amigo.y - g.y), dy = Math.hypot(p.x - g.x, p.y - g.y), ya = this.conAmigo.has(g.id);
      if (this.amigo.hp > 0 && (p.hp <= 0 || (ya ? da < dy * 1.3 : da * 1.3 < dy))) this.conAmigo.add(g.id); else this.conAmigo.delete(g.id);
    }
    if (p.hp <= 0 && this.amigo.hp <= 0) { this.fase = 'fin'; return; }
    if (this.fase === 'cuenta') { if (--this.falta <= 0) { this.ponFase('pelea', this.oleada, 0); this.faltan = this.quienes(); } return; }
    const caben = Math.min(13, 5 + this.oleada), entran: Enemy[] = [];
    while (this.faltan.length && c.enemies.length < caben && (c.enemies.length < 4 || this.falta <= 0)) { const g = this.mete(this.faltan.shift()!); c.enemies.push(g); entran.push(g); this.falta = 40; }
    if (this.falta > 0) this.falta--;
    if (entran.length) this.enlace!.pasa('n', entran);
    if (!this.faltan.length && !c.enemies.length) this.ponFase('cuenta', this.oleada + 1, 270);
  }
  /** Los dos aparatos pasan por aquí cuando cambia la oleada: entre una y otra, un corazón más y se levanta quien esté caído. */
  private ponFase(f: Fase, oleada: number, falta: number) {
    const e = this.e, p = e.player, antes = this.fase; this.oleada = oleada; if (this.espejo || f !== antes) this.falta = falta; this.fase = f; if (f === antes) return;
    this.room.cleared = f !== 'pelea'; this.c.clearAge = 0; e.endless.round = oleada; e.endless.roundActive = f === 'pelea';
    if (antes === 'pelea' && f === 'cuenta') { if (p.hp <= 0) { p.hp = AL_LEVANTARSE; p.iFrames = 110; } else p.hp = Math.min(p.maxHp, p.hp + 1); e.projectiles = e.projectiles.filter(b => b.friendly); }
  }
  private quienes() { const pueden = ENTRAN.filter(([o]) => o <= this.oleada).map(q => q[1]); return Array.from({ length: Math.min(30, Math.round(5 + this.oleada * 2.5)) }, () => pueden[Math.floor(Math.random() * pueden.length)]); }
  private mete(tipo: string): Enemy {
    // Para dos: más guardias y un poco más de vida. Entran lejos de los dos.
    const sc = floorScale(Math.min(5, Math.floor((this.oleada - 1) / 2)), 0), libres: { x: number; y: number; d: number }[] = [], p = this.e.player, a = this.amigo;
    for (let y = 1; y < ROOM_HEIGHT - 1; y++) for (let x = 1; x < ROOM_WIDTH - 1; x++) if (!this.room.layout[y][x]) { const cx = x * TILE_SIZE + 16, cy = y * TILE_SIZE + 16; libres.push({ x, y, d: Math.min(Math.hypot(cx - p.x, cy - p.y), Math.hypot(cx - a.x, cy - a.y)) }); }
    libres.sort((m, n) => n.d - m.d); const q = libres[Math.floor(Math.random() * Math.max(1, libres.length * .3))], g = makeEnemy(tipo, { ...sc, hp: sc.hp * 1.35 }, q.x, q.y, this.oleada > 3 && Math.random() < .1); g.spawnAnim = 34; return g;
  }

  // ---- lo que sale
  manda(aFuerza = false) {
    const l = this.enlace, t = performance.now(); if (!l || t - this.mandado < (aFuerza ? 400 : this.cable.via === 'directa' ? 30 : 78)) return; this.mandado = t;
    const p = this.e.player, y = [r1(p.x), r1(p.y), r2(p.vx), r2(p.vy), r2(p.facingAngle), p.hp, p.maxHp, p.activeWeapon, p.dashTimer, r2(p.dashDir.x), r2(p.dashDir.y), p.shootFlash, p.hurtTimer, p.switchAnim, p.moving ? 1 : 0, DIRS.indexOf(p.dir as never), r2(this.ayuda), p.iFrames > 0 ? 1 : 0, p.dashCooldown];
    this.cable.manda(l.arma({ y, z: [this.vez, FASES.indexOf(this.fase), this.oleada, Math.round(this.falta)], ...(this.espejo ? null : { g: this.c.enemies.map(g => deGuardia(g, this.conAmigo.has(g.id))) }) }, this.cable.via));
  }

  // ---- lo que se dibuja
  get dondeAmigo() { return { x: this.amigo.x + 7, y: this.amigo.y + 8 }; }
  estado(): Estado {
    const l = this.enlace;
    return { fase: this.fase, oleada: this.oleada, falta: Math.ceil(this.falta / 60), corre: this.corre, callado: this.callado, seFue: this.seFue, caido: this.e.player.hp <= 0, amigoCaido: this.amigo.hp <= 0, amigoVida: Math.ceil(this.amigo.hp), ayuda: this.ayuda, meAyudan: this.e.player.hp <= 0 ? this.amigoLevanta : 0, ms: Math.round(l?.rtt ?? 0), via: this.cable.via };
  }
  pinta(ctx: CanvasRenderingContext2D, f: number) {
    if (!this.enlace) return; const p = this.amigo, cx = p.x + 7, k = PLAYER_ART_SCALE, dir = duckAimDir(p.facingAngle);
    if (p.quackWave > 0) { ctx.save(); ctx.strokeStyle = '#f4d384'; ctx.globalAlpha = p.quackWave / 24; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, p.y + 8, 10 + (24 - p.quackWave) * 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    ctx.save(); ctx.lineWidth = 3.2; ctx.strokeStyle = '#1d1026'; ctx.beginPath(); ctx.ellipse(cx, p.y + 17, 12, 4.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = AMIGO; ctx.stroke(); ctx.restore();
    if (p.hp > 0) {
      if (p.dashTimer > 0) for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = .06 + i * .04; ctx.translate(cx - p.dashDir.x * (i * 5 + 3), p.y + 9 - p.dashDir.y * (i * 5 + 3)); ctx.scale(k, k); drawDuckSkin(ctx, -7, -9, f - i * 2, this.amigoAspecto, dir, true, false, true, false, false, true, p.facingAngle); ctx.restore(); }
      ctx.save(); if (this.amigoParpadea && p.dashTimer <= 0 && Math.floor(f * .35) % 2 === 0) ctx.globalAlpha = .6; drawArmedPlayer(ctx, p, p.weapons[p.activeWeapon] ?? p.weapons[0]!, this.amigoAspecto, dir, f); ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha = .6; ctx.translate(cx, p.y + 15); ctx.rotate((p.dir === 'left' ? -1 : 1) * .95); ctx.scale(k, .6 * k); drawDuckSkin(ctx, -7, -9, f, this.amigoAspecto, p.dir, false, true, false, false); ctx.restore(); drawDizzyStars(ctx, cx, p.y + 4, f, 7);
      arco(ctx, cx, p.y + 8, this.ayuda);
    }
    const yo = this.e.player; if (yo.hp <= 0) arco(ctx, yo.x + 7, yo.y + 8, this.amigoLevanta);
  }
}
/** El color de tu amigo en la sala y en los avisos. */
export const AMIGO = '#6cc8ff';
/** El aro que se llena mientras uno levanta al otro. */
function arco(ctx: CanvasRenderingContext2D, x: number, y: number, n: number) {
  ctx.save(); for (const [w, c, fin] of [[5, '#1d1026', 1], [2.6, '#9df07a', n]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fin); ctx.stroke(); } ctx.restore();
}
