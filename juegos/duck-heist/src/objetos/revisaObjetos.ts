// Los objetos hacen lo que dice su texto, sirven en todos los pisos y se llevan entre ellos. Se juegan con el motor de verdad.
import { RoomType } from '../game/constants';
import { ACTIVE_ITEMS, ITEMS, SYNERGIES, WEAPONS } from '../game/data';
import { damagePlayer, enterRoom, getContentOf, handleActiveItem, handleDash, makeEndlessRewards, shopPrice, startEndlessGame, startEndlessRound, type GameEngine } from '../game/engine';
import { applyMapItemEffects, visibleRoomKeys } from '../game/floorMap';
import { ACTIVE_RULES, getBuild } from '../game/itemRules';
import { eligiblePassives, pickPassive } from '../game/loot';
import { setGameRandomSeed } from '../game/random';
import type { Projectile } from '../game/types';
import { TREN } from '../tren/tren';
import { apunta, corre, guardia, mias, motorDe, vida, type Prueba } from '../atraco/pruebas';
import { combinaCon, conDeCerca, crece, diceDe, NO_EN_SIN_FIN, NO_EN_TREN, RONDAS_ESCUDO } from './objetos';

const P = 'quack_blaster';
const enPiso = (e: GameEngine, piso: number) => { e.map.floorIndex = piso; return e; };
const sinFin = () => { const e = motorDe(); e.gameMode = 'endless'; startEndlessGame(e); return e; };
const bala = (e: GameEngine, x: number, y: number, vx: number, vy: number) => { const b = { x, y, vx, vy, type: 'enemy_bullet', damage: 1, friendly: false, lifetime: 200, maxLifetime: 200, bounces: 0, piercing: false, boomerang: false, boomerangPhase: 0, hitEnemies: new Set(), burning: false, explode: 0, focusTarget: -1, focusTime: 0 } as Projectile; e.projectiles.push(b); return b; };
/** Lo que pega en `n` cuadros, con el guardia quieto enfrente. */
const pega = (e: GameEngine, n = 600, con = {}) => { const k = e.player.weapons[0]!.cerca, g = guardia(e, k ? 120 + k.alcance * .7 : 230, 176, { speed: 0, ...con }); corre(e, n, () => { g.x = (k ? 120 + k.alcance * .7 : 230) - g.size / 2; g.y = 176 - g.size / 2; e.player.x = 113; e.player.y = 168; apunta(e, 400, 176); }); return vida(g); };

export function revisaObjetos(prueba: Prueba) {
  prueba('objetos, cada uno tiene nombre propio y texto corto', () => {
    const t = [...Object.values(ITEMS), ...Object.values(ACTIVE_ITEMS)], visto = new Map<string, string>();
    return t.flatMap(i => { const r: string[] = [], otro = visto.get(i.name); if (otro) r.push(`${i.id} y ${otro} se llaman igual`); visto.set(i.name, i.id); if (!i.description || i.description.length > 84) r.push(`${i.id}: texto de ${i.description.length}`); return r; });
  });
  prueba('objetos, los de ataque nunca te dejan pegando menos, con la pistola y con la espada', () => {
    const mal: string[] = []; for (const arma of [P, 'bread_sword']) { const solo = pega(motorDe(arma)); for (const i of Object.values(ITEMS)) if (i.role === 'offense') { const v = pega(motorDe(arma, [i.id])) / solo; if (v < .96) mal.push(`${i.id} con ${arma}: ${v.toFixed(2)}`); } } return mal;
  });
  prueba('objetos, lo que pega por su cuenta pega más en cada piso', () => {
    const casos: [string, (e: GameEngine) => number][] = [
      ['mother_duck', e => { let m = 0; guardia(e, 190, 176); corre(e, 200, () => { for (const p of mias(e)) m = Math.max(m, p.damage); }); return m; }],
      ['garlic_bread', e => { const g = guardia(e, 150, 176, { speed: 0 }); corre(e, 130); return vida(g); }],
      ['steel_wings', e => { const g = guardia(e, 150, 176, { speed: 0 }); e.keys[e.bindings.moveRight] = true; handleDash(e); e.keys = {}; corre(e, 20); return vida(g); }],
      ['hot_sauce', e => { const g = guardia(e, 200, 176, { speed: 0 }); corre(e, 40, () => apunta(e, 200, 176)); e.mouseDown = false; corre(e, 60); const v = vida(g); corre(e, 61); return vida(g) - v; }],
    ];
    return casos.flatMap(([id, f]) => { const a = f(motorDe(P, [id])), b = f(enPiso(motorDe(P, [id]), 5)); return b < a * 2 || !a ? [`${id}: ${a} en el primero y ${b} en el sexto`] : []; });
  });
  prueba('objetos, las bombas y la onda también crecen, y ninguna lastima a quien la usa', () => {
    const f = (id: string, piso: number) => { const e = enPiso(motorDe(P), piso), g = guardia(e, 160, 176, { speed: 0 }), hp = e.player.hp; e.player.activeItem = id; e.player.activeItemCooldown = 0; e.mouseX = 300; e.mouseY = 176; handleActiveItem(e); if (id === 'remote_bomb') { e.player.activeItemCooldown = 0; handleActiveItem(e); } corre(e, 120); return [vida(g), e.player.hp < hp ? 1 : 0]; };
    return ['bread_bomb', 'megaphone', 'remote_bomb'].flatMap(id => { const [a, x] = f(id, 0), [b, y] = f(id, 5); return !a || b < a * 2 || x || y ? [`${id}: ${a} y ${b}${x || y ? ', y te lastima' : ''}`] : []; });
  });
  prueba('objetos, el fuego se suma: con dos cosas de fuego quema más', () => {
    const f = (items: string[]) => { const e = motorDe(P, items), g = guardia(e, 200, 176, { speed: 0 }); corre(e, 60, () => apunta(e, 200, 176)); return g.quema ?? 0; }, a = f(['hot_sauce']), b = f(['hot_sauce', 'toaster']); return (a !== 1 || b !== 1.5) && `uno ${a}, dos ${b}`;
  });
  prueba('objetos, los Tenis pirata pegan más mientras más corres', () => {
    const f = (i: string[]) => pega(motorDe(P, i)), a = f([]), b = f(['pirate_sneakers']), c = f(['pirate_sneakers', 'greasy_wings']); return (b < a * 1.03 || c < a * 1.2) && `sin nada ${a}, tenis ${b}, con alas ${c}`;
  });
  prueba('objetos, la Mayonesa pega más a los que van lentos', () => { const a = pega(motorDe(P)), b = pega(motorDe(P, ['tactical_mayo'])); return b < a * 1.1 && `${a} y ${b}`; });
  prueba('objetos, los Lentes polarizados hacen más fuerte cada crítico', () => {
    const f = (i: string[]) => { const e = motorDe(P, ['lucky_feather', ...i]), g = guardia(e, 200, 176, { speed: 0 }); let m = 0; corre(e, 900, () => { const h = g.hp; void h; apunta(e, 200, 176); for (const d of e.damageNumbers) if (d.crit) m = Math.max(m, d.value); }); return m; }, a = f([]), b = f(['polarized_glasses']); return (!a || b < a * 1.15) && `crítico de ${a} y de ${b}`;
  });
  prueba('objetos, el Pico de titanio pasa escudos', () => {
    const f = (i: string[]) => { const e = motorDe(P, i), g = guardia(e, 230, 176, { behavior: 'shielded', speed: 0, shieldAngle: Math.PI }); corre(e, 50, () => { g.shieldAngle = Math.PI; g.recover = 0; g.aguante = 0; apunta(e, 230, 176); }); return vida(g); }, a = f([]), b = f(['titanium_beak']); return (a > 0 || b <= 0) && `sin él ${a}, con él ${b}`;
  });
  prueba('objetos, el Pan bendito para balas mientras te rodea', () => {
    const f = (i: string[]) => { const e = motorDe(P, i); let paro = 0; for (let n = 0; n < 24; n++) { e.player.fireCooldown = 0; apunta(e, 400, 176); corre(e, 2); const a = n / 24 * 6.28, b = bala(e, 120 + Math.cos(a) * 42, 176 + Math.sin(a) * 42, -Math.cos(a) * 2, -Math.sin(a) * 2); e.player.iFrames = 999; corre(e, 14); if (!e.projectiles.includes(b)) paro++; e.projectiles.length = 0; } return paro; }, a = f([]), b = f(['blessed_bread']); return (a > 2 || b < 5) && `paró ${b} de 24; sin él ${a}`;
  });
  prueba('objetos, las Plumas en espiral buscan a un guardia', () => {
    const f = (i: string[]) => { const e = motorDe(P, i), g = guardia(e, 300, 110, { speed: 0 }); corre(e, 300, () => apunta(e, 400, 176)); return vida(g); }, a = f([]), b = f(['spiral_feathers']); return (a > 0 || b <= 0) && `a un lado de la mira: ${a} y ${b}`;
  });
  prueba('objetos, la Baguette infinita truena uno de cada ocho tiros y no te lastima', () => {
    const e = motorDe(P, ['infinite_baguette']), g = guardia(e, 150, 176, { speed: 0 }); let n = 0, visto = new Set<Projectile>(); corre(e, 900, () => { apunta(e, 150, 176); for (const p of mias(e)) if (!visto.has(p)) { visto.add(p); if (p.explode > 0) n++; } }); return (Math.abs(n - e.player.shotCounter / 8) > 1.2 || e.player.hp < e.player.maxHp || !vida(g)) && `${n} de ${e.player.shotCounter}; vida ${e.player.hp}`;
  });
  prueba('objetos, el Huevo rebotador voltea hacia un guardia', () => {
    const f = (i: string[]) => { const e = motorDe(P, i), g = guardia(e, 250, 300, { speed: 0 }); corre(e, 900, () => apunta(e, 120, 20)); return vida(g); }, a = f([]), b = f(['bouncing_egg']); return (a > 0 || b <= 0) && `tirando a la pared: ${a} y ${b}`;
  });
  prueba('objetos, el Imán de pan cura medio corazón con 100 migajas, una vez por sala', () => {
    const e = motorDe(P, ['bread_magnet']), c = getContentOf(e); e.player.hp = 2; const suelta = (n: number) => { c.pickups.push({ x: 122, y: 176, type: 'crumb', value: n, lifetime: 999 }); corre(e, 30); };
    suelta(60); const a = e.player.hp; suelta(60); const b = e.player.hp; suelta(150); return (a !== 2 || b !== 2.5 || e.player.hp !== 2.5) && `${a}, ${b} y ${e.player.hp}`;
  });
  prueba('objetos, las Migajas magnéticas recargan tu objeto solo peleando', () => {
    const f = (con: boolean) => { const e = motorDe(P, ['magnetic_crumbs']), c = getContentOf(e); if (con) guardia(e, 420, 60, { speed: 0 }); e.player.activeItem = 'bread_bomb'; e.player.activeItemCooldown = 400; for (let i = 0; i < 5; i++) c.pickups.push({ x: 122, y: 176, type: 'crumb', value: 1, lifetime: 999 }); corre(e, 30); return 400 - e.player.activeItemCooldown; }, a = f(false), b = f(true); return (a > 31 || b < 90) && `${a} y ${b}`;
  });
  prueba('objetos, lo que cura no se recarga esperando parado', () => Object.entries(ACTIVE_RULES).flatMap(([id, r]) => {
    const f = (con: boolean) => { const e = motorDe(P); if (con) guardia(e, 420, 60, { speed: 0 }); e.player.activeItem = id; e.player.activeItemCooldown = 500; corre(e, 120); return e.player.activeItemCooldown; }, sin = f(false), con = f(true); const cura = ['heal', 'food', 'chaos'].includes(r.action); return con > 385 || (cura ? sin !== 500 : sin > 385) ? [`${id}: sin guardias ${sin}, con guardias ${con}`] : [];
  }));
  prueba('objetos, el Pato de la suerte te salva una sola vez, con un corazón', () => {
    const e = motorDe(P, ['lucky_duck']); e.player.hp = .5; damagePlayer(e, 1); const a = e.player.hp; e.player.iFrames = 0; damagePlayer(e, 2); return (a !== 1 || e.player.hp > 0) && `${a} y ${e.player.hp}`;
  });
  prueba('objetos, el Casco de policía deja en la mitad el choque', () => { const f = (i: string[]) => { const e = motorDe(P, i), h = e.player.hp; damagePlayer(e, 1, 'contact', true); return h - e.player.hp; }; return (f([]) !== 1 || f(['stolen_helmet']) !== .5) && `${f([])} y ${f(['stolen_helmet'])}`; });
  prueba('objetos, los Guantes regresan casi todas las balas del esquive', () => {
    let n = 0; for (let i = 0; i < 40; i++) { const e = motorDe(P, ['goalkeeper_gloves'], 'G' + i); setGameRandomSeed('G' + i); e.keys[e.bindings.moveRight] = true; handleDash(e); e.keys = {}; const b = bala(e, 150, 176, -2, 0); corre(e, 6); if (b.friendly) n++; } return n < 18 && `${n} de 40`;
  });
  prueba('objetos, los mapas muestran lo que dicen y siguen sin abrir la bóveda', () => {
    const mal: string[] = []; for (let n = 0; n < 12; n++) { const nuevo = (i: string) => { const e = motorDe(P, [i], 'MAPA' + n); applyMapItemEffects(e, true); return { e, ve: visibleRoomKeys(e) }; }, hay = (e: GameEngine, t: RoomType) => [...e.map.rooms].filter(([, r]) => r.type === t).map(([k]) => k);
      const g = nuevo('stolen_gps'), l = nuevo('guard_glasses'), p = nuevo('bank_blueprint'), s = nuevo('informant'); if (!g.ve.has(g.e.map.bossKey) || hay(g.e, RoomType.SHOP).some(k => !g.ve.has(k))) mal.push('GPS'); if (!l.ve.has(l.e.map.bossKey)) mal.push('lentes'); if (hay(s.e, RoomType.SHOP).some(k => !s.ve.has(k))) mal.push('soplón');
      for (const k of hay(p.e, RoomType.SECRET)) if (!p.ve.has(k) || p.e.map.rooms.get(k)!.revealed) mal.push('plano y bóveda'); }
    return mal;
  });
  prueba('objetos, los descuentos son los que dicen', () => {
    const base = shopPrice(motorDe(), { cost: 40 }); return ([['crumpled_receipt', .85], ['clandestine_account', .8], ['informant', .85], ['stolen_coupon', .65], ['cloned_card', .25]] as const).filter(([i, v]) => Math.abs(shopPrice(motorDe(P, [i]), { cost: 40 }) - base * v) > 1).map(([i]) => i);
  });
  prueba('objetos, todas las armas combinan con algo y las combinaciones piden cosas que existen', () => [...Object.keys(WEAPONS).filter(w => !SYNERGIES.some(s => s.requires.includes(w))).map(w => `${w} no combina con nada`), ...SYNERGIES.flatMap(s => s.requires.filter(x => !WEAPONS[x] && !ITEMS[x] && !ACTIVE_ITEMS[x]).map(x => `${s.id} pide ${x}`))]);
  prueba('objetos, el aviso de qué combina sale con lo que traes y se calla si ya lo tienes', () => {
    const mal: string[] = []; for (const s of SYNERGIES) for (const id of s.requires) { const otro = s.requires.find(x => x !== id)!, e = WEAPONS[otro] ? motorDe(otro) : motorDe(id === 'egg_cannon' ? P : WEAPONS[id] ? 'egg_cannon' : P, [otro]); if (!combinaCon(e, id).some(c => c.id === s.id)) mal.push(`${s.id}: ${id} no avisa`); if (WEAPONS[id]) e.player.weapons[1] = { ...WEAPONS[id] }; else e.player.items.push(id); if (combinaCon(e, id).length) mal.push(`${s.id}: avisa de más`); }
    return mal;
  });
  prueba('objetos, lo que completa una combinación sale más, y lo raro sale menos', () => {
    const e = motorDe('baguette_launcher'), n: Record<string, number> = {}; setGameRandomSeed('PESOS'); for (let i = 0; i < 6000; i++) { e.offeredItems = []; const id = pickPassive(e)!; n[id] = (n[id] ?? 0) + 1; }
    const de = (r: number) => { const l = Object.values(ITEMS).filter(i => i.rarity === r && !combinaCon(e, i.id).length); return l.reduce((s, i) => s + (n[i.id] ?? 0), 0) / l.length; }; return (n.hot_sauce < de(ITEMS.hot_sauce.rarity) * 2 || de(1) < de(3) * 1.4 || de(3) < de(4) * 1.2) && `salsa ${n.hot_sauce}; por rareza ${[0, 1, 2, 3, 4].map(r => de(r).toFixed(0))}`;
  });
  prueba('objetos, con un arma de cerca se dice qué hace lo que es para tiros', () => { const e = motorDe('bread_sword'); return (!conDeCerca(e, 'butter') || !!conDeCerca(motorDe(P), 'butter') || !!conDeCerca(e, 'hot_sauce')) && 'avisa mal'; });

  // ---- Sin fin
  prueba('sin fin, las cajas nunca dan algo que ahí no sirve', () => {
    const e = sinFin(), mal = new Set<string>(), sale = new Set<string>(); for (const r of [3, 5, 7, 8, 10, 23, 45, 88]) { e.endless.round = r; for (let i = 0; i < 60; i++) { e.offeredItems = []; for (const o of makeEndlessRewards(e)) if (o.kind === 'item') { sale.add(o.itemId!); if (NO_EN_SIN_FIN.has(o.itemId!)) mal.add(o.itemId!); if (/piso|sala |tienda/i.test(o.description)) mal.add(`${o.itemId}: «${o.description}»`); } } }
    return [...mal, ...(sale.size < 40 ? [`solo salen ${sale.size} objetos`] : [])];
  });
  prueba('sin fin, todo lo que sí sale dice algo que pasa ahí', () => { const e = sinFin(); return eligiblePassives(e).filter(id => /piso|salas? |tienda|mapa|comida|migajas al|compra/i.test(diceDe(e, id))).map(id => `${id}: «${diceDe(e, id)}»`); });
  prueba('sin fin, los escudos de cada piso vuelven cada cinco rondas', () => {
    const e = sinFin(); startEndlessRound(e); e.player.items = ['eggshell', 'reinforced_shell', 'bread_helmet']; const hay = () => [e.player.shield, e.player.contactShield, +!!e.player.helmetShield].join(); const ve: Record<number, string> = {}; for (let r = e.endless.round + 1; r <= RONDAS_ESCUDO * 2 + 1; r++) { e.player.shield = e.player.contactShield = 0; e.player.helmetShield = false; startEndlessRound(e); ve[e.endless.round] = hay(); }
    return Object.entries(ve).filter(([r, v]) => v !== ((+r - 1) % RONDAS_ESCUDO ? '0,0,0' : '1,1,1')).map(([r, v]) => `ronda ${r}: ${v}`);
  });
  prueba('sin fin, lo que pega por su cuenta crece con la alerta', () => { const e = sinFin(); e.endless.alert = 0; const a = crece(e); e.endless.alert = 5; return (a !== 1 || crece(e) < 2.5) && `${a} y ${crece(e)}`; });
  prueba('tren, los mapas no salen', () => { const e = enPiso(motorDe(), TREN), l = eligiblePassives(e); return [...NO_EN_TREN].filter(i => l.includes(i)); });
  prueba('objetos, un atraco guardado antes sigue contando lo suyo', () => { const e = motorDe(P, ['bread_magnet', 'extra_butter']); delete e.player.imanVa; delete e.player.imanSala; enterRoom(e, e.currentKey, null); getContentOf(e).pickups.push({ x: e.player.x + 7, y: e.player.y + 8, type: 'crumb', value: 120, lifetime: 999 }); e.player.hp = 1; corre(e, 30); return (e.player.hp !== 1.5 || getBuild(e.player).bounces !== 1) && `${e.player.hp}`; });
}
