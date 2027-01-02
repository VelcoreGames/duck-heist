// Tipos compartidos entre motor y renderizador
import type { Acto, Cosa } from '../tren/jefes';
import type { WeaponDef, EnemyBehavior } from './data';
import { GameState, RoomType, type Dir } from './constants';
import type { GameMap, MapRoom } from './mapgen';
import type { CollectionCategory } from './catalog';
import type { Fuga } from '../atraco/fuga';
import type { Tajo } from '../atraco/cerca';
import type { CajonBanda, Quien } from '../banda/banda';
import type { CajonSeBusca } from '../sebusca/sebusca';
import type { Hace } from '../taller/taller';
import type { Lugar } from '../tren/tren';

export type DuckDir = 'up' | 'down' | 'left' | 'right';

export interface Vec2 { x: number; y: number; }

export interface Projectile {
  x: number; y: number; vx: number; vy: number;
  type: string; damage: number; friendly: boolean;
  lifetime: number; maxLifetime: number;
  bounces: number; piercing: boolean;
  boomerang: boolean; boomerangPhase: number;
  hitEnemies: Set<number>; burning: boolean;
  explode: number;
  focusTarget: number; focusTime: number;
  sourceWeapon?: string;
  baseSpeed?: number;
  knockback?: number;
  penetration?: number;
  radius?: number;
  orbit?: number;
  nuclear?: boolean;
  damageScaled?: boolean;
  ricochetBoost?:boolean;
  bounceBoost?:number;
  originDamage?:number;
  critChance?:number;
  reflectionTested?:boolean;
  /** Dobla solo hacia el guardia más cercano. */
  busca?:boolean;
  /** Es un paso del rayo: toca en el mismo cuadro y no se dibuja como bala. */
  rayo?:boolean;
  /** Qué tan arriba se ve al salir del arma; baja a su línea en un momento. No cambia a qué le pega. */
  alza?:number;
  /** El sexto tiro de la Pistola Cuac: empuja. */
  graznido?:boolean;
  /** El cuernito que de regreso pega más; y qué tan probable es que este tiro sea crítico. */ deVuelta?:number; critico?:number; /** Con cuánta fuerza sigue después de atravesar a alguien. */ cansa?:number;
  /** Lo que deja en el piso donde termina. */
  alRomper?:'huevo'|'brasa'|'palomitas';
  /** Lo que le hicieron a su arma en el taller (src/taller/taller.ts). `hija` salió de otra bala: ya no se vuelve a partir. */
  hace?:Hace; hija?:boolean;
  /** Deja lento a quien toca: cuánto y cuántos cuadros. */
  frena?:[number,number];
  /** Dónde dejó lumbre la última vez. */
  rastro?:{x:number;y:number};
  /** Parte las balas de los guardias que encuentra. */
  parteBalas?:boolean;
  /** La carta del tren: con qué salió, para regresarse por el mismo camino. */
  ida?:{x:number;y:number};
  /** Cuenta para el máximo en el aire. */
  principal?:boolean;
  /** No es una bala: es un golpe de cerca que ya llegó (src/atraco/cerca.ts). Con `vence`, los escudos aguantan la cuarta parte. */
  corte?:boolean;
  vence?:boolean;
  /** A cuántos guardias más le falta brincar. */
  salta?:number;
  /** Jugando juntos: es de tu amigo. Se ve, pero su golpe lo cuenta el aparato de tu amigo. */
  deOtro?:boolean;
}

export interface Particle {
  x: number; y: number; vx: number; vy: number;
  type: string; life: number; decay: number; color?: string; gravity: number;
}

export interface DamageNumber { x: number; y: number; value: number; life: number; crit: boolean; }

export type BossPartKind='turret'|'shield'|'weapon'|'radio'|'reactor'|'arm'|'camera'|'cannon'|'core'|'oven'|'briefcase'|'seal';

export interface BossPartState {
  id:string;
  kind:BossPartKind;
  offsetX:number;
  offsetY:number;
  w:number;
  h:number;
  hp:number;
  maxHp:number;
  destroyed:boolean;
  /** La pieza sólo recibe daño a partir de esta fase. */
  exposedPhase?:number;
}

export interface Enemy {
  id: number; type: string;
  /** Con qué estilo viste: el del lugar donde salió (src/guardias/quien.ts). */
  estilo?: string;
  /** Cuadros que le quedan al culatazo o al golpe que acaba de dar. */
  patea?: number;
  x: number; y: number; vx: number; vy: number;
  hp: number; maxHp: number;
  speed: number; damage: number; size: number; score: number;
  behavior: EnemyBehavior; flying: boolean;
  fireRate: number; fireCooldown: number; projectileType: string;
  /** La fracción de daño que todavía no se le descuenta. */
  resto?: number;
  hurtTimer: number; moveAngle: number; moveTimer: number;
  /** En el túnel, el último lugar donde te vio. */
  visto?: {x:number;y:number};
  telegraph: number; chargeTimer: number; burst: number; burstDelay: number;
  slowTimer: number; burn: number;
  /** Qué tan fuerte es el fuego que trae encima. */ quema?: number;
  elite: boolean;
  isBoss: boolean; bossType: string; bossPhase: number;
  attackTimer: number; attackCooldown: number;
  spawnAnim: number;
  dmgMul: number;
  /** ANTIDISTURBIOS: ángulo del escudo + ventana de recuperación */
  shieldAngle: number; recover: number;
  /** Golpes que ya frenó el escudo; al llenarse, se le baja. */
  aguante?: number;
  stunned?: number;
  /** Un jefe con la Interferencia de Radio encima: sus torretas y cámaras callan. */
  sinCorriente?: boolean;
  /** Se mueve sin querer: lo aventaron o pisó un huevo. Si `choca`, la pared lo marea; `cae` es lo que tarda en levantarse. */
  desliza?:{x:number;y:number;t:number;choca:boolean;cae:number;/** Lo que le duele topar. */ topa?:number;/** Lo que les pega a los guardias que tumba, y a quiénes ya tumbó. */ bolos?:number;ya?:number[]};
  /** El cuadro en que se le pasó el último mareo de taller: antes de eso no se le vuelve a marear. */
  descansa?:number;
  /** Cuadros que faltan para que pueda volver a resbalar. */
  resbalaEspera?:number;
  /** Cuántos golpes seguidos de cuchillo lleva y en qué cuadro fue el último. */
  picado?:{n:number;cuadro:number};
  /** Dónde estaba el cuadro pasado, para saber hacia dónde caminaba. */
  antes?:{x:number;y:number};
  /** Paloma: cuadros que lleva llamando por radio (src/atraco/radio.ts). */
  radio?:number;
  /** Cámara móvil: ya te vio una vez. */
  teVio?:boolean;
  /** Guardias nuevos (src/atraco/guardias.ts): cuadro en el que va su rutina. */
  turno?:number;
  /** Gemelo láser: su pareja, de qué lado va él y si el rayo cruza acostado. */
  par?:{id:number;lado:0|1;echado:boolean};
  /** A dónde va el cisne, o dónde va a caer la granada. */
  blanco?:{x:number;y:number};
  slowPower?: number;
  windup?: number;
  stickyStacks?:number;
  healTimer?:number;
  buffTimer?:number;
  /** Cuadros que le quedan con prisa: hay un farol verde en la sala (src/tren/gente.ts). */
  prisa?:number;
  mutation?:EndlessBossMutation|null;
  mutationCounter?:number;
  phaseTransition?:number;
  /** Secuencia aprendible de la firma de combate de jefes data-driven. */
  bossAttackIndex?:number;
  /** Ataque elegido al comenzar el windup. Permite coreografía legible antes de disparar. */
  bossPreparedAttack?:number;
  /** Recuperación visual/corporal después de ejecutar un ataque importante. */
  bossAttackRecovery?:number;
  bossAttackRecoveryMax?:number;
  /** Secuencia multietapa propia de bosses icónicos; persiste entre frames. */
  bossSequenceAttack?:number;
  bossSequenceStep?:number;
  bossSequenceTimer?:number;
  /** Hurtbox elíptica opcional para jefes con siluetas no cuadradas. */
  hitboxW?:number;
  hitboxH?:number;
  /** Escala visual específica del jefe. */
  visualScaleX?:number;
  visualScaleY?:number;
  /** Estructuras/jefes anclados que no persiguen al jugador. */
  stationaryBoss?:boolean;
  /** Módulos independientes para bosses icónicos: absorben daño y alteran el combate al romperse. */
  bossParts?:BossPartState[];
  /** Jefes del tren (src/tren/jefes.ts): qué está haciendo y cuántos cuadros le quedan abierto. Una `cosa` es algo que sacó un jefe, no un guardia. */
  hace?:string; abierto?:number; /** De cuánto era, para saber cuánto le falta. */ turnoAbierto?:number; /** Cuántas veces lleva lo mismo. */ veces?:number; cosa?:Cosa;
  /** Jefes (src/jefes): la pose en la que está, qué tanto va de ella (0 a 1) y qué tan arriba del piso anda. */
  gesto?:string; gestoK?:number; alto?:number; /** Hacia dónde apunta su cañón. */ mira?:number; /** Mira a la derecha. */ voltea?:boolean; /** Trae la guardia arriba: de frente no le pasan los tiros. */ cubre?:boolean;
}

export type PickupType =
  | 'crumb' | 'golden_crumb' | 'bank_key'
  | 'hp' | 'sandwich' | 'baguette' | 'croissant' | 'torta' | 'pan_dorado';

export interface Pickup {
  x: number; y: number;
  type: PickupType;
  value: number; lifetime: number;
  vx?:number; vy?:number;
  collectDelay?:number;
  /** Fuerza una recogida visual hacia el pato al cerrar una ronda. */
  forceMagnet?:boolean;
  /** La recogida pertenece al barrido visual de cierre de ronda. */
  sweepCollect?:boolean;
}

export interface ItemPickup {
  x: number; y: number; itemId: string; isWeapon: boolean; isActive: boolean;
  /** Un arma que dejaste conserva lo que le hicieron en el taller. */
  nivel?: number; cambio?: 0 | 1;
  discovered?:boolean;
  /** Equipo sobrante que vuela al pato antes de convertirse en migas. */
  vacuuming?:boolean;
  recycleValue?:number;
  vx?:number; vy?:number;
}

export interface ShopItem {
  itemId: string; cost: number; sold: boolean; isWeapon: boolean; x: number; y: number;
  soldAt?:number;
  deniedUntil?:number;
  isFood?:boolean;
}

export interface Puddle { x: number; y: number; life: number; kind?:'water'|'butter'|'fire'|'smoke'|'radiation'|'huevo'; radius?:number; /** Cuánto quema cada medio segundo, si no es lo de siempre. */ golpe?:number; /** Es de otro jugador: aquí solo se ve. */ ajeno?:boolean; }

export interface AirStrike {
  x:number;
  y:number;
  warning:number;
  warningTotal:number;
  fall:number;
  fallTotal:number;
  impact:number;
  radius:number;
  damage:number;
  variant?:'shell'|'heavy'|'rapid';
  impacted?:boolean;
}

export interface Pedestal {
  x: number; y: number; itemId: string; isWeapon: boolean; taken: boolean; bossLoot?: boolean;
  isFood?:boolean;
  rise?:number;
}

export type EventKind = 'safe'|'bakery'|'vending'|'injured'|'interrogation'|'atm';
export interface RoomEvent { kind:EventKind; x:number; y:number; used:boolean; selected:number; message:string; }

/** Lo que pasa al viajar en un vagón del tren (src/tren/sucesos.ts). `falta`: cuadros para el siguiente aviso; `van`: cuántos lleva. */
export interface Suceso {
  falta:number; van:number; que?:'tunel'|'curva'|'frenon'; avisa:number; dura:number; lado:1|-1;
  /** Los muebles que resbalan: dónde van, cuántas baldosas les tocan, cuántas llevan y cuánto se asoman de la suya. */
  sueltos?:{x:number;y:number;meta:number;va:number;px:number;parado?:boolean}[];
  /** Baldosas a las que se podía llegar antes del frenón, y a quién ya le pegó un mueble. */
  cabe?:number; dados?:number[];
}
export type Lumbre = NonNullable<RoomContent['lumbre']>[number];

export interface RoomContent {
  suceso?: Suceso;
  /** Del 2 al 10 de enero: la rebanada de rosca escondida en esta sala (src/rosca). Se quita cuando alguien se la come. */
  rebanada?: import('../rosca/rosca').Rebanada;
  /** La olla de tamales, cuando ya hirvió. */
  olla?: import('../rosca/rosca').Olla;
  /** Lo que arde en el piso y sí te lastima: crepés y brasas del tren. Mientras `avisa`, viene cayendo. */
  lumbre?: { x:number; y:number; r:number; avisa:number; total:number; dura:number; de:'crepa'|'brasa'|'masa'|'aceite'; desde?:{x:number;y:number} }[];
  /** El puente bajo, en los techos del tren: lo que falta para el siguiente, lo que le queda a su sombra y a la viga, y dónde va. */
  viga?: { falta:number; avisa:number; pasa:number; x?:number; dados?:number[] };
  /** Lo que tiene andando un jefe del tren (src/tren/jefes.ts): el boleto, las campanas que truenan, el vapor, el freno y la caldera. */
  acto?: Acto;
  enemies: Enemy[];
  pickups: Pickup[];
  items: ItemPickup[];
  puddles: Puddle[];
  airStrikes?: AirStrike[];
  /** HP restante de obstáculos procedurales dañados, indexado como "tx,ty". */
  obstacleHp?: Record<string,number>;
  chest?: { x: number; y: number; opened: boolean };
  /** La jaula de una celda. `abierta`: 0 cerrada; después, los cuadros que lleva abierta. */
  jaula?: { x: number; y: number; quien: Quien; abierta: number };
  shopItems?: ShopItem[];
  pedestal?: Pedestal;
  /** escalera hacia el próximo piso (sólo tras matar al jefe) */
  stairs?: { x: number; y: number; unlocked: boolean; glow: number };
  /** El Pan Dorado en su pedestal, en la sala del último jefe. `x, y` es el centro del pan. */
  pan?: { x: number; y: number; luz: number };
  doorAnim: Record<string, number>;
  /** Estado de cerraduras especiales visto desde cada puerta de la sala actual. */
  keyDoorLocks?:Record<string,boolean>;
  lockFlash: number;
  combatTimer: number;
  ambient: number;
  /** Alerta (src/atraco/alerta.ts): con cuántos guardias empezó, cuadros que tardan en darse cuenta y lo que ya pasó en esta sala. */
  deInicio?:number;
  seDanCuenta?:number;
  ruidoContado?:boolean;
  palomaAviso?:boolean;
  ronda?:boolean;
  refuerzos?:{en:number;puerta:Dir|null;hechos:boolean};
  soborno?:{x:number;y:number;usado:boolean};
  /** La mesa del taller, en la entrada de cada piso y de cada tramo. */
  taller?:{x:number;y:number;/** Cuándo se usó por última vez: saca chispas un momento. */hace?:number};
  /** retardo antes de que las monedas vuelen solas tras despejar la sala */
  magnet: number;
  clearAge?:number;
  rewardTimer?:number;
  choices?:Pedestal[];
  choiceTaken?:boolean;
  event?:RoomEvent;
  cafe?:boolean;
  dangerEventStarted?:boolean;
  dangerEventActive?:boolean;
  dangerEventDone?:boolean;
  dangerEventTotal?:number;
  dangerEventTimer?:number;
  dangerEventWave?:boolean;
  dangerEventPressure?:number;
  merchantLine?:string;
  merchantUntil?:number;
  damaged?:boolean;
  challenge?:'flawless'|'alarm';
  alarmTimer?:number;
  securityTimer?:number;
  modifierResolved?:boolean;
  perfectAwarded?:boolean;
  clearCounted?:boolean;
  lastVisit?:number;
  endlessSweep?:{
    started:number;
    recycledItems:number;
    recycledMigas:number;
    discardedHealing:number;
  };
}

export interface GameStats {
  breadStolen: number; enemiesDefeated: number; roomsCleared: number;
  goldenCrumbs: number; floorsCleared: number;
}

export interface WeaponRunStat { shots:number; damage:number; kills:number; }
export interface RunStats {
  time: number;
  bosses: number;
  items: number;
  weaponsFound: number;
  dmgDealt: number;
  dmgTaken: number;
  floorReached: number;
  goldenEarned: number;
  seed:string;
  weaponIds:string[];
  itemIds:string[];
  weaponStats:Record<string,WeaponRunStat>;
  /** En qué piso salió ya el consejo del taller: una vez por piso, hasta que se use la mesa. */
  consejoTaller?:number;
  /** El consejo de cambiar de arma: cuántas veces salió en este atraco y desde qué cuadro puede volver. */
  consejoArma?:{veces:number;desde:number};
  /** A quiénes sacó de la jaula en este atraco. */
  liberados?:Quien[];
  /** El nivel de Se busca que se ganó al salir de este atraco. */
  nivelGanado?:number;
  /** En este atraco se levantó el Pan Dorado por primera vez. */
  primerPan?:boolean;
  /** El aspecto que se acaba de ganar en este atraco. */
  ropa?:string;
  /** Fue en el tren del pan. Sin esto, en el banco. */
  lugar?:Exclude<Lugar,'banco'>;
  /** El reto de este piso, los que ya salieron y cuántos se cumplieron: src/retos. */
  reto?:import('../retos/retos').Reto;
  retosVistos?:string[];
  retosYa?:string[];
  /** Para los logros: salas secretas que hallaste, pisos que pasaste sin que te tocaran y cuántos golpes llevabas al empezar este. */
  secretas?:number;
  intactos?:number;
  golpesPiso?:number;
  /** Los logros que ya se dijeron en este atraco y los que se cobraron al terminarlo: src/logros. */
  logrosDichos?:string[];
  avisoLogro?:{ids:string[];hasta:number};
  logros?:string[];
  /** Este atraco trae Rosca de Reyes: src/rosca. Sin esto no hay nada de ella. */
  rosca?:import('../rosca/rosca').Rosca;
}

export type DifficultyMode = 'easy' | 'normal' | 'hard' | 'mad';
export type GameMode = 'heist' | 'endless' | 'daily';
export type EndlessRoundKind = 'combat'|'miniboss'|'special'|'subboss'|'boss';
export type EndlessSpecial = 'horde'|'elite'|'blackout'|'crossfire'|'cameras'|'siege'|'red_protocol';
export type EndlessRewardKind = 'item'|'weapon'|'heal'|'crumbs'|'recycle';
export type EndlessBossMutation = 'FRENÉTICO'|'BLINDADO'|'CAZADOR'|'REFUERZOS'|'TORMENTA';
export type EndlessHazardKind = 'laser_cross'|'hot_corners'|'shock_ring';
export interface EndlessRewardOption {
  kind:EndlessRewardKind;
  itemId?:string;
  amount?:number;
  label:string;
  description:string;
}
export interface EndlessRecord { round:number; score:number; alert:number; }
export interface EndlessState {
  round:number;
  alert:number;
  pressure:number;
  score:number;
  roundKind:EndlessRoundKind;
  special:EndlessSpecial|null;
  pendingEnemies:string[];
  spawnCooldown:number;
  roundActive:boolean;
  roundDamaged:boolean;
  perfectRounds:number;
  perfectStreak:number;
  maxPerfectStreak:number;
  rewardOptions:EndlessRewardOption[];
  rewardIndex:number;
  awaitingReward:boolean;
  bossBag:string[];
  subbossBag:string[];
  minibossBag:string[];
  enemiesThisRound:number;
  killedThisRound:number;
  threatRank:'NORMAL'|'VETERANO'|'ÉLITE'|'NÉMESIS';
  damageBySource:{contact:number;projectile:number};
  lastHitSource:'contact'|'projectile'|null;
  marketOpen:boolean;
  marketIndex:number;
  marketDoneRound:number;
  nextRewardBoost:number;
  nextRoundTimer:number;
  compositionLabel:string;
  hazardKind:EndlessHazardKind|null;
  hazardWarning:number;
  hazardCooldown:number;
  milestone:string|null;
  /** Puros jefes: cada ronda es una pelea contra un jefe, o contra dos. Ver src/puros. */
  jefes:boolean;
  /** Puros jefes: a quiénes ya te enfrentaste y cuántas veces se enfureció el de ahora. */
  vistos:string[];furia:number;
}

export interface Settings {
  master: number; music: number; sfx: number;
  muted: boolean;           // silencia todo sin perder los niveles configurados
  shake: number;            // 0..2
  damageNumbers: boolean;
  uiScale: number;          // fijo en 2; se conserva internamente para compatibilidad
  fullscreen: boolean;
  brightness: number;       // 0.6..1.4
  reduceMotion: boolean;    // reduce decorative menu motion
  motionChosen?: boolean;   // ya se escogió en Ajustes: manda sobre lo que pida el aparato (movimiento.ts)
  highContrast: boolean;
}

export interface KeyBindings {
  moveUp:string; moveDown:string; moveLeft:string; moveRight:string;
  shootUp:string; shootDown:string; shootLeft:string; shootRight:string;
  interact:string; dash:string; active:string; map:string; pause:string; recycle:string;
  weapon1:string; weapon2:string;
}

export interface DifficultyCareerRecord {
  runs:number; wins:number; bestFloor:number; bestTime:number; bestEndlessRound:number; bestEndlessScore:number;
}
export interface WeaponCareerStat { runs:number; wins:number; shots:number; damage:number; kills:number; }
export interface ItemCareerStat { runs:number; wins:number; }
export interface CareerStats {
  runs:number; wins:number; deaths:number; abandoned:number; endlessRuns:number;
  totalEnemies:number; totalBosses:number; totalDamage:number; totalDamageTaken:number;
  totalRooms:number; totalPlayFrames:number; bestEndlessRound:number; bestFloor:number;
  /** La pelea más lejana en Puros jefes. */
  mejorPelea:number;
  difficulty:Record<DifficultyMode,DifficultyCareerRecord>;
  weapons:Record<string,WeaponCareerStat>;
  items:Record<string,ItemCareerStat>;
}

export interface RunHistoryEntry {
  id:string; mode:GameMode; difficulty:DifficultyMode; outcome:'victory'|'death'|'abandoned';
  floor:number; round:number; time:number; enemies:number; bosses:number; damage:number;
  damageTaken:number; items:number; weapons:number; golden:number; seed:string;
  weaponIds:string[]; itemIds:string[]; activeItemId:string|null; synergyIds:string[]; dailyScore:number;
  /** El nivel de Se busca, si se jugó con uno. */
  nivel?:number;
  /** Dónde fue, si no fue en el banco. */
  lugar?:Exclude<Lugar,'banco'>;
  /** Fue en Puros jefes: `round` es la pelea. */
  jefes?:true;
}

export type ContractMetric='runs'|'wins'|'enemies'|'bosses'|'damage'|'rooms'|'endlessRuns';
export interface ContractPeriodState {
  key:string;
  baseline:Record<ContractMetric,number>;
  rewarded:string[];
}
export interface ContractState { daily:ContractPeriodState; weekly:ContractPeriodState; }

export type DailyModifier='SECURITY_SURGE'|'ELITE_AUDIT'|'SPEED_CHECK'|'GLASS_BEAK'|'NO_LUNCH'|'HOT_START';
export type DailyMedal='NONE'|'BRONZE'|'SILVER'|'GOLD'|'PLATINUM';
export interface DailyChallengeRecord {
  key:string;seed:string;attempts:number;bestScore:number;bestMedal:DailyMedal;bestFloor:number;bestTime:number;
  completed:boolean;rewardGranted:number;
}
export interface DailyChallengeProfile {
  current:DailyChallengeRecord;totalCompleted:number;goldCount:number;currentStreak:number;bestStreak:number;lastCompletedKey:string;
}
export interface DailyChallengeRuntime {
  key:string;seed:string;modifiers:DailyModifier[];score:number;
}
export interface DailyChallengeResult {
  score:number;medal:DailyMedal;reward:number;newBest:boolean;outcome:'victory'|'death'|'abandoned';
  /** Tu mejor marca de ese día hasta antes de este intento; null si era el primero. */
  before:number|null;
}

export interface Transition {
  active: boolean; timer: number; total: number;
  dir: Dir | null; targetKey: string | null;
}

export interface OverlayLabel {
  x: number; y: number; text: string; sub?: string;
  color?: string; size?: number; emph?: boolean;
}

export interface PickupCard {
  name: string; desc: string; flavor?: string; itemId: string; isWeapon: boolean;
  rarity: number; timer: number;
  first?:boolean;
}

/** De dos a cuatro pollitos en el mismo atraco, cada uno en su aparato (src/juntos). Sin esto, el juego es de uno.
    Quien abrió la sala manda en los guardias, la alerta, las llaves y las puertas; los demás los ven como él los cuenta. */
export interface Juntos {
  /** Este aparato no mueve a los guardias: los ve como se los manda quien abrió la sala. */
  readonly espejo:boolean;
  /** Falta que alguien termine de entrar: nadie pelea todavía. */
  readonly quietos:boolean;
  /** El pollito de este aparato, aunque el motor esté pensando por un guardia que va tras otro. */
  readonly yo:GameEngine['player'];
  readonly todos:GameEngine['player'][];
  /** Qué número de jugador es: cero, quien abrió la sala. */
  readonly lugar:number;
  /** Para no entrar encimados: qué tan a un lado de la puerta sale este. */
  readonly lado:number;
  readonly llevaPan:boolean;
  /** Se está contando algo que hizo otra persona: ya viene multiplicado y no se vuelve a avisar. */
  readonly ajeno:boolean;
  /** Si al limpiar esta sala cayó una llave. Lo decide quien abrió. */
  readonly tocaLlave:boolean;
  /** A quién busca ese guardia. */
  blanco(e:Enemy):GameEngine['player'];
  /** Cada golpe a un guardia, o a una pieza de un jefe, pasa por aquí antes de contarse. */
  pega(e:Enemy,dmg:number,crit:boolean,pieza?:string):void;
  rompe(tx:number,ty:number):void;
  /** Este pollito acaba de soltar un golpe de cerca: que los demás lo vean. */
  tajo(j:Tajo):void;
  /** Un ruido de un jefe, para los demás aparatos. */
  suena(que:string,x?:number):void;
  pinta(ctx:CanvasRenderingContext2D,f:number):void;
  /** El plano de ese piso si ya lo hizo quien abrió; -1 es la ruta de la fuga. Nulo: lo hace este aparato. */
  mapa(piso:number):GameMap|null;
  /** A quién le falta liberar a alguien en ese piso. */
  preso(piso:number):Quien|null;
  /** Una sala recién hecha: aquí se pone lo que debe ser igual para todos. */
  sala(k:string,c:RoomContent):void;
  entro(k:string,from:Dir|null):void;
  /** El telón se queda cerrado hasta que llegue lo del otro lado. */
  espera():boolean;
  /** Alguien quiere irse por ahí. Cuando toque, se van todos. `techo`: por la escalera, para pasar por arriba. */
  pide(que:'puerta'|'escalera'|'pan'|'calle',d?:Dir,k?:string,techo?:boolean):void;
  /** ¿Ya quedó limpia la sala? Solo se le pregunta a quien no manda. */
  despeja():boolean;
  limpio():void;
  /** Falso si no le toca a este aparato mover la alerta. */
  alerta(m:import('../atraco/alerta').Motivo):boolean;
  /** Las llaves son de todos. Falso si la cuenta otro aparato. */
  llave():boolean;
  /** La Rosca de Reyes es la misma para todos si la hay el día de quien abrió. */
  readonly conRosca:boolean;
  /** Quien abrió decide quién se come la rebanada, quién se queda el muñequito y cuándo hierve o se abre la olla; los demás lo piden. */
  rosca(que:'come'|'muneco'|'abre'|'olla'|'calor'):void;
  nombreDe(lugar:number):string;
  /** Este aparato abrió una puerta con llave. */
  abrio(k:string,libre:boolean):void;
  boveda(d:Dir):void;
  liberado():void;
  /** Falso si a esos tres guardias los mete otro aparato. */
  guardias(m:'caos'|'pleito'):boolean;
  /** Falso si lo que soltó ese guardia ya se repartió aquí. */
  cobra(e:Enemy):boolean;
  /** De quién es esa bala. */
  dueno(p:Projectile):GameEngine['player'];
  exploto(p:Projectile,lastima:boolean):void;
  /** Una maleta soltó su premio: a cada quien le cae el suyo. */
  regala(x:number,y:number,que:'monedas'|'corazon'):void;
  /** Salieron a la calle y ya se vio. */
  termina():void;
  /** Sin fin: empezó otra ronda aquí, en el aparato de quien abrió. */
  ronda():void;
  /** Sin fin: ¿ya cerraron todos la ronda, con su caja escogida? */
  siguen():boolean;
}
export interface GameEngine {
  juntos?:Juntos;
  testing?:boolean;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;      // mundo (baja resolución, pixel art)
  state: GameState;
  frame: number;
  mapView:{returnState:GameState;selected:string;frame:number;gpsTarget:'shop'|'boss'|'stairs'|null};
  lastInput:'keyboard'|'gamepad';
  /** Duck Heist Móvil: controles táctiles en pantalla (route /duck-heist-movil). */
  touchMode?:boolean;
  /** Móvil: hacia dónde va el disparo (para dibujar la mira), en coordenadas del mundo. */
  touchAim?:{x:number;y:number;locked:boolean}|null;
  pad:{connected:boolean;moveX:number;moveY:number;aimX:number;aimY:number;shoot:boolean;/** El botón de Usar sigue apretado. */usa?:boolean};
  tutorial:{started:boolean;map:boolean;mapShown:boolean;wheel:boolean;dash:boolean;taller?:boolean};
  tutorialRun:boolean;
  tutorialHint:{kind:'map'|'wheel'|'dash'|'taller';timer:number}|null;
  alert:number;
  roomStreak:number;
  seenRoomKeys:string[];
  offeredItems:string[];
  stainedFloor:number;

  player: {
    x: number; y: number; vx: number; vy: number;
    hp: number; maxHp: number; speed: number;
    weapons: (WeaponDef | null)[];
    activeWeapon: number;
    switchAnim: number;
    fireCooldown: number;
    dir: DuckDir; moving: boolean; shootFlash: number; interactFlash:number;
    hurtTimer: number; iFrames: number; flash: number;
    dashTimer: number; dashCooldown: number; dashDir: Vec2;
    crumbs: number; goldenCrumbs: number;
    bankKeys:number; keyPity:number; keyDropsFloor:number; keyFlash:number;
    items: string[]; activeItem: string | null;
    activeItemCooldown: number; activeItemMaxCooldown: number;
    damageMultiplier: number; shotCounter: number;
    /** Le salió el muñequito de la Rosca: trae corona de papel. */ corona?: boolean;
    /** Se comió el tamal rojo: pega más hasta ganar su siguiente pelea. */ picante?: boolean;
    projectileCounter:number;
    focusTarget: number; focusTime: number;
    ducklingX: number; ducklingY: number; ducklingFireCooldown: number;
    deathTimer: number;
    /** flashes "LISTO" para el HUD + audio */
    dashReadyFlash: number; quackReadyFlash: number;
    /** efectos temporales */
    speedBoost: number; fireBoost: number;
    shield: number;          // cáscara de huevo (absorbe golpes)
    combo: number; comboTimer: number;
    roomShield:number; helmetShield:boolean; couponUsed:boolean;
    contactShield:number;
    /** El Imán de pan: migajas juntadas, y la sala donde curó por última vez. */ imanVa?:number; imanSala?:string;
    trayTimer:number; honeyTimer:number; healFlash:number; quackWave:number;
    fireBoostPower:number; facingAngle:number;
    companions:{x:number;y:number;cooldown:number;damage:number;kind?:'duck'|'chicken'|'guard'}[];
    chocolateTimer:number;dashHasteTimer:number;perfectBuff:number;
    firstHitUsed:boolean;reviveUsed:boolean;overdraftRemaining:number;
    dashHitIds:number[];guardianCooldown:number;
    heat:number;overheat:number;charge:number;streak:number;
    /** Hacia dónde apuntaba la carga, con qué arma y en qué cuadro: si algo se corta, la carga se pierde. */
    cargando?:{x:number;y:number;arma:string;cuadro:number}|null;
    /** El golpe de cerca que está dando (src/atraco/cerca.ts). */
    tajo?:Tajo|null;
    /** El segundo disparo de un gatillazo doble: cuánto falta y hacia dónde. */
    repite?:{en:number;x:number;y:number;carga:number;arma:string}|null;
    /** Pato Ronin: esquivó y el siguiente tajo pega el doble. */
    filo?:boolean;
    /** Quién de la banda juega. Los atracos guardados de antes no lo traen: son del pollito. */
    quien?:Quien;
    /** Lo que Doña Tupper lleva guardado, en el orden en que se lo va a comer. */
    tupper?:string[];
    /** A Ganzúa todavía le queda su puerta gratis de este piso. */
    manoFina?:boolean;
  };

  map: GameMap;
  contents: Map<string, RoomContent>;
  currentKey: string;

  projectiles: Projectile[];
  /** El rayo del Láser Cuac: por dónde pasó cada haz y cuántos cuadros más se ve. */
  rayo:{puntos:number[][];vida:number}|null;
  particles: Particle[];
  damageNumbers: DamageNumber[];

  shakeX: number; shakeY: number; shakeIntensity: number;

  keys: Record<string, boolean>;
  mouseX: number; mouseY: number; mouseDown: boolean;

  stats: GameStats;
  run: RunStats;

  floorIntroTimer: number;
  bossIntroTimer: number;
  bossIntroName: string;
  bossIntroSubtitle: string;
  bossIntroSeen: Record<string, boolean>;
  floorClearTimer: number;
  roomLabel: string;
  roomLabelTimer: number;
  toast: string;
  toastTimer: number;
  pickupCard: PickupCard | null;

  transition: Transition;
  restartHold: number;
  bossDefeatTimer: number;
  rewardDropTimer: number;

  /** La pantalla del taller está abierta. `en` es la sala de la mesa. */
  taller?: { en: string; /** El arma a la que se le está escogiendo su cambio. */ elige?: number; /** La última que subió, para que se vea, y cuántas van. */ subio?: number; van?: number } | null;
  /** Un respiro después de cambiar de arma, para que mantener apretado «usar» no las ande intercambiando. */
  swapGuard: number;

  overlayLabels: OverlayLabel[];

  totalGoldenCrumbs: number;
  metaLevels: Record<string, number>;
  settings: Settings;
  bindings: KeyBindings;
  controlIndex:number;
  controlCapture:boolean;
  controlResetConfirm:boolean;
  career: CareerStats;
  runHistory: RunHistoryEntry[];
  runRecorded:boolean;
  contracts:ContractState;
  /** Encargos que se cobraron al terminar el último intento; los imprime el ticket. */
  paidContracts:{name:string;reward:number}[];
  dailyProfile:DailyChallengeProfile;
  daily:DailyChallengeRuntime;
  dailyResult:DailyChallengeResult|null;
  best: GameStats;
  /** cosméticos permanentes */
  unlockedSkins: string[];
  equippedSkin: string;
  discovered:Record<CollectionCategory,string[]>;
  knownSynergies:string[];
  bestFloor:number;
  newRecord:boolean;
  endFrame:number;
  heistIntroTimer:number;
  heistIntroSeen:boolean;
  hitStop:number;
  deathEchoes:{enemy:Enemy;life:number;vx:number;vy:number}[];
  decoy:{x:number;y:number;life:number;explosive:boolean;stunOnExpire?:number;ajeno?:boolean}|null;
  grenades:import('./grenades').ThrownGrenade[];
  remoteBomb:{x:number;y:number;life:number}|null;
  drone:{x:number;y:number;life:number;cooldown:number}|null;
  coffeeCrash:number;
  /** Letrero de la sirena que se acaba de prender o apagar. */
  letreroAlerta:{nivel:number;sube:boolean;explica:boolean;timer:number}|null;
  alertaExplicada:boolean;
  dangerEventMusic?:boolean;
  synergyNotice:{name:string;description:string;timer:number}|null;
  activeSwap:{itemId:string;from:'floor'|'pedestal'|'shop'|'choice'|'endless';srcIndex:number;worldX:number;worldY:number;roomKey:string}|null;
  collectionTab:CollectionCategory;
  collectionIndex:number;
  collectionScroll:number;
  collectionFilter:'all'|'known'|'unknown';
  collectionSort:'default'|'name'|'rarity';
  careerTab:number;
  /** Logros cobrados al llegar a la guarida; `avisa` mientras no los hayas visto. */
  logrosNuevos?:{ids:string[];avisa:boolean};
  tooltip:{key:string;since:number};

  difficulty: DifficultyMode;
  difficultyIndex: number;
  gameMode: GameMode;
  pendingMode: GameMode;
  endless: EndlessState;
  endlessRecords: Record<DifficultyMode,EndlessRecord>;
  /** Con `pendingMode` en Sin fin: si lo que escogiste en la guarida es Puros jefes. Sus récords y su guardado van aparte. */
  soloJefes:boolean;jefesRecords:Record<DifficultyMode,EndlessRecord>;jefesGuardado:{ronda:number;dif:DifficultyMode;quien:Quien}|null;
  endlessCheckpointRound:number;
  endlessCheckpointDifficulty:DifficultyMode|null;
  heistCheckpointFloor:number;
  /** El atraco guardado se quedó a media fuga. */
  heistCheckpointFuga:boolean;
  /** Adónde vas a dar el golpe: lo escoges en el Plan y lo trae el atraco guardado. */
  lugar:Lugar;
  /** Con quién se dejó cada atraco guardado. */
  heistCheckpointNivel:number;heistCheckpointQuien:Quien;endlessCheckpointQuien:Quien;
  /** A quién ya liberaste, a quién escogiste y quién ya escapó con el pan. Vive en su propio cajón: duckheist_banda. */
  banda:CajonBanda;
  /** Con qué nivel de Se busca se juega este atraco, de 1 a 10. Cero es sin nivel. */
  nivel:number;
  /** Niveles ganados, el escogido y la estela puesta. Vive en su propio cajón: duckheist_sebusca. */
  seBusca:CajonSeBusca;
  /** Cuadros que le quedan a la Interferencia de Radio. Mientras, lo que tiene enchufe está apagado. */
  interferencia:number;
  /** La carrera a la calle con el Pan Dorado (src/atraco/fuga.ts). Se queda puesta para el ticket. */
  fuga:Fuga|null;
  heistCheckpointDifficulty:DifficultyMode|null;
  heistCheckpointSeed:string;
  endlessResumeIndex:number;
  /** Semilla opcional escrita por el jugador para repetir una run. Vacía = aleatoria. */
  seedInput:string;
  seedEditing:boolean;
  madUnlocked: boolean;

  menuIndex: number;
  pauseIndex: number;
  runInfoTab: number;
  confirmIndex: number;
  confirmKind: 'restart'|'quit'|'new_endless'|'new_heist'|'version'|null;
  confirmReturnState: GameState;
  settingsIndex: number;
  upgradeIndex: number;
  wardrobeIndex: number;

  scale: number;

  onStateChange?: (s: GameState) => void;
}

export type { GameMap, MapRoom, RoomType };
