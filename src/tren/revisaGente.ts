// La gente del tren: quién sale en cada tramo y si el truco de cada uno funciona de los dos lados.
import { MOTIVOS } from '../atraco/alerta';
import { armaPelea } from '../atraco/guardias';
import { apunta, corre, motorDe, type Prueba } from '../atraco/pruebas';
import { balazo, centro, cierra, gana, pon, VARA } from '../atraco/revisaGuardias';
import { CATALOG } from '../game/catalog';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GameState, RoomType, TILE_SIZE as T } from '../game/constants';
import { ENEMIES } from '../game/data';
import { endlessComposition } from '../game/endless';
import { currentRoomOf, damageEnemy, enterRoom, floorScale, getContentOf, handleDash, updateEngine, type GameEngine } from '../game/engine';
import { hasKawaiiEnemy } from '../game/kawaiiEnemies';
import { generateMap } from '../game/mapgen';
import { gameRandom, setGameRandomSeed } from '../game/random';
import { TouchInput, touchState } from '../game/touchInput';
import { REGLA } from '../sebusca/sebusca';
import type { DifficultyMode, Enemy, Projectile } from '../game/types';
import { tiene, vestidos } from './pinta/gente';
import { CARGA, conMaletas, dormido, FAROL, GENTE, PELEAS, SARTEN, sartenArriba, TODOS, verde } from './gente';
import { alTramo, enTren } from './revisaTren';
import { equivale, TREN } from './tren';

const elige = <T,>(l: readonly T[]) => l[Math.floor(gameRandom() * l.length)];
type Dice = string | string[] | false | null | undefined;
const TRAMOS = [0, 1, 2, 3], piso = (t: number) => TREN + t, suyos = (l: readonly string[], t: number) => l.filter(x => GENTE[t].includes(x)).length;
const suyas = (e: GameEngine) => e.projectiles.filter(p => !p.friendly);
const lejos = (e: GameEngine, x: number, y: number) => { e.player.x = x; e.player.y = y; };
const firme = (e: GameEngine) => { e.player.iFrames = 1e6; };

const LISTAS: Record<string, () => Dice> = {
  'cada pelea es de su tramo': () => TRAMOS.flatMap(t => PELEAS[t].length < 6 ? [`tramo ${t + 1}: solo ${PELEAS[t].length} peleas`] : PELEAS[t].flatMap(l => [...suyos(l, t) * 2 < l.length ? [`tramo ${t + 1}: ${l}`] : [], ...l.length < 3 ? [`tramo ${t + 1} en pareja: ${l}`] : [], ...l.filter(x => !ENEMIES[x]).map(x => `${x} no existe`)])),
  'los dos de cada tramo salen en su tramo': () => TRAMOS.flatMap(t => GENTE[t].filter(x => !PELEAS[t].some(l => l.includes(x))).map(x => `${x} no sale en el tramo ${t + 1}`)),
  'con refuerzos sigue siendo de su tramo': () => { setGameRandomSeed('MITADT'); const mal: string[] = []; for (let i = 0; i < 1200; i++) { const t = i % 4, l = armaPelea(piso(t), i % 5, i % 5 === 0, elige); if (suyos(l, t) * 2 < l.length) mal.push(`tramo ${t + 1}: ${l}`); if (l.length > 10) mal.push(`${l.length} guardias`); } return mal; },
  'nunca pura gente dormida ni dos faroles': () => { setGameRandomSeed('SUEÑO'); const mal: string[] = []; for (let i = 0; i < 1600; i++) { const l = armaPelea(piso(i % 4), i % 5, i % 3 === 0, elige), n = (t: string) => l.filter(x => x === t).length; if (n('dormilon') > 2 || n('dormilon') * 2 > l.length) mal.push(`${n('dormilon')} dormilones: ${l}`); if (n('guardagujas') > 1) mal.push(`dos faroles: ${l}`); } return mal; },
  'pesa lo mismo que su piso del banco': () => { setGameRandomSeed('VARAT'); return TRAMOS.flatMap(t => { const p = equivale(piso(t)); let s = 0; for (let i = 0; i < 4000; i++) { const x = Math.max(0, Math.floor((floorScale(piso(t), i % 9).count - 1) * 2.2) - Math.max(0, p - 3)); s += armaPelea(piso(t), x, false, elige).reduce((a, q) => a + ENEMIES[q].threat, 0); } const m = s / 4000 / VARA[p]; return m >= .9 && m <= 1.15 ? [] : [`tramo ${t + 1}: ${Math.round(m * 100)} %`]; }); },
  'el juego los pone en el tren': () => TRAMOS.flatMap(t => {
    const mal: string[] = [], e = motorDe('quack_blaster', [], `TREN${t}`); e.map = generateMap(piso(t), e.run.seed); e.contents = new Map();
    for (const [k, r] of e.map.rooms) if (r.type === RoomType.COMBAT) { r.modifier = undefined; enterRoom(e, k, null); const l = getContentOf(e).enemies.map(q => q.type); if (!l.length || suyos(l, t) * 2 < l.length) mal.push(`tramo ${t + 1} ${k}: ${l}`); if (getContentOf(e).enemies.every(dormido)) mal.push(`tramo ${t + 1} ${k}: todos dormidos`); } return mal;
  }),
  'no salen en el banco ni en el sin fin': () => {
    setGameRandomSeed('AFUERA'); const mal: string[] = []; for (let i = 0; i < 1800; i++) for (const x of armaPelea(i % 6, i % 5, i % 4 === 0, elige)) if (TODOS.includes(x)) mal.push(`${x} en el piso ${i % 6 + 1}`);
    for (let r = 1; r < 80; r++) for (let i = 0; i < 12; i++) for (const x of endlessComposition(r, null).enemies) if (TODOS.includes(x)) mal.push(`${x} en la ronda ${r}`); return mal;
  },
  'están en la Colección y tienen dibujo': () => TODOS.flatMap(t => { const f = CATALOG.find(c => c.id === t && c.category === 'enemies'); return [...!f?.description || !f.mechanic.includes('TREN') ? [`${t} sin ficha`] : [], ...hasKawaiiEnemy(t) ? [] : [`${t} sin dibujo`]]; }),
  'cada momento tiene su dibujo': () => vestidos.filter(t => !tiene(t)).map(t => `${t} no existe`),
};

const JUEGO: Record<string, () => Dice> = {
  'las maletas paran cinco tiros': () => { const e = motorDe(), q = pon(e, 'cargador', 320, 176), mira = () => { q.shieldAngle = Math.PI; q.turno = 1; q.windup = 0; q.moveTimer = 99; }; let d = 0; for (let i = 0; i < CARGA.tiros; i++) { if (!conMaletas(q)) return `se le caen al tiro ${i}`; d += balazo(e, q, Math.PI, mira); } if (d) return `le quitó ${d}`; if (conMaletas(q)) return 'no se le caen'; return !(balazo(e, q, Math.PI, mira) > 0) && 'sin maletas tampoco recibe'; },
  'al cargador sí le das por la espalda': () => ([[0, 'atrás'], [Math.PI / 2, 'abajo'], [-Math.PI / 2, 'arriba']] as const).flatMap(([a, n]) => { const e = motorDe(), q = pon(e, 'cargador', 320, 176), d = balazo(e, q, a, () => { q.shieldAngle = Math.PI; q.turno = 1; q.moveTimer = 99; q.windup = 0; }); return d > 0 && conMaletas(q) ? [] : [`por ${n} le quitó ${d}`]; }),
  'el cargador embiste y se cansa': () => { const e = motorDe(), q = pon(e, 'cargador', 210, 170); firme(e); lejos(e, 110, 170); let avisa = 0, veloz = 0, quieto = 0; corre(e, 500, () => { if ((q.windup ?? 0) > 0) avisa++; if (q.chargeTimer > 0) veloz++; if (q.recover > 0) quieto++; return quieto > 40; }); return (avisa < 28 || veloz < 20 || quieto < 40) && `avisa ${avisa}, embiste ${veloz}, se cansa ${quieto}`; },
  'la carta va y regresa por el mismo camino': () => {
    const e = motorDe(), q = pon(e, 'cartera', 420, 176); firme(e); lejos(e, 90, 250); let p: Projectile | undefined; corre(e, 400, () => !!(p = suyas(e)[0])); if (!p || p.type !== 'carta') return `no lanza: ${p?.type}`;
    q.stunned = 1e9; const x0 = p.x, y0 = p.y, ux = p.vx / Math.hypot(p.vx, p.vy), uy = p.vy / Math.hypot(p.vx, p.vy); let va = 0, cuanto = 0, chueca = 0, fin = 0; for (let i = 0; i < 400 && e.projectiles.includes(p); i++) { updateEngine(e); const d = (p.x - x0) * ux + (p.y - y0) * uy; if (d > va) { va = d; cuanto = i; } chueca = Math.max(chueca, Math.abs((p.x - x0) * uy - (p.y - y0) * ux)); fin = d; }
    return (va < 120 || va > 260 || Math.abs(fin) > 30 || cuanto < 40 || chueca > 2) && `llega a ${va.toFixed(0)} en ${cuanto}, termina a ${fin.toFixed(0)}, chueca ${chueca.toFixed(1)}`;
  },
  'el revisor corre hacia ti y prende una sirena': () => {
    const e = motorDe(), q = pon(e, 'revisor', 200, 170); cierra(e); e.alert = 5; lejos(e, 90, 170); e.player.hp = e.player.maxHp = 9; e.player.iFrames = 0; let avisa = 0; corre(e, 400, () => { if ((q.windup ?? 0) > 0) avisa++; return e.player.hp < 9; });
    if (e.player.hp >= 9) return 'no llega'; if (avisa < 18) return `avisa ${avisa}`; if (Math.abs(e.alert - 5 - MOTIVOS.boleto) > .01 || MOTIVOS.boleto !== 20) return `sube ${e.alert - 5}`; const a = e.alert; corre(e, 900, () => { e.player.hp = 9; }); return e.alert !== a && `el mismo vuelve a prender: ${e.alert}`;
  },
  'al revisor lo esquivas': () => { const e = motorDe(), q = pon(e, 'revisor', 200, 170); cierra(e); e.alert = 5; lejos(e, 90, 170); firme(e); corre(e, 400, () => q.recover > 0); return (e.alert !== 5 || !(q.recover > 0)) && `alerta ${e.alert}, descansa ${q.recover}`; },
  'el dormilón no despierta si disparas lejos': () => { const e = motorDe(), q = pon(e, 'dormilon', 500, 176); firme(e); lejos(e, 90, 170); for (let i = 0; i < 120; i++) { apunta(e, 20, 170); updateEngine(e); } return !dormido(q) && 'despertó'; },
  'el dormilón despierta si disparas a menos de cuatro baldosas': () => [3.4, 4.8].flatMap(b => { const e = motorDe(), q = pon(e, 'dormilon', 300, 176); firme(e); lejos(e, 310 - b * T - 7, 178); for (let i = 0; i < 40; i++) { apunta(e, 20, 178); updateEngine(e); } return dormido(q) === b > 4 ? [] : [`a ${b} baldosas ${dormido(q) ? 'sigue dormido' : 'despertó'}`]; }),
  'si le pegas, despierta': () => { const e = motorDe(), q = pon(e, 'dormilon', 500, 176); firme(e); if (!dormido(q)) return 'nace despierto'; damageEnemy(e, q, 1, false, getContentOf(e)); return dormido(q) && 'sigue dormido'; },
  'dormido no lastima ni cierra la puerta': () => { const e = motorDe(), q = pon(e, 'dormilon', 300, 176); cierra(e); e.player.hp = e.player.maxHp = 6; e.player.iFrames = 0; lejos(e, q.x + 2, q.y + 2); corre(e, 90); return [...e.player.hp < 6 ? ['lastima'] : [], ...currentRoomOf(e).cleared ? [] : ['la puerta sigue cerrada'], ...getContentOf(e).enemies.includes(q) && dormido(q) ? [] : ['ya no duerme ahí']]; },
  'despierto sí cierra la puerta y avienta cinco plumas': () => { const e = motorDe(), q = pon(e, 'dormilon', 420, 176, { turno: 1 }); cierra(e); firme(e); lejos(e, 250, 170); let n = 0, avisa = 0; corre(e, 500, () => { if (q.telegraph > .3) avisa++; n = Math.max(n, suyas(e).length); return n >= 5; }); return (n !== 5 || avisa < 12 || currentRoomOf(e).cleared) && `${n} plumas, avisa ${avisa}, abierta ${currentRoomOf(e).cleared}`; },
  'al apuntar solo, el celular no despierta a nadie': () => { const e = motorDe(), q = pon(e, 'dormilon', 220, 176), d = pon(e, 'policia_pato', 400, 176, { stunned: 1e9 }); lejos(e, 90, 170); const t = apuntaSolo(e); return !(t && Math.abs(t.x - centro(d).x) < 4) && `le apunta a ${t ? Math.round(t.x) : 'nadie'}, el dormido está en ${Math.round(centro(q).x)}`; },
  'el mesero se barre derecho y queda tirado': () => {
    const e = motorDe(), q = pon(e, 'mesero', 420, 170); firme(e); lejos(e, 260, 120); const pasos: [number, number][] = []; let tirado = 0; corre(e, 1200, () => { if (q.chargeTimer > 0) pasos.push([q.x, q.y]); if (pasos.length && q.recover > 0) tirado++; return tirado > 0 && q.recover <= 0; });
    if (pasos.length < 8) return `solo se barre ${pasos.length}`; const [x0, y0] = pasos[0], [x1, y1] = pasos[pasos.length - 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, chueca = Math.max(...pasos.map(([x, y]) => Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / l)); return (l < 70 || chueca > 2 || tirado < 55 || tirado > 70) && `avanza ${l.toFixed(0)}, se desvía ${chueca.toFixed(1)}, tirado ${tirado}`;
  },
  'el plato rebota una vez': () => { const e = motorDe(), q = pon(e, 'mesero', 300, 176, { burst: 0 }); firme(e); lejos(e, 90, 170); let p: Projectile | undefined; corre(e, 900, () => !!(p = suyas(e).find(z => z.type === 'plato'))); if (!p) return 'no lanza platos'; q.stunned = 1e9; let vueltas = 0, s = Math.sign(p.vx), sy = Math.sign(p.vy); corre(e, 400, () => { if (Math.sign(p!.vx) !== s || Math.sign(p!.vy) !== sy) { vueltas++; s = Math.sign(p!.vx); sy = Math.sign(p!.vy); } return !e.projectiles.includes(p!); }); return vueltas !== 1 && `rebota ${vueltas}`; },
  'el sartén arriba te regresa la bala': () => { const e = motorDe(), q = pon(e, 'gallo_sarten', 320, 176); let suya = 0; const d = balazo(e, q, Math.PI, () => { q.turno = 20; q.shieldAngle = Math.PI; }); corre(e, 6, () => { q.turno = 20; suya = Math.max(suya, suyas(e).filter(p => p.vx < 0).length); }); return (d !== 0 || !sartenArriba(q) || suya !== 1) && `le quitó ${d}, regresan ${suya}`; },
  'una ráfaga no regresa entera': () => { const e = motorDe('feather_gun'), q = pon(e, 'gallo_sarten', 320, 176); firme(e); lejos(e, 200, 176); let total = 0; const vistas = new Set<Projectile>(); corre(e, 60, () => { q.turno = 20; q.shieldAngle = Math.PI; apunta(e, 330, 184); for (const p of suyas(e)) if (!vistas.has(p)) { vistas.add(p); total++; } }); return (total < 1 || total > 6) && `regresan ${total} en un segundo`; },
  'con el sartén abajo recibe': () => { const e = motorDe(), q = pon(e, 'gallo_sarten', 320, 176), d = balazo(e, q, Math.PI, () => { q.turno = SARTEN.arriba + SARTEN.aviso + 5; q.shieldAngle = Math.PI; }); return !(d > 0) && 'no le hace nada'; },
  'el crepé avisa dónde cae y deja lumbre tres segundos': () => {
    const e = motorDe(), c = getContentOf(e); pon(e, 'gallo_sarten', 420, 176, { turno: SARTEN.arriba - 2 }); firme(e); lejos(e, 250, 170); let avisa = 0, arde = 0, donde = { x: 0, y: 0 }; corre(e, 500, () => { const l = c.lumbre?.[0]; if (l) { if (l.avisa > 0) avisa++; else arde++; donde = l; } return arde > 0 && !l; });
    if (avisa < 30 || Math.abs(arde - 180) > 4) return `avisa ${avisa}, arde ${arde}`; return Math.hypot(donde.x - 257, donde.y - 178) > 30 && `cae a ${Math.round(Math.hypot(donde.x - 257, donde.y - 178))}`;
  },
  'la lumbre quema al que la pisa y a nadie más': () => { const e = motorDe(), c = getContentOf(e); cierra(e); pon(e, 'policia_pato', 420, 90, { stunned: 1e9 }); e.player.hp = e.player.maxHp = 6; e.player.iFrames = 0; lejos(e, 200, 170); c.lumbre = [{ x: 207, y: 178, r: 20, avisa: 30, total: 30, dura: 100, de: 'brasa' }]; corre(e, 28); if (e.player.hp < 6) return 'quema antes de caer'; corre(e, 6); const h = e.player.hp; if (h >= 6) return 'no quema'; const f = motorDe(); cierra(f); pon(f, 'policia_pato', 420, 90, { stunned: 1e9 }); f.player.hp = f.player.maxHp = 6; f.player.iFrames = 0; lejos(f, 300, 170); getContentOf(f).lumbre = [{ x: 207, y: 178, r: 20, avisa: 1, total: 30, dura: 60, de: 'brasa' }]; corre(f, 80); return (f.player.hp < 6 || !!getContentOf(f).lumbre?.length) && 'quema de lejos o no se apaga'; },
  'el carbonero avienta cinco brasas de dos segundos': () => { const e = motorDe(), c = getContentOf(e); pon(e, 'carbonero', 420, 176); firme(e); lejos(e, 260, 170); let n = 0, arde = 0, avisa = 0; corre(e, 700, () => { const l = c.lumbre ?? []; n = Math.max(n, l.length); if (l[0]?.avisa > 0) avisa++; if (l.length && l[0].avisa <= 0) arde++; return n > 0 && !l.length; }); return (n !== 5 || arde < 116 || arde > 124 || avisa < 30) && `${n} brasas, avisa ${avisa}, arde ${arde}`; },
  'si caminas, las brasas no te tocan': () => { const e = motorDe(), c = getContentOf(e); cierra(e); pon(e, 'carbonero', 420, 176); e.player.hp = e.player.maxHp = 9; e.player.iFrames = 0; lejos(e, 260, 80); corre(e, 400, () => !!c.lumbre?.length); if (!c.lumbre?.length) return 'no avienta'; const K = e.bindings; c.enemies[0].stunned = 1e9; e.keys[K.moveLeft] = true; corre(e, 45); return e.player.hp < 9 && 'lo alcanza caminando'; },
  'el farol verde apura a los demás': () => {
    const anda = (con: boolean) => { const e = motorDe(), q = pon(e, 'policia_porra', 460, 176, { moveTimer: 9e9 }); firme(e); lejos(e, 90, 170); if (con) pon(e, 'guardagujas', 500, 90, { turno: 1 }); const x = q.x; corre(e, 60); return x - q.x; }, a = anda(false), b = anda(true);
    const tira = (con: boolean) => { const e = motorDe(); pon(e, 'policia_pato', 420, 176, { fireRate: 60, fireCooldown: 60 }); firme(e); lejos(e, 200, 170); const g = con ? pon(e, 'guardagujas', 500, 90) : null, v = new Set<Projectile>(); corre(e, 400, () => { if (g) g.turno = 5; for (const p of suyas(e)) v.add(p); }); return v.size; }, c = tira(false), d = tira(true);
    return (b < a * 1.2 || d <= c) && `camina ${a.toFixed(0)} y ${b.toFixed(0)}; dispara ${c} y ${d}`;
  },
  'sin ella, o con el farol rojo, van normal': () => { const e = motorDe(), q = pon(e, 'policia_porra', 460, 176, { moveTimer: 9e9 }), g = pon(e, 'guardagujas', 500, 90, { turno: FAROL.verde + 5 }); firme(e); corre(e, 10); if (verde(g) || (q.prisa ?? 0) > 0) return 'en rojo apura'; g.turno = 1; corre(e, 10); if (!((q.prisa ?? 0) > 0)) return 'en verde no apura'; damageEnemy(e, g, 1e9, false, getContentOf(e)); corre(e, 10); return (q.prisa ?? 0) > 0 && 'ya no está y siguen con prisa'; },
  'entre más difícil, más gente por vagón y más escolta': () => {
    const cuenta = (difficulty: DifficultyMode) => { const n = { COMBAT: 0, SUBBOSS: 0, BOSS: 0 }, van = { ...n }; for (let k = 0; k < 12; k++) { const e = enTren('MAS' + k, { difficulty }); for (const p of [TREN, TREN + 1, TREN + 2, TREN + 3]) { alTramo(e, p); for (const [id, r] of e.map.rooms) if (r.type in n && !r.preso) { enterRoom(e, id, null); const t = r.type as keyof typeof n; van[t]++; n[t] += getContentOf(e).enemies.filter(q => !q.isBoss && !q.cosa && q.behavior !== 'camera').length; } } } return [n.COMBAT / van.COMBAT, n.SUBBOSS / van.SUBBOSS, n.BOSS / van.BOSS]; };
    const [f, n, d, l] = (['easy', 'normal', 'hard', 'mad'] as const).map(cuenta), dice = (q: number[]) => q.map(x => x.toFixed(1)).join(' '), mal = [...f[0] > n[0] || d[0] - n[0] < 1.2 || l[0] < d[0] ? ['vagones'] : [], ...f[1] || n[1] !== 1 || d[1] !== 1 || l[1] !== 2 ? ['subjefes'] : [], ...f[2] || n[2] || d[2] !== 1 || l[2] !== 1 ? ['jefes'] : []];
    return mal.length ? `${mal}: ${[f, n, d, l].map(dice).join(' / ')}` : false;
  },
  // En lo que esperan, no en lo que avisan: el aviso dura lo mismo para todos.
  'entre más difícil, más seguido atacan': () => {
    const cuenta = (d: DifficultyMode, nivel = 0) => { const g = motorDe('quack_blaster', [], 'ATRACO1', d, nivel), q = pon(g, 'cartera', 420, 176); firme(g); let n = 0, avisa = 0, dura = 0, antes = 0; corre(g, 1500, () => { lejos(g, 200, 170); if (q.telegraph > 0) avisa++; else if (antes > 0) { n++; dura = Math.max(dura, avisa); avisa = 0; } antes = q.telegraph; }); return { n, dura }; };
    const l = (['easy', 'normal', 'hard', 'mad'] as const).map(d => cuenta(d)), n = l.map(x => x.n), sello = cuenta('normal', REGLA.disparo).n;
    return [...n.every((x, i) => !i || x > n[i - 1]) ? [] : [`ataca ${n}`], ...sello > n[1] ? [] : [`con la regla de disparar más seguido ${sello}`], ...l.every(x => Math.abs(x.dura - l[1].dura) <= 1) ? [] : [`avisa ${l.map(x => x.dura)}`]];
  },
  'la guardagujas no ataca': () => { const e = motorDe(), q = pon(e, 'guardagujas', 300, 176); cierra(e); e.player.hp = e.player.maxHp = 6; e.player.iFrames = 0; corre(e, 300, i => { if (i % 40 === 0) lejos(e, q.x + 3, q.y); return e.player.hp < 6 || suyas(e).length > 0; }); return (e.player.hp < 6 || suyas(e).length > 0) && 'lastima'; },
  'con el dash no te perforan': () => { const e = motorDe(), q = pon(e, 'revisor', 300, 170, { stunned: 1e9 }); cierra(e); e.alert = 5; lejos(e, 250, 170); e.player.iFrames = 0; e.player.facingAngle = 0; e.keys[e.bindings.moveRight] = true; handleDash(e); corre(e, 8); void q; return e.alert !== 5 && `alerta ${e.alert}`; },
};
/** A quién le apunta el celular cuando solo se deja el dedo en disparar. */
function apuntaSolo(e: GameEngine) { const toca = new TouchInput(); e.state = GameState.PLAYING; touchState.fire.down = true; touchState.fire.x = touchState.fire.y = 0; toca.poll(e, () => {}, () => true); const a = e.touchAim?.locked ? { ...e.touchAim } : null; toca.reset(e); return a; }

/** Salas de pelea del tren, un minuto cada una, con el jugador quieto y a salvo: nadie se pierde ni se atora. */
function salas(prueba: Prueba, t: number) {
  prueba(`cinco vagones del tramo ${t + 1} sin atorarse`, () => {
    const mal: string[] = [];
    for (let i = 0; i < 5; i++) {
      const e = motorDe('quack_blaster', [], `VAGON${t}${i}`); e.map = generateMap(piso(t), e.run.seed); e.contents = new Map(); const ks = [...e.map.rooms].filter(([, r]) => r.type === RoomType.COMBAT); enterRoom(e, ks[i % ks.length][0], null); e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.transition.active = false; const c = getContentOf(e), va = new Map<Enemy, { x: number; y: number; m: number }>();
      for (const q of c.enemies) if (dormido(q)) q.turno = 1;
      for (let f = 0; f < 3000; f++) { e.player.iFrames = 9; e.player.hp = e.player.maxHp; updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING; for (const q of c.enemies) { if (!Number.isFinite(q.x + q.y) || q.x < 0 || q.y < 0 || q.x > CANVAS_WIDTH || q.y > CANVAS_HEIGHT) { mal.push(`${q.type} se pierde`); break; } if (f % 30 === 0) { const d = va.get(q) ?? { x: q.x, y: q.y, m: 0 }; d.m += Math.hypot(q.x - d.x, q.y - d.y); d.x = q.x; d.y = q.y; va.set(q, d); } } }
      for (const q of c.enemies) if (GENTE[t].includes(q.type) && (va.get(q)?.m ?? 0) < T) mal.push(`${q.type} se atora`); if (e.projectiles.length > 120 || (c.lumbre?.length ?? 0) > 60) mal.push(`${e.projectiles.length} balas, ${c.lumbre?.length} lumbres`);
    }
    return mal;
  });
}

export function revisaGente(prueba: Prueba) {
  for (const [n, f] of [...Object.entries(LISTAS), ...Object.entries(JUEGO)]) prueba(n, f);
  TODOS.forEach((t, i) => prueba(`se le gana con la Pistola Cuac: ${t}`, () => { const p = piso(i >> 1), e = motorDe(), vida = Math.round(ENEMIES[t].hp * floorScale(p, 3).hp); pon(e, t, 360, 160, { hp: vida, maxHp: vida }); cierra(e); const s = gana(e, 60); return s > 45 && `tarda ${s} s`; }));
  for (const t of TRAMOS) salas(prueba, t);
}
