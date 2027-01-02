// Cada arma hace lo que dice su texto. Se prueba disparando con el motor de verdad.
import { CANVAS_WIDTH as W, DOOR_TILE, GameState } from '../game/constants';
import { WEAPONS } from '../game/data';
import { cycleWeapon, enterRoom, getContentOf, updateEngine, type GameEngine } from '../game/engine';
import { llenado } from '../partida/lectura';
import { crearAccionesDePrueba } from './pruebasMenu';
import { apunta, corre, guardia, mias, motorDe, palanca, vida, type Prueba } from './pruebas';

const CARGAN = Object.values(WEAPONS).filter(w => w.carga).map(w => w.id);
/** Un disparo solo: aprieta hasta que sale y suelta. */
const unTiro = (e: GameEngine, x: number, y: number) => { const n = e.player.shotCounter; apunta(e, x, y); corre(e, 200, () => e.player.shotCounter > n); e.mouseDown = false; };

export function revisaArmas(prueba: Prueba) {
  prueba('Pistola Cuac: el sexto tiro es un graznido que empuja', () => {
    const e = motorDe(), g = guardia(e, 260, 176), pasos: number[] = []; let x = g.x;
    for (let i = 1; i <= 12; i++) { unTiro(e, 268, 176); corre(e, 40); pasos.push(g.x - x); g.x = x = 252; g.y = 168; }
    const [normal, fuerte] = [Math.max(...pasos.filter((_, i) => i % 6 !== 5)), Math.min(pasos[5], pasos[11])];
    return fuerte < normal * 2 + 4 && `el sexto empuja ${fuerte.toFixed(1)} y los demás ${normal.toFixed(1)}`;
  });
  prueba('Escopeta: de cerca avienta contra la pared y marea; de lejos no', () => {
    const e = motorDe('breadcrumb_shotgun'), mal: string[] = [], pared = W - 32; e.player.x = pared - 85; const g = guardia(e, pared - 40, 176, { stunned: 0, speed: 0 });
    unTiro(e, pared - 40, 176); let mareo = 0; corre(e, 30, () => { mareo = Math.max(mareo, g.stunned ?? 0); });
    if (g.x + g.size < pared - 9) mal.push(`se queda a ${(pared - g.x - g.size).toFixed(0)} de la pared`); if (mareo < 30) mal.push('no se marea al chocar');
    const f = motorDe('breadcrumb_shotgun'), h = guardia(f, 260, 176); unTiro(f, 260, 176); corre(f, 40); /* de lejos solo queda el empujoncito de cada migaja que le toque */ if (h.x - 252 > 12) mal.push(`de lejos también avienta (${(h.x - 252).toFixed(0)})`);
    const j = motorDe('breadcrumb_shotgun'), b = guardia(j, 150, 176, { isBoss: true, size: 40 }); unTiro(j, 150, 176); corre(j, 40); if (b.x - 130 > 24) mal.push('avienta a los jefes');
    return mal;
  });
  prueba('Metralleta de plumas: caliente, se abre el tiro, igual con ratón que con palanca', () => {
    const mal: string[] = [];
    for (const [como, f] of [['ratón', apunta], ['palanca', palanca]] as const) {
      const e = motorDe('feather_gun'), abre = (n: number) => { const a: number[] = []; let ant = new Set(mias(e)); corre(e, n, () => { f(e, 400, 176); for (const p of mias(e)) if (!ant.has(p)) a.push(Math.abs(Math.atan2(p.vy, p.vx))); ant = new Set(mias(e)); }); return Math.max(...a); };
      f(e, 400, 176); const frio = abre(24); abre(200); const caliente = abre(60);
      if (caliente < frio * 1.8) mal.push(`${como}: fría ${frio.toFixed(3)}, caliente ${caliente.toFixed(3)}`); if (caliente > .4) mal.push(`${como}: se abre demasiado`);
      const antes = e.player.shotCounter; corre(e, 120, () => { f(e, 400, 176); }); if (e.player.shotCounter - antes < 24) mal.push(`${como}: se atora`);
      f(e, 400, 176, false); corre(e, 150); if (e.player.heat > 5) mal.push(`${como}: no se enfría al soltar`);
    }
    return mal;
  });
  prueba('Búmeran: pega de ida y de vuelta, regresa a donde estés y nunca hay más de dos', () => {
    const mal: string[] = [], e = motorDe('bread_boomerang'), g = guardia(e, 220, 176); unTiro(e, 220, 176);
    let golpes = 0, h = g.hp; corre(e, 200, () => { if (g.hp < h) { golpes++; h = g.hp; } e.player.x = Math.min(190, e.player.x + 1); return !mias(e).length; });
    if (golpes !== 2) mal.push(`pega ${golpes} veces`); if (mias(e).length) mal.push('no regresa');
    const f = motorDe('bread_boomerang'); apunta(f, 450, 176); let max = 0; corre(f, 300, () => { max = Math.max(max, mias(f).length); }); if (max !== 2) mal.push(`llega a haber ${max} en el aire`);
    if (f.player.shotCounter < 6) mal.push(`en 5 segundos solo lanza ${f.player.shotCounter}`);
    const p = motorDe('bread_boomerang'); p.player.x = W - 60; unTiro(p, W - 10, 176); const n = corre(p, 200, () => !mias(p).length); if (n >= 200 || n < 6) mal.push(`junto a la pared tarda ${n} cuadros en volver`);
    return mal;
  });
  prueba('Cañón de patitos: rebota tres veces y cada rebote pega más', () => {
    const e = motorDe('rubber_duck_cannon'); unTiro(e, 113 + 400, 176 + 260); const p = mias(e)[0]; if (!p) return 'no dispara';
    const d = [p.damage]; let v = [p.vx, p.vy]; corre(e, 400, () => { if (v[0] !== p.vx || v[1] !== p.vy) { v = [p.vx, p.vy]; d.push(p.damage); } return !e.projectiles.includes(p); });
    return (d.length !== 4 || d.some((x, i) => i > 0 && x <= d[i - 1] * 1.05)) && `daño por rebote: ${d.map(x => x.toFixed(1)).join(', ')}`;
  });
  prueba('Lanzabaguettes: alcanza a los de junto', () => {
    const e = motorDe('baguette_launcher'), g = [guardia(e, 260, 176), guardia(e, 285, 200), guardia(e, 270, 145)]; unTiro(e, 260, 176); corre(e, 90);
    return g.some(q => !vida(q)) && `golpea a ${g.filter(q => vida(q)).length} de 3`;
  });
  prueba('Láser Cuac: toca en el mismo cuadro, hace lento, se calienta y descansa', () => {
    const mal: string[] = [], e = motorDe('quack_laser'), g = guardia(e, 330, 176), detras = guardia(e, 380, 176); apunta(e, 330, 176); const n = corre(e, 30, () => vida(g) > 0);
    if (n > 0) mal.push(`tarda ${n + 1} cuadros en tocar`); if (!(g.slowTimer > 0) || (g.slowPower ?? 0) < .2) mal.push('no hace lento'); if (vida(detras)) mal.push('atraviesa al primero');
    const r = e.rayo?.puntos[0]; if (!r || r.length < 4) mal.push('no guarda por dónde pasó'); else if (Math.abs(r.at(-2)! - 330) > 22) mal.push(`el rayo termina en ${r.at(-2)}`);
    if (mias(e).length) mal.push('deja balas sueltas');
    for (const [como, f] of [['ratón', apunta], ['palanca', palanca]] as const) { const q = motorDe('quack_laser'); let pausa = 0, seguido = 0, tiros = 0; corre(q, 420, () => { f(q, 450, 176); if (q.player.shotCounter === tiros) pausa = Math.max(pausa, ++seguido); else seguido = 0; tiros = q.player.shotCounter; }); if (pausa < 25) mal.push(`${como}: no se calienta`); if (pausa > 80) mal.push(`${como}: descansa ${pausa} cuadros`); }
    const s = motorDe('quack_laser'), escudo = guardia(s, 300, 176, { type: 'policia_antidisturbios', behavior: 'shielded', recover: 0, shieldAngle: Math.PI }); apunta(s, 300, 176); corre(s, 20); if (vida(escudo)) mal.push('atraviesa el escudo');
    return mal;
  });
  prueba('Láser Cuac: mientras descansa, la otra arma dispara', () => {
    const e = motorDe('quack_laser'), mal: string[] = []; e.player.weapons[1] = { ...WEAPONS.feather_gun };
    corre(e, 400, () => { apunta(e, 450, 176); return e.player.overheat > 0; }); if (!(e.player.overheat > 0)) return 'no llegó a calentarse';
    cycleWeapon(e, 1); const n = e.player.shotCounter; corre(e, 20, () => { apunta(e, 450, 176); }); if (e.player.shotCounter === n) mal.push('las plumas también se quedan calladas'); if (llenado(e) === 1) mal.push('la pantalla marca las plumas como recalentadas');
    e.player.overheat = 40; cycleWeapon(e, 1); const m = e.player.shotCounter; corre(e, 20, () => { apunta(e, 450, 176); }); if (e.player.shotCounter !== m) mal.push('el láser dispara sin haber descansado');
    return mal;
  });
  prueba('Revólver: mantener pega más, soltar pega menos, y si derriba suelta migajas', () => {
    const mal: string[] = [], dano = (sostiene: boolean) => { const e = motorDe('golden_egg_revolver'), g = guardia(e, 260, 176); apunta(e, 260, 176); corre(e, sostiene ? 200 : 1, () => e.player.shotCounter > 0); e.mouseDown = false; corre(e, 60); return vida(g); };
    const [corto, largo] = [dano(false), dano(true)]; if (!corto) mal.push('un toque no dispara'); if (largo < corto * 1.6) mal.push(`suelto ${corto}, sostenido ${largo}`);
    // Veinte bajas con cada una. Lo que suelta el guardia es al azar y se borra pronto; lo del revólver va aparte y se queda.
    // El retroceso lo iría empujando hasta la puerta: vuelve a su lugar en cada tiro.
    const botin = (id: string) => { const e = motorDe(id), c = getContentOf(e); let n = 0, bajas = 0; for (let i = 0; i < 20; i++) { e.player.x = 113; e.player.y = 168; guardia(e, 260, 176, { hp: 1 }); c.pickups.length = 0; unTiro(e, 260, 176); corre(e, 30, () => !c.enemies.length); if (!c.enemies.length) bajas++; c.enemies.length = 0; n += c.pickups.filter(p => p.type === 'crumb' && p.lifetime > 1000).reduce((s, p) => s + p.value, 0); } return bajas < 20 ? `${bajas} bajas de 20` : n / bajas; };
    const [con, sin] = [botin('golden_egg_revolver'), botin('quack_blaster')]; if (con !== 2 || sin !== 0) mal.push(`el revólver agrega ${con} migajas por baja y la pistola ${sin}`);
    return mal;
  });
  prueba('Tostadora: dos panes en paralelo', () => {
    const e = motorDe('tactical_toaster'); apunta(e, 300, 176); corre(e, 30, () => mias(e).length > 0); const [a, b, c] = mias(e); if (!a || !b || c) return `salen ${mias(e).length}`;
    const cruz = Math.abs(a.vx * b.vy - a.vy * b.vx), lado = Math.hypot(a.x - b.x, a.y - b.y); return [cruz > .01 ? 'no van en paralelo' : '', lado < 6 || lado > 14 ? `van a ${lado.toFixed(1)} uno de otro` : ''].filter(Boolean);
  });
  prueba('Cañón de huevos: deja un charco donde el guardia resbala y el pollito no', () => {
    const mal: string[] = [], e = motorDe('egg_cannon'), c = getContentOf(e); guardia(e, 240, 176); unTiro(e, 240, 176); corre(e, 40); const q = c.puddles.find(p => p.kind === 'huevo'); if (!q) return 'no deja charco';
    c.enemies.length = 0; const g = guardia(e, q.x + 70, q.y, { stunned: 0, behavior: 'chaser', speed: 1.4, recover: 0 }); q.life = 600; e.player.x = q.x - 110; e.player.y = q.y - 8; let x = g.x, brinco = 0, quieto = 0; corre(e, 160, () => { brinco = Math.max(brinco, Math.abs(g.x - x)); quieto = Math.max(quieto, g.stunned ?? 0); x = g.x; e.player.iFrames = 9; });
    if (brinco < 2.4) mal.push(`no resbala (avanza ${brinco.toFixed(1)} por cuadro)`); if (quieto < 8) mal.push('no se cae');
    const paso = (conCharco: boolean) => { const z = motorDe('egg_cannon'), k = getContentOf(z); if (conCharco) k.puddles.push({ x: 160, y: 176, life: 900, kind: 'huevo', radius: 26 }); const v = z.player.hp; z.keys[z.bindings.moveRight] = true; corre(z, 60); return [z.player.x, z.player.hp - v]; };
    if (paso(true).join() !== paso(false).join()) mal.push('al pollito le afecta el charco');
    const t = motorDe('egg_cannon'); apunta(t, 440, 176); corre(t, 600); const n = getContentOf(t).puddles.filter(p => p.kind === 'huevo').length; if (n > 4) mal.push(`llega a haber ${n} charcos`); if (!n) mal.push('contra la pared no se rompe');
    return mal;
  });
  prueba('Baguette de precisión: atraviesa a tres en fila', () => {
    const e = motorDe('baguette_sniper'), g = [guardia(e, 200, 176), guardia(e, 260, 176), guardia(e, 320, 176)]; unTiro(e, 400, 176); corre(e, 60); return g.some(q => !vida(q)) && `toca a ${g.filter(q => vida(q)).length} de 3`;
  });
  prueba('Horno de plasma: la bola crece y deja brasas que no te queman', () => {
    const mal: string[] = [], bola = (n: number) => { const e = motorDe('plasma_baker'); apunta(e, 440, 176); corre(e, n, () => e.player.shotCounter > 0); e.mouseDown = false; corre(e, 2); return mias(e)[0]?.radius ?? 0; };
    const [chica, grande] = [bola(6), bola(200)]; if (!chica) mal.push('un toque no dispara'); if (grande < chica * 1.6) mal.push(`mide ${chica} suelta y ${grande} cargada`);
    const e = motorDe('plasma_baker'), c = getContentOf(e); guardia(e, 260, 176); unTiro(e, 260, 176); corre(e, 60); const b = c.puddles.find(p => p.kind === 'fire'); if (!b) return [...mal, 'no deja brasas'];
    c.enemies.length = 0; const v = e.player.hp; e.player.x = b.x - 7; e.player.y = b.y - 8; e.player.iFrames = 0; corre(e, 100); if (e.player.hp < v) mal.push('las brasas queman al pollito');
    const g = guardia(e, b.x, b.y); b.life = 200; corre(e, 70); if (!vida(g)) mal.push('las brasas no queman a los guardias');
    return mal;
  });
  prueba('Migas mensajeras: alcanzan a un guardia al que no se le apuntó', () => {
    const e = motorDe('homing_crumbs'), g = guardia(e, 260, 110); apunta(e, 400, 200); corre(e, 90); return !vida(g) && 'pasan de largo';
  });

  prueba('Apretar sin soltar dispara siempre, con ratón y con palanca', () => {
    const mal: string[] = [];
    for (const w of Object.values(WEAPONS)) for (const [como, f] of [['ratón', apunta], ['palanca', palanca]] as const) { const e = motorDe(w.id); corre(e, 300, () => { f(e, 400, 176); }); const n = e.player.shotCounter, dice = w.carga ? 300 / (w.carga + w.fireRate + 2) : 3; if (n < Math.floor(dice)) mal.push(`${w.id} con ${como}: ${n} tiros en cinco segundos`); }
    return mal;
  });
  prueba('Un toque dispara, y mantener carga: igual con ratón que con palanca', () => {
    const mal: string[] = []; if (CARGAN.length !== 3) mal.push(`cargan ${CARGAN.join(', ')}`);
    for (const id of CARGAN) for (const [como, f] of [['ratón', apunta], ['palanca', palanca]] as const) {
      const e = motorDe(id); f(e, 400, 176); corre(e, 3); if (e.player.shotCounter) mal.push(`${id} con ${como}: dispara antes de soltar`); if (!(e.player.charge > 0)) mal.push(`${id} con ${como}: no carga`);
      f(e, 400, 176, false); corre(e, 2); if (e.player.shotCounter !== 1) mal.push(`${id} con ${como}: al soltar dispara ${e.player.shotCounter}`); const p = mias(e)[0]; if (p && Math.abs(Math.atan2(p.vy, p.vx)) > .12) mal.push(`${id} con ${como}: no sale a donde apuntabas`);
      if (e.player.charge) mal.push(`${id} con ${como}: se queda cargada`);
    }
    return mal;
  });
  prueba('La carga y el rayo se sueltan al cambiar de arma, pausar, abrir el mapa, cambiar de sala y morir', () => {
    const mal: string[] = [];
    for (const id of [...CARGAN, 'quack_laser']) for (const que of ['arma', 'pausa', 'mapa', 'sala', 'cambio', 'muerte']) {
      const e = motorDe(id), a = crearAccionesDePrueba(e); e.player.weapons[1] = { ...WEAPONS[id === 'plasma_baker' ? 'baguette_sniper' : 'plasma_baker'] }; apunta(e, 400, 176); corre(e, 9); const n = e.player.shotCounter;
      if (que === 'arma') cycleWeapon(e, 1); if (que === 'pausa') { a.irA(GameState.PAUSED); e.frame += 30; a.irA(GameState.PLAYING); } if (que === 'mapa') { a.irA(GameState.MAP); a.irA(GameState.PLAYING); }
      if (que === 'sala') enterRoom(e, [...e.map.rooms.keys()].find(k => k !== e.currentKey)!, null); if (que === 'cambio') { getContentOf(e).items = [{ x: e.player.x, y: e.player.y, itemId: 'feather_gun', isWeapon: true, isActive: false }]; e.keys[e.bindings.interact] = true; corre(e, 1); e.mouseDown = false; corre(e, 2); if (e.player.weapons[0]!.id !== 'feather_gun') mal.push(`${id}: no cambió`); } if (que === 'muerte') { e.player.hp = 0; updateEngine(e); }
      e.mouseDown = false; if (que === 'muerte') { if (e.player.charge || e.rayo) mal.push(`${id}: ${que}`); continue; }
      const balas = mias(e).length; corre(e, 8); if (e.player.shotCounter !== n || mias(e).length > balas) mal.push(`${id}, ${que}: dispara sola`); if (e.player.charge) mal.push(`${id}, ${que}: sigue cargada`); if (e.rayo) mal.push(`${id}, ${que}: el rayo sigue`);
    }
    return mal;
  });
  prueba('Ningún arma se queda sin disparar pegada a una puerta o a la pared', () => {
    const mal: string[] = []; for (const w of Object.values(WEAPONS)) { const e = motorDe(w.id), t = DOOR_TILE.N; e.player.x = t.x * 32 + 8; e.player.y = 34; apunta(e, t.x * 32 + 15, 0); corre(e, 240); if (e.player.shotCounter < 2) mal.push(w.id); if (mias(e).length > 60) mal.push(`${w.id} junta ${mias(e).length} balas`); } return mal;
  });
  prueba('Ninguna arma habla de calibres', () => {
    const mal: string[] = []; for (const w of Object.values(WEAPONS)) { const t = `${w.name} ${w.description} ${w.special} ${w.flavor ?? ''}`; if (/\d+ ?mm|\bga\b|\.\d{2,3}\b|\d\.\d{2}|calibre|perdig|fusil|carabina|granad|cerrojo|DMR|PDW/i.test(t)) mal.push(`${w.id}: ${t}`); if (!w.ruido) mal.push(`${w.id} no dice cuánto ruido hace`); } return mal;
  });
}
