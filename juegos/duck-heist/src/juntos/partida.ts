// El Atraco entre dos, tres o cuatro. El aparato de quien abrió la sala mueve a los guardias y lleva lo que es de todos:
// la alerta, las llaves, las puertas, el pan y el reloj. Cada quien manda en lo suyo: su pollito, los golpes que recibe y
// los que da. Así lo tuyo responde al instante y lo que viaja es lo de los demás. El motor es el de siempre y avisa aquí
// por `engine.juntos` en los puntos donde algo es de todos.
// En Sin fin no se cambia de sala: cada ronda cuenta como una. La empieza quien abrió, cuando ya todos cerraron la anterior.
import { limpiaUsuario } from '../amigos/amigos';
import { prende } from '../objetos/objetos';
import { fijaAlerta, subeAlerta, type Motivo } from '../atraco/alerta';
import { frena } from '../atraco/armas';
import type { Tajo } from '../atraco/cerca';
import { lugarPan, nuevaFuga } from '../atraco/fuga';
import { rayos, RAYO } from '../atraco/guardias';
import { aspectoDe, BANDA, escogido, libre, quienEs, type Quien } from '../banda/banda';
import { initAudio, playDanger, playDoorUnlock, playEnemyShot, playEnganche, playExplosion, playJefe, playPelea, playPickup, playQuack, playRarityPickup, playShoot, playTecho, playViaje } from '../game/audio';
import { CANVAS_WIDTH as W, DIR_VECTORS, GameState, OBSTACLE_BASE, TILE_DOOR, TILE_SIZE, type Dir } from '../game/constants';
import { ITEMS, SKINS, WEAPONS } from '../game/data';
import {
  agarrarPan, avisaFuria, avisaPeligro, cambioDeFase, cancelSwap, caenTres, cierraRonda, createEngine, currentRoomOf, damageEnemy, damageObstacleTile, damagePlayer, descendStairs, discover, enterRoom, estadoDelAtraco, estadoDelSinFin, getContentOf, golpeaPieza, grantItem, manosRosca,
  killEnemy, moveEnemy, ponEquipo, resumeEndlessGame, resumeHeistGame, rollItem, salirALaCalle, shopPrice, sigueRonda, startEndlessGame, startEndlessRound, startGame, sueltaPremio, sueltaPreso, truena,
} from '../game/engine';
import { hayCajas } from '../game/endless';
import { specialRoomLocked } from '../game/keyAccess';
import { key, type GameMap } from '../game/mapgen';
import type { DifficultyMode, EndlessHazardKind, Enemy, GameEngine, Juntos, Lumbre, Projectile, RoomContent } from '../game/types';
import { hayRosca } from '../rosca/fecha';
import { pintaFiesta } from '../rosca/pinta';
import { abreOlla, corona, deRosca, deRoscaSala, poneOlla, ponRosca, ponRoscaSala, seAlcanza, seComio, sueltaMuneco, trae, type FotoRosca, type Olla } from '../rosca/rosca';
import { cuidan, perfora, seOye } from '../tren/gente';
import { otraFase, type Acto } from '../tren/jefes';
import { enCorto, sinSusGolpes } from '../jefes/golpes';
import { rompeCuerpo } from '../jefes/mente';
import type { Ruido } from '../jefes/manos';
import { alEnganche, esFurgon, jala, jalando, lugarMasa } from '../tren/salida';
import { CADA, DURA, quedaron, type Que as Viaje } from '../tren/sucesos';
import { alTecho, CADA_PUENTE, ponTecho, SOMBRA } from '../tren/techo';
import { donde, equivale, esSucursal, esTren, lugarDe, sanaLugar, TREN, type Lugar } from '../tren/tren';
import { CABEN, type Cable } from './cable';
import { abreBoveda, aBalas, aMapa, aPlano, cuerpo, deBalas, deCampos, deGuardia, deLugar, deMapa, dePlano, dePollito, ficha, guardia, ponCampos, ponGuardia, ponLugar, ponPollito, r1, r2, techar, type FotoGuardia, type FotoLugar, type FotoMapa, type FotoPollito, type Plano, type Pollito, type Tanda } from './fotos';
import { Ganancias, guardaSesion, leeSesion, ponRonda, type Sesion } from './guardado';
import { arco, aro, COLORES, pintaAmigo, pintaPanTirado, type Amigo } from './pinta';
import { Enlace, type Paquete, type Suceso } from './red';
import { enTarjeta } from '../taller/taller';

export type Fase = 'sala' | 'juega' | 'fin';
export type Como = 'caen' | 'calle';
/** Qué juegan. Se escoge en la sala de espera. */
export type Modo = 'atraco' | 'sinfin' | 'jefes';
type Que = 'puerta' | 'escalera' | 'pan' | 'calle';
const QUES: Que[] = ['puerta', 'escalera', 'pan', 'calle'], FASES: Fase[] = ['sala', 'juega', 'fin'];
const AL_LEVANTARSE = 2, TARDA_LEVANTAR = 105, CERCA = 34, ESPERA_A_TODOS = 8000, SE_PERDIO = 8000, AVISO = 180;
/** A quien trae la corona de papel, los guardias lo cuentan más cerca de lo que está. */
const MAS_CERCA = .6;
/** Sin fin: lo que tienen los demás para escoger desde que termina el primero, y lo que se espera a que contesten que ya. */
const PARA_ESCOGER = 25000, CONTESTAN = 2500, PELIGROS: EndlessHazardKind[] = ['laser_cross', 'hot_corners', 'shock_ring'];
/** Lo que se ve y ya no tiene caso si llega tarde. */
const DE_VISTA = new Set(['b', 'q', 'rayo', 'boom', 'granada', 'tajo']);
/** Lo que mueve la alerta por algo que hizo una persona; lo demás lo cuenta quien abrió. */
const PROPIAS = new Set<Motivo>(['escandalo', 'pleito', 'caos', 'interroga', 'soborno']);

interface Deseo { que: Que; d?: Dir; k?: string; f: number; x: number; y: number; techo?: boolean }
/** Qué, por qué puerta, a qué sala y si es por la escalera del techo. */
type FotoDeseo = [number, string, string, (0 | 1)?];
type Tanto = NonNullable<RoomContent['suceso']>;
/** Lo que manda quien entró: su sala, si ya está jugando, su pollito, si tiene algo pendiente, a dónde quiere ir y sus cuentas. En Sin fin, `r` es la última ronda que ya cerró; en el furgón del tren, `h` dice que está jalando el enganche. */
interface FotoInvitado { h?: 1; n: number; j: 0 | 1; y: FotoPollito; w: 0 | 1; q?: FotoDeseo; s: number[]; r?: number }
/** Lo que manda quien abrió. `e`: 1 nadie pelea todavía, 2 sala limpia, 4 cayó una llave. `m`: alerta, llaves, aviso de salida (cuadros, quién, qué, si por el techo). `f`, con el pan: reloj, pareja, trozos, quién lo lleva, si está tirado y dónde, y lo jalado del enganche. `r`, en Sin fin: presión, peligro que viene y en cuántos cuadros, décimas que quedan para escoger y a quién le falta (un bit por lugar). */
interface FotoCasa { n: number; p: number; e: number; y: (FotoPollito | 0)[]; g: FotoGuardia[]; m: number[]; c?: unknown[]; f?: number[]; r?: number[]; s?: number[][] }
interface FotoPiso { corrida: string; seed: string; dif: DifficultyMode; idx: number; modo: 'empieza' | 'sigue' | 'baja'; mapa: FotoMapa; total: number; /** Sin fin, y también Puros jefes, que corre sobre él. */ sinFin?: boolean; jefes?: 1; rosca?: 1 }

/** Otra persona en la partida, como se ve desde aquí. */
export interface Gente extends Amigo {
  lugar: number; id: string; nombre: string; /** El de su cuenta, si tiene. */ usuario: string; quien: Quien; liberados: Quien[];
  enlace: Enlace<FotoInvitado> | null; pendientes: Suceso[]; mudo: boolean; sabe: boolean;
  /** En qué sala va, si ya juega ahí, si se ve en esta y a quién está levantando. */
  n: number; j: boolean; aqui: boolean; levanta: number; aQuien: number; cuentas: number[]; escondida: number; viene: boolean;
  /** Sin fin: la última ronda que ya cerró. */
  r: number;
}
export interface Persona { lugar: number; nombre: string; usuario: string; quien: Quien; aspecto: string; yo: boolean; presente: boolean; aqui: boolean; vida: number; vidaMax: number; ayuda: number; color: string; pan: boolean; cuentas: number[] }
export interface Estado {
  fase: Fase; mando: boolean; lugar: number; codigo: string; gente: Persona[]; dificultad: DifficultyMode; como: Como; unido: boolean;
  callado: 'no' | 'esperando' | 'perdido' | 'escondido' | 'cerrada'; corre: boolean; caido: boolean; meAyudan: number; ayudo: number; esperan: string[];
  sale: { falta: number; quien: number; que: Que; techo: boolean } | null; panTirado: boolean; panLejos: boolean; ms: number; via: 'directa' | 'servidor'; piso: number; tiempo: number; monedas: number; enCanal: boolean;
  /** Sin fin: en qué ronda van, la mejor marca que tenían juntos, y a quién le falta escoger con los segundos que quedan (`yo`: me falta a mí). */
  /** Al terminar un atraco con Rosca: rebanadas que salieron, a quién le tocó el muñequito y si con esas completaste tu charola. */ rosca: { van: number; pone: string; tuyo: boolean; completa: boolean } | null;
  modo: Modo; /** A dónde van en el Atraco. */ sitio: Lugar; ronda: number; marca: number; escogen: { faltan: string[]; segundos: number; yo: boolean } | null;
}

/** Un motor con lo guardado de quien juega: sus mejoras, su compañero y su ropa. No escribe nada por su cuenta. */
export function motorJuntos(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): GameEngine {
  const e = createEngine(canvas, ctx); e.testing = true; e.gameMode = e.pendingMode = 'heist'; e.fuga = null; e.alert = 0; e.nivel = 0; e.tutorialRun = false; e.tutorialHint = null; return e;
}
const azar = () => Math.floor(Math.random() * 2 ** 32).toString(36).toUpperCase().padStart(7, '0');

export class PartidaJuntos implements Juntos {
  readonly espejo: boolean; lugar = 0; fase: Fase = 'sala'; dificultad: DifficultyMode = 'normal'; modo: Modo = 'atraco'; sitio: Lugar = 'banco'; como: Como = 'caen'; cerrada = false; paraEscoger = PARA_ESCOGER;
  nombre: string; quien: Quien; private yoMismo: Pollito; private gana: Ganancias;
  gente: (Gente | null)[] = Array(CABEN).fill(null);
  private porId = new Map<string, Gente>(); private eran = new Map<string, number>();
  private casa: Enlace<FotoCasa> | null = null; private pendientes: Suceso[] = []; private foto: FotoCasa | null = null;

  // Qué partida, qué sala y lo que falta por poner de ellas.
  private corrida = ''; private n = 0; private mapaDicho: GameMap | null = null; private pisoNuevo: FotoPiso | null = null; private inicio = ''; private datos: FotoLugar | null = null; private corte = -Infinity; private desdeCuando = 0;
  private listos = false; private entraEn = 0; private panDe = 0; private panEn: { x: number; y: number } | null = null; private llaveCayo = false; private libreAqui = false; private saliendo = false;
  // Lo que ya se vio, para mandar solo lo nuevo.
  private vistas = new WeakSet<object>(); private conocidos = new Set<number>(); private cobrados = new Set<number>(); private dueños = new WeakMap<Projectile, number>(); private tras = new Map<number, number>();
  private onda = 0; private inter = 0; private llaves = 0; private trozos = 5; private usados = [false, false]; private cebo: unknown = null; private rayoVisto: unknown = null;
  // Mis golpes que quien abrió todavía no cuenta.
  private paso1 = new Map<number, { dmg: number; crit: boolean; piezas: Record<string, number> }>(); private antesDe = new Map<number, Enemy>(); private golpes: { ev: number; de: number; dmg: number; piezas: Record<string, number>; efecto: Partial<Enemy> | null }[] = [];
  private efectoEn = new Map<number, number>(); private llavesMias: { ev: number; n: number }[] = []; ajeno = false;
  private quiero: Deseo | null = null; private sale: { que: Que; k: string; quien: number; en: number; techo: boolean } | null = null; private yaEsperaron = new Set<string>();
  private ayuda = 0; private aQuien = -1; private esperaAyuda = 0; private todosCaidos = 0; private caidas = 0; private levante = 0; private tumbe = 0; private tirado = false;
  private mandado = new Map<string, number>(); private guardado = 0; private haceRato = 0;
  // Del tren: lo que ya se avisó de esta sala (qué viaje va, si viene un puente) y hasta cuál frenón ya quedaron los muebles.
  private viajeDicho = -1; private resbalan = false; private puenteDicho = false; private quedo = -1;
  // Sin fin: cuándo cerró la ronda el primero, las décimas que quedan para escoger (-1, nadie tiene prisa) y a quién le falta.
  private cierre = 0; private quedan = -1; private faltan = 0; private marca = 0;

  constructor(private e: GameEngine, private cable: Cable, nombre: string, private usuario = '') {
    this.espejo = cable.papel === 'entra'; this.nombre = nombre; this.quien = escogido(e); this.yoMismo = e.player; this.gana = new Ganancias(e); e.juntos = this;
    if (!this.espejo) { const s = leeSesion(cable.codigo, 'abre'); if (s) this.retoma(s); }
  }
  private get c(): RoomContent { return getContentOf(this.e); }
  private get sinFin() { return this.e.gameMode === 'endless'; }
  private get enJuego() { return this.e.state === GameState.PLAYING && !this.e.transition.active; }
  private presente(g: Gente) { const l = g.enlace; return !!l && performance.now() - l.ultimo < SE_PERDIO && (!g.escondida || performance.now() - g.escondida < SE_PERDIO); }
  /** Cuántos juegan ahora, contándote. */
  get cuantos() { return 1 + this.gente.filter(g => g && (this.espejo ? g.sabe : g.sabe && this.presente(g))).length; }

  // ---- quién está
  entra(id: string, sesion: number) {
    initAudio();
    if (this.espejo) {
      this.casa = new Enlace<FotoCasa>(sesion); this.casa.ultimo = performance.now(); this.pendientes = []; this.cerrada = false; this.golpes = []; this.llavesMias = []; this.foto = null; this.soy(); return;
    }
    let g = this.porId.get(id);
    if (!g) {
      const antes = this.eran.get(id), libres = [1, 2, 3].filter(i => !this.gente[i]); const lugar = antes && !this.gente[antes] ? antes : libres.find(i => ![...this.eran.values()].includes(i)) ?? libres[0]; if (!lugar) return;
      g = this.nadie(lugar, id); this.gente[lugar] = g; this.porId.set(id, g); this.eran.set(id, lugar);
    }
    g.enlace = new Enlace<FotoInvitado>(sesion); g.enlace.ultimo = performance.now(); g.pendientes = []; g.mudo = false; g.n = g.r = -1; g.j = false;
  }
  private nadie(lugar: number, id: string): Gente { return { lugar, id, nombre: '', usuario: '', quien: 'pollito', liberados: [], aspecto: 'robber', color: COLORES[lugar], p: cuerpo(this.e.player), parpadea: false, rayo: null, enlace: null, pendientes: [], mudo: false, sabe: false, n: -1, j: false, aqui: false, levanta: 0, aQuien: -1, cuentas: [], escondida: 0, viene: true, r: -1 }; }
  seFue(id: string) {
    if (this.espejo) { this.cerrada = true; return; }
    const g = this.porId.get(id); if (!g) return; this.porId.delete(id); this.gente[g.lugar] = null; this.sinCorona(g.lugar, g); if (this.panDe === g.lugar) this.sueltaPan(g.p); this.avisaGente();
  }
  /** Quien entró se presenta, y otra vez si cambia de compañero o de nombre. */
  private soy() { this.casa?.pasa('soy', this.nombre, this.quien, this.aspecto(), this.e.banda.liberados, this.usuario); }
  private aspecto() { return this.quien === 'pollito' ? this.e.equippedSkin : this.quien; }
  cambia(nombre: string, quien: Quien) { if (this.fase === 'juega') return; this.nombre = nombre; if (libre(this.e, quien)) this.quien = quien; if (this.espejo) this.soy(); else this.avisaGente(); }
  ponDificultad(d: DifficultyMode) { if (this.espejo || this.fase === 'juega') return; this.dificultad = d; this.avisaGente(); }
  ponModo(m: Modo, sitio: Lugar = 'banco') { if (this.espejo || this.fase === 'juega') return; this.modo = m; this.sitio = sitio; this.avisaGente(); }
  private avisaGente() {
    if (this.espejo) return;
    const l = [[0, this.nombre, this.quien, this.aspecto(), 1, this.usuario], ...this.gente.filter((g): g is Gente => !!g && g.sabe).map(g => [g.lugar, g.nombre, g.quien, g.aspecto, g.viene ? 1 : 0, g.usuario])];
    for (const g of this.porId.values()) g.enlace?.pasa('gente', g.lugar, l, this.dificultad, FASES.indexOf(this.fase), this.como, this.modo, this.sitio);
  }

  // ---- decir algo a los demás
  /** Quien abrió se lo dice a todos; los demás, a quien abrió. */
  private avisa(que: string, ...d: unknown[]): number { if (this.espejo) return this.casa?.pasa(que, ...d) ?? 0; this.salvo('', que, ...d); return 0; }
  private salvo(id: string, que: string, ...d: unknown[]) { for (const g of this.porId.values()) if (g.id !== id && g.enlace && !g.mudo && g.sabe) g.enlace.pasa(que, ...d); }

  // ---- empezar, seguir y acabar
  empieza() {
    if (this.espejo || this.fase === 'juega' || this.cuantos < 2) return; const e = this.e; initAudio();
    this.gana.guarda(); this.gana = new Ganancias(e); this.corrida = azar(); this.n = 0; this.limpiaTodo(); e.difficulty = this.dificultad; e.seedInput = `JUNTOS-${this.corrida}`; ponEquipo(this.cuantos); this.fase = 'juega'; e.lugar = this.modo === 'atraco' ? this.sitio : 'banco'; this.avisaGente();
    if (this.modo !== 'atraco') { e.soloJefes = this.modo === 'jefes'; startEndlessGame(e, this.quien); startEndlessRound(e); } else startGame(e, this.quien, 0);
  }
  private limpiaTodo() { this.cobrados.clear(); this.golpes = []; this.llavesMias = []; this.panDe = 0; this.panEn = null; this.caidas = this.levante = this.tumbe = this.todosCaidos = 0; this.saliendo = false; this.trozos = 5; this.pendientes = []; this.luego = []; this.pedi.clear(); this.quiero = null; this.sale = null; this.mapaDicho = null; this.yaEsperaron.clear(); this.e.fuga = null; this.cierre = 0; this.quedan = -1; this.faltan = 0; }
  /** Quien abrió recargó la página: sigue con lo que traía, y los demás lo encuentran solos. */
  private retoma(s: Sesion) {
    if (!this.resucita(s)) return; this.modo = !s.sinFin ? 'atraco' : this.e.endless.jefes ? 'jefes' : 'sinfin'; this.sitio = lugarDe(this.e.map.floorIndex);
    this.corrida = s.corrida; this.n = s.n; this.dificultad = this.e.difficulty; this.fase = 'juega'; this.quien = quienEs(this.e.player); this.e.nivel = 0; this.gana = new Ganancias(this.e);
    for (const [id, lugar] of s.gente) this.eran.set(id, lugar); this.trasEntrar(); this.n++; this.mapaDicho = this.e.map; this.entraEn = performance.now(); this.panDe = 0;
  }
  private resucita(s: Sesion) { return s.sinFin ? resumeEndlessGame(this.e, s.atraco) : resumeHeistGame(this.e, s.atraco); }
  /** Lo que necesita quien llega a media partida o regresa. */
  private alCorriente(g: Gente) {
    if (this.fase !== 'juega') return; const e = this.e; g.mudo = false; g.pendientes = [];
    g.enlace!.pasa('piso', this.piso('sigue')); g.enlace!.pasa('esta', this.lugarAhora(e.currentKey, null)); ponEquipo(this.cuantos);
  }
  private lugarAhora(k: string, de: Dir | null): FotoLugar {
    const e = this.e, l: FotoLugar = { ...deLugar(this.n, k, de, currentRoomOf(e), this.c), rosca: deRoscaSala(e, this.c) }; if (!this.sinFin) return l;
    return { ...l, r: { r: e.endless.round, va: e.endless.roundActive, ...(e.state === GameState.BOSS_INTRO ? { jefe: [e.bossIntroName, e.bossIntroSubtitle, e.bossIntroTimer] } : null) } };
  }
  private piso(modo: FotoPiso['modo']): FotoPiso { const e = this.e; return { corrida: this.corrida, seed: e.run.seed, dif: e.difficulty, idx: e.fuga ? -1 : e.map.floorIndex, modo, mapa: deMapa(e.map), total: e.fuga?.total ?? 0, ...(this.sinFin ? { sinFin: true } : null), ...(this.sinFin && e.endless.jefes ? { jefes: 1 as const } : null), ...(e.run.rosca ? { rosca: 1 } : null) }; }
  private acaba(como: Como) { if (this.fase !== 'juega') return; this.fase = 'fin'; this.como = como; this.e.mouseDown = false; this.e.keys = {}; if (this.sinFin) this.marca = ponRonda(this.e.difficulty, this.e.endless.round, this.e.endless.jefes); this.gana.guarda(); guardaSesion(null); this.corrida = ''; if (!this.espejo) { this.avisa('fin', como); } }
  termina() { this.acaba('calle'); }
  /** De la tarjeta del final, otra vez a la sala de espera. */
  otraVez() { if (this.espejo || this.fase !== 'fin') return; this.fase = 'sala'; this.avisaGente(); }
  guarda() {
    if (this.fase !== 'juega' || !this.corrida || !this.n) return; this.guardado = performance.now(); this.gana.guarda(); if (this.e.state !== GameState.PLAYING && this.e.state !== GameState.FLOOR_INTRO && this.e.state !== GameState.BOSS_INTRO && this.e.state !== GameState.ENDLESS_REWARD) return;
    guardaSesion({ codigo: this.cable.codigo, papel: this.cable.papel, corrida: this.corrida, n: this.n, lugar: this.lugar, gente: this.gente.filter((g): g is Gente => !!g && !!g.id).map(g => [g.id, g.lugar, g.nombre, g.quien, g.aspecto, g.liberados]), atraco: JSON.stringify(this.sinFin ? estadoDelSinFin(this.e) : estadoDelAtraco(this.e)), ...(this.sinFin ? { sinFin: true } : null) });
  }
  /** Se va a propósito: no hay partida a la que regresar. */
  sal() { this.gana.guarda(); guardaSesion(null); this.corrida = ''; }

  // ---- lo que el motor pregunta
  get yo() { return this.yoMismo; }
  get todos() { return [this.yoMismo, ...this.gente.filter((g): g is Gente => !!g && g.aqui).map(g => g.p)]; }
  get lado() { return [0, -26, 26, -48][this.lugar] ?? 0; }
  get quietos() { return this.fase === 'juega' && (this.espejo ? this.foto?.n === this.n ? !!(this.foto.e & 1) : true : !this.listos); }
  get llevaPan() { return !!this.e.fuga && this.panDe === this.lugar && !this.panEn; }
  get tocaLlave() { return !!this.foto && !!(this.foto.e & 4); }
  blanco(g: Enemy) { return this.deQuien(this.tras.get(g.id) ?? 0); }
  private deQuien(lugar: number): Pollito { return lugar === this.lugar ? this.yoMismo : this.gente[lugar]?.p ?? this.yoMismo; }
  dueno(p: Projectile) { return this.deQuien(this.dueños.get(p) ?? this.lugar); }
  mapa(): GameMap | null {
    const q = this.pisoNuevo; if (!this.espejo || !q) return null;
    const m = this.mapaDicho = aMapa(q.mapa); this.inicio = m.startKey; if (this.datos && m.rooms.has(this.datos.k)) m.startKey = this.datos.k; return m;
  }
  preso(piso: number): Quien | null { if (esSucursal(piso)) return null; const q = BANDA.find(c => c.piso === equivale(piso))?.id; if (!q) return null; return !libre(this.e, q) || this.gente.some(g => g?.sabe && !g.liberados.includes(q)) ? q : null; }
  sala(k: string, c: RoomContent) {
    const d = this.datos, e = this.e; if (!this.espejo || !d || d.k !== k) return; this.datos = null; const q = this.pisoNuevo; this.pisoNuevo = null;
    if (q) { e.map.startKey = this.inicio; if (q.idx === -1 && !e.fuga) { e.fuga = { ...nuevaFuga(q.dif), total: q.total, pagado: true }; e.alert = 100; e.alertaExplicada = true; } }
    ponLugar(d, e.map.rooms.get(k)!, c); this.n = d.n; this.llegaRosca(d, c); this.golpes = []; this.pendientes = this.pendientes.filter(s => s[1] >= this.corte); this.libreAqui = false; this.foto = null;
  }
  entro(k: string, from: Dir | null) {
    const e = this.e; this.yoMismo = e.player; this.trasEntrar(); if (e.player.hp <= 0 && !e.fuga) this.arriba();
    if (this.espejo) { this.guarda(); return; }
    this.n++; this.entraEn = performance.now(); if (e.run.rosca?.suelto) sueltaMuneco(e, currentRoomOf(e));
    if (e.map !== this.mapaDicho) { this.mapaDicho = e.map; this.avisa('piso', this.piso(this.n === 1 ? 'empieza' : 'baja')); }
    this.avisa('esta', this.lugarAhora(k, from)); this.guarda();
  }

  // ---- Sin fin
  /** Quien abrió acaba de empezar una ronda. */
  ronda() {
    const e = this.e, nueva = e.map !== this.mapaDicho; this.yoMismo = e.player; this.trasEntrar(true); this.n++; this.entraEn = performance.now(); this.cierre = 0; this.quedan = -1; this.faltan = 0;
    if (nueva) { this.mapaDicho = e.map; this.avisa('piso', this.piso('empieza')); } this.avisa('esta', this.lugarAhora(e.currentKey, null)); this.guarda();
  }
  /** La última ronda que ya se cerró en este aparato, con su caja y su mercado. */
  private get cerre() { const z = this.e.endless; return z.roundActive || z.awaitingReward || z.marketOpen ? z.round - 1 : z.round; }
  siguen() {
    const r = this.e.endless.round; if (this.gente.some(g => !!g && g.sabe && this.presente(g) && g.r < r) && !(this.cierre && performance.now() - this.cierre > this.paraEscoger + CONTESTAN)) return false;
    ponEquipo(this.cuantos); return true;
  }
  /** Desde que el primero termina de escoger, a los demás les corre el tiempo. */
  private apura() {
    const r = this.e.endless.round, ahora = performance.now(); if (this.e.endless.roundActive) { this.cierre = 0; this.quedan = -1; this.faltan = 0; return; }
    const van = [{ lugar: 0, r: this.cerre }, ...this.gente.filter((g): g is Gente => !!g && g.sabe && this.presente(g))], faltan = van.filter(g => g.r < r);
    this.faltan = faltan.reduce((s, g) => s | 1 << g.lugar, 0); if (faltan.length === van.length) this.cierre = 0; else if (!this.cierre) this.cierre = ahora;
    this.quedan = this.cierre && faltan.length ? Math.max(0, Math.ceil((this.paraEscoger - (ahora - this.cierre)) / 100)) : -1;
  }
  /** La ronda que ya empezó quien abrió, o la misma si solo se había perdido la señal. */
  private ponRonda(d: FotoLugar) {
    const e = this.e, z = e.endless, { r, va, jefe } = d.r!, sala = currentRoomOf(e), pon = () => ponLugar(d, sala, this.c); this.datos = null; this.pisoNuevo = null;
    if (r === z.round && (z.roundActive || !va)) pon();
    else { if (z.round) cierraRonda(e); sigueRonda(e, r, va, pon, jefe); if (e.player.hp <= 0) this.arriba(); }
    this.n = d.n; this.golpes = []; this.pendientes = this.pendientes.filter(s => s[1] >= this.corte); this.foto = null; this.nacio.clear(); this.trasEntrar(true); this.quedan = -1; this.guarda();
  }
  /** En cada sala se empieza de cero con lo que ya se vio y lo que se quería. */
  private trasEntrar(mismaSala = false) { this.vistas = new WeakSet(); this.conocidos.clear(); this.tras.clear(); this.efectoEn.clear(); this.listos = false; this.quiero = null; this.sale = null; this.saliendo = false; this.llaveCayo = false; this.ayuda = 0; this.desdeCuando = performance.now(); for (const g of this.gente) if (g) { if (!mismaSala) g.aqui = false; g.rayo = null; } this.usados = this.usadosAhora(); for (const c of this.c.puddles) this.vistas.add(c); for (const g of this.c.enemies) this.conocidos.add(g.id); this.yaDicho(); }
  /** Lo que el tren ya tenía andando en esta sala viaja con ella: no se avisa otra vez. */
  private yaDicho() { const c = this.c; for (const x of [...(c.lumbre ?? []), ...this.delActo(c.acto).map(q => q[1])]) this.vistas.add(x); this.viajeDicho = c.suceso?.que ? c.suceso.van : -1; this.resbalan = c.suceso?.que === 'frenon'; this.puenteDicho = !!c.viga?.avisa; this.quedo = -1; }
  private delActo(a?: Acto): [string, object][] { return !a ? [] : [...(a.boleto ? [['boleto', a.boleto] as [string, object]] : []), ...(a.truenos ?? []).map((q): [string, object] => ['truenos', q]), ...(a.vapor ?? []).map((q): [string, object] => ['vapor', q]), ...(a.freno ? [['freno', a.freno] as [string, object]] : []), ...(a.silba ? [['silba', a.silba] as [string, object]] : []), ...(a.golpes ?? []).map((q): [string, object] => ['golpes', q])]; }
  /** El telón se queda cerrado hasta que llegue lo que hay del otro lado. */
  espera() {
    const e = this.e; if (!this.espejo || this.datos && (!this.cambiaPiso() || this.pisoNuevo)) return false;
    return e.state === GameState.FLOOR_CLEAR ? !e.fuga?.fuera && e.floorClearTimer <= 56 : !!e.transition.targetKey && e.transition.timer >= Math.ceil(e.transition.total / 2) - 1;
  }
  private cambiaPiso() { return this.e.state === GameState.FLOOR_CLEAR; }
  pide(que: Que, d?: Dir, k?: string, techo?: boolean) { const p = this.e.player; this.quiero = { que, d, k, f: this.e.frame, x: p.x, y: p.y, techo }; }
  pega(g: Enemy, dmg: number, crit: boolean, pieza?: string) {
    if (this.ajeno || !this.espejo) return; let q = this.paso1.get(g.id); if (!q) this.paso1.set(g.id, q = { dmg: 0, crit: false, piezas: {} });
    if (pieza) q.piezas[pieza] = (q.piezas[pieza] ?? 0) + dmg; else q.dmg += dmg; q.crit ||= crit;
  }
  tajo(j: Tajo) { this.avisa('tajo', this.lugar, j.arma, [r2(j.a), j.n, j.tarda, j.dura, j.total, r1(j.alcance), r2(j.arco)]); }
  rompe(tx: number, ty: number) { if (!this.ajeno) this.avisa('o', this.n, tx, ty); }
  despeja() { return !!this.foto && this.foto.n === this.n && !!(this.foto.e & 2) && !cuidan(this.c); }
  limpio() { if (this.e.player.hp <= 0) this.arriba(); if (!this.espejo) this.llaveCayo = this.c.pickups.some(p => p.type === 'bank_key'); this.usados = this.usadosAhora(); }
  alerta(m: Motivo) { if (!this.espejo) return true; if (PROPIAS.has(m)) this.avisa('alerta', m); return false; }
  llave() { if (this.espejo) { this.avisa('llave', this.n); return false; } this.avisa('quitaLlave', this.n); return true; }
  abrio(k: string) { this.avisa('abre', k); }
  boveda(d: Dir) { this.avisa('boveda', this.n, d); }
  liberado() { this.avisa('libre', this.n); this.gana.guarda(); }
  guardias(m: 'caos' | 'pleito') { if (!this.espejo) return true; this.avisa('tres', this.n, m); return false; }
  cobra(g: Enemy) { if (this.cobrados.has(g.id)) return false; this.cobrados.add(g.id); if (!this.ajeno) this.tumbe++; return true; }
  exploto(p: Projectile, lastima: boolean) { if (p.sourceWeapon === 'bread_grenade' && p.friendly) return; this.avisa('boom', this.lugar, r1(p.x), r1(p.y), Math.round(p.explode), p.friendly ? 1 : 0, p.burning ? 1 : 0, lastima ? 1 : 0); }
  /** Lo que se oye de un jefe, para que se oiga en todos los aparatos. El mismo ruido no se cuenta dos veces seguidas. */
  suena(que: Ruido | 'aim' | 'charge', x?: number) { const t = performance.now(); if (this.espejo || t - (this.sono.get(que) ?? -1e9) < 120) return; this.sono.set(que, t); this.avisa('ruido', this.lugar, que, x === undefined ? null : Math.round(x)); }
  private sono = new Map<string, number>();
  regala(x: number, y: number, que: 'monedas' | 'corazon') { if (!this.espejo) this.avisa('premio', this.lugar, r1(x), r1(y), que); }

  // ---- lo que llega
  llega(id: string, p: Paquete) {
    if (this.espejo) {
      const l = this.casa; if (!l || p.s !== l.sesion) return; if (p.c) this.haceRato = p.c; const nuevos = l.llega(p); if (nuevos) for (const s of nuevos) this.oye(s); return;
    }
    const g = this.porId.get(id), l = g?.enlace; if (!g || !l || p.s !== l.sesion) return; const callaba = g.mudo, nuevos = l.llega(p);
    if (!l.oculto) g.escondida = 0; else if (!g.escondida) g.escondida = performance.now();
    if (nuevos) for (const s of nuevos) this.oyeA(g, s); if (callaba && !l.oculto && g.sabe) this.alCorriente(g);
    const f = l.reciente; if (f) { g.n = f.n; g.j = !!f.j; g.cuentas = f.s; g.r = f.r ?? -1; }
  }
  /** Lo que le toca a quien entró. Lo que se ve espera su turno, a la hora de quien abrió, para que cuadre con los guardias. */
  private oye(s: Suceso) {
    const [que, t, a, b, c, d, x] = s as [string, number, never, never, never, never, never], e = this.e;
    if (que === 'gente') {
      this.lugar = a; const l = b as [number, string, Quien, string, number, string?][], fase = FASES[d]; this.dificultad = c; this.modo = s[7] as Modo; this.sitio = sanaLugar(s[8]);
      for (let i = 0; i < CABEN; i++) { const q = l.find(z => z[0] === i); if (!q || i === this.lugar) { this.gente[i] = null; continue; } const g = this.gente[i] ?? (this.gente[i] = this.nadie(i, '')); g.sabe = true; g.nombre = q[1]; g.quien = q[2]; g.aspecto = this.ropa(q[3]); g.viene = !!q[4]; g.usuario = limpiaUsuario(q[5]); }
      if (fase === 'sala') this.fase = 'sala'; else if (fase === 'fin' && this.fase !== 'fin' && !this.corrida) { this.fase = 'fin'; this.como = x; }
    } else if (que === 'piso') {
      // Otra partida cuenta sus salas desde el principio: la cuenta de la anterior no sirve para saber qué es nuevo.
      this.pisoNuevo = a; if ((a as FotoPiso).corrida !== this.corrida) { this.n = 0; this.datos = null; }
    } else if (que === 'va') { if ((a as number) > this.n) this.vamos(b, c, d, x, !!s[7]); }
    else if (que === 'esta') { if ((a as FotoLugar).n >= this.n) { this.datos = a; this.corte = t; } }
    else if (que === 'fin') { if (a === 'calle' && e.fuga?.fuera && e.state === GameState.FLOOR_CLEAR) return; this.acaba(a); }
    else if (que === 'arriba') this.arriba();
    else if (que === 'o') this.obstaculo(a, b, c);
    else if (que === 'quedan') { if ((a as number) === this.n) { this.quedo = b; quedaron(currentRoomOf(e), this.c, aPlano(c as Plano)); if (d && this.c.rebanada) [this.c.rebanada.x, this.c.rebanada.y] = d as [number, number]; } }
    else if (que === 'abre') this.abre(a);
    else if (que === 'boveda') { if ((a as number) === this.n) this.descubre(b); }
    else if (que === 'libre') { if ((a as number) === this.n) this.libreAqui = true; }
    else if (que === 'quitaLlave') this.quitaLlave(a);
    else if (que === 'usado') { if ((a as number) === this.n) this.usa(b); }
    else if (que === 'rosca') this.oyeRosca(s);
    else if (que === 'int') e.interferencia = Math.max(e.interferencia, a);
    else this.pendientes.push(s);
  }
  /** Lo que le toca a quien abrió, y lo que pasa a los demás. */
  private oyeA(g: Gente, s: Suceso) {
    const [que, , a, b, c, d, x] = s as [string, number, never, never, never, never, never], e = this.e, aqui = (a as number) === this.n;
    if (que === 'soy') { const nuevo = !g.sabe; Object.assign(g, { nombre: a || 'Amigo', quien: b, aspecto: this.ropa(c), liberados: d, usuario: limpiaUsuario(x), sabe: true }); this.avisaGente(); if (nuevo || g.n < 0) this.alCorriente(g); }
    else if (que === 'g') this.golpeDe(g, a, b, !!c, d, x);
    else if (que === 'o') { if (aqui && this.obstaculo(a, b, c)) this.salvo(g.id, 'o', a, b, c); }
    else if (que === 'arriba') { if ((a as number) === 0) this.arriba(); else this.gente[a]?.enlace?.pasa('arriba'); }
    else if (que === 'abre') { this.abre(a); this.salvo(g.id, 'abre', a); }
    else if (que === 'llave') { if (aqui && this.quitaLlave(a)) { e.player.bankKeys++; this.salvo(g.id, 'quitaLlave', a); } }
    else if (que === 'llaves') e.player.bankKeys = Math.max(0, e.player.bankKeys + (a as number));
    else if (que === 'boveda') { if (aqui && this.descubre(b)) this.salvo(g.id, 'boveda', a, b); }
    else if (que === 'libre') { if (aqui) { this.libreAqui = true; this.salvo(g.id, 'libre', a); } }
    else if (que === 'usado') { if (aqui) { this.usa(b); this.salvo(g.id, 'usado', a, b); } }
    else if (que === 'rosca') { if (aqui) this.hazRosca(b, g.lugar); }
    else if (que === 'alerta') { if (a !== 'escandalo' || !this.c.ruidoContado) { if (a === 'escandalo') this.c.ruidoContado = true; subeAlerta(e, a); } }
    else if (que === 'tres') { if (aqui) caenTres(e, b); }
    else if (que === 'int') { e.interferencia = Math.max(e.interferencia, a); this.salvo(g.id, 'int', a); }
    else if (que === 'trozo') { if (e.fuga) e.fuga.trozos = Math.min(e.fuga.trozos, a); }
    else g.pendientes.push(s);
  }
  private ropa(a: string) { return SKINS.some(k => k.id === a) || BANDA.some(c => c.id === a) ? a : 'robber'; }
  private arriba() { const p = this.e.player; if (p.hp > 0) return; p.hp = AL_LEVANTARSE; p.iFrames = 110; this.tirado = false; playPickup(); }
  private obstaculo(n: number, tx: number, ty: number): boolean {
    const r = currentRoomOf(this.e); if (n !== this.n || !((r.layout[ty]?.[tx] ?? 0) >= OBSTACLE_BASE)) return false; this.deOtro(() => damageObstacleTile(this.e, r, this.c, tx, ty, 1e6)); return true;
  }
  private abre(k: string) { const r = this.e.map.rooms.get(k); if (!r || !specialRoomLocked(r)) return; r.keyUnlocked = true; this.e.toast = 'PUERTA ABIERTA'; this.e.toastTimer = 85; playDoorUnlock(); }
  private quitaLlave(n: number): boolean { const l = this.c.pickups, i = n === this.n ? l.findIndex(p => p.type === 'bank_key') : -1; if (i < 0) return false; l.splice(i, 1); return true; }
  private descubre(d: Dir): boolean { const e = this.e; if (!abreBoveda(e.map, currentRoomOf(e), d, DIR_VECTORS[d], TILE_DOOR)) return false; e.toast = '¡BÓVEDA SECRETA!'; e.toastTimer = 100; playDoorUnlock(); return true; }
  private usadosAhora() { return [!!this.c.soborno?.usado, this.c.event?.kind === 'interrogation' && !!this.c.event.used]; }
  private usa(cual: number) { const c = this.c; if (cual === 0 && c.soborno) c.soborno.usado = true; if (cual === 1 && c.event) { c.event.used = true; c.event.message = 'Tu equipo ya habló con ellos.'; } this.usados = this.usadosAhora(); }
  /** Hace algo que ya contó otra persona: no se vuelve a mandar ni cuenta como tuyo. */
  private deOtro<T>(f: () => T): T { const p = this.e.player, r = this.e.run, antes = [p.combo, p.comboTimer, p.activeItemCooldown, r.dmgDealt] as const, era = this.ajeno; this.ajeno = true; try { return f(); } finally { this.ajeno = era; [p.combo, p.comboTimer, p.activeItemCooldown, r.dmgDealt] = antes; } }

  // ---- la Rosca de Reyes
  private pedi = new Map<string, number>(); private luego: Suceso[] = [];
  get conRosca() { return this.espejo ? !!this.pisoNuevo?.rosca : hayRosca(); }
  nombreDe(lugar: number) { return lugar === this.lugar ? this.nombre || 'Tú' : this.gente[lugar]?.nombre || 'tu amigo'; }
  rosca(que: 'come' | 'muneco' | 'abre' | 'olla' | 'calor') {
    if (!this.espejo) { this.hazRosca(que, 0); return; }
    const k = this.n + que, t = performance.now(); if (t - (this.pedi.get(k) ?? -1e9) < 1500) return; this.pedi.set(k, t); this.avisa('rosca', this.n, que);
  }
  /** Lo que pasó con la rosca, decidido aquí y contado a todos. Si dos tocan la misma rebanada, es de quien llegó primero. */
  private hazRosca(que: string, lugar: number) {
    const e = this.e, c = this.c, s = e.run.rosca, r = currentRoomOf(e), m = manosRosca(e); if (!s) return; let sale = false;
    if (que === 'come') { if (!c.rebanada || !seAlcanza(r, c.rebanada)) return; sale = trae(e); seComio(e, c, m, lugar, !lugar, sale); }
    else if (que === 'muneco') { if (!s.suelto) return; corona(e, m, lugar, !lugar); }
    else if (que === 'abre') { if (s.corona !== lugar || !c.olla || c.olla.abre !== undefined) return; abreOlla(e, c, m, true); }
    this.avisa('rosca', this.n, que, lugar, deRosca(s), sale ? 1 : 0, que === 'olla' ? c.olla : undefined);
  }
  private oyeRosca(s: Suceso) {
    const [, , n, que, lugar, foto, sale, olla] = s as [string, number, number, string, number, FotoRosca, number, Olla?], e = this.e, c = this.c, m = manosRosca(e); if (!e.run.rosca || this.fase !== 'juega') return;
    // Se adelantó a la sala: espera a que lleguemos.
    if (n > this.n) { this.luego.push(s); return; }
    if (n === this.n) {
      if (que === 'come') { if (c.rebanada) seComio(e, c, m, lugar, lugar === this.lugar, !!sale); }
      else if (que === 'muneco') corona(e, m, lugar, lugar === this.lugar); else if (que === 'abre') abreOlla(e, c, m, false); else if (que === 'olla' && olla) poneOlla(e, c, m, { ...olla });
    }
    ponRosca(e, foto, this.lugar);
  }
  private llegaRosca(d: FotoLugar, c: RoomContent) { ponRoscaSala(this.e, c, d.rosca, this.lugar); const l = this.luego; this.luego = []; for (const s of l) this.oyeRosca(s); }
  /** Se fue o se perdió quien traía la corona. */
  private sinCorona(lugar: number, g?: Gente) { const e = this.e; if (this.espejo || this.fase !== 'juega' || !e.run.rosca || e.run.rosca.corona !== lugar) return; const r = currentRoomOf(e); if (g?.aqui) sueltaMuneco(e, r, g.p.x + 7, g.p.y + 8); else sueltaMuneco(e, r); this.hazRosca('suelta', lugar); }
  /** Quien abrió recargó y quien traía la corona ya no volvió: se le espera lo mismo que a cualquiera que se pierde. */
  private sinDueno = 0;

  // ---- los golpes de quien entró, contados por quien abrió
  private golpeDe(g: Gente, id: number, dmg: number, crit: boolean, piezas?: Record<string, number>, m?: [number, number, Partial<Enemy>]) {
    const e = this.e, c = this.c, q = c.enemies.find(z => z.id === id); if (!q || !this.listos) return; const room = currentRoomOf(e); void g;
    this.deOtro(() => {
      if (m && q.hp > dmg) {
        const [dx, dy, f] = m, n = Math.min(24, Math.ceil(Math.hypot(dx, dy) / 6)); for (let i = 0; i < n; i++) moveEnemy(q, room, dx / n, dy / n);
        if (f.slowTimer) frena(q, f.slowPower ?? .5, f.slowTimer); if (f.desliza && !q.desliza) q.desliza = f.desliza;
        if (f.burn) prende(q, f.burn, f.quema ?? 1);
        for (const k of ['stunned', 'recover', 'stickyStacks', 'aguante', 'resbalaEspera'] as const) if (f[k]) q[k] = Math.max(q[k] ?? 0, f[k]!);
        if (f.windup === 0) q.windup = 0; if (f.chargeTimer === 0) q.chargeTimer = 0;
        if (f.turno === 2 && perfora(q)) subeAlerta(e, 'boleto');
      }
      if (piezas) for (const [k, v] of Object.entries(piezas)) golpeaPieza(e, q, k, v, crit); if (dmg > 0) damageEnemy(e, q, dmg, crit, c);
    });
  }

  // ---- ir a otra sala
  /** Lo que alguien tiene por tomar o por cerrar en esta sala. */
  private pendiente(): boolean {
    const e = this.e, c = this.c, r = currentRoomOf(e); if (enTarjeta(e)) return true; if (!r.cleared || e.fuga) return false;
    return !!(c.pedestal && !c.pedestal.taken) || !!c.choices?.some(p => !p.taken) && !c.choiceTaken || c.items.length > 0 || !!c.chest && !c.chest.opened || c.rebanada?.en === 'piso' || c.olla?.abre !== undefined && c.olla.tomado === undefined || (c.rewardTimer ?? 0) > 0 || !!c.shopItems?.some(s => !s.sold && e.player.crumbs >= shopPrice(e, s));
  }
  private vigente(): FotoDeseo | undefined {
    const q = this.quiero, e = this.e, p = e.player; if (!q || p.hp <= 0 || !this.enJuego) return;
    if (q.que === 'puerta' && !q.techo || q.que === 'calle' ? e.frame - q.f > 15 : Math.hypot(p.x - q.x, p.y - q.y) > 44) { this.quiero = null; return; }
    const f: FotoDeseo = [QUES.indexOf(q.que), q.d ?? '', q.k ?? '']; if (q.techo) f.push(1); return f;
  }
  private sePuede([i, d, k, techo]: FotoDeseo): boolean {
    const e = this.e, r = currentRoomOf(e), c = this.c, que = QUES[i];
    if (que === 'puerta' && techo) return alTecho(e, r) === k;
    if (que === 'puerta') { const t = e.map.rooms.get(k); return r.cleared && !!t && r.doors.includes(d as Dir) && k === key(r.gx + DIR_VECTORS[d as Dir].x, r.gy + DIR_VECTORS[d as Dir].y) && !specialRoomLocked(t); }
    return que === 'escalera' ? !!c.stairs?.unlocked : que === 'pan' ? !!c.pan && !e.fuga : r.cleared && !!e.fuga && r.piso === 0;
  }
  private decide() {
    if (!this.enJuego || !this.listos || this.saliendo) return; const e = this.e, piden: { lugar: number; q: FotoDeseo }[] = [], mio = this.vigente(); if (mio) piden.push({ lugar: 0, q: mio });
    const otros = this.gente.filter((g): g is Gente => !!g && g.aqui && this.presente(g)); for (const g of otros) { const q = g.enlace!.reciente?.q; if (q && g.p.hp > 0) piden.push({ lugar: g.lugar, q }); }
    const pueden = piden.filter(z => this.sePuede(z.q)), va = pueden.find(z => z.lugar === this.sale?.quien && z.q[2] === this.sale.k && !!z.q[3] === this.sale.techo && QUES[z.q[0]] === this.sale.que) ?? pueden[0]; if (!va) { this.sale = null; return; }
    const que = QUES[va.q[0]], k = va.q[2], techo = !!va.q[3], aqui = `${e.map.floorIndex}:${e.currentKey}`; if (e.fuga && this.panEn) { this.sale = null; return; }
    const mismo = (l: number) => piden.some(z => z.lugar === l && z.q[0] === va.q[0] && z.q[2] === k), falta = !mismo(0) && this.pendiente() || otros.some(g => !mismo(g.lugar) && !!g.enlace!.reciente?.w);
    if (falta && !e.fuga && !this.yaEsperaron.has(aqui)) {
      if (this.sale?.k !== k || this.sale.que !== que || this.sale.quien !== va.lugar || this.sale.techo !== techo) this.sale = { que, k, quien: va.lugar, en: AVISO, techo };
      if (--this.sale.en > 0) return; this.yaEsperaron.add(aqui);
    }
    this.sale = null; ponEquipo(this.cuantos); this.seVan(que, va.q[1] as Dir, k, va.lugar, techo);
  }
  private seVan(que: Que, d: Dir, k: string, quien: number, techo = false) { this.avisa('va', this.n + 1, que, d, k, quien, techo ? 1 : 0); this.vamos(que, d, k, quien, techo); }
  /** Se van todos: baja el telón aquí igual que en los demás aparatos. Si fue por la escalera, todos llegan por arriba. */
  private vamos(que: Que, d: Dir, k: string, quien: number, techo = false) {
    const e = this.e; cancelSwap(e); this.quiero = null; this.sale = null; this.saliendo = true; this.panDe = que === 'pan' ? quien : this.panDe; if (this.espejo && e.state !== GameState.PLAYING) e.state = GameState.PLAYING;
    if (techo) { ponTecho(e.map, k, e.run.seed); playDoorUnlock(); }
    if (que === 'puerta') { if (!this.espejo || e.map.rooms.has(k)) e.transition = { active: true, timer: 0, total: 22, dir: d, targetKey: k }; }
    else if (que === 'escalera') descendStairs(e);
    else if (que === 'calle' || que === 'pan' && esSucursal(e.map.floorIndex)) salirALaCalle(e);
    else if (!this.espejo) { this.panEn = null; this.trozos = 5; agarrarPan(e); }
  }
  /** Ya llegó lo que hay del otro lado. Casi siempre el telón lo está esperando; si no, se entra a la fuerza. */
  private alcanza() {
    const d = this.datos, e = this.e, q = this.pisoNuevo; if (!d) return;
    if (this.fase !== 'juega' || q && q.corrida !== this.corrida) { if (q) this.desdeCero(q); return; }
    if (d.r) { this.ponRonda(d); return; }
    const enFuga = !!q && q.idx === -1;
    if (!q && e.transition.active && e.transition.targetKey === d.k) return;
    if (q && !enFuga && e.state === GameState.FLOOR_CLEAR && q.idx === e.map.floorIndex + 1) return;
    cancelSwap(e); e.transition = { active: false, timer: 0, total: 22, dir: null, targetKey: null };
    if (q && enFuga && !e.fuga) { e.state = GameState.PLAYING; this.c.pan ??= esTren(e.map.floorIndex) ? lugarMasa(this.c) : lugarPan(this.c); this.trozos = 5; agarrarPan(e); return; }
    const mismoPiso = !!q && (enFuga ? !!e.fuga : !e.fuga && q.idx === e.map.floorIndex);
    if (q && !mismoPiso) { e.map.floorIndex = q.idx - 1; e.state = GameState.FLOOR_CLEAR; e.floorClearTimer = 56; return; }
    if (q) { for (const [k, r] of aMapa(q.mapa).rooms) { const mia = e.map.rooms.get(k); if (mia) Object.assign(mia, r, { generated: mia.generated }); } this.pisoNuevo = null; }
    if (d.k === e.currentKey && d.de === null) { this.datos = null; ponLugar(d, currentRoomOf(e), this.c); this.n = d.n; this.llegaRosca(d, this.c); this.golpes = []; this.conocidos = new Set(d.g.map(g => g.id!)); this.nacio.clear(); this.foto = null; this.usados = this.usadosAhora(); return; }
    const r = e.map.rooms.get(d.k); if (r && d.techo) techar(r, d.techo);
    e.state = GameState.PLAYING; enterRoom(e, d.k, d.de); if (!d.de) this.juntoAAlguien();
  }
  private desdeCero(q: FotoPiso) {
    const e = this.e, s = leeSesion(this.cable.codigo, 'entra'); this.limpiaTodo(); this.fase = 'juega';
    if (s && s.corrida === q.corrida && !!s.sinFin === !!q.sinFin && this.resucita(s)) { this.corrida = q.corrida; this.quien = quienEs(e.player); this.lugar = s.lugar; this.gana = new Ganancias(e); this.trasEntrar(); return; }
    this.gana.guarda(); this.gana = new Ganancias(e); this.corrida = q.corrida; e.difficulty = q.dif; e.seedInput = q.seed;
    if (q.sinFin) { e.soloJefes = !!q.jefes; startEndlessGame(e, this.quien); this.trasEntrar(); if (q.modo !== 'empieza') this.alDia(this.datos?.r?.r ?? 1); return; }
    e.lugar = lugarDe(q.mapa.f); startGame(e, this.quien, 0); if (q.modo === 'empieza') return;
    // Llegó tarde: trae algo de lo que ya se habrían ganado los demás.
    const tren = esTren(q.mapa.f), piso = q.idx < 0 ? donde(q.mapa.f).de - 1 : donde(q.idx).n - 1, armas = Object.keys(WEAPONS).filter(k => k !== e.player.weapons[0]?.id); for (let i = 0; i < piso; i++) { let id = rollItem(e); for (let n = 0; n < 12 && (!ITEMS[id] || e.player.items.includes(id)); n++) id = rollItem(e); if (ITEMS[id]) grantItem(e, id); }
    if (piso) e.player.weapons[1] = { ...WEAPONS[armas[Math.floor(Math.random() * armas.length)]] }; e.player.crumbs += (tren ? equivale(TREN + piso) : piso) * 12; e.pickupCard = null; e.run.floorReached = piso + 1; e.state = GameState.PLAYING; e.player.iFrames = 120; this.juntoAAlguien();
  }
  /** Llegó tarde a Sin fin o a Puros jefes: trae algo por las cajas que ya escogieron los demás. */
  private alDia(ronda: number) {
    const e = this.e, { jefes } = e.endless, cajas = Array.from({ length: ronda - 1 }, (_, i) => i + 1).filter(round => hayCajas({ jefes, round })).length, armas = Object.keys(WEAPONS).filter(k => k !== e.player.weapons[0]?.id);
    for (let i = 0; i < Math.min(12, Math.ceil(cajas * .7)); i++) { let id = rollItem(e); for (let n = 0; n < 12 && (!ITEMS[id] || e.player.items.includes(id)); n++) id = rollItem(e); if (ITEMS[id]) grantItem(e, id); }
    if (cajas > 1) e.player.weapons[1] = { ...WEAPONS[armas[Math.floor(Math.random() * armas.length)]] }; e.player.crumbs += ronda * (jefes ? 8 : 3); e.pickupCard = null; e.player.iFrames = 120; this.juntoAAlguien();
  }
  private juntoAAlguien() { this.haceFalta = true; }
  private haceFalta = false;

  // ---- cada cuadro dibujado, corra o no la partida
  cuadro() {
    if (this.espejo) {
      const l = this.casa; if (!l) return; const h = l.hora(), q = l.par(h);
      // Una ronda empieza a la hora en que aquí se ve lo que pasaba allá; una sala, detrás del telón, en cuanto llega.
      if (this.datos && (!this.datos.r || this.fase !== 'juega' || !!this.pisoNuevo || h >= this.corte)) this.alcanza(); const tope = this.datos ? this.corte : Infinity;
      if (q) {
        const f = this.foto = q.a.f, b = q.b.f, aqui = f.n === this.n && this.fase === 'juega', cerca = aqui || this.casiAqui(f.n);
        for (const g of this.gente) if (g) { const a = f.y[g.lugar]; g.aqui = cerca && !!a; if (g.aqui) this.mueveA(g, a as FotoPollito, (b.y[g.lugar] || a) as FotoPollito, q.k, q.pasado, (l.reciente!.y[g.lugar] || a) as FotoPollito); if (f.s) g.cuentas = f.s[g.lugar] ?? []; }
        this.reparte(this.pendientes, h, tope); if (aqui) this.refleja(q.a, b, q.k);
        if (aqui && this.haceFalta) { const g = this.gente.find(z => z?.aqui && z.p.hp > 0); if (g) { this.haceFalta = false; const p = this.e.player; p.x = g.p.x; p.y = g.p.y; p.iFrames = Math.max(p.iFrames, 90); } }
      } else this.reparte(this.pendientes, h, tope);
      return;
    }
    for (const g of this.gente) {
      const l = g?.enlace; if (!g || !l || !g.sabe) continue; const esta = this.presente(g); if (esta !== g.viene) { g.viene = esta; this.avisaGente(); } const h = l.hora(), q = l.par(h), f = q?.a.f, aqui = !!f && (f.n === this.n && this.fase === 'juega' || this.casiAqui(f.n)) && this.presente(g);
      if (!this.presente(g) && !g.mudo) { g.mudo = true; this.sinCorona(g.lugar, g); if (this.panDe === g.lugar && !this.panEn) this.sueltaPan(g.p); }
      g.aqui = aqui; if (aqui) this.mueveA(g, f!.y, q!.b.f.n === f!.n ? q!.b.f.y : f!.y, q!.k, q!.pasado, l.reciente!.y); if (aqui || !f) this.reparte(g.pendientes, h, Infinity, g); else g.pendientes = g.pendientes.filter(s => s[1] > h);
    }
  }
  /** Entre una ronda y otra nadie se va de la arena: la foto de hace un instante trae el número de la anterior. */
  private casiAqui(n: number) { return this.sinFin && this.fase === 'juega' && this.n > 1 && n === this.n - 1; }
  private mueveA(g: Gente, a: FotoPollito, b: FotoPollito, k: number, pasado: number, ya: FotoPollito) { const p = g.p; ponPollito(p, a, b, k, pasado); p.hp = ya[5]; p.maxHp = ya[6]; g.levanta = a[16]; g.aQuien = a[17]; g.parpadea = !!a[18]; p.corona = this.e.run.rosca?.corona === g.lugar; if (p.quackWave > 0) p.quackWave--; if (p.tajo && ++p.tajo.t > p.tajo.total + 30) p.tajo = null; if (g.rayo && --g.rayo.vida <= 0) g.rayo = null; }
  /** Saca lo que ya toca ver a esta hora. */
  private reparte(l: Suceso[], h: number, tope: number, de?: Gente) {
    let i = 0; for (; i < l.length && l[i][1] <= h && l[i][1] < tope; i++) { const s = l[i]; if (!(DE_VISTA.has(s[0]) && h - s[1] > 1000)) this.seVe(s, de); } if (i) l.splice(0, i);
  }
  private seVe([que, t, ...d]: Suceso, de?: Gente) {
    const e = this.e, c = this.c, lugar = d[0] as number, g = this.gente[lugar] ?? null; if (this.fase !== 'juega') return;
    // Quien abrió les cuenta a los demás lo que hizo este, a la hora en que él lo ve.
    if (de) this.salvo(de.id, que, ...d);
    if (que === 'n') for (const f of d[0] as Partial<Enemy>[]) { if (this.conocidos.has(f.id!)) continue; this.conocidos.add(f.id!); this.nacio.set(f.id!, t); const q = guardia(f); c.enemies.push(q); if (!q.cosa) discover(e, q.isBoss ? 'bosses' : 'enemies', q.type); }
    else if (que === 'b') { for (const z of d[1] as Tanda[]) { for (const b of aBalas(z)) { this.vistas.add(b); this.dueños.set(b, lugar); e.projectiles.push(b); } const f = z[0] as Partial<Projectile>; if (f.friendly && f.sourceWeapon) playShoot(f.sourceWeapon, f.x); else if (!f.friendly && f.type) playEnemyShot(f.type, f.x); } if (de && (d[1] as Tanda[]).some(z => z[0].friendly)) this.oyen(de); }
    else if (que === 'q') { if (g) { g.p.quackWave = 24; e.projectiles = e.projectiles.filter(b => b.friendly || Math.hypot(b.x - g.p.x - 7, b.y - g.p.y - 8) > 84); } playQuack(undefined, g?.p.x); }
    else if (que === 'bomba') (c.airStrikes ??= []).push(...(d[1] as NonNullable<RoomContent['airStrikes']>).map(a => { this.vistas.add(a); return a; }));
    else if (que === 'charco') for (const p of d[1] as RoomContent['puddles']) { const q = { ...p, ajeno: true }; this.vistas.add(q); c.puddles.push(q); }
    else if (que === 'rayo') { if (g) g.rayo = { puntos: d[1] as number[][], vida: 9 }; if (e.frame % 3 === 0) playShoot('quack_laser', g?.p.x); if (de) this.oyen(de); }
    else if (que === 'tajo') { if (g && WEAPONS[d[1] as string]?.cerca) { const [a, n, tarda, dura, total, alcance, arco] = d[2] as number[], arma = d[1] as string; g.p.tajo = { arma, a, n, t: 0, tarda, dura, total, alcance, arco, golpe: 0, quema: false, ya: [], deOtro: true }; playShoot(arma, g.p.x); } }
    else if (que === 'granada') { const q = { ...(d[1] as GameEngine['grenades'][number]), deOtro: true }; this.vistas.add(q); e.grenades.push(q); }
    else if (que === 'cebo') { if (!e.decoy || e.decoy.ajeno) { const [x, y, life] = d[1] as number[]; e.decoy = { x, y, life, explosive: false, ajeno: true }; this.cebo = e.decoy; } }
    else if (que === 'boom') { const [, x, y, radio, amiga, arde, duele] = d as number[]; truena(e, x, y, radio, !!amiga, !!arde, !!duele); if (!amiga) playExplosion(x); }
    // Del tren.
    else if (que === 'viaje') { if ((d[0] as number) !== this.n) return; const [cual, lado, van, avisa, sueltos] = d[1] as [Viaje, 1 | -1, number, number, Tanto['sueltos']]; c.suceso = { falta: CADA, van, que: cual, lado, avisa, dura: DURA[cual], sueltos: van <= this.quedo ? [] : sueltos ?? undefined }; playViaje(cual, true); }
    else if (que === 'puente') { if ((d[0] as number) === this.n) { c.viga = { falta: CADA_PUENTE, avisa: SOMBRA, pasa: 0 }; playTecho('campana'); } }
    else if (que === 'lumbre') (c.lumbre ??= []).push(...(d[1] as Lumbre[]));
    else if (que === 'acto') { const a = c.acto ??= {}; for (const [k, q] of d[1] as [string, never][]) { if (k === 'golpes') { (a.golpes ??= []).push(q); this.vistas.add(q); continue; } if (k === 'truenos' || k === 'vapor') (a[k] ??= [] as never[]).push(q); else (a as Record<string, unknown>)[k] = q; if (k === 'silba') playJefe('silbato'); else if (k !== 'vapor') playDanger(k === 'boleto' ? 'aim' : 'charge'); } }
    else if (que === 'ruido') { const q = d[1] as Ruido | 'aim' | 'charge', x = (d[2] as number | null) ?? undefined; if (q === 'aim' || q === 'charge') playDanger(q); else playPelea(q, x); }
    else if (que === 'premio') sueltaPremio(e, d[1] as number, d[2] as number, d[3] as 'monedas' | 'corazon');
  }
  /** Disparó un amigo: en el aparato que mueve a los guardias, los dormidos de junto lo oyen. */
  private oyen(g: Gente) { for (const q of seOye(this.c, g.p.x + 7, g.p.y + 8)) { void q; playDanger('aim'); } }

  /** En los demás aparatos, los guardias y lo que es de todos quedan como los cuenta quien abrió. */
  private refleja(a: { t: number; a: number; f: FotoCasa }, b: FotoCasa, k: number) {
    const e = this.e, c = this.c, f = a.f, room = currentRoomOf(e); if (this.datos) return;
    this.golpes = this.golpes.filter(g => g.ev > a.a); this.llavesMias = this.llavesMias.filter(g => g.ev > a.a);
    const sigue = b.n === f.n ? new Map(b.g.map(g => [g[0] as number, g])) : new Map<number, FotoGuardia>(), vivos = new Set<number>();
    for (const g of f.g) {
      const id = g[0] as number, mios = this.golpes.filter(q => q.de === id); vivos.add(id);
      // Tus golpes que todavía no cuenta quien abrió se restan aquí, para que la vida no brinque.
      const hp = (g[5] as number) - mios.reduce((s, q) => s + q.dmg, 0), q = c.enemies.find(z => z.id === id); if (!q) { if (hp > 0 && this.conocidos.has(id) && this.cobrados.has(id)) this.revive(id, g, hp); continue; }
      if (hp < q.hp - .05) q.hurtTimer = 8; q.hp = Math.max(.01, hp); const fase = q.bossPhase, partes = ponGuardia(q, g, sigue.get(id) ?? g, k); this.tras.set(id, g[6] as number);
      if (q.isBoss && q.bossPhase > fase) { cambioDeFase(e, q, q.bossPhase, fase); otraFase(c, q); }
      if (partes && q.bossParts) q.bossParts.forEach((p, i) => { p.hp = Math.max(0, partes![i] - mios.reduce((s, m) => s + (m.piezas[p.id] ?? 0), 0)); if (partes![i] <= 0 && !p.destroyed) { p.destroyed = true; rompeCuerpo(q, p.id); sinSusGolpes(c, q); playExplosion(); } });
      for (const m of mios) if (m.efecto) for (const z of ['burn', 'stunned', 'recover', 'resbalaEspera', 'slowTimer', 'slowPower'] as const) if (m.efecto[z]) q[z] = Math.max(q[z] ?? 0, m.efecto[z]!);
    }
    for (const g of [...c.enemies]) if (!vivos.has(g.id) && (this.nacio.get(g.id) ?? -Infinity) <= a.t) { g.hp = 0; this.fichas.set(g.id, g); this.deOtro(() => killEnemy(e, g, c)); }
    ponCampos(c, f.c ?? []); if (room.cleared && !(f.e & 2) && cuidan(c)) { room.cleared = false; c.clearAge = undefined; }
    const [alerta, llaves] = f.m; if (Math.abs(alerta - e.alert) > .05) fijaAlerta(e, alerta); e.player.bankKeys = Math.max(0, llaves + this.llavesMias.reduce((s, q) => s + q.n, 0)); this.llaves = e.player.bankKeys;
    const s = e.endless, y = f.r; if (y) { [, , , this.quedan, this.faltan] = y; if (s.roundActive) { const que = PELIGROS[y[1]] ?? null, nuevo = !!que && !s.hazardKind; s.pressure = y[0]; s.hazardKind = que; s.hazardWarning = y[2]; if (nuevo) avisaPeligro(e); if (y[5] > s.furia) avisaFuria(e); s.furia = y[5]; } }
    const u = e.fuga, z = f.f; if (u && z) { if (Math.abs(u.tiempo - z[0]) > 20) u.tiempo = z[0]; u.ola = z[1]; u.trozos = Math.min(u.trozos, z[2]); this.trozos = u.trozos; this.panDe = z[3]; this.panEn = z[4] ? { x: z[5], y: z[6] } : null; const j = z[7] ?? 0; if (j > u.jala && (!u.jala || Math.floor(j / 30) !== Math.floor(u.jala / 30))) playEnganche('jala'); u.jala = j; }
    // El boleto lo quita quien mueve a La Inspectora: aquí, en cuanto acabó de pegar.
    const o = c.acto?.boleto; if (o && o.falta <= 0 && o.pega <= 0) c.acto!.boleto = undefined;
  }
  private fichas = new Map<number, Enemy>(); private nacio = new Map<number, number>();
  /** Aquí ya había caído, pero allá sigue de pie: regresa. */
  private revive(id: number, g: FotoGuardia, hp: number) { const f = this.fichas.get(id); if (!f || !Number.isFinite(hp)) return; const q = { ...f, hp }; ponGuardia(q, g, g, 0); q.hp = hp; this.c.enemies.push(q); }

  // ---- cada paso del motor
  get callado(): Estado['callado'] {
    if (this.cerrada) return 'cerrada'; if (!this.espejo) return 'no'; const l = this.casa; if (!l) return 'esperando'; const t = performance.now() - l.ultimo; return t > SE_PERDIO ? 'perdido' : t > 1000 ? l.oculto ? 'escondido' : 'esperando' : 'no';
  }
  /** ¿Avanza el mundo? A quien abrió no lo detiene nadie; los demás se detienen si dejan de oírlo. */
  get corre() { return this.fase === 'juega' && !!this.corrida && this.callado === 'no'; }
  antes() {
    const e = this.e, p = this.yoMismo = e.player; if (p.hp <= 0) { p.iFrames = 60; p.charge = 0; e.rayo = null; }
    this.paso1.clear(); if (!this.espejo) return; this.antesDe.clear(); for (const g of this.c.enemies) this.antesDe.set(g.id, { ...g });
  }
  paso() {
    const e = this.e, p = this.yoMismo = e.player; if (this.fase !== 'juega') return;
    if (p.hp <= 0 && !this.tirado) { this.tirado = true; this.caidas++; cancelSwap(e); } else if (p.hp > 0) this.tirado = false;
    if (e.state === GameState.PLAYING && !e.transition.active) {
      if (this.espejo) this.misGolpes(); this.loNuevo(p); this.levanta(p); this.rayosDeGemelos(p); this.cosas(p); if (this.espejo) this.quiero && this.vigente();
      if (this.libreAqui && currentRoomOf(e).cleared) { this.libreAqui = false; if (sueltaPreso(e)) this.gana.guarda(); }
    }
    if (!this.espejo) this.lleva();
    if (this.sinFin && this.quedan === 0 && this.cerre < e.endless.round) cierraRonda(e);
    if (performance.now() - this.guardado > 6000) this.guarda();
  }
  /** Lo que mueve quien abrió: quién ya entró, tras quién va cada guardia, a dónde se van y dónde anda el pan. */
  private lleva() {
    const e = this.e, c = this.c, p = this.yoMismo, ahora = performance.now(); if (this.sinFin) this.apura();
    if (!this.listos && this.enJuego) { if (!this.entraEn) this.entraEn = ahora; this.listos = ahora - this.entraEn > ESPERA_A_TODOS || this.gente.every(g => !g || !g.sabe || !this.presente(g) || !!g.escondida || g.n === this.n && g.j); }
    if (!this.enJuego) return; const de = this.gente.filter((g): g is Gente => !!g && g.aqui && g.p.hp > 0 && !g.escondida);
    for (const g of c.enemies) {
      const ya = this.tras.get(g.id) ?? 0, corona = e.run.rosca?.corona, d = (q: Pollito, l: number) => Math.hypot(q.x - g.x, q.y - g.y) * (l === corona ? MAS_CERCA : 1); let va = 0, corto = p.hp > 0 ? d(p, 0) * (ya === 0 ? 1 : 1.3) : Infinity; for (const a of de) { const x = d(a.p, a.lugar) * (ya === a.lugar ? 1 : 1.3); if (x < corto) { corto = x; va = a.lugar; } } this.tras.set(g.id, va);
    }
    const f = e.fuga; if (f && !f.fuera) {
      const quien = this.panDe === 0 ? { p, aqui: true } : this.gente[this.panDe]; if (!this.panEn && (!quien || quien.aqui && quien.p.hp <= 0)) this.sueltaPan(quien?.p ?? p);
      if (this.panEn) { const z = this.panEn, toma = [{ lugar: 0, p }, ...de].find(q => q.p.hp > 0 && Math.hypot(q.p.x + 7 - z.x, q.p.y + 8 - z.y) < 26); if (toma) { this.panDe = toma.lugar; this.panEn = null; playPickup(); } }
      // El enganche: se suma quien esté jalando, siempre que el frasco no se haya quedado en el piso.
      const r = currentRoomOf(e); if (esFurgon(r) && !this.panEn && !this.saliendo && jala(f, Number(jalando(e, r)) + de.filter(g => g.enlace?.reciente?.h && alEnganche(g.p)).length, () => playEnganche('jala'))) { this.seVan('calle', '' as Dir, '', this.panDe); return; }
    }
    const con = e.run.rosca?.corona ?? 0; if (!con || this.gente[con]) this.sinDueno = 0; else if (!this.sinDueno) this.sinDueno = ahora; else if (ahora - this.sinDueno > SE_PERDIO) this.sinCorona(con);
    this.decide();
    const juegan = this.gente.filter((g): g is Gente => !!g && g.sabe && this.presente(g)); this.todosCaidos = p.hp <= 0 && juegan.every(g => g.p.hp <= 0 && g.n === this.n) ? this.todosCaidos + 1 : 0; if (this.todosCaidos > 60) this.acaba('caen');
  }
  private sueltaPan(p: Pollito) { if (!this.e.fuga || this.panEn) return; const x = p.x + 7 + (p.x > W / 2 ? -26 : 26); this.panEn = { x: Math.max(TILE_SIZE * 1.4, Math.min(W - TILE_SIZE * 1.4, x)), y: p.y + 10 }; }
  /** Balas, bombas, charcos y guardias que no estaban en el cuadro pasado. */
  private loNuevo(p: Pollito) {
    const e = this.e, c = this.c, l = this.lugar, nuevas: Projectile[] = [];
    for (const b of e.projectiles) { if (this.vistas.has(b)) continue; this.vistas.add(b); if (!b.deOtro && (b.friendly || !this.espejo)) nuevas.push(b); }
    if (nuevas.length) this.avisa('b', l, deBalas(nuevas));
    const deEsta = <T extends object>(q: T[] | undefined) => (q ?? []).filter(x => !this.vistas.has(x) && !!this.vistas.add(x));
    if (!this.espejo) { const b = deEsta(c.airStrikes); if (b.length) this.avisa('bomba', l, b.map(a => ({ ...a, x: r1(a.x), y: r1(a.y) }))); const n = c.enemies.filter(g => !this.conocidos.has(g.id)); if (n.length) { n.forEach(g => this.conocidos.add(g.id)); this.avisa('n', n.map(ficha)); } this.delTren(c, l); }
    const h = deEsta(c.puddles).filter(q => !q.ajeno); if (h.length) this.avisa('charco', l, h.map(q => ({ ...q, x: r1(q.x), y: r1(q.y) })));
    const t = deEsta(e.grenades).filter(q => !q.deOtro); for (const q of t) this.avisa('granada', l, q);
    if (p.quackWave > this.onda) this.avisa('q', l); this.onda = p.quackWave;
    if (e.rayo && e.rayo !== this.rayoVisto) this.avisa('rayo', l, e.rayo.puntos.map(q => q.map(r1))); this.rayoVisto = e.rayo;
    if (e.decoy && e.decoy !== this.cebo && !e.decoy.ajeno) this.avisa('cebo', l, [r1(e.decoy.x), r1(e.decoy.y), e.decoy.life]); this.cebo = e.decoy;
    if (e.interferencia > this.inter + 30) this.avisa('int', e.interferencia); this.inter = e.interferencia;
  }
  /** Lo del tren que decide quien abrió: el túnel, la curva y el frenón, los puentes, lo que arde y lo que saca un jefe. */
  private delTren(c: RoomContent, l: number) {
    const s = c.suceso, nuevo = <T extends object>(x: T) => !this.vistas.has(x) && !!this.vistas.add(x);
    if (this.resbalan && s?.que !== 'frenon') { this.resbalan = false; this.avisa('quedan', this.n, this.viajeDicho, dePlano(currentRoomOf(this.e).layout), c.rebanada ? [c.rebanada.x, c.rebanada.y] : undefined); }
    if (s?.que && s.van !== this.viajeDicho) { this.viajeDicho = s.van; this.resbalan = s.que === 'frenon'; this.avisa('viaje', this.n, [s.que, s.lado, s.van, s.avisa, s.sueltos]); }
    const v = !!c.viga?.avisa; if (v && !this.puenteDicho) this.avisa('puente', this.n); this.puenteDicho = v;
    const b = (c.lumbre ?? []).filter(nuevo); if (b.length) this.avisa('lumbre', l, b.map(q => ({ ...q, x: r1(q.x), y: r1(q.y), ...(q.desde ? { desde: { x: r1(q.desde.x), y: r1(q.desde.y) } } : null) })));
    const a = this.delActo(c.acto).filter(q => nuevo(q[1])); if (a.length) this.avisa('acto', l, a.map(([k, q]) => [k, k === 'golpes' ? enCorto(q) : { ...q, ...('dados' in q ? { dados: k === 'freno' ? [] : undefined } : null) }]));
  }
  /** Lo que cambió por mano propia y es de todos: llaves gastadas, trozos perdidos, el soborno o el interrogatorio. */
  private cosas(p: Pollito) {
    const e = this.e; if (this.espejo && p.bankKeys !== this.llaves) { const n = p.bankKeys - this.llaves; this.llavesMias.push({ ev: this.avisa('llaves', n), n }); } this.llaves = p.bankKeys;
    if (e.fuga) { if (this.espejo && e.fuga.trozos < this.trozos) this.avisa('trozo', e.fuga.trozos); this.trozos = e.fuga.trozos; }
    const u = this.usadosAhora(); u.forEach((v, i) => { if (v && !this.usados[i]) this.avisa('usado', this.n, i); }); this.usados = u;
  }
  private levanta(p: Pollito) {
    if (this.esperaAyuda > 0) this.esperaAyuda--; let a: Gente | null = null, cerca = CERCA;
    if (p.hp > 0 && !this.esperaAyuda) for (const g of this.gente) if (g?.aqui && g.p.hp <= 0) { const d = Math.hypot(p.x - g.p.x, p.y - g.p.y); if (d < cerca) { cerca = d; a = g; } }
    if (a && this.aQuien !== a.lugar) { this.ayuda = 0; this.aQuien = a.lugar; } this.ayuda = a ? this.ayuda + 1 / TARDA_LEVANTAR : Math.max(0, this.ayuda - .03); if (!this.ayuda) this.aQuien = -1;
    if (this.ayuda >= 1 && a) { this.ayuda = 0; this.esperaAyuda = 70; this.levante++; playRarityPickup(1); if (this.espejo) this.avisa('arriba', a.lugar); else a.enlace?.pasa('arriba'); }
  }
  private rayosDeGemelos(p: Pollito) {
    if (this.quietos || p.hp <= 0) return; const x = p.x + 7, y = p.y + 8;
    for (const r of rayos(this.c)) { if (!r.prendido) continue; const dx = r.x2 - r.x1, dy = r.y2 - r.y1, t = Math.max(0, Math.min(1, ((x - r.x1) * dx + (y - r.y1) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - r.x1 - dx * t, y - r.y1 - dy * t) < RAYO.ancho + 4) damagePlayer(this.e, this.c.enemies.find(g => g.id === r.de)?.dmgMul ?? 1, 'projectile'); }
  }
  /** Junta lo que le hiciste a cada guardia en este paso y lo manda en un solo aviso. Lo que lo movió se deshace: lo mueve quien abrió. */
  private misGolpes() {
    const f = this.e.frame, vivos = new Map(this.c.enemies.map(g => [g.id, g]));
    for (const [id, era] of this.antesDe) {
      const q = this.paso1.get(id), g = vivos.get(id); let m: [number, number, Partial<Enemy>] | null = null;
      if (g) {
        const x: Partial<Enemy> = {}, dx = g.x - era.x, dy = g.y - era.y;
        for (const k of ['burn', 'stunned', 'recover', 'stickyStacks', 'aguante', 'resbalaEspera', 'slowTimer'] as const) if ((g[k] ?? 0) > (era[k] ?? 0)) x[k] = r2(g[k]!);
        if (x.slowTimer) x.slowPower = r2(g.slowPower ?? .5); if (x.burn) x.quema = r2(g.quema ?? 1); if (g.desliza && !era.desliza) x.desliza = { ...g.desliza }; for (const k of ['windup', 'chargeTimer'] as const) if (era[k] && !g[k]) x[k] = 0;
        if (g.behavior === 'revisor' && g.turno === 2 && era.turno !== 2) x.turno = 2;
        g.x = era.x; g.y = era.y; g.desliza = undefined; const empuja = Math.hypot(dx, dy) > .2, solo = Object.keys(x).every(k => k === 'slowTimer' || k === 'slowPower');
        // Un charco frena en cada cuadro: con avisar de vez en cuando alcanza.
        if (solo && !empuja && !q && x.slowTimer) { if (f - (this.efectoEn.get(id) ?? -99) < 10) continue; this.efectoEn.set(id, f); x.slowTimer = Math.max(x.slowTimer, 22); }
        if (empuja || Object.keys(x).length) m = [r1(dx), r1(dy), x];
      }
      if (!q && !m) continue; const dmg = q ? r2(q.dmg) : 0, piezas = q && Object.keys(q.piezas).length ? q.piezas : null;
      this.golpes.push({ ev: this.avisa('g', id, dmg, q?.crit ? 1 : 0, piezas ?? undefined, m ?? undefined), de: id, dmg, piezas: piezas ?? {}, efecto: m?.[2] ?? null }); if (!g) this.fichas.set(id, era);
    }
  }

  // ---- lo que sale
  manda(aFuerza = false) {
    const t = performance.now(), cual = this.fase === 'juega' ? 0 : 200;
    if (this.espejo) {
      const id = this.cable.hilos.keys().next().value; if (!this.casa || id === undefined) return; const via = this.cable.via(id); if (t - (this.mandado.get(id) ?? -1e9) < (aFuerza ? 400 : Math.max(cual, via === 'directa' ? 30 : this.haceRato || 78))) return; this.mandado.set(id, t);
      const q = this.vigente(); this.cable.manda(id, this.casa.arma({ n: this.n, j: this.enJuego ? 1 : 0, y: this.mio(), w: this.fase === 'juega' && this.pendiente() ? 1 : 0, ...(q ? { q } : null), ...(this.fase === 'juega' && jalando(this.e, currentRoomOf(this.e)) ? { h: 1 } : null), s: this.cuentas(), ...(this.fase === 'juega' && this.sinFin ? { r: this.cerre } : null) } as never, via)); return;
    }
    const cuantos = this.porId.size, cada = 78 * Math.max(1, this.cable.porServidor); let base: FotoCasa | null = null;
    for (const g of this.porId.values()) {
      const via = this.cable.via(g.id); if (!g.enlace || t - (this.mandado.get(g.id) ?? -1e9) < (aFuerza ? 400 : g.mudo ? 1000 : Math.max(cual, via === 'directa' ? 26 + cuantos * 4 : cada))) continue; this.mandado.set(g.id, t); base ??= this.fotoCasa();
      const p = g.enlace.arma({ ...base, y: base.y.map((y, i) => i === g.lugar ? 0 : y) } as never, via); if (via === 'servidor') p.c = cada; this.cable.manda(g.id, p);
    }
  }
  private mio() { const p = this.e.player; return dePollito(p, this.ayuda, this.aQuien, p.iFrames > 0 && p.hp > 0); }
  /** Guardias que tumbaste, golpes que diste, migajas, veces que caíste y que levantaste a alguien. */
  private cuentas() { const e = this.e; return [this.tumbe, Math.round(e.run.dmgDealt), Math.round(e.stats.breadStolen), this.caidas, this.levante]; }
  private fotoCasa(): FotoCasa {
    const e = this.e, juega = this.fase === 'juega', y = Array.from({ length: CABEN }, (_, i) => { if (!i) return this.mio(); const g = this.gente[i]; return g?.aqui ? dePollito(g.p, g.levanta, g.aQuien, g.parpadea) : 0; });
    if (!juega) return { n: this.n, p: 0, e: 0, y, g: [], m: [0, 0, 0, 0, 0], s: Array.from({ length: CABEN }, (_, i) => i ? this.gente[i]?.cuentas ?? [] : this.cuentas()) };
    const c = this.c, u = e.fuga, campos = deCampos(c);
    return { n: this.n, p: 1, e: (this.listos ? 0 : 1) | (currentRoomOf(e).cleared ? 2 : 0) | (this.llaveCayo ? 4 : 0), y, g: c.enemies.filter(g => g.hp > 0).map(g => deGuardia(g, this.tras.get(g.id) ?? 0)), m: [r1(e.alert), e.player.bankKeys, this.sale?.en ?? 0, this.sale?.quien ?? 0, this.sale ? QUES.indexOf(this.sale.que) : 0, this.sale?.techo ? 1 : 0], ...(campos.length ? { c: campos } : null), ...(u ? { f: [u.tiempo, u.ola, u.trozos, this.panDe, this.panEn ? 1 : 0, Math.round(this.panEn?.x ?? 0), Math.round(this.panEn?.y ?? 0), u.jala] } : null), ...(this.sinFin ? { r: [r1(e.endless.pressure), e.endless.hazardKind ? PELIGROS.indexOf(e.endless.hazardKind) : -1, e.endless.hazardWarning, this.quedan, this.faltan, e.endless.furia] } : null) };
  }

  // ---- lo que se dibuja y lo que se dice
  /** Para los letreros que siguen a cada amigo. */
  get letreros() { return this.gente.filter((g): g is Gente => !!g && g.aqui).map(g => ({ lugar: g.lugar, x: g.p.x + 7, y: g.p.y + 8 })); }
  estado(): Estado {
    const e = this.e, p = e.player, sale = this.espejo ? this.foto && this.foto.n === this.n && this.foto.m[2] > 0 ? { en: this.foto.m[2], quien: this.foto.m[3], que: QUES[this.foto.m[4]], techo: !!this.foto.m[5] } : null : this.sale, casa = this.casa, unido = this.espejo ? !!casa && this.gente.some(g => g?.sabe) : true;
    const yo: Persona = { lugar: this.lugar, nombre: this.nombre || 'Tú', usuario: this.usuario, quien: this.quien, aspecto: this.fase === 'juega' ? aspectoDe(e) : this.aspecto(), yo: true, presente: true, aqui: true, vida: Math.ceil(p.hp), vidaMax: p.maxHp, ayuda: 0, color: COLORES[this.lugar], pan: this.llevaPan, cuentas: this.fase === 'fin' ? this.cuentas() : [] };
    const otros = this.gente.filter((g): g is Gente => !!g && g.sabe).map((g): Persona => ({ lugar: g.lugar, nombre: g.nombre, usuario: g.usuario, quien: g.quien, aspecto: g.aspecto, yo: false, presente: this.espejo ? g.aqui || g.viene : this.presente(g), aqui: g.aqui, vida: Math.ceil(g.p.hp), vidaMax: g.p.maxHp, ayuda: 0, color: g.color, pan: !!e.fuga && this.panDe === g.lugar && !this.panEn, cuentas: this.fase === 'fin' ? g.cuentas : [] }));
    const enlace = this.espejo ? casa : [...this.porId.values()].map(g => g.enlace).sort((a, b) => (b?.rtt ?? 0) - (a?.rtt ?? 0))[0], id = this.espejo ? this.cable.hilos.keys().next().value : [...this.porId.values()].find(g => g.enlace === enlace)?.id;
    return {
      fase: this.fase, mando: !this.espejo, lugar: this.lugar, codigo: this.cable.codigo, gente: [yo, ...otros].sort((a, b) => a.lugar - b.lugar), dificultad: this.dificultad, como: this.como, unido, callado: this.callado, corre: this.corre, caido: p.hp <= 0,
      meAyudan: p.hp <= 0 ? Math.max(0, ...this.gente.map(g => g?.aqui && g.aQuien === this.lugar ? g.levanta : 0)) : 0, ayudo: this.ayuda, esperan: this.quietos && this.enJuego && performance.now() - this.desdeCuando > 900 ? otros.filter(g => g.presente && !g.aqui).map(g => g.nombre) : [],
      sale: sale ? { falta: Math.max(1, Math.ceil(sale.en / 60)), quien: sale.quien, que: sale.que, techo: sale.techo } : null, panTirado: !!e.fuga && !!this.panEn, panLejos: !!e.fuga && !!this.panEn && !!this.quiero, ms: Math.round(enlace?.rtt ?? 0), via: id ? this.cable.via(id) : 'servidor', piso: e.fuga && lugarDe(e.map.floorIndex) === 'banco' ? 5 : e.map.floorIndex, tiempo: this.fase === 'fin' ? e.run.time : 0, monedas: this.fase === 'fin' ? this.gana.ganadas : 0, enCanal: this.cable.enCanal,
      rosca: this.fase === 'fin' && e.run.rosca ? { van: e.run.rosca.van, pone: e.run.rosca.corona === null ? '' : this.nombreDe(e.run.rosca.corona), tuyo: e.run.rosca.corona === this.lugar, completa: !!e.run.rosca.completa } : null,
      modo: this.modo, sitio: this.sitio, ronda: e.endless.round, marca: this.marca, escogen: this.escogen(otros),
    };
  }
  private escogen(otros: Persona[]): Estado['escogen'] {
    const z = this.e.endless; if (this.fase !== 'juega' || !this.sinFin || z.roundActive || this.quedan < 0) return null;
    const yo = this.cerre < z.round, faltan = otros.filter(g => this.faltan & 1 << g.lugar).map(g => g.nombre), segundos = Math.ceil(this.quedan / 10);
    // Sin cajas de por medio todos cierran casi al mismo tiempo: solo se dice si alguien tarda.
    return !yo && (!faltan.length || !hayCajas(z) && this.quedan * 100 > this.paraEscoger - 1200) ? null : { faltan, segundos, yo };
  }
  pinta(ctx: CanvasRenderingContext2D, f: number) {
    if (this.fase === 'sala') return; const u = this.e.fuga, tren = esTren(this.e.map.floorIndex); if (u && this.panEn) pintaPanTirado(ctx, this.panEn.x, this.panEn.y, f, tren);
    for (const g of this.gente) if (g?.aqui) pintaAmigo(ctx, g, f, u && this.panDe === g.lugar && !this.panEn ? u.trozos : null, tren);
    const s = this.e.run.rosca; if (s?.fiesta) for (const g of this.gente) if (g?.aqui && g.lugar === s.corona) pintaFiesta(ctx, g.p, s.fiesta, this.e.settings.reduceMotion);
    aro(ctx, this.e.player, COLORES[this.lugar]);
    for (const g of this.gente) if (g?.aqui && g.p.hp <= 0) arco(ctx, g.p, Math.max(this.aQuien === g.lugar ? this.ayuda : 0, ...this.gente.map(q => q?.aqui && q.aQuien === g.lugar ? q.levanta : 0)));
    if (this.e.player.hp <= 0) arco(ctx, this.e.player, Math.max(0, ...this.gente.map(q => q?.aqui && q.aQuien === this.lugar ? q.levanta : 0)));
  }
}
