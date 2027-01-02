// Revisión de los jefes: que cada quien pelee como es, que avise antes de pegar, que su consejo diga la verdad y que nada se trabe. Con el motor de verdad.
import { apunta, corre, motorDe, type Prueba } from '../atraco/pruebas';
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN } from '../game/constants';
import { BOSSES, MINIBOSSES, SUBBOSSES, type BossDef } from '../game/bossExpansion';
import { currentRoomOf, damageEnemy, getContentOf, makeBossEnemy, type GameEngine } from '../game/engine';
import { renderWorld } from '../game/render';
import type { DifficultyMode, Enemy, RoomContent } from '../game/types';
import { consejoDe, POR_ATAQUE, primero } from '../partida/consejos';
import { alcanza, pegando, type Cosa, type Golpe } from './golpes';
import { cuerpoDe, ESTILOS, formaDe, medidaDe, techoDe, TODOS } from './estilos';
import { acomoda, blando, planDe, REPERTORIO } from './mente';
import { pies, pintaJefeNuevo } from './pinta/cuerpo';
import { pose, type Mov, type Pose } from './gesto';
import { figuraDe, pintaCuerpo } from './rig';

type Dice = string | string[] | false | null | undefined;
const rango = (id: string) => BOSSES[id] ? 'boss' as const : SUBBOSSES[id] ? 'sub' as const : 'mini' as const, fichaJuego = (id: string): BossDef => BOSSES[id] ?? SUBBOSSES[id] ?? MINIBOSSES[id];
/** Los 146 que pelean con su estilo; los del tren traen lo suyo en src/tren/. */
const LISTA = TODOS.filter(id => fichaJuego(id).tren === undefined), VIDA: Record<string, number[]> = { boss: [1, .6, .3], sub: [1, .45], mini: [1, .3] };
const fases = (id: string) => VIDA[rango(id)].length;
/** Uno de cada estilo y de cada tamaño. */
const MUESTRA = ESTILOS.flatMap(s => (['mini', 'sub', 'boss'] as const).map(n => LISTA.find(id => { const { f } = formaDe(id, 0); return f.estilo === s && f.nivel === n; })!)).concat('bread_banker', 'el_cochinito');
interface Pelea { e: GameEngine; q: Enemy; c: RoomContent }
/** Ese jefe, solo en una sala sin muebles, con el pollito enfrente. */
export function pelea(id: string, fase = 0, dif: DifficultyMode = 'normal', piso = 0): Pelea {
  const e = motorDe('quack_blaster', [], 'JEFES7', dif, 0), c = getContentOf(e), q = makeBossEnemy(fichaJuego(id), id, rango(id), { hp: 1, dmg: 1, speed: 1, fire: 1, pattern: 1 }); if (piso) e.map.floorIndex = piso;
  currentRoomOf(e).cleared = false; c.clearAge = undefined; c.enemies = [q]; q.x = AN / 2 - q.size / 2; q.y = Math.max(130, techoDe(q)); q.spawnAnim = 0; e.player.x = AN / 2 + 60; e.player.y = AL - 110; e.player.maxHp = e.player.hp = 60; e.player.iFrames = 1e6;
  c.seDanCuenta = 0; if (fase) for (let i = 0; i < 90 && q.bossPhase < fase; i++) { q.stunned = 0; q.hp = q.maxHp * VIDA[rango(id)][fase]; corre(e, 1); } return { e, q, c };
}
const fijo = (p: Pelea, i: number) => { const P = p.e.player; P.iFrames = 1e6; P.hp = 60; if (i % 100 === 0) { P.x = 70 + (i * 7) % (AN - 150); P.y = 70 + (i * 3) % (AL - 150); } };

interface Hecho { golpes: Golpe[]; cerca: number; balas: { a: number; v: number; tipo: string }[]; vino: number; alto: number; anduvo: number; cubrio: boolean; hundio: boolean; blando: boolean; fuego: number; tardo: number }
/** Lo que hizo en su primer ataque, de principio a fin. */
export function primerAtaque(id: string): Hecho {
  const p = pelea(id), { e, q, c } = p, que = primero(id), h: Hecho = { golpes: [], cerca: 0, balas: [], vino: 0, alto: 0, anduvo: 0, cubrio: false, hundio: false, blando: false, fuego: 0, tardo: 0 }, ya = new Set<object>();
  while (q.hace !== que && h.tardo++ < 400) corre(e, 1); for (const b of e.projectiles) ya.add(b); let x = q.x, y = q.y;
  for (let i = 0; i < 420 && (q.hace === que || q.abierto); i++) {
    const X = e.player.x + 7, Y = e.player.y + 8, a = Math.atan2(Y - q.y - q.size / 2, X - q.x - q.size / 2);
    for (const g of c.acto?.golpes ?? []) if (!ya.has(g)) { ya.add(g); h.golpes.push({ ...g }); if (alcanza(g, X, Y, 26)) h.cerca++; }
    for (const b of e.projectiles) if (!b.friendly && !ya.has(b)) { ya.add(b); h.balas.push({ a: Math.atan2(Math.sin(Math.atan2(b.vy, b.vx) - a), Math.cos(Math.atan2(b.vy, b.vx) - a)), v: Math.hypot(b.vx, b.vy), tipo: b.type }); }
    h.vino = Math.max(h.vino, c.enemies.length - 1); h.alto = Math.max(h.alto, q.alto ?? 0); h.anduvo += Math.hypot(q.x - x, q.y - y); x = q.x; y = q.y; h.cubrio ||= !!q.cubre; h.hundio ||= q.gesto === 'hunde'; h.blando ||= blando(q); h.fuego = Math.max(h.fuego, c.lumbre?.length ?? 0); e.player.iFrames = 1e6; corre(e, 1);
  }
  return h;
}
const fx = (h: Hecho, que: Golpe['fx'], k?: Golpe['k']) => h.golpes.filter(g => g.fx === que && (!k || g.k === k)), abarca = (h: Hecho) => new Set(h.balas.map(b => Math.floor((b.a + Math.PI) / (Math.PI / 3)) % 6)).size, ancho = (h: Hecho) => h.balas.length ? Math.max(...h.balas.map(b => b.a)) - Math.min(...h.balas.map(b => b.a)) : 0;
/** Lo que promete cada consejo, contra lo que hizo. */
const CIERTO: Record<string, (h: Hecho) => boolean> = {
  pisoton: h => h.golpes.some(g => g.k === 'onda' && g.huecos!.length >= 2), mazazo: h => fx(h, 'mazo', 'linea').length > 0 && h.cerca > 0, brinco: h => h.alto > 50 && fx(h, 'brinco', 'disco').length > 0 && h.cerca > 0, hombro: h => h.anduvo > 90 && h.blando, aventon: h => h.balas.filter(b => Math.abs(b.a) < .8).length >= 6, grito: h => h.vino >= 1,
  tajo: h => h.golpes.filter(g => g.k === 'cono').length >= 1, estocada: h => h.golpes.some(g => g.k === 'linea') && h.cerca > 0, muro: h => h.golpes.some(g => g.k === 'muro' && g.paso! > 40), lluvia: h => fx(h, 'lanza', 'disco').length >= 5, guardia: h => h.cubrio && h.blando, molinete: h => fx(h, 'giro', 'disco').some(g => g.de !== undefined) && h.blando,
  rafaga: h => h.balas.length >= 10 && ancho(h) > .9, misiles: h => fx(h, 'misil', 'disco').length >= 4 && h.cerca >= 2, laser: h => h.golpes.some(g => g.k === 'rayo' && !!g.giro), garra: h => fx(h, 'garra', 'linea').length >= 2 && h.cerca > 0, arrolla: h => h.anduvo > 90 && h.fuego > 2, drones: h => h.vino >= 2,
  zarpazo: h => h.golpes.filter(g => g.k === 'cono').length >= 2, grietas: h => h.golpes.filter(g => g.k === 'linea' && g.fx === 'lava').length >= 3, escupe: h => h.fuego >= 2 || h.golpes.filter(g => g.k === 'disco').length >= 2, manos: h => fx(h, 'mano', 'disco').length >= 4 && h.cerca >= 3, aparece: h => h.hundio && fx(h, 'humo', 'disco').length > 0, absorbe: h => h.golpes.some(g => g.k === 'jalon') && h.blando,
  rueda: h => h.anduvo > 200 && h.blando, chorro: h => h.balas.length >= 10 && ancho(h) > .9, sacudida: h => fx(h, 'moneda', 'disco').length >= 6 && h.cerca >= 2, senton: h => h.alto > 50 && fx(h, 'moneda', 'disco').length >= 3, traga: h => h.golpes.some(g => g.k === 'jalon') && h.blando,
  reta: h => abarca(h) >= 5, plancha: h => h.alto > 30 && h.golpes.some(g => g.k === 'disco'), rebote: h => h.anduvo > 240 && h.blando, silla: h => h.balas.some(b => b.tipo === 'silla'), relevo: h => fx(h, 'relevo', 'linea').length >= 2,
};

/** Lo ve caminar 72 cuadros: qué tanto le cambian, de un momento a otro, las patas y lo de arriba. Entre más alto, más se espera entre un momento y otro, porque sus pasos son más largos. */
function anduvo(id: string, vx: number, vy: number, quieto = false): [number, number] {
  const W = 220, H = 230, P = 206, v = document.createElement('canvas'); v.width = W; v.height = H; const c = v.getContext('2d', { willReadFrequently: true })!, q = { id: 5, bossType: id, isBoss: true, bossPhase: 0, x: 3000, y: 3000, size: 48, hp: 9, maxHp: 9, telegraph: 0, hurtTimer: 0, spawnAnim: 0, voltea: vx > 0 } as unknown as Enemy, alto = medidaDe(id, 0).alto, corte = P - Math.round(alto * .16); let ant: Uint8ClampedArray | null = null; const n = [0, 0], hay = [0, 0], cada = Math.round(alto / 14);
  for (let f = 0; f < 102; f++) { q.x += vx; q.y += vy; c.clearRect(0, 0, W, H); c.save(); const s = pies(q); c.translate(Math.round(W / 2 - s.x), Math.round(P - s.y)); pintaJefeNuevo(c, q, 100 + f, { quieto, pollos: [] }); c.restore(); if (f < 30 || f % cada) continue; const d = c.getImageData(0, 0, W, H).data; if (ant) for (let i = 0; i < d.length; i += 4) { const z = Math.floor(i / 4 / W) > corte ? 0 : 1; if (d[i + 3] > 130) hay[z]++; if (Math.abs(d[i] - ant[i]) + Math.abs(d[i + 1] - ant[i + 1]) + Math.abs(d[i + 2] - ant[i + 2]) + Math.abs(d[i + 3] - ant[i + 3]) > 60) n[z]++; } ant = d; }
  return [n[0] / hay[0], n[1] / hay[1]];
}
/** Cuánto se abren y se cierran sus pies en una zancada, y cuánto los levanta, según su altura. */
function zancada(id: string, rumbo: number): [number, number] {
  const { f, z, ejes } = figuraDe(id, 0), alto = medidaDe(id, 0).alto, abre: number[] = [], sube: number[] = [], pie = (m: Mov, e: [number, number]) => [e[0] * z + m[0] + Math.sin(m[2]) * e[1] * z, e[1] * z + m[1] - Math.cos(m[2]) * e[1] * z * m[4]];
  for (let i = 0; i < 24; i++) { const p = pose(f, undefined, 0, 1, 1, 0, { fase: i / 24 * 6.283, rumbo, brio: 1 }), [a, b] = [pie(p.pieA, ejes.pieA), pie(p.pieB, ejes.pieB)]; abre.push(b[0] - a[0]); sube.push(a[1]); } return [(Math.max(...abre) - Math.min(...abre)) / alto, (Math.max(...sube) - Math.min(...sube)) / alto];
}

export function revisaConsejos(prueba: Prueba) {
  const todos = [...Object.keys(BOSSES), ...Object.keys(SUBBOSSES), ...Object.keys(MINIBOSSES)];
  prueba('consejos, hay 150 jefes y todos tienen estilo', () => (todos.length !== 150 || todos.some(id => !TODOS.includes(id))) && `${todos.length} en el juego y ${TODOS.length} con estilo`);
  prueba('consejos, todos tienen uno de 90 letras o menos', () => todos.filter(id => { const t = consejoDe(id); return !t || t.length > 90 || !/^[A-ZÁÉÍÓÚ].*\.$/.test(t); }).map(id => `${id}: "${consejoDe(id)}" (${consejoDe(id).length})`));
  prueba('consejos, hay uno por ataque, sin repetir', () => { const l = Object.values(REPERTORIO).flatMap(r => [...new Set(r.plan.flat(2))]); return [...l.filter(h => !POR_ATAQUE[h]).map(h => `${h} no tiene`), ...Object.keys(POR_ATAQUE).filter(h => !l.includes(h)).map(h => `${h} ya no existe`), ...(new Set(Object.values(POR_ATAQUE)).size !== l.length ? ['hay repetidos'] : [])]; });
  prueba('consejos, el primer ataque de cada jefe hace lo que dice', () => LISTA.flatMap(id => { const que = primero(id), h = primerAtaque(id); return h.tardo >= 400 ? [`${id} no atacó`] : CIERTO[que]?.(h) ? [] : [`${id}, ${que}: ${h.golpes.map(g => g.k + ' ' + g.fx)} · ${h.balas.length} tiros · anduvo ${h.anduvo.toFixed(0)}`]; }));
}

const PRUEBAS: Record<string, () => Dice> = {
  'los cinco estilos salen en todos los tamaños': () => ESTILOS.flatMap(s => ['mini', 'sub', 'boss'].flatMap(n => { const k = LISTA.filter(id => { const { f } = formaDe(id, 0); return f.estilo === s && f.nivel === n; }).length; return k < 4 ? [`${s} ${n}: ${k}`] : []; })),
  'ningún estilo usa los ataques de otro': () => { const l = Object.values(REPERTORIO).flatMap(r => Object.keys(r.hace)); return new Set(l).size !== l.length && `se repite ${l.filter((h, i) => l.indexOf(h) !== i)}`; },
  'cada fase trae algo que no hacía antes': () => LISTA.filter(id => id !== 'bread_banker').flatMap(id => { const [a, b] = [0, 1].map(f => planDe({ bossType: id, bossPhase: f, bossParts: undefined })); return b.some(h => !a.includes(h)) || b.length > a.length ? [] : [`${id}: ${a} y luego ${b}`]; }),
  'en minuto y medio hacen todo lo suyo sin salirse ni trabarse': () => MUESTRA.flatMap(id => [...Array(fases(id)).keys()].flatMap(f => {
    const p = pelea(id, f), { e, q, c } = p, hizo = new Set<string>(), mal = new Set<string>(), v = VIDA[rango(id)][f]; q.maxHp = 1e6; let quieto = 0, antes = '';
    corre(e, 5400, i => {
      fijo(p, i); q.hp = 1e6 * v; for (const b of q.bossParts ?? []) b.hp = b.maxHp = 1e6; hizo.add(q.hace ?? ''); const s = `${q.hace}${q.turno}${q.abierto}`; quieto = s === antes ? quieto + 1 : 0; antes = s; if (quieto > 90) mal.add('se quedó trabado en ' + q.hace);
      if (![q.x, q.y].every(Number.isFinite) || q.x < 20 || q.y < 20 || q.x + q.size > AN - 20 || q.y + q.size > AL - 20) mal.add(`se salió haciendo ${q.hace}`); if (!q.alto && q.gesto !== 'hunde' && q.gesto !== 'sale' && q.y < techoDe(q) - 2) mal.add(`la cabeza se mete en la pared haciendo ${q.hace}`);
      if ((c.acto?.golpes?.length ?? 0) > 60 || e.projectiles.length > 220 || c.enemies.length > 9) mal.add(`demasiado a la vez: ${c.acto?.golpes?.length} golpes, ${e.projectiles.length} tiros, ${c.enemies.length} guardias`); if (i % 200 === 0) c.enemies = [q]; return mal.size > 0;
    });
    for (const a of planDe(q)) if (!hizo.has(a)) mal.add(`nunca hizo ${a}`); return [...mal].map(m => `${id}, fase ${f + 1}: ${m}`);
  })),
  'los 146 pelean su última fase sin fallar': () => LISTA.flatMap(id => { const p = pelea(id, fases(id) - 1), h = new Set<string>(); corre(p.e, 700, i => { fijo(p, i); p.q.hp = Math.max(p.q.hp, p.q.maxHp * .1); h.add(p.q.hace ?? ''); }); return h.size < 3 || ![p.q.x, p.q.y].every(Number.isFinite) ? [`${id}: ${[...h]}`] : []; }),
  // Un golpe de lleno sin aviso no se puede esquivar: todo lo que lastima se ve antes.
  'nada pega sin avisar': () => MUESTRA.flatMap(id => [...Array(fases(id)).keys()].flatMap(f => {
    const p = pelea(id, f, 'normal', 5), { e, q, c } = p, ya = new Set<object>(), mal = new Set<string>(), v = VIDA[rango(id)][f]; q.maxHp = 1e6; let aviso = 0, corria = false;
    corre(e, 3600, i => {
      fijo(p, i); q.hp = 1e6 * v; const X = e.player.x + 7, Y = e.player.y + 8;  const va = q.gesto === 'corre' || q.gesto === 'rueda'; if (va && !corria && aviso < 12) mal.add(`embiste sin avisar en ${q.hace}`); corria = va; aviso = q.telegraph > .02 ? aviso + 1 : 0;
      for (const g of c.acto?.golpes ?? []) if (!ya.has(g)) { ya.add(g); if (g.viva <= 0 || g.k === 'jalon') continue; const d = Math.hypot(X - q.x - q.size / 2, Y - q.y - q.size / 2); if (g.k === 'onda') { if (d > 90 && Math.abs(d - (g.r ?? 10)) / g.v! < 14) mal.add(`la onda de ${q.hace} llega en nada`); } else if (g.avisa < 13) mal.add(`${q.hace} avisa ${g.avisa} cuadros (${g.fx})`); }
    });
    return [...mal].map(m => `${id}, fase ${f + 1}: ${m}`);
  })),
  'de toda onda y de todo muro se puede salir caminando': () => MUESTRA.flatMap(id => [...Array(fases(id)).keys()].flatMap(f => {
    const p = pelea(id, f, 'normal', 5), { e, q, c } = p, ya = new Set<object>(), mal = new Set<string>(); q.maxHp = 1e6; corre(e, 2400, i => { fijo(p, i); q.hp = 1e6 * VIDA[rango(id)][f]; for (const g of c.acto?.golpes ?? []) if (!ya.has(g)) { ya.add(g); if (g.k === 'muro' && (g.abre! < 26 || g.paso! < 56 || g.paso! > (g.eje === 'x' ? AL : AN) - 56)) mal.add(`muro sin paso: ${g.paso} ${g.abre}`); if (g.k === 'onda' && g.fx !== 'brinco' && g.huecos && (g.huecos.length < 2 || (g.abre ?? 0) < .25)) mal.add(`onda sin huecos en ${q.hace}`); } });
    return [...mal].map(m => `${id}, fase ${f + 1}: ${m}`);
  })),
  'al cambiar de fase sueltan lo que traían y se transforman': () => LISTA.filter(id => fases(id) > 1).flatMap(id => {
    const p = pelea(id), { e, q, c } = p, mal: string[] = []; corre(e, 130, i => fijo(p, i));
    for (let f = 1; f < fases(id); f++) { q.stunned = 0; q.hp = q.maxHp * VIDA[rango(id)][f]; let salio = false; corre(e, 40, i => { fijo(p, i); salio ||= q.hace === 'cambia'; }); if (q.bossPhase !== f) mal.push(`${id} va en la ${q.bossPhase + 1} y no en la ${f + 1}`); if (!salio) mal.push(`${id} no se transformó`); if (q.size !== medidaDe(id, f).pisa) mal.push(`${id} quedó del tamaño de antes`); if (c.acto?.golpes?.some(g => g.de === q.id && g.k !== 'onda' && g.avisa > 0)) mal.push(`${id} siguió con el golpe de antes`); } return mal;
  }),
  'el Gran Jefe pasa de máquina a pie y luego a monstruo': () => { const l = [0, 1, 2].map(f => { const { q } = pelea('bread_banker', f), { f: F } = formaDe(q.bossType, q.bossPhase); return `${F.estilo}/${q.bossParts?.length ?? 0}`; }); return l.join() !== 'maquinas/3,pesados/0,maldicion/0' && l.join(); },
  'solo las máquinas grandes traen piezas, y cada pieza rota quita un ataque': () => LISTA.flatMap(id => {
    const p = pelea(id), { e, q, c } = p, { f } = formaDe(id, 0), toca = f.estilo === 'maquinas' && f.nivel !== 'mini', l = q.bossParts ?? []; if (!toca) return l.length ? [`${id} trae ${l.length} piezas`] : []; const mal: string[] = [], van = f.cuerpo === 'vuela' ? 2 : 3; if (l.length !== van || l.some(b => b.hp !== b.maxHp || b.hp <= 0 || b.w <= 0 || b.h <= 0)) mal.push(`${id}: ${l.map(b => b.id)}`);
    corre(e, 70); const usa = REPERTORIO.maquinas.usa!, antes = planDe(q), hp = q.hp; l[0].hp = 1; apunta(e, 0, 0, false); const x = q.x + q.size / 2 + l[0].offsetX * (q.voltea ? -1 : 1), y = q.y + q.size / 2 + l[0].offsetY - (q.alto ?? 0);
    e.player.x = x - 7; e.player.y = Math.min(AL - 60, y + 60); corre(e, 24, () => { e.player.iFrames = 1e6; const X = q.x + q.size / 2 + l[0].offsetX * (q.voltea ? -1 : 1), Y = q.y + q.size / 2 + l[0].offsetY - (q.alto ?? 0); apunta(e, X, Y); e.player.x = X - 7; e.player.y = Math.min(AL - 60, Y + 50); return l[0].destroyed; });
    if (!l[0].destroyed) mal.push(`${id}: no se le rompe el cañón`); else { const luego = planDe(q); if (luego.some(h => usa[h] === 'canon')) mal.push(`${id} sigue con ${luego}`); if (antes.length === luego.length) mal.push(`${id} no perdió nada`); if (!q.abierto) mal.push(`${id} no se mareó`); if (q.hp >= hp) mal.push(`${id} no sintió nada`); }
    for (const b of l) b.destroyed = true; if (planDe(q).some(h => usa[h])) mal.push(`${id} sin piezas hace ${planDe(q)}`); corre(e, 500, i => { fijo(p, i); return false; }); if (c.enemies[0] !== q) mal.push(`${id} se fue`); return mal;
  }),
  'abierto le duele la mitad más, y con la guardia arriba de frente no le entra nada': () => {
    const mal: string[] = [], pega = (q: Enemy, e: GameEngine, c: RoomContent) => { const a = q.hp; damageEnemy(e, q, 100, false, c); return a - q.hp; }; { const { e, q, c } = pelea('tax_collector'); q.hp = q.maxHp = 1e5; const a = pega(q, e, c); q.abierto = 50; const b = pega(q, e, c); if (!(b > a * 1.35)) mal.push(`cerrado ${a}, abierto ${b}`); }
    const id = LISTA.find(k => formaDe(k, 0).f.estilo === 'acero' && planDe({ bossType: k, bossPhase: 0, bossParts: undefined }).includes('guardia'))!; for (const [lado, entra] of [[1, false], [-1, true]] as const) {
      const { e, q } = pelea(id), b = bala(e), y = cuerpoDe(q).y; q.hp = q.maxHp = 1e6; e.player.x = q.x + q.size / 2 + lado * 150; e.player.y = y; q.speed = 0; e.projectiles = [{ ...b, x: q.x + q.size / 2 + lado * 90, y, vx: -lado * 7, vy: 0 }];
      for (let i = 0; i < 26; i++) { q.stunned = 9; q.cubre = true; q.moveAngle = 0; corre(e, 1); } const quito = 1e6 - q.hp; if (quito > 0 !== entra) mal.push(`${id}: por ${lado > 0 ? 'enfrente' : 'atrás'} le quitó ${quito}`);
    }
    return mal;
  },
  'por el aire y bajo el piso no se choca con él': () => { const { e, q, c } = pelea('general_ganso'); e.player.iFrames = 0; q.speed = 0; const aqui = () => { e.player.x = q.x + q.size / 2 - 7; e.player.y = q.y + q.size / 2 - 8; e.player.iFrames = 0; e.player.hp = 60; corre(e, 1); return 60 - e.player.hp; }; q.alto = 60; const a = aqui(); q.alto = 0; q.gesto = undefined; const b = aqui(); return (a > 0 || b <= 0 || c.enemies.length !== 1) && `por el aire quita ${a}, parado ${b}`; },
  'al caer se acaban sus golpes y se abre la puerta': () => MUESTRA.flatMap(id => { const p = pelea(id, fases(id) - 1), { e, q, c } = p; corre(e, 160, i => fijo(p, i)); damageEnemy(e, q, 1e9, false, c); c.enemies = c.enemies.filter(g => g.isBoss); corre(e, 6); return [...(c.acto?.golpes?.some(pegando) ? [`${id} sigue pegando`] : []), ...(!currentRoomOf(e).cleared ? [`${id}: la puerta sigue cerrada`] : [])]; }),
  'un atraco guardado con el jefe de antes sigue sirviendo': () => LISTA.filter((_, i) => i % 7 === 0).flatMap(id => { const p = pelea(id), { e, q } = p; q.size = 36; q.hitboxW = 30; q.hitboxH = 44; q.bossParts = [{ id: 'left_turret', kind: 'turret', offsetX: -20, offsetY: 0, w: 12, h: 12, hp: 40, maxHp: 40, destroyed: false }]; q.hace = undefined; q.turno = undefined; acomoda(q); corre(e, 400, i => fijo(p, i)); return q.size !== medidaDe(id, q.bossPhase).pisa || q.bossParts?.some(b => b.id === 'left_turret') ? [`${id}: ${q.size}, ${q.bossParts?.map(b => b.id)}`] : []; }),
'entre más difícil, más les avientan': () => { const ids = ['tax_collector', 'sargento_migajas', 'head_baker', 'captain_honk', 'don_levadura', 'general_ganso', 'director_seguridad'], n = (['easy', 'normal', 'hard', 'mad'] as const).map(d => ids.reduce((suma, id) => { const p = pelea(id, 0, d), ya = new Set<object>(); corre(p.e, 2400, i => { fijo(p, i); p.q.hp = p.q.maxHp; p.c.enemies = [p.q]; for (const b of p.e.projectiles) if (!b.friendly) ya.add(b); }); return suma + ya.size; }, 0)); return !(n[0] < n[1] && n[1] < n[2] && n[2] < n[3]) && `${n}`; },
};
const bala = (e: GameEngine) => { apunta(e, 0, 0); let b = e.projectiles.find(p => p.friendly); for (let i = 0; i < 30 && !b; i++) { corre(e, 1); b = e.projectiles.find(p => p.friendly); } apunta(e, 0, 0, false); e.projectiles = []; return { ...b!, hitEnemies: new Set<number>(), lifetime: 99 }; };

const DIBUJO: Record<string, () => Dice> = {
  'al caminar se les ven los pasos, las orugas corren y la masa se estira': () => { const ya = new Set<string>(); return LISTA.concat('el_cochinito').flatMap(id => { const { f } = formaDe(id, 0), k = f.estilo + f.cuerpo + f.nivel; if (ya.has(k) || f.cuerpo === 'vuela' || f.cuerpo === 'espectro') return []; ya.add(k); return [[-1, 0], [0, 1]].flatMap(([vx, vy]) => { const m = anduvo(id, vx, vy), pide = f.cuerpo === 'orugas' ? [.14, .2] : f.cuerpo === 'masa' ? [.3, .35] : [.45, .35], ruede = f.cuerpo === 'orugas' || f.cuerpo === 'masa', p = zancada(id, vx ? 1 : 0), abre = ruede || !vx ? 0 : f.cuerpo === 'aranas' ? .12 : .25; return m[0] >= pide[0] && m[1] >= pide[1] && p[0] >= abre && (ruede || p[1] >= .03) ? [] : [`${id} (${k}) ${vx ? 'de lado' : 'para abajo'}: abajo ${Math.round(m[0] * 100)} %, arriba ${Math.round(m[1] * 100)} %, abre ${Math.round(p[0] * 100)} %, levanta ${Math.round(p[1] * 100)} %`]; }); }); },
  'un golpe que cae fuera de la sala no rompe el dibujo': () => { const p = pelea('captain_honk'), { e, c } = p, todas: Cosa[] = ['polvo', 'mazo', 'brinco', 'piedra', 'tajo', 'punta', 'lanzas', 'lanza', 'giro', 'misil', 'garra', 'zarpa', 'lava', 'mano', 'humo', 'horno', 'lona', 'relevo', 'confeti', 'moneda']; e.ctx.canvas.width = AN; e.ctx.canvas.height = AL; corre(e, 40); return todas.flatMap(fx => [-37, -36, -35, AN + 20].flatMap(x => [12, 0].flatMap(avisa => { c.acto = { ...c.acto, golpes: [{ k: 'disco', fx, x, y: x, r: 17, avisa, total: 40, viva: 1, dura: 10, tope: 20, a: 0, l: 120, w: 20, abre: .4 }] } as typeof c.acto; try { renderWorld(e, { x: 0, y: 0, w: AN, h: AL }); return []; } catch (m) { return [`${fx} en ${x}: ${(m as Error).message}`]; } }))); },
  'los que flotan se ladean hacia donde van y mueven los brazos': () => ['cajero_fantasma', 'dron_centinela'].concat(LISTA.filter(id => ['vuela', 'espectro'].includes(formaDe(id, 0).f.cuerpo) && rango(id) !== 'mini').slice(0, 3)).flatMap(id => { const m = anduvo(id, -1, 0), { f } = formaDe(id, 0), de = (rumbo: number) => [0, 1, 2, 3].map(i => pose(f, undefined, 0, i * .4, 1, 0, { fase: i * 1.57, rumbo, brio: 1 })), va = de(1), atras = de(-1), abre = (l: Pose[]) => Math.max(...l.map(p => p.brazoB[2])) - Math.min(...l.map(p => p.brazoB[2])); return m[1] >= .28 && abre(va) > .2 && va.every(p => p.raiz[2] < -.08) && atras.every(p => p.raiz[2] > .08) ? [] : [`${id}: arriba cambia ${Math.round(m[1] * 100)} %, brazos ${abre(va).toFixed(2)}, ladeo ${va[0].raiz[2].toFixed(2)} y ${atras[0].raiz[2].toFixed(2)}`]; }),
  'parado no patalea, y con Menos movimiento sí da pasos': () => ['tax_collector', 'sargento_migajas', 'tostador_tactico'].flatMap(id => { const p = anduvo(id, 0, 0, true), m = anduvo(id, -1, 0, true); return [p[0] > .08 ? `${id}: parado cambia ${Math.round(p[0] * 100)} %` : '', m[0] < .3 ? `${id}: con Menos movimiento cambia ${Math.round(m[0] * 100)} %` : ''].filter(Boolean); }),
  'los 150 se dibujan en todas sus fases y no hay dos iguales': () => {
    const l = document.createElement('canvas'); l.width = 220; l.height = 230; const c = l.getContext('2d', { willReadFrequently: true })!, ya = new Map<string, string>(), mal: string[] = [];
    for (const id of TODOS) for (let f = 0; f < (BOSSES[id] ? 3 : 2); f++) {
      c.clearRect(0, 0, 220, 230); pintaCuerpo(c, { bossType: id, bossPhase: f } as Enemy, 110, 206, 1, {}); const d = c.getImageData(0, 0, 220, 230).data; let n = 0, s = 7; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 40) n++; s = s * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7 + d[i + 3] | 0; } const de = medidaDe(id, f); if (n < de.alto * de.ancho * .35) mal.push(`${id}, fase ${f + 1}: ${n} puntos`); if (f) continue; const otro = ya.get(String(s)); if (otro) mal.push(`${id} es igual que ${otro}`); ya.set(String(s), id);
    }
    return mal;
  },
  'caben en la sala y se dibujan peleando, cayendo y vencidos': () => MUESTRA.flatMap(id => { const p = pelea(id, fases(id) - 1), { e, q, c } = p; e.ctx.canvas.width = AN; e.ctx.canvas.height = AL; try { corre(e, 500, i => { fijo(p, i); if (i % 25 === 0) renderWorld(e, { x: 0, y: 0, w: AN, h: AL }); }); damageEnemy(e, q, 1e9, false, c); corre(e, 90, i => { if (i % 15 === 0) renderWorld(e, { x: 0, y: 0, w: AN, h: AL }); }); return []; } catch (x) { return [`${id}: ${(x as Error).message}`]; } }),
};
export function revisaPelea(prueba: Prueba) { for (const [n, f] of Object.entries(PRUEBAS)) prueba('jefes, ' + n, f); for (const [n, f] of Object.entries(DIBUJO)) prueba('dibujo de jefes, ' + n, f); }
