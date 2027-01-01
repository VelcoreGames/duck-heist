// Las armas de cerca y las nuevas de lejos hacen lo que dice su texto. Se prueban pegando con el motor de verdad.
import { CANVAS_WIDTH as W, OBSTACLE_BASE, TILE_SIZE as T } from '../game/constants';
import { ITEMS, WEAPONS } from '../game/data';
import { enterRoom, getContentOf, type GameEngine } from '../game/engine';
import type { Enemy } from '../game/types';
import { TouchInput, touchState } from '../game/touchInput';
import { pon } from './revisaGuardias';
import { apunta, corre, guardia, mias, motorDe, palanca, vida, type Prueba } from './pruebas';

export const DE_CERCA = Object.values(WEAPONS).filter(w => w.cerca).map(w => w.id);
/** Un golpe solo, hasta que termina de pegar. */
export const unGolpe = (e: GameEngine, x: number, y: number) => { const n = e.player.shotCounter; apunta(e, x, y); corre(e, 90, () => e.player.shotCounter > n); e.mouseDown = false; corre(e, 24); };
const bala = (e: GameEngine, x: number, y: number, vx: number, vy: number) => { const b = { x, y, vx, vy, type: 'enemy_bullet', damage: 1, friendly: false, lifetime: 200, maxLifetime: 200, bounces: 0, piercing: false, boomerang: false, boomerangPhase: 0, hitEnemies: new Set<number>(), burning: false, explode: 0, focusTarget: -1, focusTime: 0 }; e.projectiles.push(b as GameEngine['projectiles'][number]); return b; };
/** El pollito está en (120, 176). */
const X = 120, Y = 176;

export function revisaCerca(prueba: Prueba) {
  prueba('cerca, hay espada, katana, martillo y otras cuatro, y ninguna avienta balas', () => {
    const mal = ['bread_sword', 'quack_katana', 'dough_hammer', 'rolling_bat', 'butter_knives', 'giant_fork', 'mixer_saw'].filter(id => !DE_CERCA.includes(id));
    for (const id of DE_CERCA) { const e = motorDe(id); apunta(e, 400, Y); let max = 0; corre(e, 200, () => { max = Math.max(max, mias(e).length); }); if (max) mal.push(`${id} deja ${max} balas`); if (e.player.shotCounter < 3) mal.push(`${id} casi no pega`); }
    return mal;
  });
  prueba('cerca, todas alcanzan al guardia que está a la mano y ninguna al que está lejos, con ratón y con palanca', () => {
    const mal: string[] = [];
    for (const id of DE_CERCA) for (const [como, f] of [['ratón', apunta], ['palanca', palanca]] as const) for (const a of [0, 1, 2.4, -1.6, Math.PI]) {
      const l = WEAPONS[id].cerca!.alcance, da = (d: number) => { const e = motorDe(id); e.player.x = 300; const g = guardia(e, 307 + Math.cos(a) * d, Y + Math.sin(a) * d, { speed: 0 }); corre(e, 90, () => { e.player.x = 300; e.player.y = 168; f(e, 307 + Math.cos(a) * d, Y + Math.sin(a) * d); }); return vida(g); };
      if (!da(l - 3)) mal.push(`${id} con ${como}, hacia ${a}: no alcanza a ${l - 3}`); if (da(l + 40)) mal.push(`${id} con ${como}: pega a ${l + 40}`);
    }
    return mal;
  });
  prueba('cerca, no le pega a quien está a la espalda, salvo en la vuelta entera', () => {
    const mal: string[] = []; for (const id of DE_CERCA) { const e = motorDe(id), g = guardia(e, X - 32, Y); unGolpe(e, 400, Y); if (vida(g)) mal.push(id); } return mal;
  });
  prueba('cerca, cada golpe le pega una sola vez a cada quien, y a todos los que alcanza', () => {
    const mal: string[] = [];
    for (const id of DE_CERCA) { const e = motorDe(id), l = WEAPONS[id].cerca!.alcance - 6, g = [guardia(e, X + l - 8, Y), guardia(e, X + l, Y + 3)], golpes = g.map(() => 0), antes = g.map(q => q.hp), n = e.player.shotCounter; apunta(e, 400, Y); corre(e, 90, () => { g.forEach((q, i) => { if (q.hp < antes[i]) { golpes[i]++; antes[i] = q.hp; } }); if (e.player.shotCounter > n) e.mouseDown = false; }); if (golpes.some(x => x !== 1)) mal.push(`${id}: ${golpes.join(' y ')}`); }
    return mal;
  });
  prueba('Espada: corta las balas y el tercer tajo da la vuelta entera', () => {
    const mal: string[] = [], e = motorDe('bread_sword'), g = guardia(e, X - 30, Y), v = [0, 0, 0]; apunta(e, 400, Y);
    for (let i = 0; i < 3; i++) { const n = e.player.shotCounter; e.player.x = 113; corre(e, 60, () => e.player.shotCounter > n); corre(e, 10, () => { e.player.x = 113; }); v[i] = vida(g); } if (v[1] || !v[2]) mal.push(`a la espalda pega ${v.join(', ')}`);
    const f = motorDe('bread_sword'), b = bala(f, X + 60, Y, -3, 0), hp = f.player.hp; apunta(f, 400, Y); corre(f, 40); if (f.projectiles.includes(b as never) || f.player.hp < hp) mal.push('no corta la bala'); if (mias(f).length) mal.push('la regresa');
    return mal;
  });
  prueba('Katana: la bala que corta se va contra los guardias y les pega', () => {
    const mal: string[] = [];
    for (const [gx, gy] of [[400, Y], [380, Y - 70]]) { const e = motorDe('quack_katana'), g = guardia(e, gx, gy); let fue = false; for (let i = 0; i < 6; i++) { const b = bala(e, X + 70, Y, -3, 0), hp = e.player.hp; apunta(e, 400, Y); corre(e, 110, () => { e.player.x = 113; e.player.y = 168; fue ||= mias(e).some(p => p.type === 'regresada'); }); if (e.projectiles.includes(b as never)) mal.push('no la corta'); if (e.player.hp < hp) mal.push('le pega'); } if (!fue) mal.push('no la regresa'); if (!vida(g)) mal.push(`la de regreso no le da al de ${gx}, ${gy}`); }
    return mal;
  });
  prueba('Martillo: tarda en caer, marea a todos los de junto, baja escudos y a los jefes no los marea', () => {
    const mal: string[] = [], e = motorDe('dough_hammer'), g = [guardia(e, X + 34, Y - 12, { stunned: 0 }), guardia(e, X + 34, Y + 14, { stunned: 0 })]; apunta(e, 400, Y); const n = corre(e, 60, () => vida(g[0]) > 0); if (n < 9 || n > 20) mal.push(`pega a los ${n} cuadros`); corre(e, 3); if (g.some(q => !vida(q))) mal.push('no les da a los dos'); if (g.some(q => (q.stunned ?? 0) < 30)) mal.push('no los marea');
    const f = motorDe('dough_hammer'), esc = pon(f, 'policia_antidisturbios', X + 34, Y, { recover: 0, shieldAngle: Math.PI, speed: 0 }), golpes = (arma: string) => { f.player.weapons[0] = { ...WEAPONS[arma] }; f.player.fireCooldown = 0; esc.recover = 0; esc.aguante = 0; esc.hp = esc.maxHp = 200; let i = 0; for (; i < 12 && !(esc.recover > 0); i++) { esc.x = X + 26; esc.y = Y - 8; esc.shieldAngle = Math.PI; esc.stunned = 60; f.player.x = 113; f.player.y = 168; f.player.iFrames = 60; unGolpe(f, 400, Y); } return i; };
    const [m, s] = [golpes('dough_hammer'), golpes('bread_sword')]; if (m !== 1) mal.push(`le quita el escudo en ${m} golpes`); if (s <= m) mal.push(`la espada, en ${s}`);
    const j = motorDe('dough_hammer'), b = guardia(j, X + 40, Y, { isBoss: true, size: 40, stunned: 0 }); unGolpe(j, 400, Y); if (!vida(b)) mal.push('no le pega al jefe'); if (b.stunned) mal.push('marea al jefe');
    return mal;
  });
  prueba('Bate: manda a volar al guardia y topar con la pared le duele otra vez; a los jefes no los mueve', () => {
    const mal: string[] = [], e = motorDe('rolling_bat'), g = guardia(e, X + 32, Y, { stunned: 0, speed: 0 }); unGolpe(e, 400, Y); if (g.x - (X + 24) < 40) mal.push(`lo avienta ${(g.x - X - 24).toFixed(0)}`);
    const f = motorDe('rolling_bat'), pared = W - 32; f.player.x = pared - 75; const h = guardia(f, pared - 36, Y, { stunned: 0, speed: 0 }); unGolpe(f, pared - 20, Y); if (!(h.stunned! > 0)) mal.push('no queda mareado contra la pared'); corre(f, 40); const k = motorDe('rolling_bat'), lejos = guardia(k, X + 32, Y, { stunned: 0, speed: 0 }); unGolpe(k, 400, Y); corre(k, 40); if (vida(h) < vida(lejos) * .5 + 18) mal.push(`contra la pared ${vida(h)}, en lo abierto ${vida(lejos)}`);
    const j = motorDe('rolling_bat'), b = guardia(j, X + 40, Y, { isBoss: true, size: 40, stunned: 0 }), x = b.x; unGolpe(j, 400, Y); if (Math.abs(b.x - x) > 6) mal.push('mueve a los jefes');
    return mal;
  });
  prueba('Cuchillos: cada golpe seguido pega más, hasta el doble, y al parar empieza de nuevo', () => {
    const e = motorDe('butter_knives'), g = guardia(e, X + 26, Y, { isBoss: true, size: 20 }), golpes: number[] = []; let h = g.hp; const sigue = (n: number) => { apunta(e, 400, Y); corre(e, n, () => { e.player.x = 113; if (g.hp < h) { golpes.push(h - g.hp); h = g.hp; } }); };
    sigue(200); const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, ini = media(golpes.slice(0, 2)), fin = [...golpes.slice(12)].sort((a, b) => a - b), tope = fin[Math.floor(fin.length * .4)]; e.mouseDown = false; corre(e, 120); golpes.length = 0; h = g.hp; sigue(12); const otra = golpes[0];
    return [tope < ini * 1.6 || tope > ini * 2.5 ? `empieza en ${ini} y llega a ${tope}` : '', otra > ini * 1.5 ? `tras parar sigue en ${otra}` : ''].filter(Boolean);
  });
  prueba('Tenedor: ensarta a tres en fila y no al que está a un lado', () => {
    // El cuerpo va de los pies a la cabeza: el de abajo tiene que estar más lejos para no asomarse a la fila.
    const e = motorDe('giant_fork'), g = [guardia(e, X + 28, Y), guardia(e, X + 48, Y), guardia(e, X + 66, Y)], lados = [guardia(e, X + 40, Y + 62), guardia(e, X + 40, Y - 34)]; unGolpe(e, 400, Y); return [g.some(q => !vida(q)) ? `toca a ${g.filter(q => vida(q)).length} de 3` : '', lados.some(vida) ? 'también le da al de al lado' : ''].filter(Boolean);
  });
  prueba('Batidora: tritura seguido, se calienta y descansa', () => {
    const e = motorDe('mixer_saw'), g = guardia(e, X + 28, Y, { isBoss: true, size: 20 }); let pausa = 0, seguido = 0, tiros = 0, n = 0, h = g.hp; apunta(e, 400, Y); corre(e, 420, () => { e.player.x = 113; if (g.hp < h) { n++; h = g.hp; } if (e.player.shotCounter === tiros) pausa = Math.max(pausa, ++seguido); else seguido = 0; tiros = e.player.shotCounter; }); return [n < 50 ? `solo pega ${n} veces en 7 s` : '', pausa < 30 ? 'nunca descansa' : ''].filter(Boolean);
  });
  prueba('Ballesta: a quien está distraído, dormido o mareado le pega el triple', () => {
    const mal: string[] = [], da = (con: Partial<Enemy>, tarda = 0) => { const e = motorDe('toothpick_crossbow'), g = guardia(e, 300, Y, { stunned: 0, speed: 0, ...con }); getContentOf(e).seDanCuenta = tarda; let v = 0; for (let i = 0; i < 9; i++) { const a = vida(g); if (con.stunned) g.stunned = 99; if (tarda) getContentOf(e).seDanCuenta = tarda; unGolpe(e, 300, Y); corre(e, 30); g.x = 292; g.y = Y - 8; v = v ? Math.min(v, vida(g) - a) : vida(g) - a; } return v; }, normal = da({});
    if (!normal) return 'no dispara'; for (const [que, v] of [['mareado', da({ stunned: 99 })], ['distraído', da({}, 99)]] as const) if (Math.abs(v / normal - 3) > .3) mal.push(`${que}: ${v} y normal ${normal}`); return mal;
  });
  prueba('Soplete: llega cerca, quema a varios y descansa al calentarse', () => {
    const mal: string[] = [], e = motorDe('brulee_torch'), g = [guardia(e, X + 40, Y), guardia(e, X + 62, Y + 6)], lejos = guardia(e, X + 190, Y); let pausa = 0, seguido = 0, tiros = 0; apunta(e, 400, Y); corre(e, 400, () => { e.player.x = 113; if (e.player.shotCounter === tiros) pausa = Math.max(pausa, ++seguido); else seguido = 0; tiros = e.player.shotCounter; }); if (g.some(q => !vida(q))) mal.push('no les da a los dos'); if (!g.some(q => q.burn > 0)) mal.push('no los quema'); if (vida(lejos)) mal.push('llega demasiado lejos'); if (pausa < 30) mal.push('nunca descansa'); return mal;
  });
  prueba('Palomitas: la olla truena donde cae y les da a los de alrededor; contra la pared también', () => {
    const mal: string[] = [], e = motorDe('popcorn_pot'), g = guardia(e, 260, Y), otros = [guardia(e, 300, Y + 20), guardia(e, 250, Y + 50), guardia(e, 245, Y - 48), guardia(e, 290, Y - 34)]; for (let i = 0; i < 5; i++) { e.player.x = 113; e.player.y = 168; unGolpe(e, 260, Y); corre(e, 50); } if (!vida(g)) mal.push('no le da al primero'); const n = otros.filter(q => vida(q)).length; if (n < 3) mal.push(`alcanza a ${n} de 4`);
    const f = motorDe('popcorn_pot'); f.player.x = W - 90; apunta(f, W, Y); let max = 0; corre(f, 90, () => { max = Math.max(max, mias(f).filter(p => p.type === 'palomita').length); }); if (max < 8) mal.push(`en la pared salen ${max}`); return mal;
  });
  prueba('Microondas: el chispazo brinca a cuatro y no a un quinto', () => {
    const e = motorDe('zap_microwave'), g = [0, 1, 2, 3, 4].map(i => guardia(e, 240 + i * 46, Y + (i % 2 ? 40 : 0))); unGolpe(e, 240, Y); corre(e, 90); const n = g.filter(q => vida(q)).length; return n !== 4 && `toca a ${n}`;
  });
  prueba('cerca, rompe muebles, y en el celular va por el más cercano aunque haya un mueble en medio', () => {
    const mal: string[] = [], e = motorDe('dough_hammer'), s = e.map.rooms.get(e.currentKey)!; e.player.x = 5.5 * T - 7; e.player.y = 5.5 * T - 8; s.layout[5][6] = OBSTACLE_BASE + 10; apunta(e, 400, 5.5 * T); corre(e, 900, () => { e.player.x = 5.5 * T - 7; e.player.y = 5.5 * T - 8; return s.layout[5][6] < OBSTACLE_BASE; }); if (s.layout[5][6] >= OBSTACLE_BASE) mal.push('no rompe el mueble');
    const f = motorDe('bread_sword'), r = f.map.rooms.get(f.currentKey)!; f.player.x = 5.5 * T - 7; f.player.y = 5.5 * T - 8; r.layout[5][6] = OBSTACLE_BASE + 10; const cerca = guardia(f, 7.4 * T, 5.5 * T); guardia(f, 5.5 * T, 9 * T); touchState.fire.down = true; touchState.fire.x = touchState.fire.y = 0; const t = new TouchInput(); t.poll(f, () => {}, () => true); const a = f.touchAim; t.reset(f); if (!a || Math.abs(a.x - cerca.x - 8) > 2) mal.push('le apunta a otro'); return mal;
  });
  prueba('cerca, los objetos que dan más tiros también sirven: pegan más fuerte o más abierto', () => {
    const mal: string[] = [], da = (items: string[]) => { const e = motorDe('bread_sword', items), g = guardia(e, X + 34, Y, { isBoss: true, size: 20 }); corre(e, 900, () => { e.player.x = 113; e.player.y = 168; e.player.iFrames = 60; apunta(e, 400, Y); }); return vida(g); }, base = da([]);
    for (const id of ['double_yolk', ...Object.keys(ITEMS).filter(k => /twin|triple/.test(k))]) { const v = da([id]); if (v < base * 1.05) mal.push(`${ITEMS[id].name}: ${v} y sin él ${base}`); } return mal;
  });
  prueba('cerca, el golpe se suelta al cambiar de sala y no se guarda a medias', () => {
    const mal: string[] = [], e = motorDe('dough_hammer'); apunta(e, 400, Y); corre(e, 4); if (!e.player.tajo) mal.push('no empezó'); enterRoom(e, [...e.map.rooms.keys()].find(k => k !== e.currentKey)!, null); if (e.player.tajo) mal.push('sigue en la otra sala'); return mal;
  });
}
