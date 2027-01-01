// Las 17 combinaciones hacen lo que dice su texto: se juegan con las dos piezas y con cada una sola.
import { DASH_DURATION } from '../game/constants';
import { SYNERGIES, WEAPONS } from '../game/data';
import { getContentOf, handleActiveItem, handleDash, type GameEngine } from '../game/engine';
import type { Pickup, Projectile } from '../game/types';
import { unGolpe } from './revisaCerca';
import { apunta, corre, guardia, mias, motorDe, vida, type Prueba } from './pruebas';

const P = 'quack_blaster';
/** Lo que sale en cada disparo, tal como nace, hasta juntar `n` disparos. */
function tiros(e: GameEngine, n: number, cada?: () => void): Projectile[][] {
  const r: Projectile[][] = []; let va = new Set(e.projectiles), c = e.player.shotCounter;
  corre(e, 4000, () => { apunta(e, 480, 176); cada?.(); const sale = mias(e).filter(p => !va.has(p) && p.sourceWeapon === e.player.weapons[0]!.id); if (e.player.shotCounter > c) { r.push(sale.filter(p => p.maxLifetime - p.lifetime <= 2).map(p => ({ ...p }))); c = e.player.shotCounter; } va = new Set(e.projectiles); return r.length >= n; });
  e.mouseDown = false; return r;
}
/** Mide lo mismo con las dos piezas y con cada una sola. */
const trio = (arma: string, item: string, mide: (e: GameEngine) => number) => [mide(motorDe(arma, [item])), mide(motorDe(arma)), mide(motorDe(P, [item]))];
const dos = (a: string, b: string, mide: (e: GameEngine) => number) => [mide(motorDe(P, [a, b])), mide(motorDe(P, [a])), mide(motorDe(P, [b]))];
/** Balas de los patitos en `n` cuadros con un guardia cerca. */
const patitos = (e: GameEngine, n = 600) => { guardia(e, 190, 176); let va = new Set<Projectile>(), s = 0; corre(e, n, () => { for (const p of mias(e)) if (!va.has(p) && !p.sourceWeapon) s++; va = new Set(e.projectiles); }); return s; };
const fuego = (e: GameEngine) => getContentOf(e).puddles.filter(p => p.kind === 'fire');

const PRUEBAS: Record<string, () => string | string[] | false | undefined> = {
  infernal_bread: () => { const area = (e: GameEngine) => { guardia(e, 260, 176); let m = 0; corre(e, 260, () => { apunta(e, 260, 176); m = Math.max(m, ...fuego(e).map(p => (p.radius ?? 0) ** 2 * p.life)); }); return m; };
    const [j, a] = trio('baguette_launcher', 'hot_sauce', area); return (a > 0 || j < 44 ** 2 * 270) && `charco ${j}, sin salsa ${a}`; },
  twin_yolk: () => { const e = motorDe('golden_egg_revolver', ['double_yolk']), t = tiros(e, 12), solos = t.filter(x => x.length < 2).length, s = tiros(motorDe(P, ['double_yolk']), 12).filter(x => x.length > 1).length;
    const par = t.find(x => x.length > 1); if (solos || s > 9) return `${solos} de 12 tiros salen solos (con la pistola, ${s} dobles)`; return par && par[1].damage > par[0].damage * .6 && 'el segundo huevo pega igual que el primero'; },
  garlic_duckling: () => { const aura = (e: GameEngine) => { corre(e, 2); for (const c of e.player.companions) c.cooldown = 999; const g = guardia(e, 260, 176); corre(e, 200, () => { e.player.x = 113; for (const c of e.player.companions) { c.x = 244; c.y = 168; } }); return vida(g); };
    const [j, a, b] = dos('garlic_bread', 'mother_duck', aura); return (j < 6 || a > 0 || b > 0) && `daño junto al patito ${j}; ajo solo ${a}, mamá pata sola ${b}`; },
  magnet_beak: () => { const viaja = (e: GameEngine) => { const c = getContentOf(e), q: Pickup = { x: 460, y: 176, type: 'crumb', value: 1, lifetime: 99999 }; e.map.rooms.get(e.currentKey)!.cleared = false; c.pickups.push(q); guardia(e, 60, 60); corre(e, 60); return c.pickups.includes(q) ? 460 - q.x : 347; };
    const [j, a, b] = dos('magnetic_crumbs', 'golden_beak', viaja); return (j < 100 || a > 5 || b > 5) && `se acerca ${j.toFixed(0)}; solas ${a.toFixed(0)} y ${b.toFixed(0)}`; },
  steel_storm: () => { const pasa = (e: GameEngine) => { const g = [180, 215, 250, 285, 320].map(x => guardia(e, x, 176)); tiros(e, 1); corre(e, 60); return g.filter(x => vida(x) > 0).length; };
    const [j, a, b] = trio('feather_gun', 'steel_feathers', pasa); return (j < 5 || a > 1 || b > 2) && `una pluma toca a ${j}; sin las plumas de acero ${a}, la pistola con ellas ${b}`; },
  rubber_butter: () => { const bota = (e: GameEngine) => tiros(e, 1)[0][0].bounces; const [j, a, b] = trio('rubber_duck_cannon', 'industrial_butter', bota); return j !== a + 3 && `rebota ${j}; cañón solo ${a}, mantequilla sola ${b}`; },
  wet_laser: () => { const lento = (e: GameEngine) => { const g = guardia(e, 260, 176); corre(e, 20, () => apunta(e, 260, 176)); return g.slowTimer > 0 ? g.slowPower ?? 0 : 0; };
    const [j, a, b] = trio('quack_laser', 'wet_bread', lento); return (j < .5 || j < a * 1.5) && `frena ${j}; láser solo ${a}, pan mojado solo ${b}`; },
  hot_quack: () => { const quema = (e: GameEngine) => { const g = guardia(e, 190, 176); e.player.activeItem = 'emergency_quack'; e.player.activeItemCooldown = 0; handleActiveItem(e); return g.burn; }; const [j, a, b] = dos('ultra_quack', 'hot_sauce', quema); return (j < 120 || a > 0 || b > 0) && `quema ${j}; solas ${a} y ${b}`; },
  twin_companion: () => { const [j, a] = dos('pocket_duck', 'double_yolk', e => patitos(e)); return j < a * 1.9 && `dispara ${j} balas y sin la yema ${a}`; },
  phantom_dash: () => { const lejos = (e: GameEngine) => { const x = e.player.x; e.keys[e.bindings.moveRight] = true; handleDash(e); e.keys = {}; corre(e, DASH_DURATION); return e.player.x - x; }, libre = (e: GameEngine) => { handleDash(e); let n = 0; corre(e, 120, () => { if (e.player.iFrames > 0) n++; }); return n; };
    const [l, l1, l2] = dos('turbo_feather', 'ghost_feather', lejos), [t, t1, t2] = dos('turbo_feather', 'ghost_feather', libre); return (l < Math.max(l1, l2) * 1.08 || t < Math.max(t1, t2) + 8) && `llega a ${l.toFixed(0)} (solas ${l1.toFixed(0)} y ${l2.toFixed(0)}), sin daño ${t} cuadros (solas ${t1} y ${t2})`; },
  nuclear_bread: () => { const alcanza = (e: GameEngine) => { const g = [0, 30, 55, 80, 125].map(d => guardia(e, 260, 176 + d, { size: 10 })); corre(e, 90, i => { apunta(e, 260, 176, i < 5); }); return g.filter(x => vida(x) > 0).length * 10 + (g[1].slowTimer > 0 ? 1 : 0); };
    const [j, a] = trio('baguette_launcher', 'uranium_bread', alcanza); return (j < a + 10 || j % 10 !== 1 || a % 10 !== 0) && `alcanza ${j}, sin uranio ${a}`; },
  coffee_feathers: () => { const cuantas = (id: string, items: string[]) => { const e = motorDe(id, items); corre(e, 300, () => apunta(e, 480, 176)); return e.player.shotCounter; }; const j = cuantas('feather_gun', ['oxxo_coffee']), a = cuantas('feather_gun', []), g = cuantas('feather_gun', ['gas_coffee']); return (j < a * 1.45 || j < g * 1.2) && `${j} plumas; sin café ${a}; con otro café igual de fuerte ${g}`; },
  steel_ghost: () => { const pega = (e: GameEngine) => { const g = guardia(e, 150, 176); e.keys[e.bindings.moveRight] = true; handleDash(e); e.keys = {}; corre(e, 20); return vida(g); }; const [j, a, b] = dos('steel_wings', 'ghost_feather', pega); return (j !== 24 || a !== 12 || b !== 0) && `pega ${j}; solas ${a} y ${b}`; },
  sticky_quack: () => { const junta = (e: GameEngine) => { const g = guardia(e, 260, 176); let n = 0, v = 0; corre(e, 200, () => { apunta(e, 260, 176); if (vida(g) > v) { v = vida(g); n++; } return n >= 3; }); return g.stickyStacks ?? 0; }; const [j, a, b] = trio('quack_laser', 'sticky_honey', junta); return (j < b * 1.9 || a > 0) && `tres toques juntan ${j}; con la pistola ${b}`; },
  french_inferno: () => { const todas = (e: GameEngine) => { let n = 0; for (let i = 0; i < 8; i++) { const c = getContentOf(e); c.enemies.length = c.puddles.length = 0; guardia(e, 220, 176); tiros(e, 1); e.projectiles.splice(1); corre(e, 60, () => !e.projectiles.length); if (fuego(e).length) n++; } return n; }; const [j, a] = trio('baguette_launcher', 'burnt_bread', todas); return (j < 8 || a > 0) && `${j} de 8 dejan fuego; sin pan quemado ${a}`; },
  duck_gang: () => { const [j, a, b] = dos('pocket_duck', 'bodyguard_duck', e => patitos(e)); return (j < a * 2 || b > 0) && `disparan ${j}; sin guardaespaldas ${a}, guardaespaldas solo ${b}`; },
  whirl_bread: () => { const espalda = (e: GameEngine) => { const g = guardia(e, 90, 176); unGolpe(e, 400, 176); return vida(g); }; const [j, a, b] = trio('bread_sword', 'double_yolk', espalda); return (!j || a > 0 || b > 0) && `el primer tajo, a la espalda, pega ${j}; espada sola ${a}, yema sola ${b}`; },
  ronin: () => { const tras = (e: GameEngine) => { const g = guardia(e, 156, 176, { isBoss: true, size: 20 }); let menos = 1e9; for (let i = 0; i < 6; i++) { e.player.dashCooldown = 0; handleDash(e); corre(e, 30); e.player.x = 113; e.player.y = 168; const h = g.hp; unGolpe(e, 400, 176); menos = Math.min(menos, h - g.hp); } return menos; };
    const [j, a] = trio('quack_katana', 'ghost_feather', tras); return j < a * 1.7 && `tras esquivar pega ${j}; sin la pluma ${a}`; },
  butter_quake: () => { const charcos = (e: GameEngine) => { unGolpe(e, 400, 176); return getContentOf(e).puddles.filter(p => p.kind === 'huevo').length; }; const [j, a, b] = trio('dough_hammer', 'butter', charcos); return (!j || a > 0 || b > 0) && `deja ${j} charcos; martillo solo ${a}, mantequilla sola ${b}`; },
  extra_butter: () => { const salen = (e: GameEngine) => { let max = 0; apunta(e, 400, 176); corre(e, 200, () => { max = Math.max(max, mias(e).filter(p => p.type === 'palomita').length); }); return max; }; const [j, a] = trio('popcorn_pot', 'industrial_butter', salen); return j < a * 1.7 && `salen ${j} palomitas; sin mantequilla ${a}`; },
  duck_rain: () => { const e = motorDe('rubber_duck_cannon', ['double_yolk']), t = tiros(e, 40).filter(x => x.length > 1); return !t.length ? 'ningún patito salió doble' : t.filter(x => x[1].bounces !== x[0].bounces + 1).map(x => `el doble rebota ${x[1].bounces} y el primero ${x[0].bounces}`); },
};

export function revisaCombos(prueba: Prueba) {
  for (const s of SYNERGIES) prueba(`Combinación ${s.name}: ${s.flavor}`, () => PRUEBAS[s.id] ? PRUEBAS[s.id]() : 'no tiene prueba');
  prueba('Una combinación se apaga al soltar una de sus piezas', () => {
    const e = motorDe('rubber_duck_cannon', ['industrial_butter']), con = tiros(e, 1)[0][0].bounces; e.player.items = []; corre(e, 200); const sin = tiros(e, 1)[0][0].bounces;
    return (con !== 6 || sin !== 3) && `rebotaba ${con} y al soltar la mantequilla ${sin}`;
  });
  prueba('Pan mojado o mayonesa nunca hacen al láser menos lento', () => {
    const lento = (items: string[]) => { const e = motorDe('quack_laser', items), g = guardia(e, 260, 176); corre(e, 20, () => apunta(e, 260, 176)); return g.slowPower ?? 0; }, solo = lento([]);
    return ['wet_bread', 'tactical_mayo', 'sticky_honey'].filter(i => lento([i]) < solo).map(i => `${i}: ${lento([i])} contra ${solo}`);
  });
  prueba('Lo lento se quita: no queda guardado para el siguiente impacto', () => {
    const e = motorDe('quack_laser', ['sticky_honey']), g = guardia(e, 260, 176); corre(e, 90, () => apunta(e, 260, 176)); e.mouseDown = false; corre(e, 260); e.player.items = []; g.stickyStacks = 0; corre(e, 6, () => apunta(e, 260, 176));
    return (g.slowPower ?? 0) > .35 && `sigue en ${g.slowPower}`;
  });
  const LOCOS = ['double_barrel', 'double_yolk', 'triple_yolk', 'spiral_feathers', 'industrial_butter', 'bouncing_egg', 'uranium_bread', 'steel_feathers', 'hot_sauce', 'oxxo_coffee', 'gas_coffee'];
  prueba('Todo junto no se atora ni se multiplica: 20 s con cada arma', () => Object.keys(WEAPONS).flatMap(id => {
    const e = motorDe(id, LOCOS), edad = new Map<Projectile, number>(); let max = 0, viejo = 0; for (const [x, y] of [[300, 90], [420, 176], [300, 270]]) guardia(e, x, y);
    corre(e, 1200, i => { apunta(e, 300 + 120 * Math.cos(i / 40), 176 + 90 * Math.sin(i / 40)); e.player.hp = e.player.maxHp; const m = mias(e); max = Math.max(max, m.length); for (const p of m) { const n = (edad.get(p) ?? 0) + 1; edad.set(p, n); viejo = Math.max(viejo, n); } for (const p of edad.keys()) if (!e.projectiles.includes(p)) edad.delete(p); });
    return [max > 220 && `${id}: ${max} balas a la vez`, viejo > 360 && `${id}: una bala dura ${(viejo / 60).toFixed(1)} s`].filter(Boolean) as string[];
  }));
}
