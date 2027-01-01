// Equilibrio: limpiar una sala no regala objetos, y el arma con la que se empieza es la peor de todas. Con el motor de verdad.
import { CANVAS_WIDTH, GameState, OBSTACLE_BASE, RoomType, TILE_SIZE as T } from '../game/constants';
import { WEAPONS, type WeaponDef } from '../game/data';
import { getContentOf, updateEngine } from '../game/engine';
import { setGameRandomSeed } from '../game/random';
import { BANDA } from '../banda/banda';
import { corre, guardia, motorDe, type Prueba } from './pruebas';
import { pon } from './revisaGuardias';
import { entreGuardias } from './tactica';

const sala = (e: ReturnType<typeof motorDe>) => e.map.rooms.get(e.currentKey)!;

/** A qué distancia se mide cada una: las de cerca, pegadas; el soplete, a lo que llega; las demás, a media sala. */
const aDonde = (id: string): [number, number] => { const k = WEAPONS[id].cerca; return k ? [k.alcance * .6, k.alcance * .95] : id === 'brulee_torch' ? [40, 65] : [80, 140]; };
/** Lo que pega en promedio a las dos distancias a las que se usa. */
export const pegaDe = (id: string, caso: Caso, de?: WeaponDef, semilla?: string) => { const [a, b] = aDonde(id), k = caso === 'lejos' ? WEAPONS[id].cerca ? 1.3 : 1.5 : 1; return (pega(id, caso, a * k, 1, semilla, de) + pega(id, caso, b * k, 1, semilla, de)) / 2; };
/** Además de uno, tres juntos y un jefe: tres en `fila`, uno detrás de otro, y uno `lejos`. Los últimos dos son para medir el taller. */
export type Caso = 'uno' | 'tres' | 'jefe' | 'fila' | 'lejos';
/** Cuánto pega por segundo cada arma: `uno` contra un guardia que camina de lado, `tres` contra tres juntos, `jefe` contra uno grande. */
function pega(arma: string, caso: Caso, lejos: number, fuerza = 1, semilla = 'ATRACO1', de?: WeaponDef): number {
  const e = motorDe(arma, [], semilla), c = getContentOf(e), p = e.player, grande = caso === 'jefe', size = grande ? 40 : 16, w = de ?? WEAPONS[arma], cx = CANVAS_WIDTH / 2, cy = 176;
  if (de) p.weapons[0] = { ...de };
  const l = (caso === 'tres' ? [[0, 0], [26, -12], [22, 16]] : caso === 'fila' ? [[0, 0], [24, 0], [48, 0]] : [[0, 0]]).map(([x, y]) => ({ x, y, g: guardia(e, cx, cy, { size, speed: 0 }) })); let antes = 0;
  const donde = (t: number) => Math.sin(t * (grande ? .55 : 1.1)) * 34; p.x = cx - lejos - 7; p.y = cy - 8; p.damageMultiplier = fuerza;
  for (let f = 0; f < 60 * 12; f++) {
    const t = f / 60; for (const { x, y, g } of l) { g.x = cx + x - size / 2; g.y = cy + y + donde(t) - size / 2; g.vx = g.vy = 0; g.hp = Math.max(g.hp, 5e5); if (arma === 'toothpick_crossbow') g.stunned = 0; } p.x = cx - lejos - (grande && w.cerca ? 12 : 0) - 7; p.y = cy - 8 + (w.cerca ? donde(t) : 0); p.vx = p.vy = 0; p.iFrames = 60;
    e.mouseX = cx; e.mouseY = cy + donde(t + (w.rayo || w.cerca ? 0 : lejos / w.projectileSpeed / 60)); e.mouseDown = true; updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING; c.pickups.length = 0; if (f === 119) antes = e.run.dmgDealt;
  }
  return (e.run.dmgDealt - antes) / 10;
}

export function revisaEquilibrio(prueba: Prueba) {
  for (const tipo of [RoomType.COMBAT, RoomType.CHALLENGE]) prueba(`equilibrio, limpiar una sala de ${tipo === RoomType.COMBAT ? 'pelea' : 'reto'} no deja objetos`, () => {
    const mal: string[] = [];
    for (const [items, modo] of [[[], undefined], [['broken_alarm', 'portable_alarm'], 'alarm']] as const) {
      const e = motorDe('quack_blaster', [...items]), s = sala(e), c = getContentOf(e); s.type = tipo; s.modifier = modo; e.alert = 100; let migajas = 0;
      for (let n = 0; n < 250; n++) { s.cleared = false; c.clearCounted = c.perfectAwarded = false; c.damaged = n % 2 > 0; c.challenge = tipo === RoomType.CHALLENGE ? n % 4 > 1 ? 'alarm' : 'flawless' : undefined; c.alarmTimer = 0; c.pickups.length = 0; corre(e, 2); if (!s.cleared) return 'la sala no se limpió'; migajas += c.pickups.reduce((o, q) => o + (q.type === 'crumb' ? q.value : 0), 0); }
      if (c.items.length) mal.push(`${items.length ? 'con las alarmas' : 'sin nada encima'} salieron ${c.items.length} en 250`);
      if (items.length && migajas < 250 * 8 && tipo === RoomType.COMBAT) mal.push(`las alarmas prometen migajas y dieron ${migajas} en 250 salas`);
    }
    return mal;
  });
  prueba('equilibrio, ganarle a la patrulla del interrogatorio tampoco deja objetos', () => {
    const e = motorDe(), s = sala(e), c = getContentOf(e); s.type = RoomType.EVENT; c.event = { kind: 'interrogation', x: 300, y: 170, used: true, selected: 1, message: '' }; s.cleared = false; corre(e, 2); return !s.cleared ? 'no se limpió' : c.items.length > 0 && 'dejó un objeto';
  });
  prueba('equilibrio, ningún guardia suelta objetos al caer, tampoco los de élite', () => {
    const e = motorDe('golden_egg_revolver'), c = getContentOf(e); let caidos = 0;
    for (let n = 0; n < 300; n++) { const g = guardia(e, e.player.x + 50, e.player.y + 8, { hp: 1, maxHp: 1, elite: true }); e.player.fireCooldown = 0; e.player.iFrames = 60; e.mouseX = g.x + 8; e.mouseY = g.y + 8; e.mouseDown = true; corre(e, 30, () => !c.enemies.length); if (!c.enemies.length) caidos++; c.enemies.length = 0; c.pickups.length = 0; }
    return caidos < 290 ? `solo cayeron ${caidos}` : c.items.length > 0 && `${c.items.length} objetos en ${caidos} guardias`;
  });
  prueba('equilibrio, el arma con la que se empieza es la que menos pega: a uno, a varios y a los jefes', () => {
    const mal: string[] = [], base = 'quack_blaster';
    for (const caso of ['uno', 'tres', 'jefe'] as const) { const de = (a: string) => pegaDe(a, caso), suya = de(base); for (const id of Object.keys(WEAPONS)) { if (id === base) continue; const v = de(id); if (v < suya * 1.15) mal.push(`${WEAPONS[id].name.toLowerCase()} a ${caso}: ${v.toFixed(1)} y la primera ${suya.toFixed(1)}`); } }
    return mal;
  });
  prueba('equilibrio, las barras de la primera arma también son las más bajas', () => Object.values(WEAPONS).filter(w => w.id !== 'quack_blaster' && w.bars.dmg + w.bars.rate <= WEAPONS.quack_blaster.bars.dmg + WEAPONS.quack_blaster.bars.rate).map(w => w.name.toLowerCase()));
  prueba('equilibrio, pegar 10 % más fuerte se nota con cualquier arma, también con las de golpe chico', () => Object.keys(WEAPONS).flatMap(id => {
    const con = (x: number) => ['FUERZA', 'FUERZA2', 'FUERZA3', 'FUERZA4'].reduce((o, s) => { setGameRandomSeed(s); return o + pega(id, 'jefe', aDonde(id)[0], x, s); }, 0), r = con(1.1) / con(1);
    return r < 1.06 || r > 1.14 ? [`${id}: ×${r.toFixed(3)}`] : [];
  }));
  prueba('equilibrio, nadie de la banda empieza con un arma mejor que la misma encontrada', () => BANDA.filter(b => b.pega > 1).map(b => `${b.id}: ×${b.pega}`));
  prueba('guardias, con un mueble en medio no gasta el tiro: camina hasta verte y entonces dispara', () => {
    const mal: string[] = [];
    for (const type of ['policia_pato', 'policia_escopeta', 'policia_francotirador', 'policia_capitan', 'banker_chicken']) {
      const e = motorDe(), s = sala(e); for (let y = 3; y < 8; y++) s.layout[y][9] = OBSTACLE_BASE + 10; e.player.x = 6.5 * T - 7; e.player.y = 5.5 * T - 8;
      pon(e, type, 12.5 * T, 5.5 * T, { fireRate: 90, fireCooldown: 70 }); let choca = 0, tira = 0; const vistas = new Set<object>(), vivas = new Map<object, [number, number]>();
      corre(e, 900, () => { e.player.x = 6.5 * T - 7; e.player.y = 5.5 * T - 8; e.player.vx = e.player.vy = 0; e.player.iFrames = 60; const hay = new Set<object>(); for (const b of e.projectiles) if (!b.friendly) { hay.add(b); if (!vistas.has(b)) { vistas.add(b); tira++; } vivas.set(b, [b.x, b.y]); } for (const [b, [x, y]] of vivas) if (!hay.has(b)) { vivas.delete(b); const t = s.layout[Math.floor((y + 2) / T)]?.[Math.floor((x - 4) / T)] ?? 0; if (t >= OBSTACLE_BASE) choca++; } });
      if (!tira) mal.push(`${type}: nunca encontró por dónde tirar`); if (choca > tira * .15) mal.push(`${type}: ${choca} de ${tira} tiros dieron en el mueble`);
    }
    return mal;
  });
  prueba('guardias, no disparan todos a la vez', () => {
    const e = motorDe(), l = [0, 1, 2, 3].map(i => pon(e, 'banker_chicken', 300 + (i % 2) * 60, 100 + i * 45, { speed: 0, fireRate: 100, fireCooldown: 40 })), empieza: number[] = [], antes = new Map(l.map(q => [q.id, 0]));
    corre(e, 400, i => { e.player.iFrames = 60; for (const q of l) { if (q.telegraph > 0 && !antes.get(q.id)) empieza.push(i); antes.set(q.id, q.telegraph > 0 ? 1 : 0); } });
    const d = empieza.slice(1).map((x, i) => x - empieza[i]), menor = Math.min(...d); return empieza.length < 10 ? `solo apuntaron ${empieza.length} veces` : menor < entreGuardias(0) - 1 && `dos apuntaron con ${menor} cuadros de diferencia`;
  });
  prueba('guardias, los que se te echan encima llegan por lados distintos', () => {
    const e = motorDe(), p = e.player; p.x = 150; p.y = 168; const l = [0, 1, 2].map(i => pon(e, 'guard_goose', 480 + i * 6, 176 + i * 3)); let abre = 0;
    corre(e, 260, () => { p.x = 150; p.y = 168; p.vx = p.vy = 0; p.iFrames = 60; const a = l.map(q => Math.atan2(q.y + 8 - 176, q.x + 8 - 157)); abre = Math.max(abre, Math.max(...a) - Math.min(...a)); });
    const cerca = l.filter(q => Math.hypot(q.x + 8 - 157, q.y + 8 - 176) < 50).length; return cerca < 3 ? `solo llegaron ${cerca}` : abre < .6 && `se abrieron ${abre.toFixed(2)}`;
  });
}
