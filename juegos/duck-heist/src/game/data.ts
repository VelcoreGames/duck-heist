// Datos del juego: armas, objetos, enemigos (todo en español)
import { ACTIVE_RULES, NEW_ACTIVE_ITEMS, NEW_PASSIVE_ITEMS, PASSIVE_RULES } from './itemRules';
import { EXPANSION_ITEMS, type ItemRole } from './expansion';
import type { Hace } from '../taller/taller';
export { BOSSES, SUBBOSSES, MINIBOSSES, FLOOR_BOSS_POOL, FLOOR_SUBBOSS_POOL, FLOOR_MINIBOSS_POOL, FINAL_BOSS_ID, deOtroLugar } from './bossExpansion';
export type { BossDef } from './bossExpansion';

export const RARITY_NAMES = ['COMÚN', 'POCO COMÚN', 'RARO', 'ÉPICO', 'LEGENDARIO'];
/** Colores por rareza: común → legendario */
export const RARITY_COLORS = ['#9aa5b5', '#5fb36a', '#4f9dd8', '#b06fe8', '#f4a72b'];

export interface WeaponDef {
  id: string;
  name: string;
  description: string;
  /** Texto corto de "especial" para la ficha de estadísticas */
  special: string;
  fireRate: number;
  damage: number;
  projectileSpeed: number;
  projectileType: string;
  spread: number;
  projectileCount: number;
  knockback: number;
  piercing: boolean;
  bounces: number;
  continuous: boolean;
  boomerang: boolean;
  explode?: number;      // radio de explosión
  cost: number;
  rarity: number;        // 0 común .. 4 legendario
  /** Barreras 0..5 para la ficha: daño, cadencia, alcance, velocidad */
  bars: { dmg: number; rate: number; range: number; speed: number };
  /** texto cómico corto */
  flavor?: string;
  /** Cuánto sube la alerta al usarla: src/atraco/alerta.ts. */
  ruido: 'callada' | 'normal' | 'escandalosa';
  /** Cuadros que hay que sostener para el tiro completo. Al soltar antes, sale más débil. */
  carga?: number;
  /** Cuántas puede haber volando a la vez. */
  enElAire?: number;
  /** Las balas doblan solas hacia el guardia más cercano. */
  busca?: boolean;
  /** Toca al instante, en línea recta. */
  rayo?: boolean;
  /** Balas que salen juntas, una al lado de la otra. */
  paralelo?: number;
  /** A cuántos guardias más brinca después del primero. */
  salta?: number;
  /** Se usa de cerca, sin balas. */
  cerca?: Cerca;
  /** Lo que se le hizo en el taller (src/taller/taller.ts): su nivel, cuál de los dos cambios y qué hace con él. De fábrica, nada. */
  nivel?: number; cambio?: 0 | 1; hace?: Hace;
}
/** Cómo pega un arma de cerca: src/atraco/cerca.ts. */
export interface Cerca {
  /** Hasta dónde llega, contando desde el pollito, y qué tanto abre, en radianes. */
  alcance: number; arco: number;
  /** Cuadros que tarda en pegar y cuántos pasa pegando. */
  tarda: number; dura: number;
  /** Cómo la mueve: de lado a lado, de punta, de arriba abajo o sin parar. */
  modo: 'tajo' | 'pica' | 'mazo' | 'tritura';
  /** Cuánto avanza el pollito con cada golpe. */
  paso: number;
  /** Qué tan lejos avienta al guardia. */
  empuje: number;
  /** Qué les hace a las balas que encuentra. */
  balas?: 'corta' | 'regresa';
  /** Cada cuántos golpes seguidos da la vuelta entera. */
  vuelta?: number;
  /** Cuadros que deja mareado a quien le pega. */
  marea?: number;
  /** Lo que le duele al guardia topar con la pared después de salir volando. */
  topa?: number;
}

export const WEAPONS: Record<string, WeaponDef> = {
  // Los ids se conservan: los usan las partidas guardadas, la carrera, la colección y las combinaciones.
  // Lo que hace cada una está en src/atraco/armas.ts.
  quack_blaster: {
    id: 'quack_blaster', name: 'PISTOLA CUAC',
    description: 'Una cabeza de pato de juguete. Es lo que había.',
    special: 'La más floja de todas: cámbiala en cuanto puedas. Cada sexto tiro empuja.',
    fireRate: 12, damage: 5, projectileSpeed: 8.5, projectileType: 'cuac',
    spread: .035, projectileCount: 1, knockback: 1,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'normal',
    cost: 0, rarity: 0, bars: { dmg: 1, rate: 2, range: 3, speed: 4 },
  },
  breadcrumb_shotgun: {
    id: 'breadcrumb_shotgun', name: 'ESCOPETA DE MIGAJAS',
    description: 'Culata de bolillo y dos bocas llenas de pan duro.',
    special: 'Ocho migajas en abanico. De cerca, avienta al guardia contra la pared.',
    fireRate: 32, damage: 7.5, projectileSpeed: 6.8, projectileType: 'migaja',
    spread: .5, projectileCount: 8, knockback: 1.2,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'escandalosa',
    cost: 16, rarity: 1, bars: { dmg: 5, rate: 1, range: 1, speed: 3 },
  },
  feather_gun: {
    id: 'feather_gun', name: 'METRALLETA DE PLUMAS',
    description: 'Un tambor de almohadas que nadie ha revisado.',
    special: 'Muchas plumas y muy rápido. Si se calienta, se abre el tiro.',
    fireRate: 5, damage: 4, projectileSpeed: 8.2, projectileType: 'pluma',
    spread: .13, projectileCount: 1, knockback: .45,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'normal',
    cost: 20, rarity: 1, bars: { dmg: 1, rate: 5, range: 2, speed: 4 },
  },
  bread_boomerang: {
    id: 'bread_boomerang', name: 'BÚMERAN DE PAN',
    description: 'Un cuerno del día anterior, duro como piedra.',
    special: 'Va, regresa a donde estés y pega dos veces. Hasta dos en el aire.',
    fireRate: 12, damage: 10, projectileSpeed: 10, projectileType: 'bumeran',
    spread: .045, projectileCount: 1, knockback: 1.2,
    piercing: false, bounces: 0, continuous: false, boomerang: true,
    ruido: 'callada', enElAire: 2,
    cost: 21, rarity: 2, bars: { dmg: 3, rate: 3, range: 3, speed: 5 },
  },
  rubber_duck_cannon: {
    id: 'rubber_duck_cannon', name: 'CAÑÓN DE PATITOS',
    description: 'Lanza patitos de hule. Vienen enojados.',
    special: 'Rebota tres veces y pega más fuerte en cada rebote.',
    fireRate: 11, damage: 10, projectileSpeed: 8.5, projectileType: 'patito',
    spread: .065, projectileCount: 1, knockback: 2.6,
    piercing: false, bounces: 3, continuous: false, boomerang: false,
    ruido: 'normal',
    cost: 24, rarity: 2, bars: { dmg: 4, rate: 3, range: 4, speed: 4 },
  },
  baguette_launcher: {
    id: 'baguette_launcher', name: 'LANZABAGUETTES',
    description: 'Una bazuca con la baguette ya puesta.',
    special: 'Explota y alcanza a todos los que estén cerca.',
    fireRate: 46, damage: 28, projectileSpeed: 5.4, projectileType: 'baguette',
    spread: .02, projectileCount: 1, knockback: 6,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'escandalosa', explode: 58,
    cost: 28, rarity: 3, bars: { dmg: 5, rate: 1, range: 3, speed: 2 },
  },
  quack_laser: {
    id: 'quack_laser', name: 'LÁSER CUAC',
    description: 'Un pato, dos pilas y ninguna precaución.',
    special: 'Un rayo sin pausa que hace lento al que toca. Se calienta.',
    fireRate: 4, damage: 4, projectileSpeed: 9, projectileType: 'rayo',
    spread: .03, projectileCount: 1, knockback: .3,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'normal', rayo: true,
    cost: 27, rarity: 3, bars: { dmg: 2, rate: 5, range: 3, speed: 5 },
  },
  golden_egg_revolver: {
    id: 'golden_egg_revolver', name: 'REVÓLVER DE HUEVOS DE ORO',
    description: 'Seis huevos de oro en el tambor.',
    special: 'Mantén el tiro para afinar y pegar más. Si derriba, suelta migajas.',
    fireRate: 16, damage: 24, projectileSpeed: 10, projectileType: 'huevo_oro',
    spread: .025, projectileCount: 1, knockback: 3.4,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'normal', carga: 18,
    cost: 29, rarity: 3, bars: { dmg: 4, rate: 2, range: 4, speed: 5 },
  },
  tactical_toaster: {
    id: 'tactical_toaster', name: 'TOSTADORA TÁCTICA',
    description: 'Dos ranuras, cero migajas en la escena.',
    special: 'Dos panes tostados a la vez, en paralelo. Hace poco ruido.',
    fireRate: 13, damage: 5, projectileSpeed: 8.3, projectileType: 'tostada',
    spread: .04, projectileCount: 1, knockback: 1,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'callada', paralelo: 2,
    cost: 22, rarity: 2, bars: { dmg: 3, rate: 3, range: 3, speed: 4 },
  },
  egg_cannon: {
    id: 'egg_cannon', name: 'CAÑÓN DE HUEVOS',
    description: 'Huevos frescos a toda velocidad.',
    special: 'El huevo se rompe y deja un charco donde los guardias resbalan.',
    fireRate: 19, damage: 16, projectileSpeed: 11, projectileType: 'huevo',
    spread: .018, projectileCount: 1, knockback: 2.4,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'normal',
    cost: 27, rarity: 3, bars: { dmg: 4, rate: 2, range: 5, speed: 5 },
  },
  baguette_sniper: {
    id: 'baguette_sniper', name: 'BAGUETTE DE PRECISIÓN',
    description: 'Una baguette larga con mira de panadero.',
    special: 'Atraviesa a todos los de la fila. Mantén el tiro para afinar.',
    fireRate: 20, damage: 38, projectileSpeed: 12, projectileType: 'larga',
    spread: .005, projectileCount: 1, knockback: 4.2,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'escandalosa', carga: 28,
    cost: 30, rarity: 4, bars: { dmg: 5, rate: 1, range: 5, speed: 5 },
  },
  plasma_baker: {
    id: 'plasma_baker', name: 'HORNO DE PLASMA',
    description: 'Un horno industrial con correa para el hombro.',
    special: 'Mantén el tiro: la bola crece y deja el piso ardiendo.',
    fireRate: 22, damage: 50, projectileSpeed: 9.5, projectileType: 'plasma',
    spread: .004, projectileCount: 1, knockback: 7,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'escandalosa', carga: 38,
    cost: 34, rarity: 4, bars: { dmg: 5, rate: 1, range: 4, speed: 4 },
  },
  homing_crumbs: {
    id: 'homing_crumbs', name: 'MIGAS MENSAJERAS',
    description: 'Migas con alas y muy mala leche.',
    special: 'Buscan solas al guardia más cercano. Hacen poco ruido.',
    fireRate: 5, damage: 3.3, projectileSpeed: 7.5, projectileType: 'alada',
    spread: .09, projectileCount: 1, knockback: .35,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'callada', busca: true,
    cost: 19, rarity: 2, bars: { dmg: 1, rate: 5, range: 3, speed: 4 },
  },
  // ---- De cerca
  bread_sword: {
    id: 'bread_sword', name: 'ESPADA DE PAN DURO',
    description: 'Una barra de ayer con guarda de galleta.',
    special: 'De cerca. Corta las balas, y cada tercer tajo da la vuelta entera.',
    fireRate: 19, damage: 17, projectileSpeed: 0, projectileType: 'tajo',
    spread: 0, projectileCount: 1, knockback: 1.6,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'callada', cerca: { modo: 'tajo', alcance: 34, arco: 2.3, tarda: 2, dura: 5, paso: 1.5, empuje: 2, balas: 'corta', vuelta: 3 },
    cost: 18, rarity: 1, bars: { dmg: 4, rate: 3, range: 1, speed: 4 },
  },
  quack_katana: {
    id: 'quack_katana', name: 'KATANA CUAC',
    description: 'El filo es acero. El mango, pico de pato.',
    special: 'De cerca. Tajos largos y rápidos: la bala que cortes se va contra los guardias.',
    fireRate: 13, damage: 14, projectileSpeed: 0, projectileType: 'tajo',
    spread: 0, projectileCount: 1, knockback: .9,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'callada', cerca: { modo: 'tajo', alcance: 42, arco: 2, tarda: 1, dura: 5, paso: 2, empuje: 1.2, balas: 'regresa' },
    cost: 30, rarity: 4, bars: { dmg: 4, rate: 4, range: 2, speed: 5 },
  },
  dough_hammer: {
    id: 'dough_hammer', name: 'MARTILLO AMASADOR',
    description: 'Ocho kilos de acero con olor a masa.',
    special: 'De cerca. Lento, pero sacude el piso: marea a todos los de junto y vence escudos.',
    fireRate: 44, damage: 46, projectileSpeed: 0, projectileType: 'tajo',
    spread: 0, projectileCount: 1, knockback: 4,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'escandalosa', cerca: { modo: 'mazo', alcance: 46, arco: 2.6, tarda: 13, dura: 4, paso: 1, empuje: 2.6, balas: 'corta', marea: 45 },
    cost: 28, rarity: 3, bars: { dmg: 5, rate: 1, range: 2, speed: 1 },
  },
  rolling_bat: {
    id: 'rolling_bat', name: 'BATE RODILLO',
    description: 'De amasar a jonronear.',
    special: 'De cerca. Manda a volar al guardia, y si topa con la pared le duele otra vez.',
    fireRate: 25, damage: 22, projectileSpeed: 0, projectileType: 'tajo',
    spread: 0, projectileCount: 1, knockback: 3,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'normal', cerca: { modo: 'tajo', alcance: 34, arco: 1.9, tarda: 4, dura: 4, paso: 1.2, empuje: 7.5, balas: 'corta', topa: 18 },
    cost: 22, rarity: 2, bars: { dmg: 4, rate: 2, range: 1, speed: 3 },
  },
  butter_knives: {
    id: 'butter_knives', name: 'CUCHILLOS DE MANTEQUILLA',
    description: 'Un par, con filo de oficina.',
    special: 'De cerca. Rapidísimos: cada golpe seguido al mismo guardia pega más, hasta el doble.',
    fireRate: 7, damage: 4.2, projectileSpeed: 0, projectileType: 'tajo',
    spread: 0, projectileCount: 1, knockback: .3,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'callada', cerca: { modo: 'pica', alcance: 28, arco: 1.3, tarda: 1, dura: 3, paso: .8, empuje: 0 },
    cost: 21, rarity: 2, bars: { dmg: 2, rate: 5, range: 1, speed: 5 },
  },
  giant_fork: {
    id: 'giant_fork', name: 'TENEDOR GIGANTE',
    description: 'Para la pasta de alguien enorme.',
    special: 'De cerca, pero llega lejos: ensarta a todos los de la fila.',
    fireRate: 21, damage: 20, projectileSpeed: 0, projectileType: 'tajo',
    spread: 0, projectileCount: 1, knockback: 2,
    piercing: true, bounces: 0, continuous: false, boomerang: false,
    ruido: 'callada', cerca: { modo: 'pica', alcance: 66, arco: .34, tarda: 3, dura: 5, paso: 2.4, empuje: 1.6 },
    cost: 23, rarity: 2, bars: { dmg: 4, rate: 3, range: 2, speed: 4 },
  },
  mixer_saw: {
    id: 'mixer_saw', name: 'BATIDORA MOTOSIERRA',
    description: 'Doce velocidades. Solo usas la última.',
    special: 'De cerca. Mantén apretado y tritura todo lo de enfrente. Se calienta.',
    fireRate: 4, damage: 5.2, projectileSpeed: 0, projectileType: 'tajo',
    spread: 0, projectileCount: 1, knockback: .15,
    piercing: true, bounces: 0, continuous: true, boomerang: false,
    ruido: 'escandalosa', cerca: { modo: 'tritura', alcance: 32, arco: 1.3, tarda: 0, dura: 3, paso: .25, empuje: 0, balas: 'corta' },
    cost: 29, rarity: 3, bars: { dmg: 3, rate: 5, range: 1, speed: 4 },
  },
  // ---- De lejos
  toothpick_crossbow: {
    id: 'toothpick_crossbow', name: 'BALLESTA DE PALILLOS',
    description: 'Con cordel de panadería bien tenso.',
    special: 'Casi no se oye. A quien esté distraído o mareado le pega el triple.',
    fireRate: 23, damage: 16, projectileSpeed: 13, projectileType: 'palillo',
    spread: .01, projectileCount: 1, knockback: 1.6,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'callada',
    cost: 22, rarity: 2, bars: { dmg: 4, rate: 2, range: 5, speed: 5 },
  },
  brulee_torch: {
    id: 'brulee_torch', name: 'SOPLETE PASTELERO',
    description: 'Para dorar el postre, o lo que se acerque.',
    special: 'Una llamarada corta que quema a varios a la vez. Se calienta.',
    fireRate: 4, damage: 2.8, projectileSpeed: 5.6, projectileType: 'llama',
    spread: .2, projectileCount: 1, knockback: .1,
    piercing: true, bounces: 0, continuous: true, boomerang: false,
    ruido: 'normal',
    cost: 26, rarity: 3, bars: { dmg: 2, rate: 5, range: 1, speed: 3 },
  },
  popcorn_pot: {
    id: 'popcorn_pot', name: 'LANZAPALOMITAS',
    description: 'Con mantequilla extra, sin pedir permiso.',
    special: 'La olla truena donde cae y avienta palomitas para todos lados.',
    fireRate: 27, damage: 19, projectileSpeed: 7, projectileType: 'olla',
    spread: .03, projectileCount: 1, knockback: 2,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'escandalosa',
    cost: 24, rarity: 2, bars: { dmg: 4, rate: 2, range: 3, speed: 3 },
  },
  zap_microwave: {
    id: 'zap_microwave', name: 'MICROONDAS PORTÁTIL',
    description: 'Le quitaron la puerta. Por algo la tenía.',
    special: 'El chispazo brinca de un guardia a otro, hasta cuatro.',
    fireRate: 15, damage: 12, projectileSpeed: 12, projectileType: 'chispazo',
    spread: .02, projectileCount: 1, knockback: .8,
    piercing: false, bounces: 0, continuous: false, boomerang: false,
    ruido: 'normal', salta: 3,
    cost: 31, rarity: 4, bars: { dmg: 4, rate: 3, range: 4, speed: 5 },
  },
};

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  passive: boolean;
  cost: number;
  rarity: number;
  /** texto cómico corto */
  flavor?: string;
  sprite?: string;
  category?: 'passive' | 'active';
  effect?: string;
  pickupBehavior?: 'equip-active' | 'apply-passive';
  role?:ItemRole;
  stackable?:boolean;
  cursed?:boolean;
}

export const ITEMS: Record<string, ItemDef> = {
  bread_helmet: {
    id: 'bread_helmet', name: 'CASCO DE PAN',
    description: '+1 de vida y menos daño al chocar', passive: true, cost: 10, rarity: 1,
  },
  lucky_feather: {
    id: 'lucky_feather', name: 'PLUMA DE LA SUERTE',
    description: 'Más críticos y mejores botines', passive: true, cost: 12, rarity: 2,
  },
  greasy_wings: {
    id: 'greasy_wings', name: 'ALAS GRASIENTAS',
    description: 'Te mueves más rápido y resbalas', passive: true, cost: 8, rarity: 1,
  },
  double_yolk: {
    id: 'double_yolk', name: 'DOBLE YEMA',
    description: 'Algunos disparos se duplican', passive: true, cost: 20, rarity: 2,
  },
  mother_duck: {
    id: 'mother_duck', name: 'MAMÁ PATA',
    description: 'Un patito te sigue y dispara', passive: true, cost: 25, rarity: 3,
  },
  bread_magnet: {
    id: 'bread_magnet', name: 'IMÁN DE PAN',
    description: 'Atrae las migas cercanas', passive: true, cost: 8, rarity: 1,
  },
  hot_sauce: {
    id: 'hot_sauce', name: 'SALSA PICANTE',
    description: 'Tus disparos queman y ralentizan', passive: true, cost: 15, rarity: 2,
  },
  butter: {
    id: 'butter', name: 'MANTEQUILLA',
    description: 'Los disparos rebotan una vez', passive: true, cost: 12, rarity: 2,
  },
  toaster: {
    id: 'toaster', name: 'TOSTADORA',
    description: 'Cada 5º disparo es tostada ardiente', passive: true, cost: 15, rarity: 2,
  },
  golden_beak: {
    id: 'golden_beak', name: 'PICO DORADO',
    description: 'Los enemigos sueltan más migas', passive: true, cost: 10, rarity: 1,
  },
  angry_goose_feather: {
    id: 'angry_goose_feather', name: 'PLUMA DE GANSO FURIOSO',
    description: '+30% daño, enemigos más rápidos', passive: true, cost: 18, rarity: 2,
  },
  pond_water: {
    id: 'pond_water', name: 'AGUA DE ESTANQUE',
    description: 'Deja charcos que ralentizan', passive: true, cost: 12, rarity: 1,
  },
  bread_crust: {
    id: 'bread_crust', name: 'CORTEZA DURA',
    description: '20% de bloquear el daño', passive: true, cost: 14, rarity: 2,
  },
  donut_bribe: {
    id: 'donut_bribe', name: 'SOBORNO DE DONUT',
    description: 'La policía tarda más en disparar', passive: true, cost: 16, rarity: 2,
  },
  smoke_feather: {
    id: 'smoke_feather', name: 'PLUMA DE HUMO',
    description: 'El esquive deja humo que confunde', passive: true, cost: 14, rarity: 2,
  },
  vault_map: {
    id: 'vault_map', name: 'PLANO DE LA BÓVEDA',
    description: 'Revela todo el mapa del piso', passive: true, cost: 18, rarity: 3,
  },
  wide_belt: {
    id: 'wide_belt', name: 'CINTURÓN ANCHO',
    description: 'Más migajas por enemigo y esquive más frecuente', passive: true, cost: 16, rarity: 2,
  },
};

export const ACTIVE_ITEMS: Record<string, ItemDef> = {
  emergency_quack: {
    id: 'emergency_quack', name: 'CUAC DE EMERGENCIA',
    description: 'Onda expansiva que empuja', passive: false, cost: 15, rarity: 2,
  },
  bread_bomb: {
    id: 'bread_bomb', name: 'BOMBA DE PAN',
    description: 'Suelta una hogaza explosiva', passive: false, cost: 12, rarity: 1,
  },
  duck_decoy: {
    id: 'duck_decoy', name: 'SEÑUELO DE PATO',
    description: 'Un patito falso atrae a la poli', passive: false, cost: 10, rarity: 1,
  },
};

export type EnemyBehavior =
  | 'chaser' | 'shooter' | 'turret' | 'roller' | 'chaser_shooter'
  | 'shielded' | 'shotgunner' | 'swarmer' | 'drone' | 'sniper' | 'medic' | 'captain' | 'k9' | 'camera'
  | 'grenadier' | 'baton' | 'atm' | 'mobileCam'
  | 'caja' | 'gemelo' | 'real' | 'cisne'
  | 'cargador' | 'cartera' | 'revisor' | 'dormilon' | 'mesero' | 'gallo_sarten' | 'carbonero' | 'guardagujas'
  | 'cosa';

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  behavior: EnemyBehavior;
  fireRate: number;
  projectileType: string;
  size: number;
  score: number;
  flying?: boolean;
  minFloor: number;
  threat: number;
}

export const ENEMIES: Record<string, EnemyDef> = {
  policia_francotirador:{id:'policia_francotirador',name:'POLICÍA FRANCOTIRADOR',hp:34,speed:.65,damage:2,behavior:'sniper',fireRate:180,projectileType:'drone_shot',size:18,score:26,minFloor:2,threat:3},
  policia_medico:{id:'policia_medico',name:'POLICÍA MÉDICO',hp:26,speed:1,damage:1,behavior:'medic',fireRate:180,projectileType:'pistol',size:16,score:20,minFloor:2,threat:2},
  policia_capitan:{id:'policia_capitan',name:'CAPITÁN DE PATRULLA',hp:44,speed:.85,damage:1,behavior:'captain',fireRate:110,projectileType:'pistol',size:20,score:30,minFloor:3,threat:3},
  ganso_k9:{id:'ganso_k9',name:'UNIDAD K9: GANSO',hp:40,speed:1.15,damage:1,behavior:'k9',fireRate:0,projectileType:'',size:20,score:25,minFloor:2,threat:3},
  security_camera:{id:'security_camera',name:'CÁMARA DE SEGURIDAD',hp:18,speed:0,damage:0,behavior:'camera',fireRate:0,projectileType:'',size:18,score:8,minFloor:1,threat:1},
  policia_pato: {
    id: 'policia_pato', name: 'POLICÍA PATO',
    hp: 24, speed: 1.15, damage: 1, behavior: 'chaser_shooter', fireRate: 95,
    projectileType: 'pistol', size: 16, score: 12, minFloor: 0, threat: 1,
  },
  policia_rapido: {
    id: 'policia_rapido', name: 'POLICÍA RÁPIDO',
    hp: 16, speed: 2.3, damage: 1, behavior: 'swarmer', fireRate: 0,
    projectileType: '', size: 14, score: 10, minFloor: 0, threat: 1,
  },
  policia_escopeta: {
    id: 'policia_escopeta', name: 'POLICÍA ESCOPETA',
    hp: 30, speed: 0.9, damage: 1, behavior: 'shotgunner', fireRate: 130,
    projectileType: 'buckshot', size: 18, score: 18, minFloor: 0, threat: 2,
  },
  dron_policial: {
    id: 'dron_policial', name: 'DRON POLICIAL',
    hp: 18, speed: 1.5, damage: 1, behavior: 'drone', fireRate: 105,
    projectileType: 'drone_shot', size: 16, score: 16, flying: true, minFloor: 1, threat: 2,
  },
  policia_antidisturbios: {
    id: 'policia_antidisturbios', name: 'POLICÍA ANTIDISTURBIOS',
    hp: 55, speed: 0.7, damage: 1, behavior: 'shielded', fireRate: 0,
    projectileType: '', size: 22, score: 30, minFloor: 1, threat: 3,
  },
  security_pigeon: {
    id: 'security_pigeon', name: 'PALOMA DE SEGURIDAD',
    hp: 20, speed: 1, damage: 1, behavior: 'shooter', fireRate: 80,
    projectileType: 'coin_proj', size: 16, score: 10, minFloor: 0, threat: 1,
  },
  guard_goose: {
    id: 'guard_goose', name: 'GANSO GUARDIA',
    hp: 35, speed: 1.8, damage: 1, behavior: 'chaser', fireRate: 0,
    projectileType: '', size: 20, score: 15, minFloor: 0, threat: 2,
  },
  toaster_turret: {
    id: 'toaster_turret', name: 'TORRETA TOSTADORA',
    hp: 25, speed: 0, damage: 1, behavior: 'turret', fireRate: 50,
    projectileType: 'toast', size: 18, score: 12, minFloor: 1, threat: 2,
  },
  rolling_bagel: {
    id: 'rolling_bagel', name: 'ROSQUILLA RODANTE',
    hp: 15, speed: 2.5, damage: 1, behavior: 'roller', fireRate: 0,
    projectileType: '', size: 14, score: 8, minFloor: 0, threat: 1,
  },
  evil_croissant: {
    id: 'evil_croissant', name: 'CUERNITO MALVADO',
    hp: 18, speed: 1.5, damage: 1, behavior: 'swarmer', fireRate: 0,
    projectileType: '', size: 14, score: 10, minFloor: 1, threat: 1,
  },
  banker_chicken: {
    id: 'banker_chicken', name: 'GALLINA BANQUERA',
    hp: 30, speed: 0.8, damage: 1, behavior: 'shooter', fireRate: 70,
    projectileType: 'coin_proj', size: 18, score: 18, minFloor: 2, threat: 2,
  },
  policia_granadero: {
    id: 'policia_granadero', name: 'POLICÍA GRANADERO',
    hp: 32, speed: .85, damage: 1, behavior: 'grenadier', fireRate: 105,
    projectileType: 'dough_ball', size: 18, score: 22, minFloor: 2, threat: 3,
  },
  policia_porra: {
    id: 'policia_porra', name: 'POLICÍA CON PORRA',
    hp: 28, speed: 1.45, damage: 1, behavior: 'baton', fireRate: 0,
    projectileType: '', size: 16, score: 16, minFloor: 1, threat: 2,
  },
  torreta_banco: {
    id: 'torreta_banco', name: 'TORRETA DEL BANCO',
    hp: 36, speed: 0, damage: 1, behavior: 'turret', fireRate: 70,
    projectileType: 'drone_shot', size: 20, score: 18, minFloor: 3, threat: 3,
  },
  robot_cajero: {
    id: 'robot_cajero', name: 'ROBOT CAJERO',
    hp: 48, speed: .45, damage: 1, behavior: 'atm', fireRate: 90,
    projectileType: 'coin_proj', size: 22, score: 28, minFloor: 3, threat: 3,
  },
  camara_movil: {
    id: 'camara_movil', name: 'CÁMARA MÓVIL',
    hp: 20, speed: .9, damage: 0, behavior: 'mobileCam', fireRate: 0,
    projectileType: '', size: 16, score: 12, minFloor: 1, threat: 2,
  },
  // Los cuatro de los pisos hondos: qué hacen está en src/atraco/guardias.ts.
  caja_fuerte: {
    id: 'caja_fuerte', name: 'CAJA FUERTE ANDANTE',
    hp: 80, speed: .5, damage: 1, behavior: 'caja', fireRate: 0,
    projectileType: 'coin_proj', size: 22, score: 32, minFloor: 4, threat: 3,
  },
  gemelo_laser: {
    id: 'gemelo_laser', name: 'GEMELO LÁSER',
    hp: 34, speed: 1, damage: 1, behavior: 'gemelo', fireRate: 0,
    projectileType: '', size: 18, score: 16, flying: true, minFloor: 4, threat: 2,
  },
  guardia_real: {
    id: 'guardia_real', name: 'GUARDIA REAL',
    hp: 60, speed: 1.05, damage: 1, behavior: 'real', fireRate: 0,
    projectileType: '', size: 20, score: 32, minFloor: 5, threat: 3,
  },
  cisne_gala: {
    id: 'cisne_gala', name: 'CISNE DE GALA',
    hp: 32, speed: 2, damage: 1, behavior: 'cisne', fireRate: 0,
    projectileType: 'pluma_cisne', size: 20, score: 30, flying: true, minFloor: 5, threat: 3,
  },
  // La gente del tren. Qué hacen está en src/tren/gente.ts; su piso pasa de cinco para que nunca salgan en el banco ni en el sin fin.
  cargador: {
    id: 'cargador', name: 'CARGADOR',
    hp: 44, speed: 0.95, damage: 1, behavior: 'cargador', fireRate: 0,
    projectileType: '', size: 22, score: 30, minFloor: 10, threat: 3,
  },
  cartera: {
    id: 'cartera', name: 'CARTERA',
    hp: 22, speed: 1.3, damage: 1, behavior: 'cartera', fireRate: 0,
    projectileType: 'carta', size: 16, score: 16, flying: true, minFloor: 10, threat: 1,
  },
  revisor: {
    id: 'revisor', name: 'REVISOR',
    hp: 32, speed: 1.25, damage: 1, behavior: 'revisor', fireRate: 0,
    projectileType: '', size: 18, score: 20, minFloor: 11, threat: 2,
  },
  dormilon: {
    id: 'dormilon', name: 'DORMILÓN',
    hp: 40, speed: 1, damage: 1, behavior: 'dormilon', fireRate: 0,
    projectileType: 'pluma_buho', size: 20, score: 20, minFloor: 11, threat: 2,
  },
  mesero: {
    id: 'mesero', name: 'MESERO',
    hp: 42, speed: 1.1, damage: 1, behavior: 'mesero', fireRate: 0,
    projectileType: 'plato', size: 20, score: 22, minFloor: 12, threat: 2,
  },
  gallo_sarten: {
    id: 'gallo_sarten', name: 'GALLO DEL SARTÉN',
    hp: 54, speed: 0.9, damage: 1, behavior: 'gallo_sarten', fireRate: 0,
    projectileType: '', size: 20, score: 30, minFloor: 12, threat: 3,
  },
  carbonero: {
    id: 'carbonero', name: 'CARBONERO',
    hp: 30, speed: 1.3, damage: 1, behavior: 'carbonero', fireRate: 0,
    projectileType: '', size: 16, score: 20, minFloor: 13, threat: 2,
  },
  guardagujas: {
    id: 'guardagujas', name: 'GUARDAGUJAS',
    hp: 36, speed: 0.95, damage: 1, behavior: 'guardagujas', fireRate: 0,
    projectileType: '', size: 18, score: 24, minFloor: 13, threat: 2,
  },
};

/** Qué puede volverse élite (y qué cambia al serlo) */
export const ELITE_OK: Record<string, string> = {
  policia_pato: 'Dispara más preciso y rápido',
  policia_escopeta: 'Dos ráfagas seguidas',
  policia_antidisturbios: 'Escudo más grande y embestidas dobles',
  dron_policial: 'Ráfagas en abanico',
  guard_goose: 'Carga más larga',
  security_pigeon: 'Tres monedas por salva',
  policia_granadero: 'La granada se parte en dos',
  policia_porra: 'Embiste dos veces',
  robot_cajero: 'Lanza más monedas',
  policia_francotirador: 'La mira se traba más rápido',
  policia_medico: 'Cura con un escudo breve',
  caja_fuerte: 'Escupe más monedas',
  guardia_real: 'Se levanta antes de su embestida',
  cisne_gala: 'Suelta siete plumas',
  cargador: 'Embiste dos veces seguidas',
  cartera: 'Lanza cuatro cartas',
  dormilon: 'Suelta siete plumas',
  mesero: 'Lanza tres platos',
  gallo_sarten: 'Su crepé deja más lumbre',
  carbonero: 'Avienta siete brasas',
};

export interface DuckCharacter {
  id: string; name: string; description: string;
  hp: number; speed: number; damageMultiplier: number;
  startingWeapon: string; unlockCost: number;
}

export const DUCKS: DuckCharacter[] = [
  {
    id: 'robber_duck', name: 'PATO LADRÓN', description: 'Equilibrado',
    hp: 5, speed: 1, damageMultiplier: 1, startingWeapon: 'quack_blaster', unlockCost: 0,
  },
];

export interface MetaUpgrade {
  id: string; name: string; description: string; cost: number; maxLevel: number;
}

export const META_UPGRADES: MetaUpgrade[] = [
  { id: 'hp', name: 'PANADERÍA PROPIA', description: '+1 corazón de vida inicial', cost: 20, maxLevel: 3 },
  { id: 'damage', name: 'PICO AFILADO', description: '+10% de daño', cost: 25, maxLevel: 3 },
  { id: 'crumbs', name: 'BOLSILLOS HONDOS', description: 'Empiezas con 15 migas', cost: 15, maxLevel: 2 },
  { id: 'dash', name: 'PATAS ENGRASADAS', description: 'Esquive más frecuente', cost: 20, maxLevel: 2 },
];

// ---------------------------------------------------------------------------
// SABOR (textos cómicos cortos para armas y objetos)
// ---------------------------------------------------------------------------
export const FLAVOR: Record<string, string> = {
  // armas
  quack_blaster: 'Cuantos más cuacs, mejor.',
  breadcrumb_shotgun: 'Limpia pasillos y mesas por igual.',
  feather_gun: 'Un poco de pluma nunca lastimó... mentira.',
  bread_boomerang: 'Siempre vuelve. Como las deudas.',
  rubber_duck_cannon: 'Ingeniería militar aplicada correctamente.',
  baguette_launcher: 'Un arma de destrucción y de desayuno.',
  quack_laser: 'Un cuac continuo viola varias normas bancarias.',
  golden_egg_revolver: 'Huele a huevo y a juicio pendiente.',
  bread_sword: 'Ayer era cena. Hoy es defensa personal.',
  quack_katana: 'Corta el aire, las balas y la conversación.',
  dough_hammer: 'El piso no presentó cargos.',
  rolling_bat: 'Y la pelota se fue, se fue, se fue.',
  butter_knives: 'Untan. Mucho. Muy rápido.',
  giant_fork: 'Buen provecho.',
  mixer_saw: 'No metas las alas.',
  toothpick_crossbow: 'Con aceituna hace menos ruido.',
  brulee_torch: 'Término medio, por favor.',
  popcorn_pot: 'Los de atrás no alcanzan a ver.',
  zap_microwave: 'Nunca metas metal. Ni guardias.',
  // objetos pasivos existentes
  bread_helmet: 'No es elegante, pero amortigua.',
  lucky_feather: 'Le robó la suerte a alguien.',
  greasy_wings: 'Más rápido que el gerente en quiebra.',
  double_yolk: 'Dos yemas. Cero preguntas.',
  mother_duck: 'Nadie se mete con su cría.',
  bread_magnet: 'Hasta el dinero tiene hambre.',
  hot_sauce: 'Legalmente sigue siendo condimento.',
  butter: 'Resbaladizo y un poco indigno.',
  toaster: 'El desayuno de la venganza.',
  golden_beak: 'Brilla. Como un robo bien hecho.',
  angry_goose_feather: 'Alguien está de muy mal humor.',
  pond_water: 'Mojado. Resbaladizo. Eficaz.',
  bread_crust: 'Lo duro también sirve.',
  donut_bribe: 'La corrupción tiene agujero.',
  smoke_feather: 'Si no te ven, no te atraparon.',
  vault_map: 'Sacado de un cajón sin candado.',
  wide_belt: 'Espacio para más botín.',
  // objetos activos existentes
  emergency_quack: 'Un cuac que se escucha hasta en la cárcel.',
  bread_bomb: 'La hogaza de la discordia.',
  duck_decoy: 'Un compañero de goma muy leal.',
};

// ---------------------------------------------------------------------------
// NUEVOS OBJETOS PASIVOS
// ---------------------------------------------------------------------------
const NEW_PASSIVE: Record<string, ItemDef> = {
  magnetic_crumbs: {
    id: 'magnetic_crumbs', name: 'MIGAS MAGNÉTICAS',
    description: 'Las migas vuelan hacia ti desde mucho más lejos',
    passive: true, cost: 10, rarity: 1, flavor: 'El dinero hambriento viaja solo.',
  },
  soapy_feet: {
    id: 'soapy_feet', name: 'PATAS ENJABONADAS',
    description: '+15% velocidad de movimiento y esquive más largo',
    passive: true, cost: 8, rarity: 1, flavor: 'Seguridad recomendó el letrero de piso mojado.',
  },
  garlic_bread: {
    id: 'garlic_bread', name: 'PAN DE AJO',
    description: 'Los enemigos cercanos reciben daño cada segundo',
    passive: true, cost: 18, rarity: 2, flavor: 'Excelente contra policías y citas románticas.',
  },
  steel_feathers: {
    id: 'steel_feathers', name: 'PLUMAS DE ACERO',
    description: 'Tus proyectiles atraviesan +1 enemigo',
    passive: true, cost: 16, rarity: 2, flavor: 'Plumas que no perdonan.',
  },
  gas_coffee: {
    id: 'gas_coffee', name: 'CAFÉ DE GASOLINERA',
    description: '+20% de cadencia, -5% de precisión',
    passive: true, cost: 14, rarity: 2, flavor: 'No dormiste. Tampoco importa.',
  },
  tactical_mayo: {
    id: 'tactical_mayo', name: 'MAYONESA TÁCTICA',
    description: 'Los enemigos que golpeas se mueven un 15% más lento',
    passive: true, cost: 12, rarity: 1, flavor: 'Aderezo de uso táctico.',
  },
  eggshell: {
    id: 'eggshell', name: 'CÁSCARA DE HUEVO',
    description: 'Escudo que absorbe 1 golpe al entrar en cada piso',
    passive: true, cost: 18, rarity: 2, flavor: 'Frágil, pero un golpe te salva.',
  },
  debt: {
    id: 'debt', name: 'CUENTA PENDIENTE',
    description: '+1% de daño por cada 10 migas (máximo +30%)',
    passive: true, cost: 22, rarity: 3, flavor: 'El interés compuesto es un arma.',
  },
  cardboard_vest: {
    id: 'cardboard_vest', name: 'CHALECO DE CARTÓN',
    description: 'Probabilidad de anular un proyectil enemigo',
    passive: true, cost: 10, rarity: 1, flavor: 'Pasó dos de tres pruebas.',
  },
  stolen_map: {
    id: 'stolen_map', name: 'MAPA ROBADO',
    description: 'Revela una sala vecina más en el minimapa',
    passive: true, cost: 9, rarity: 1, flavor: 'Un callejón menos por explorar.',
  },
  monocle: {
    id: 'monocle', name: 'MONÓCULO SOSPECHOSO',
    description: 'Aparecen más objetos raros en el botín',
    passive: true, cost: 20, rarity: 3, flavor: 'Te hace ver las cosas raras.',
  },
  broken_alarm: {
    id: 'broken_alarm', name: 'ALARMA ROTA',
    description: 'Al limpiar una sala de pelea caen 8 migajas',
    passive: true, cost: 15, rarity: 2, flavor: 'Nadie oirá tus triunfos.',
  },
};

// ---------------------------------------------------------------------------
// NUEVOS OBJETOS ACTIVOS
// ---------------------------------------------------------------------------
const NEW_ACTIVE: Record<string, ItemDef> = {
  false_alarm: {
    id: 'false_alarm', name: 'ALARMA FALSA',
    description: 'Aturde a todos los enemigos unos segundos',
    passive: false, cost: 14, rarity: 2, flavor: 'Pánico enlatado.',
  },
  coffee_machine: {
    id: 'coffee_machine', name: 'CAFETERA INDUSTRIAL',
    description: 'Dobla tu cadencia de disparo durante 6 segundos',
    passive: false, cost: 16, rarity: 2, flavor: 'Cafeína industrial de contrabando.',
  },
  holy_crumb: {
    id: 'holy_crumb', name: 'MIGA SAGRADA',
    description: 'Recupera 2 corazones. Tiempo de recarga largo',
    passive: false, cost: 18, rarity: 2, flavor: 'Un milagro en miniatura.',
  },
  megaphone: {
    id: 'megaphone', name: 'MEGÁFONO CUAC',
    description: 'Onda cuac que daña y empuja a todos los enemigos',
    passive: false, cost: 16, rarity: 3, flavor: 'CUAC. En mayúsculas.',
  },
};

Object.assign(ITEMS, NEW_PASSIVE);
Object.assign(ACTIVE_ITEMS, NEW_ACTIVE);

for (const [id, name, description, rarity, flavor] of NEW_PASSIVE_ITEMS) {
  ITEMS[id] = { id, name, description, rarity, flavor, passive:true, cost:10 + rarity * 6 };
}
for (const [id, name, description, rarity, flavor] of NEW_ACTIVE_ITEMS) {
  ACTIVE_ITEMS[id] = { id, name, description, rarity, flavor, passive:false, cost:12 + rarity * 6 };
}
for(const item of EXPANSION_ITEMS) {
  ITEMS[item.id]={id:item.id,name:item.name,description:item.description,flavor:item.flavor,
    rarity:item.rarity,cost:12+item.rarity*7,passive:true,role:item.role,cursed:item.cursed,stackable:false};
}
const preciseEffects: Record<string,string> = {
  bread_helmet:'+1 corazón máximo. Bloquea el primer golpe de cada piso.',
  lucky_feather:'+15% crítico; más botín raro.', greasy_wings:'+30% velocidad de movimiento.',
  double_yolk:'20% de duplicar cada proyectil.', mother_duck:'Un patito dispara contigo, muy seguido. Pega más en cada piso.',
  bread_magnet:'Atrae migajas de lejos. Cada 150 que juntas curan medio corazón, una vez por sala.', hot_sauce:'Tus tiros queman 3 s. Con otra cosa de fuego, queman más.',
  butter:'+1 rebote en las paredes.', toaster:'Cada quinto disparo hace +50% daño y quema.',
  golden_beak:'30% de que un guardia suelte 2 migajas más.', angry_goose_feather:'+30% daño; enemigos +15% velocidad.',
  pond_water:'Las bajas dejan charcos que ralentizan un 50%.', bread_crust:'20% de bloquear un golpe.',
  donut_bribe:'Los enemigos tardan un 50% más en recargar.', smoke_feather:'El esquive deja humo: -35% velocidad enemiga, 2 s.',
  wide_belt:'+1 migaja por baja; -20% tiempo de recarga del esquive.',
  garlic_bread:'El olor lastima a quien se te acerque. Pega más en cada piso.', steel_feathers:'Los disparos atraviesan 1 enemigo más.',
  gas_coffee:'+20% cadencia; +5% dispersión.', tactical_mayo:'Los impactos ralentizan un 20%. A los lentos les pegas 15% más.',
  eggshell:'Absorbe un golpe de cualquier tipo por piso.', cardboard_vest:'12% de bloquear un proyectil.',
  monocle:'+20% de probabilidad de botín raro.', broken_alarm:'Caen 8 migajas al limpiar una sala de pelea.',
  false_alarm:'Aturde a todos los enemigos durante 2.5 s.', emergency_quack:'Empuja enemigos y elimina balas cercanas.',
  bread_bomb:'Una explosión a tu alrededor. Pega más en cada piso.', duck_decoy:'Atrae enemigos hacia un patito durante 6 s.',
  coffee_machine:'Duplica la cadencia de disparo durante 6 s.', holy_crumb:'Recupera 2 corazones. Solo se recarga peleando.',
  megaphone:'Una onda lastima y empuja a todos los que tengas enfrente.',
  butter_sprayer:'Rocía una franja de mantequilla que ralentiza enemigos durante 5 s.',
  crumb_drone:'Invoca un dron que ataca al enemigo más cercano durante 10 s.',
  emergency_bread:'Recupera 2 corazones. Solo se recarga peleando.',
  fake_alarm:'Un timbre atrae enemigos 4 s y luego los aturde 2.5 s.',
};
for (const item of [...Object.values(ITEMS), ...Object.values(ACTIVE_ITEMS)]) {
  item.description = preciseEffects[item.id] ?? item.description;
  item.flavor ??= FLAVOR[item.id] ?? 'El gerente no autorizó esto.';
  item.sprite = item.id;
  item.category = item.passive ? 'passive' : 'active';
  item.effect = item.passive ? (PASSIVE_RULES[item.id] ? item.id : '') : (ACTIVE_RULES[item.id]?.action ?? '');
  item.pickupBehavior = item.passive ? 'apply-passive' : 'equip-active';
  item.stackable=false;
  const rule=PASSIVE_RULES[item.id];
  item.role ??= rule && (rule.damage||rule.damageScale||rule.fireRate||rule.penetration||rule.companion||rule.aura)?'offense':
    rule && (rule.maxHearts||rule.block||rule.floorShield||rule.slow||rule.roomShield)?'defense':'utility';
}
// El aparato de Radio no se encuentra en el banco. Va oculto al recorrer la lista: así ni los sorteos, ni las tiendas, ni la
// Colección lo cuentan, pero quien lo busque por su nombre lo halla como cualquier otro.
Object.defineProperty(ACTIVE_ITEMS, 'interferencia', { enumerable: false, value: {
  id: 'interferencia', name: 'INTERFERENCIA', description: 'Apaga 5 s cámaras, drones, torretas y cajeros. Su dron pelea contigo.', rarity: 3, passive: false, cost: 30,
  flavor: 'Aquí Radio. Cambio y fuera.', sprite: 'interferencia', category: 'active', effect: 'interferencia',
} satisfies ItemDef });

// ---------------------------------------------------------------------------
// SINERGIAS
// ---------------------------------------------------------------------------
export interface SynergyDef {
  id: string; name: string; requires: string[]; flavor: string;
}

export const SYNERGIES: SynergyDef[] = [
  { id: 'infernal_bread', name: 'PAN INFERNAL', requires: ['hot_sauce', 'baguette_launcher'], flavor: 'Cada baguette deja un charco de fuego más grande y que dura más.' },
  { id: 'twin_yolk', name: 'YEMA GEMELA', requires: ['double_yolk', 'golden_egg_revolver'], flavor: 'Siempre salen dos huevos. El segundo pega la mitad.' },
  { id: 'garlic_duckling', name: 'GUARDIA AJERO', requires: ['garlic_bread', 'mother_duck'], flavor: 'El patito también lleva el aura de ajo.' },
  { id: 'magnet_beak', name: 'IMÁN DORADO', requires: ['magnetic_crumbs', 'golden_beak'], flavor: 'Las migajas vuelan hacia ti desde toda la sala.' },
  { id: 'steel_storm', name: 'TORMENTA DE ACERO', requires: ['steel_feathers', 'feather_gun'], flavor: 'Las plumas atraviesan a todos los de la fila.' },
  { id: 'rubber_butter', name: 'PATITOS SIN FRENO', requires: ['industrial_butter', 'rubber_duck_cannon'], flavor: 'Los patitos rebotan tres veces más.' },
  { id: 'wet_laser', name: 'CUAC ACUÁTICO', requires: ['wet_bread', 'quack_laser'], flavor: 'El rayo deja a los guardias a la mitad de su velocidad.' },
  { id: 'hot_quack', name: 'GARGANTA DE FUEGO', requires: ['ultra_quack', 'hot_sauce'], flavor: 'La onda CUAC prende fuego a los guardias.' },
  { id: 'twin_companion', name: 'CÓMPLICE DOBLE', requires: ['pocket_duck', 'double_yolk'], flavor: 'El patito siempre dispara de dos en dos.' },
  { id: 'phantom_dash', name: 'FUGA FANTASMA', requires: ['turbo_feather', 'ghost_feather'], flavor: 'El esquive llega más lejos y nada te toca por medio segundo.' },
  { id: 'nuclear_bread', name: 'PAN NUCLEAR', requires: ['uranium_bread', 'baguette_launcher'], flavor: 'Explosión mucho más grande que deja lentos a los guardias.' },
  {id:'coffee_feathers',name:'CAFÉ CON PLUMAS',requires:['oxxo_coffee','feather_gun'],flavor:'La metralleta dispara 30 % más rápido.'},
  {id:'steel_ghost',name:'ARROLLADOR',requires:['steel_wings','ghost_feather'],flavor:'El esquive pega 24 a cada guardia que atraviesas.'},
  {id:'sticky_quack',name:'CUAC PEGAJOSO',requires:['sticky_honey','quack_laser'],flavor:'Cada toque del rayo empalaga el doble.'},
  {id:'french_inferno',name:'PAN FRANCÉS INFERNAL',requires:['burnt_bread','baguette_launcher'],flavor:'Todas las baguettes dejan fuego al explotar.'},
  {id:'duck_gang',name:'PANDILLA DE PATOS',requires:['bodyguard_duck','pocket_duck'],flavor:'Los patitos disparan más rápido y el guardaespaldas también dispara.'},
  {id:'whirl_bread',name:'REMOLINO DE PAN',requires:['double_yolk','bread_sword'],flavor:'Todos los tajos de la espada dan la vuelta entera.'},
  {id:'ronin',name:'PATO RONIN',requires:['ghost_feather','quack_katana'],flavor:'Después de esquivar, el siguiente tajo pega el doble.'},
  {id:'butter_quake',name:'TEMBLOR DE MANTEQUILLA',requires:['butter','dough_hammer'],flavor:'El martillazo deja un charco donde los guardias resbalan.'},
  {id:'extra_butter',name:'PALOMITAS DE CINE',requires:['industrial_butter','popcorn_pot'],flavor:'Cada olla truena en el doble de palomitas.'},
  {id:'duck_rain',name:'LLUVIA DE PATITOS',requires:['double_yolk','rubber_duck_cannon'],flavor:'Los patitos dobles rebotan una vez más.'},
  {id:'eco',name:'CUAC CON ECO',requires:['recharged_quack','quack_blaster'],flavor:'Cada graznido de la pistola recarga un segundo tu objeto activo.'},
  {id:'doble_tostada',name:'DOBLE TOSTADA',requires:['toaster','tactical_toaster'],flavor:'Uno de cada tres tiros sale tostado, en vez de uno de cada cinco.'},
  {id:'huevo_cocido',name:'HUEVO COCIDO',requires:['hard_egg','egg_cannon'],flavor:'Los huevos pegan 25 % más y marean al que le caen.'},
  {id:'caramelo',name:'CARAMELO',requires:['sticky_honey','brulee_torch'],flavor:'A los guardias empalagados el soplete les quema el doble.'},
  {id:'punado',name:'PUÑO DE MIGAS',requires:['crumb_bag','breadcrumb_shotgun'],flavor:'La escopeta avienta dos perdigones más.'},
  {id:'ida_y_vuelta',name:'IDA Y VUELTA',requires:['spring_feather','bread_boomerang'],flavor:'El cuernito llega más lejos y de regreso pega 50 % más.'},
  {id:'tiro_limpio',name:'TIRO LIMPIO',requires:['polarized_glasses','baguette_sniper'],flavor:'La mitad de los tiros con la carga completa son críticos.'},
  {id:'horno_de_gas',name:'HORNO DE GAS',requires:['gas_coffee','plasma_baker'],flavor:'El horno se carga 30 % más rápido.'},
  {id:'migas_con_iman',name:'MIGAS CON IMÁN',requires:['bread_magnet','homing_crumbs'],flavor:'Cada miga mensajera sigue de largo y le da a otro guardia con la mitad de su fuerza.'},
  {id:'jonron',name:'JONRÓN',requires:['goalkeeper_gloves','rolling_bat'],flavor:'El bate regresa las balas en lugar de romperlas.'},
  {id:'juego_de_cuchillos',name:'JUEGO DE CUCHILLOS',requires:['sharp_beak','butter_knives'],flavor:'El golpe seguido de los cuchillos sube el doble de rápido.'},
  {id:'pasta_al_ajo',name:'PASTA AL AJO',requires:['garlic_bread','giant_fork'],flavor:'Cada piquete salpica ajo y lastima a los que estén junto.'},
  {id:'masa_aguada',name:'MASA AGUADA',requires:['wet_bread','mixer_saw'],flavor:'La batidora tarda el doble en calentarse.'},
  {id:'palillo_con_chile',name:'PALILLO CON CHILE',requires:['ground_pepper','toothpick_crossbow'],flavor:'Cada rato un palillo marea al guardia, y el siguiente pega el triple.'},
  {id:'cable_de_cobre',name:'CABLE DE COBRE',requires:['copper_feather','zap_microwave'],flavor:'El chispazo brinca a dos guardias más.'},
  {id:'piso_mojado',name:'PISO MOJADO',requires:['tactical_mayo','wet_socks'],flavor:'Los guardias se resbalan en los charcos que dejas.'},
  {id:'fuego_que_brinca',name:'QUEMADO PAREJO',requires:['hot_sauce','burnt_bread'],flavor:'El fuego se pasa a los guardias que estén junto.'},
];

// ---------------------------------------------------------------------------
// ASPECTOS (SKINS) — puramente cosméticos
// ---------------------------------------------------------------------------
export interface DuckPalette {
  body: string; dark: string; shade: string; beak: string; beakDark: string;
  mask: string; pack: string; strap: string;
}

export type SkinOverlay =
  | 'robber' | 'fedora' | 'prison' | 'chef' | 'executive'
  | 'rose' | 'ninja' | 'undercover' | 'pirate' | 'gold' | 'king' | 'engineer' | 'dough' | 'rosca'
  | 'charro' | 'catrin' | 'samurai' | 'lucha' | 'sabana' | 'safari' | 'lab' | 'flight';

export interface DuckSkin {
  id: string; name: string; description: string; cost: number;
  palette: DuckPalette; overlay: SkinOverlay;
  /** Colores de identidad usados por ropa, insignias y accesorios. */
  accent: string; trim: string; metal: string;
  /** No se compra: se gana jugando, y aquí dice cómo. */
  gana?: string;
  /** Solo se puede ganar unos días del año: fuera de ellos la ve nada más quien ya la tiene. No cuenta para la Colección. */
  temporada?: boolean;
}

export const DEFAULT_PALETTE: DuckPalette = {
  // Héroe base inspirado en la nueva referencia: plumaje crema cálido,
  // sombras miel y pico naranja. Mantiene identidad propia y no usa pelo.
  body: '#f6d995', dark: '#e5b86f', shade: '#c9904e',
  beak: '#e98a2d', beakDark: '#a94e18', mask: '#171816', pack: '#e2bd76', strap: '#d6aa66',
};

export const SKINS: DuckSkin[] = [
  {
    id: 'robber', name: 'PATO LADRÓN',
    description: 'Pollito de plumas amarillas, antifaz negro amarrado atrás y pañuelo rojo al cuello.',
    cost: 0, palette: DEFAULT_PALETTE, overlay: 'robber',
    accent: '#c9473b', trim: '#ead77c', metal: '#aeb8b8',
  },
  {
    id: 'gangster', name: 'PATO GÁNSTER',
    description: 'Sombrero gris de ala ancha, traje oscuro a rayas, camisa blanca y corbata vino.',
    cost: 200,
    palette: { ...DEFAULT_PALETTE, body: '#464650', dark: '#33343d', shade: '#24252c', mask: '#0d0f14', pack: '#17141a', strap: '#2a2026' },
    overlay: 'fedora', accent: '#9f2f3d', trim: '#d8b65a', metal: '#d9c27b',
  },
  {
    id: 'prisoner', name: 'PATO PRESIDIARIO',
    description: 'Gorro de rayas y uniforme naranja con su número en el pecho. Salió antes de tiempo.',
    cost: 150,
    palette: { ...DEFAULT_PALETTE, body: '#ef872a', dark: '#cf6d1b', shade: '#a95014', pack: '#6d3714', strap: '#4b2b18' },
    overlay: 'prison', accent: '#f7e8c7', trim: '#4e5660', metal: '#9aa5aa',
  },
  {
    id: 'baker', name: 'PATO PANADERO',
    description: 'Gorro alto de cocina, filipina blanca y pañuelo rojo. Nadie desconfía de quien trae harina.',
    cost: 120,
    palette: { ...DEFAULT_PALETTE, body: '#f5df67', dark: '#d5bd43', shade: '#b89d2c', pack: '#70482f', strap: '#4a2f22' },
    overlay: 'chef', accent: '#b84536', trim: '#f7f0df', metal: '#b8c2bf',
  },
  {
    id: 'executive', name: 'PATO EJECUTIVO',
    description: 'Peinado impecable, lentes de armazón negro, traje azul y corbata. Parece que trabaja aquí.',
    cost: 250,
    palette: { ...DEFAULT_PALETTE, body: '#465267', dark: '#313b4d', shade: '#202837', mask: '#111723', pack: '#171b24', strap: '#272d39' },
    overlay: 'executive', accent: '#9c3340', trim: '#f1efe7', metal: '#d5b65a',
  },
  {
    id: 'pink', name: 'PATO ROSA',
    description: 'Plumas rosas, cresta y visor de color turquesa y chamarra morada. Discreción, ninguna.',
    cost: 150,
    palette: { ...DEFAULT_PALETTE, body: '#f58daf', dark: '#d96d92', shade: '#b85378', mask: '#25192c', pack: '#43243f', strap: '#602f54' },
    overlay: 'rose', accent: '#59d7dd', trim: '#ffd2df', metal: '#c8d9dc',
  },
  {
    id: 'ninja', name: 'PATO NINJA',
    description: 'Capucha y traje negros con cinta roja en la frente. Solo se le ven los ojos y el pico.',
    cost: 300,
    palette: { ...DEFAULT_PALETTE, body: '#292d37', dark: '#1d2028', shade: '#12151b', beak: '#d17a2d', beakDark: '#9a4d20', mask: '#090b0f', pack: '#11141a', strap: '#252a32' },
    overlay: 'ninja', accent: '#c93f43', trim: '#5a626d', metal: '#8e969c',
  },
  {
    id: 'undercover', name: 'PATO POLICÍA INFILTRADO',
    description: 'Gorra y uniforme azules, placa dorada y un bigote que convence a casi todos los guardias.',
    cost: 275,
    palette: { ...DEFAULT_PALETTE, body: '#4c6692', dark: '#344a72', shade: '#253654', mask: '#111a2a', pack: '#1d2a3d', strap: '#2b3c56' },
    overlay: 'undercover', accent: '#e0b84e', trim: '#8fb8d8', metal: '#aebbc2',
  },
  {
    id: 'pirate', name: 'PATO PIRATA',
    description: 'Sombrero café con calavera, parche en el ojo, camisa roja y cinturón de hebilla dorada.',
    cost: 225,
    palette: { ...DEFAULT_PALETTE, body: '#6b5040', dark: '#4f392f', shade: '#392820', mask: '#171217', pack: '#241915', strap: '#40291f' },
    overlay: 'pirate', accent: '#a83b35', trim: '#d7bd87', metal: '#c5943e',
  },
  {
    id: 'golden', name: 'PATO DORADO',
    description: 'Casco y armadura dorados, visor blanco y una pluma roja en lo alto. Brilla como lingote.',
    cost: 500,
    palette: { ...DEFAULT_PALETTE, body: '#ffd75c', dark: '#e7b93a', shade: '#bd8d24', beak: '#ffb44a', beakDark: '#c98220', mask: '#4b3614', pack: '#6a4e1c', strap: '#8a6727' },
    overlay: 'gold', accent: '#fff2a6', trim: '#f2ba3f', metal: '#ffe49a',
  },
  {
    id: 'king', name: 'PATO REY DEL PAN',
    description: 'Plumas blancas, corona con joyas y capa vino con cuello de armiño. Todo el pan es suyo.',
    cost: 750,
    palette: { ...DEFAULT_PALETTE, body: '#fff0b1', dark: '#e6c85e', shade: '#c29e34', mask: '#4a1526', pack: '#6d1830', strap: '#4a1222' },
    overlay: 'king', accent: '#7b2f8f', trim: '#f6f0df', metal: '#ffd861',
  },
  {
    id: 'maquinista', name: 'PATO MAQUINISTA',
    description: 'Gorra y overol de rayas azules, pañuelo rojo y botones de latón. Sabe dónde está el freno.',
    cost: 275,
    palette: { ...DEFAULT_PALETTE, body: '#7fa8e6', dark: '#567cc0', shade: '#3a5690', mask: '#22314f', pack: '#3a5690', strap: '#c98a2e' },
    overlay: 'engineer', accent: '#e8455a', trim: '#f4eefb', metal: '#f0c052',
  },
  {
    id: 'masa_madre', name: 'PATO MASA MADRE',
    description: 'Tapa de tela a cuadros con aro de latón y traje de masa amarrado con un cordel. Huele a pan.',
    cost: 0, gana: 'Se gana sacando a la Masa Madre del tren con sus cinco burbujas.',
    palette: { ...DEFAULT_PALETTE, body: '#f8e6c2', dark: '#dfbf8a', shade: '#b08a58', mask: '#5d4630', pack: '#8a5a3c', strap: '#653e2a' },
    overlay: 'dough', accent: '#e8455a', trim: '#fffaf0', metal: '#f0c052',
  },
  {
    id: 'mariachi', name: 'PATO MARIACHI',
    description: 'Sombrero de ala ancha con bordado de oro, traje negro de botonadura y moño rojo. Llega cantando.',
    cost: 0, gana: 'Gana 5 atracos, en el banco o en el tren.',
    palette: { ...DEFAULT_PALETTE, body: '#3a3550', dark: '#2a2640', shade: '#1b1830', mask: '#1b1526', pack: '#2a2640', strap: '#1b1830' },
    overlay: 'charro', accent: '#e8455a', trim: '#ffd45e', metal: '#f4eefb',
  },
  {
    id: 'catrin', name: 'PATO CATRÍN',
    description: 'Sombrero de copa con su flor, cara de calavera y chaleco lila. La elegancia no se pierde nunca.',
    cost: 0, gana: 'Gana un atraco en Difícil o en Loco.',
    palette: { ...DEFAULT_PALETTE, body: '#3d3654', dark: '#2b2640', shade: '#1d1830', mask: '#16121f', pack: '#2b2640', strap: '#1d1830' },
    overlay: 'catrin', accent: '#a07be0', trim: '#ffffff', metal: '#ff9a3d',
  },
  {
    id: 'samurai', name: 'PATO SAMURÁI',
    description: 'Casco vino con cuernos dorados y armadura de placas amarrada con cordones. Corta el pan al vuelo.',
    cost: 0, gana: 'Derrota 200 guardias con armas de cerca.',
    palette: { ...DEFAULT_PALETTE, body: '#a12c4a', dark: '#7a1f38', shade: '#561427', mask: '#2b2640', pack: '#561427', strap: '#3b0f1c' },
    overlay: 'samurai', accent: '#ffd45e', trim: '#fff3a8', metal: '#2b2640',
  },
  {
    id: 'luchador', name: 'PATO LUCHADOR',
    description: 'Máscara lila con vivos dorados y cinturón de campeón. Gana a dos de tres caídas.',
    cost: 0, gana: 'Derrota 30 jefes.',
    palette: { ...DEFAULT_PALETTE, body: '#a884e6', dark: '#7d59bd', shade: '#573c8c', mask: '#2b1d3e', pack: '#573c8c', strap: '#3d2a66' },
    overlay: 'lucha', accent: '#ffd45e', trim: '#dcc7ff', metal: '#e8455a',
  },
  {
    id: 'fantasma', name: 'PATO FANTASMA',
    description: 'Una sábana con dos hoyos y un parche rojo. Nadie vio entrar a nadie, y esa es la idea.',
    cost: 0, gana: 'Pasa 2 pisos completos sin que te toquen.',
    palette: { ...DEFAULT_PALETTE, body: '#f4f0e4', dark: '#d8d0be', shade: '#a89f8c', mask: '#16121f', pack: '#d8d0be', strap: '#a89f8c' },
    overlay: 'sabana', accent: '#ff6b7d', trim: '#ffffff', metal: '#c9c2b0',
  },
  {
    id: 'explorador', name: 'PATO EXPLORADOR',
    description: 'Casco de safari, pañuelo verde y binoculares al cuello. Encuentra la puerta que nadie ve.',
    cost: 0, gana: 'Encuentra 5 salas secretas.',
    palette: { ...DEFAULT_PALETTE, body: '#d9bf86', dark: '#b3955a', shade: '#846a3a', mask: '#4a3a20', pack: '#846a3a', strap: '#5f4a28' },
    overlay: 'safari', accent: '#4fa552', trim: '#f2e4bf', metal: '#2b2640',
  },
  {
    id: 'cientifico', name: 'PATO CIENTÍFICO',
    description: 'Pelo blanco alborotado, lentes verdes y bata con plumas en la bolsa. Todo lo combina con todo.',
    cost: 0, gana: 'Descubre 12 combinaciones.',
    palette: { ...DEFAULT_PALETTE, body: '#f2efe6', dark: '#d3ccbb', shade: '#a39a86', mask: '#2f4b2c', pack: '#d3ccbb', strap: '#a39a86' },
    overlay: 'lab', accent: '#5cc25a', trim: '#fffdf5', metal: '#4d6bc4',
  },
  {
    id: 'aviador', name: 'PATO AVIADOR',
    description: 'Gorro de cuero con lentes de vuelo y una bufanda roja al viento. Las alas ya las traía.',
    cost: 0, gana: 'Limpia 10 vagones del tren por el techo.',
    palette: { ...DEFAULT_PALETTE, body: '#8a5c38', dark: '#694228', shade: '#472b19', mask: '#2b1a10', pack: '#694228', strap: '#472b19' },
    overlay: 'flight', accent: '#e8455a', trim: '#f4eefb', metal: '#62d8ea',
  },
  {
    id: 'rosca', name: 'PATO ROSCA',
    description: 'Una rosca entera de sombrero, con su azúcar, su ate y el muñequito asomado en medio.',
    cost: 0, temporada: true, gana: 'Se gana juntando doce rebanadas de rosca, del 2 al 10 de enero.',
    palette: { ...DEFAULT_PALETTE, body: '#e79a45', dark: '#c06f2b', shade: '#86451f', mask: '#5a2f1a', pack: '#a4562a', strap: '#7a3f20' },
    overlay: 'rosca', accent: '#5fae52', trim: '#fffaf0', metal: '#e8455a',
  },
];

export function getSkin(id: string): DuckSkin {
  return SKINS.find(s => s.id === id) ?? SKINS[0];
}

/** Pisos totales de una run (el último es la Cámara del Pan Dorado) */
export const TOTAL_FLOORS = 6;
