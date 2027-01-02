// Lo que hace que un objeto sirva todo el atraco y se lleve con los demás: cuánto crece por piso, el fuego que se suma,
// qué no sale en cada modo, qué tan seguido sale cada uno y con qué combina. Sus números están en itemRules.ts y expansion.ts.
import { ACTIVE_ITEMS, ITEMS, SYNERGIES, WEAPONS } from '../game/data';
import { getBuild, type BuildEffects } from '../game/itemRules';
import type { Enemy, GameEngine } from '../game/types';
import { equivale, esTren } from '../tren/tren';

/**
 * Cuánto pega lo que pega por su cuenta (patitos, ajo, fuego, bombas, esquive) según dónde vas. Sube igual que la vida de los
 * guardias: si no, lo que en el piso 1 tumba a alguien en el piso 6 ya no se siente. En Sin fin sube con la alerta.
 */
export function crece(e: GameEngine): number {
  const f = e.gameMode === 'endless' ? Math.min(8, e.endless.alert * 1.2) : equivale(e.map.floorIndex);
  return 1 + .22 * f + .022 * f * f;
}
/** Un golpe de esos, ya crecido. */
export const golpeQueCrece = (e: GameEngine, n: number) => Math.max(1, Math.round(n * crece(e)));

// ---- el fuego
const DE_FUEGO = ['hot_sauce', 'burnt_bread', 'spicy_egg', 'toaster'];
/** Qué tan fuerte quema lo que prendes: cada cosa de fuego que traigas suma la mitad. */
export function poderFuego(e: GameEngine): number {
  const p = e.player, w = p.weapons[p.activeWeapon] ?? p.weapons[0], n = DE_FUEGO.filter(id => p.items.includes(id)).length + (w && (w.id === 'brulee_torch' || w.hace?.quema) ? 1 : 0);
  return crece(e) * (1 + .5 * Math.max(0, n - 1));
}
/** Prende a un guardia. Se queda con el fuego más fuerte mientras dure. */
export function prende(g: Enemy, cuadros: number, poder: number) { g.quema = Math.max(g.burn > 0 ? g.quema ?? 1 : 0, poder); g.burn = Math.max(g.burn, cuadros); }
/** Lo que le hace el fuego cada medio segundo. */
export const ardor = (g: Enemy) => Math.max(1, Math.round(2 * (g.quema ?? 1)));

// ---- correr
/** Los Tenis pirata: corres más, pegas más. Cuenta también lo que te da el esquive. */
export function porCorrer(p: GameEngine['player'], b: BuildEffects) { return b.corre ? 1 + Math.min(.3, Math.max(0, b.speed - 1 + (p.dashHasteTimer > 0 ? b.dashHaste : 0)) * .7) : 1; }

// ---- las armas de cerca
/** Una espada no rebota ni atraviesa: lo que en las demás armas da rebotes, aquí da fuerza. */
export const deCerca = (b: BuildEffects) => (1 + .1 * Math.min(4, b.bounces) + .15 * Math.min(3, b.penetration) + (b.fifthBounce ? .1 : 0)) * (b.bounceDamage && b.bounces ? 1 + b.bounceDamage * .5 : 1);
const PARA_CERCA: Record<string, string> = {
  butter: 'pega 10 % más.', industrial_butter: 'pega 10 % más.', extra_butter: 'pega 20 % más.', bouncing_egg: 'pega 10 % más.', steel_feathers: 'pega 15 % más.',
  titanium_beak: 'pega 15 % más y ningún escudo la para.', aerodynamic_feather: 'llega más lejos y pega 8 % más.', double_barrel: 'pega 40 % más.', double_yolk: 'uno de cada cinco golpes pega 60 % más.',
  triple_yolk: 'uno de cada cuatro golpes pega 50 % más y abre más.', blessed_bread: 'pega 30 % más.', spiral_feathers: 'pega 20 % más.', uranium_bread: 'llega más lejos y pega 50 % más.', infinite_baguette: 'uno de cada ocho golpes explota.',
};
/** Qué hace este objeto con un arma de cerca, si no es lo que dice su texto. */
export function conDeCerca(e: GameEngine, id: string): string | undefined { const p = e.player, w = p.weapons[p.activeWeapon] ?? p.weapons[0]; return w?.cerca && PARA_CERCA[id] ? `Con tu arma: ${PARA_CERCA[id]}` : undefined; }

// ---- dónde sale cada uno
/** En Sin fin no hay mapa, ni tiendas, ni pisos, ni comida en el suelo, y las migajas sobran. */
export const NO_EN_SIN_FIN = new Set([
  'vault_map', 'stolen_map', 'bank_blueprint', 'stolen_gps', 'stained_map', 'guard_glasses', 'informant', // mapas
  'clandestine_account', 'stolen_coupon', 'crumpled_receipt', 'cloned_card', // tiendas
  'crumb_bag', 'stolen_backpack', 'overdraft_card', 'broken_alarm', 'portable_alarm', 'golden_beak', 'stolen_wallet', 'bottomless_bag', 'copper_feather', // migajas
  'bread_bag', 'suspicious_seeds', 'grandma_container', 'wholegrain', 'honey_bread', 'chocolate_bread', // comida
  'fake_id', 'faulty_alarm', // la alerta y las salas especiales
]);
/** En Puros jefes tampoco hay guardias que tumbar: fuera lo que se activa cuando cae uno. */
export const NO_EN_PUROS = new Set([...NO_EN_SIN_FIN, 'infinite_quack', 'radioactive_crumbs', 'pond_water', 'wanted_duck']);
/** El tren es una fila de vagones: un mapa no dice nada que no sepas. */
export const NO_EN_TREN = new Set(['vault_map', 'stolen_map', 'bank_blueprint', 'stolen_gps']);
/** ¿Este objeto sirve de algo donde estás? */
export const sirve = (e: GameEngine, id: string) => e.gameMode === 'endless' ? !(e.endless.jefes ? NO_EN_PUROS : NO_EN_SIN_FIN).has(id) : !(esTren(e.map.floorIndex) && NO_EN_TREN.has(id));
/** Cada cuántas rondas vuelven los escudos que en el banco vuelven en cada piso. */
export const RONDAS_ESCUDO = 5;
/** Los que en Sin fin hacen lo mismo con otras cosas: el mercado en lugar de la tienda, los panes de las cajas en lugar de la comida. */
const EN_SIN_FIN: Record<string, string> = {
  bank_debt: '+30% daño. En el mercado todo cuesta 30% más.', wanted_duck: '+20% velocidad. +12% enemigos élite.', expired_bread: '+25% cadencia de disparo. Curarte rinde 25% menos.',
};
/** El texto del objeto, dicho para el modo en que juegas. */
export function diceDe(e: GameEngine | undefined, id: string): string {
  const t = (ITEMS[id] ?? ACTIVE_ITEMS[id])?.description ?? ''; if (e?.gameMode !== 'endless') return t; if (EN_SIN_FIN[id]) return EN_SIN_FIN[id];
  return t.replace(/de cada piso|por piso|en cada piso/g, `cada ${RONDAS_ESCUDO} rondas`).replace(/de cada sala/g, 'de cada ronda').replace(/una vez por sala/g, 'una vez por ronda');
}

// ---- con qué combina
export interface Pareja { id: string; nombre: string; con: string; hace: string }
const lleva = (e: GameEngine, id: string) => e.player.items.includes(id) || e.player.weapons.some(w => w?.id === id);
const pareja = (s: typeof SYNERGIES[number], id: string): Pareja => { const con = s.requires.find(x => x !== id)!; return { id: s.id, nombre: s.name, con: (WEAPONS[con] ?? ITEMS[con] ?? ACTIVE_ITEMS[con]).name, hace: s.flavor }; };
/** Las combinaciones que se arman si te llevas esto, con lo que ya traes. */
export function combinaCon(e: GameEngine, id: string): Pareja[] {
  if (lleva(e, id)) return [];
  return SYNERGIES.filter(s => s.requires.includes(id) && s.requires.every(x => x === id || lleva(e, x))).map(s => pareja(s, id));
}

/** Las que ya tienes armadas con esto que llevas. */
export const yaCombina = (e: GameEngine, id: string): Pareja[] => lleva(e, id) ? SYNERGIES.filter(s => s.requires.includes(id) && s.requires.every(x => lleva(e, x))).map(s => pareja(s, id)) : [];

// ---- qué tan seguido sale
const PESO = [1.2, 1, .85, .5, .28];
/** Mientras más raro, menos sale; la suerte empuja lo raro, y lo que completa una combinación sale tres veces más. */
export function peso(e: GameEngine, id: string): number {
  const r = ITEMS[id]?.rarity ?? 1, suerte = getBuild(e.player).rarityLuck;
  return PESO[Math.max(0, Math.min(4, r))] * (r >= 2 ? 1 + suerte * (r >= 3 ? 4 : 2) : 1) * (combinaCon(e, id).length ? 3 : 1);
}
