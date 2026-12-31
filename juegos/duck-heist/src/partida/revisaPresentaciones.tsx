// Revisión de las presentaciones: que cada consejo sea cierto según el motor, que todas se salten sin
// disparar, que no duren más que antes y que sus letreros quepan, se lean y no tapen al jefe.
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { CANVAS_HEIGHT as H, CANVAS_WIDTH as W, GameState as S, HEIST_INTRO_FRAMES, RoomType } from '../game/constants';
import { BOSSES, MINIBOSSES, SUBBOSSES, type BossDef } from '../game/bossExpansion';
import { agarrarPan, createEngine, currentRoomOf, enterRoom, getContentOf, makeBossEnemy, salirALaCalle, startGame, updateEngine } from '../game/engine';
import { renderWorld } from '../game/render';
import type { Enemy, GameEngine } from '../game/types';
import { acomodo } from '../menus/Menus';
import { aPantalla, crearCamara, encuadra, medir, origen, tamanoLienzo } from './camara';
import { consejoDe } from './consejos';
import type { Reloj } from './Hud';
import { ganado, saltar, sigue } from './presenta';
import Presentaciones from './Presentaciones';
import type { Informe } from './revision';
import { TREN } from '../tren/tren';

type Prueba = (nombre: string, f: () => string | string[] | null | undefined | false) => void;
type Rango = 'mini' | 'sub' | 'boss';
const TODOS = ([['boss', BOSSES], ['sub', SUBBOSSES], ['mini', MINIBOSSES]] as [Rango, Record<string, BossDef>][]).flatMap(([r, g]) => Object.entries(g).map(([id, def]) => ({ id, def, rango: r })));
const motor = () => { const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!); e.testing = true; e.seedInput = 'GALERIA1'; startGame(e); return e; };
const jefe = (id: string): Enemy => { const q = TODOS.find(t => t.id === id)!; return makeBossEnemy(q.def, id, q.rango, { hp: 1, dmg: 1, speed: 1, fire: 1, pattern: 1 }); };
/** Una pelea recién empezada contra ese jefe, con el pollito enfrente. */
const pelea = (id: string) => {
  const e = motor(); e.floorIntroTimer = 0; e.state = S.PLAYING; const r = currentRoomOf(e), c = getContentOf(e), b = jefe(id);
  r.cleared = false; r.type = RoomType.COMBAT; r.modifier = undefined; r.layout = r.layout.map((f, y) => f.map((q, x) => y > 0 && x > 0 && y < r.layout.length - 1 && x < f.length - 1 ? 0 : q));
  c.enemies = [b]; b.spawnAnim = 0; e.player.x = W / 2 + 60; e.player.y = H - 110; e.player.iFrames = 1e6; return { e, b, c };
};

/** Lo que el jefe hizo en el cuadro de su primer ataque y en los que siguen. */
function primerAtaque(id: string) {
  const { e, b, c } = pelea(id); let antes = { x: b.x, y: b.y }, n = 0;
  while (!b.bossAttackIndex && n++ < 400) { antes = { x: b.x, y: b.y }; e.projectiles = []; c.airStrikes = []; c.puddles = []; updateEngine(e); }
  const px = e.player.x + 7, py = e.player.y + 8, bx = b.x + b.size / 2, by = b.y + b.size / 2, ang = Math.atan2(py - by, px - bx), gira = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const balas = e.projectiles.filter(p => !p.friendly).map(p => ({ a: gira(Math.atan2(p.vy, p.vx) - ang), v: Math.hypot(p.vx, p.vy) })), marcas = (c.airStrikes ?? []).map(a => ({ x: a.x, y: a.y }));
  const fuego = c.puddles.filter(p => p.kind === 'fire').map(p => ({ x: p.x, y: p.y })), vivos = c.enemies.length, salto = Math.hypot(b.x - antes.x, b.y - antes.y), x0 = b.x, y0 = b.y;
  for (let i = 0; i < 12; i++) updateEngine(e);
  const avanza = (b.x - x0) * Math.cos(ang) + (b.y - y0) * Math.sin(ang);
  return { balas, marcas, fuego, vivos, salto, avanza, px, py, bx, by, tardo: n };
}
type Hecho = ReturnType<typeof primerAtaque>;
const junto = (q: { x: number; y: number }[], x: number, y: number, r: number) => q.filter(p => Math.hypot(p.x - x, p.y - y) < r).length;
const enfrente = (h: Hecho, centro = 0, abre = .75) => h.balas.filter(q => Math.abs(q.a - centro) < abre).length;
const vuelta = (h: Hecho) => { const s = new Set(h.balas.map(q => Math.floor((q.a + Math.PI) / (Math.PI / 3)) % 6)); return s.size; };
/** Lo que dice cada consejo, comprobado contra lo que hizo el jefe. La clave es su primera frase. */
const CIERTO: [RegExp, (h: Hecho) => boolean][] = [
  [/^Abre su tiro en abanico/, h => enfrente(h) >= 3],
  [/^Dispara en círculo/, h => vuelta(h) === 6],
  [/^Suelta dos anillos/, h => vuelta(h) === 6 && new Set(h.balas.map(q => q.v.toFixed(1))).size >= 2],
  [/^Abre dos abanicos/, h => enfrente(h, -.48, .3) >= 2 && enfrente(h, .48, .3) >= 2],
  [/^Te rodea de fuego/, h => junto(h.fuego, h.px, h.py, 90) >= 5],
  [/^Marca círculos alrededor de ti/, h => junto(h.marcas, h.px, h.py, 125) >= 4],
  [/^Bombardea una franja/, h => { const cuenta = (k: 'x' | 'y') => Math.max(0, ...h.marcas.map(m => h.marcas.filter(q => Math.abs(q[k] - m[k]) < 1).length)); return Math.max(cuenta('x'), cuenta('y')) >= 4; }],
  [/^Embiste en línea recta/, h => h.avanza > 8],
  [/^Llama refuerzos/, h => h.vivos >= 2],
  [/^Tira pocas balas/, h => { const q = h.balas.filter(b => Math.abs(b.a) < .12); return q.length > 0 && Math.max(...q.map(b => b.v)) > 3.4; }],
  [/^Marca círculos a su alrededor/, h => junto(h.marcas, h.bx, h.by, 80) >= 5],
  [/^Se esfuma/, h => h.salto > 70 && Math.hypot(h.px - h.bx, h.py - h.by) > 110],
];
/** Los clásicos llevan consejo escrito a mano: si alguien les cambia la coreografía, hay que volver a leerlo. */
const COREOGRAFIA: Record<string, number | null> = { head_baker: 1, el_auditor: 1, ganso_antidisturbios: 0, cajero_3000: 1, captain_honk: 2, comisario_pico_duro: 2, toaster_9000: 1, general_ganso: 0, don_levadura: 1, director_seguridad: 2, tax_collector: null, sargento_migajas: null, dron_centinela: null, panadero_loco: null };

export function revisaConsejos(prueba: Prueba) {
  const lista = TODOS.filter(q => !q.def.legacy && q.def.tren === undefined), clasicos = TODOS.filter(q => q.def.legacy);
  prueba('consejos, hay 149 jefes: 131 con lista, 14 clásicos y 4 del tren', () => (lista.length !== 131 || clasicos.length !== 14 || TODOS.length !== 149) && `${lista.length} y ${clasicos.length} de ${TODOS.length}`);
  prueba('consejos, todos tienen uno de 90 letras o menos', () => TODOS.filter(({ id }) => { const t = consejoDe(id); return !t || t.length > 90 || !/^[A-ZÁÉÍÓÚ].*\.$/.test(t); }).map(({ id }) => `${id}: "${consejoDe(id)}" (${consejoDe(id).length})`));
  prueba('consejos, el primer ataque de los 131 hace lo que dice', () => {
    const mal: string[] = [];
    for (const { id } of lista) { const t = consejoDe(id), q = CIERTO.find(([r]) => r.test(t)); if (!q) { mal.push(`${id}: "${t}" no está en la lista`); continue; } const h = primerAtaque(id); if (h.tardo >= 400) mal.push(`${id}: no atacó`); else if (!q[1](h)) mal.push(`${id}: "${t.slice(0, 28)}…" y no pasa`); }
    return mal;
  });
  prueba('consejos, los doce salen en algún jefe', () => CIERTO.filter(([r]) => !lista.some(({ id }) => r.test(consejoDe(id)))).map(([r]) => String(r)));
  prueba('consejos, los 14 clásicos tienen el suyo', () => { const suyos = clasicos.map(({ id }) => consejoDe(id)); return [...clasicos.filter(({ id }) => lista.some(q => consejoDe(q.id) === consejoDe(id))).map(q => `${q.id} usa uno de la lista`), ...(new Set(suyos).size !== 14 ? ['hay repetidos'] : [])]; });
  prueba('consejos, los clásicos conservan la coreografía con la que se escribieron', () => clasicos.filter(({ id, def }) => (def.phaseAttackPlan?.[0][0] ?? null) !== COREOGRAFIA[id]).map(({ id, def }) => `${id} ahora empieza con ${def.phaseAttackPlan?.[0][0]}`));
}

// ---------------------------------------------------------------- saltar, durar y contar
const pon: Record<string, (e: GameEngine) => void> = {
  atraco: e => { e.state = S.HEIST_INTRO; e.heistIntroTimer = HEIST_INTRO_FRAMES; e.pendingMode = 'heist'; },
  piso: e => { e.state = S.FLOOR_INTRO; e.floorIntroTimer = 110; },
  limpio: e => { e.state = S.FLOOR_CLEAR; e.floorClearTimer = 120; },
  jefe: e => { enterRoom(e, e.map.bossKey, null); },
  calle: e => { e.map.floorIndex = 5; e.state = S.PLAYING; getContentOf(e).pan = { x: W / 2, y: H / 2, luz: 1 }; agarrarPan(e); salirALaCalle(e); },
};
const corre = (e: GameEngine, hasta: () => boolean, max = 500) => { let n = 0; while (!hasta() && n < max) { updateEngine(e); sigue(e); n++; } return n; };

export function revisaSaltos(prueba: Prueba) {
  const TOPE: Record<string, number> = { atraco: 138, piso: 110, limpio: 65, jefe: 165, calle: 450 };
  for (const cual of Object.keys(pon)) {
    prueba(`presentación, ${cual}: no dura más que antes`, () => { const e = motor(); pon[cual](e); sigue(e); const s = e.state, n = corre(e, () => e.state !== s); return n > TOPE[cual] && `${n} cuadros y eran ${TOPE[cual]}`; });
    prueba(`presentación, ${cual}: se salta en menos de 10 cuadros y sigue lo mismo`, () => {
      const a = motor(), b = motor(); for (const e of [a, b]) { pon[cual](e); sigue(e); } const s = a.state;
      corre(a, () => a.state !== s); corre(b, () => false, 24); if (!saltar(b)) return 'no se saltó'; const n = corre(b, () => b.state !== s);
      return n > 9 ? `tardó ${n}` : a.state !== b.state || a.map.floorIndex !== b.map.floorIndex ? `quedó en ${b.state} piso ${b.map.floorIndex} y debía ser ${a.state} piso ${a.map.floorIndex}` : null;
    });
    prueba(`presentación, ${cual}: el toque con el que llegaste no la salta`, () => { const e = motor(); pon[cual](e); sigue(e); corre(e, () => false, 6); return saltar(e) && 'se saltó al sexto cuadro'; });
  }
  prueba('presentación, una tecla que ya venía apretada no la salta', () => { const e = motor(); pon.jefe(e); sigue(e); e.keys[' '] = e.keys.enter = e.mouseDown = true; const t = e.bossIntroTimer; corre(e, () => false, 30); return e.bossIntroTimer !== t - 30 && `quedan ${e.bossIntroTimer} de ${t}`; });
  prueba('presentación, jugando no hay nada que saltar', () => { const e = motor(); e.state = S.PLAYING; sigue(e); return saltar(e) && 'dijo que saltó'; });
  prueba('presentación, la segunda vez con el mismo jefe dura menos de la mitad', () => {
    const mal: string[] = [];
    for (const tipo of [RoomType.BOSS, RoomType.SUBBOSS, RoomType.MINIBOSS]) { const e = motor(), k = [...e.map.rooms].find(([, r]) => r.type === tipo)?.[0]; if (!k) continue; enterRoom(e, k, null); const a = e.bossIntroTimer; e.state = S.PLAYING; enterRoom(e, k, null); if (!(a > 0 && e.bossIntroTimer < a / 2)) mal.push(`${tipo}: ${a} y luego ${e.bossIntroTimer}`); }
    return mal;
  });
  prueba('piso limpio, cuenta solo lo que ganaste en ese piso', () => {
    const e = motor(); sigue(e); e.stats.breadStolen += 40; e.stats.enemiesDefeated += 5; e.run.items += 1; const p = ganado(e);
    pon.limpio(e); corre(e, () => e.map.floorIndex === 1); e.stats.breadStolen += 7; const q = ganado(e);
    return JSON.stringify([p, q]) !== JSON.stringify([{ entero: true, migajas: 40, enemigos: 5, cosas: 1 }, { entero: true, migajas: 7, enemigos: 0, cosas: 0 }]) && JSON.stringify([p, q]);
  });
  prueba('piso limpio, un atraco retomado a medio piso no inventa la cuenta', () => { const e = motor(); e.state = S.PLAYING; e.stats.breadStolen = 300; e.map = { ...e.map }; sigue(e); e.stats.breadStolen += 12; const g = ganado(e); return (g.entero || g.migajas !== 312) && JSON.stringify(g); });
}

// ---------------------------------------------------------------- lo que se ve
export interface EscenaP { nombre: string; tapa: boolean; pon: (e: GameEngine) => void }
const deJefe = (e: GameEngine, tipo: RoomType, ...ids: string[]) => {
  const r = currentRoomOf(e), c = getContentOf(e); r.type = tipo; r.cleared = false; c.enemies = ids.map(jefe); c.enemies.forEach((b, i) => { b.spawnAnim = 0; if (ids.length > 1) { b.x = W * (i ? .71 : .29) - b.size / 2; b.y = H * .25; } });
  e.player.x = W / 2 - 7; e.player.y = H - 90; e.state = S.BOSS_INTRO; e.bossIntroTimer = 120; e.bossIntroName = 'X';
};
const largo = (g: Record<string, BossDef>) => Object.keys(g).sort((a, b) => g[b].name.length - g[a].name.length)[0];
export const ESCENAS_P: EscenaP[] = [
  { nombre: 'empieza el atraco', tapa: true, pon: e => pon.atraco(e) },
  { nombre: 'empieza sin fin', tapa: true, pon: e => { pon.atraco(e); e.pendingMode = 'endless'; } },
  { nombre: 'empieza diario', tapa: true, pon: e => { pon.atraco(e); e.pendingMode = 'daily'; } },
  ...[0, 1, 2, 3, 4, 5].map(n => ({ nombre: `llegas al piso ${n + 1}`, tapa: true, pon: (e: GameEngine) => { e.map.floorIndex = n; pon.piso(e); } })),
  { nombre: 'piso limpio', tapa: true, pon: e => { e.map.floorIndex = 2; sigue(e); e.stats.breadStolen = 9999; e.stats.enemiesDefeated = 148; e.run.items = 12; pon.limpio(e); } },
  { nombre: 'piso limpio sin nada', tapa: true, pon: e => { sigue(e); pon.limpio(e); } },
  { nombre: 'último piso limpio', tapa: true, pon: e => { e.map.floorIndex = 5; sigue(e); e.stats.breadStolen = 320; e.stats.enemiesDefeated = 31; pon.limpio(e); } },
  { nombre: 'sales a la calle con el pan entero', tapa: true, pon: e => pon.calle(e) },
  { nombre: 'sales a la calle por un segundo y casi sin pan', tapa: true, pon: e => { pon.calle(e); Object.assign(e.fuga!, { tiempo: 60, trozos: 1 }); } },
  { nombre: 'sales a la calle tarde', tapa: true, pon: e => { pon.calle(e); Object.assign(e.fuga!, { tiempo: 0, trozos: 3 }); } },
  { nombre: 'piso limpio retomado', tapa: true, pon: e => { e.state = S.PLAYING; e.map = { ...e.map, floorIndex: 3 }; e.stats.breadStolen = 1204; sigue(e); pon.limpio(e); } },
  { nombre: 'empieza el tren', tapa: true, pon: e => { pon.atraco(e); e.lugar = 'tren'; } },
  { nombre: 'sin fin con el tren escogido', tapa: true, pon: e => { pon.atraco(e); e.lugar = 'tren'; e.pendingMode = 'endless'; } },
  ...[0, 1, 2, 3].map(n => ({ nombre: `llegas al tramo ${n + 1} del tren`, tapa: true, pon: (e: GameEngine) => { e.map.floorIndex = TREN + n; pon.piso(e); } })),
  ...[0, 2, 3].map(n => ({ nombre: `tramo ${n + 1} del tren limpio`, tapa: true, pon: (e: GameEngine) => { e.map.floorIndex = TREN + n; sigue(e); if (n) { e.stats.breadStolen = 9999; e.stats.enemiesDefeated = 148; e.run.items = 12; } pon.limpio(e); } })),
  { nombre: 'jefe del tren', tapa: false, pon: e => { e.map.floorIndex = TREN + 1; deJefe(e, RoomType.BOSS, 'toaster_9000'); } },
  { nombre: 'jefe', tapa: false, pon: e => deJefe(e, RoomType.BOSS, 'toaster_9000') },
  { nombre: 'jefe de nombre largo', tapa: false, pon: e => deJefe(e, RoomType.BOSS, largo(BOSSES)) },
  { nombre: 'jefe final', tapa: false, pon: e => { e.map.floorIndex = 5; deJefe(e, RoomType.BOSS, 'bread_banker'); } },
  { nombre: 'subjefe', tapa: false, pon: e => deJefe(e, RoomType.SUBBOSS, largo(SUBBOSSES)) },
  { nombre: 'minijefe', tapa: false, pon: e => deJefe(e, RoomType.MINIBOSS, largo(MINIBOSSES)) },
  { nombre: 'dos jefes en sin fin', tapa: false, pon: e => { e.gameMode = 'endless'; e.endless.round = 300; deJefe(e, RoomType.BOSS, 'general_ganso', 'director_seguridad'); } },
  { nombre: 'jefe mutado en sin fin', tapa: false, pon: e => { e.gameMode = 'endless'; e.endless.round = 140; deJefe(e, RoomType.BOSS, 'comisario_pico_duro'); getContentOf(e).enemies[0].mutation = 'REFUERZOS'; } },
];
const asienta = (cam: ReturnType<typeof crearCamara>, e: GameEngine) => { for (let i = 0; i < 240; i++) encuadra(cam, e, false); };
const luz = (r: number, g: number, b: number) => { const f = (v: number) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };

/** Pinta la escena completa (sala y letreros) dentro de una caja, como en el juego. */
export function monta(esc: EscenaP, w: number, h: number, movil: boolean, quieto = false) {
  const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!), cam = crearCamara(), reloj: Reloj = new Set();
  e.testing = true; e.seedInput = 'GALERIA1'; startGame(e); e.touchMode = movil; e.settings = { ...e.settings, reduceMotion: quieto }; esc.pon(e); sigue(e);
  medir(cam, w, h, movil); asienta(cam, e); const t = tamanoLienzo(cam); l.width = t.w; l.height = t.h;
  const caja = document.createElement('div'), encima = document.createElement('div'); caja.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:9999;overflow:hidden;background:#1d1026`; caja.append(l, encima); document.body.append(caja);
  const o = origen(cam); l.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;image-rendering:pixelated;width:${t.w / 2 * cam.z}px;height:${t.h / 2 * cam.z}px;transform:translate(${(o.x - cam.x) * cam.z}px,${(o.y - cam.y) * cam.z}px)`;
  const pinta = () => { if (!esc.tapa) { const c = e.ctx; c.setTransform(2, 0, 0, 2, -o.x * 2, -o.y * 2); c.imageSmoothingEnabled = false; renderWorld(e, { x: o.x, y: o.y, w: t.w / 2, h: t.h / 2 }); } reloj.forEach(f => f()); };
  const raiz = createRoot(encima); flushSync(() => raiz.render(<Presentaciones e={e} cam={cam} reloj={reloj} movil={movil} medida={{ w, h }} salta={() => saltar(e)} />)); pinta();
  return { e, cam, o, caja, pinta, quita: () => { raiz.unmount(); caja.remove(); }, avanza: (n: number) => { for (let i = 0; i < n; i++) { updateEngine(e); sigue(e); } pinta(); } };
}

/** &solo=tren revisa solo las que lleven eso en el nombre. */
export async function revisaLetreros(inf: Informe, medidas: [number, number, boolean][]) {
  await document.fonts.ready; const solo = new URLSearchParams(location.search).get('solo') ?? '', cuadro = () => new Promise(r => requestAnimationFrame(r));
  for (const [w, h, movil] of medidas) for (const esc of ESCENAS_P.filter(x => x.nombre.includes(solo))) {
    const donde = `presentación, ${esc.nombre} a ${w}×${h}`, anota = (que: string, mal: string[]) => { if (mal.length) inf.failures.push(`${donde}, ${que}: ${[...new Set(mal)].slice(0, 5).join('; ')}`); else inf.passed++; };
    let m: ReturnType<typeof monta> | null = null;
    try {
      m = monta(esc, w, h, movil); m.avanza(42); await cuadro(); await cuadro(); m.pinta();
      for (const a of m.caja.getAnimations({ subtree: true })) a.finish();
      const { u } = acomodo({ w, h }), textos = [...m.caja.querySelectorAll<HTMLElement>('small,h2,p,b,kbd,em')].filter(x => x.checkVisibility() && x.textContent!.trim()), R = textos.map(x => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect(); });
      if (!textos.length) throw new Error('no hay letreros');
      anota('cabe', textos.filter((_, i) => R[i].left < 6 || R[i].top < 4 || R[i].right > w - 6 || R[i].bottom > h - 4).map(x => x.textContent!));
      anota('letra', textos.filter(x => parseFloat(getComputedStyle(x).fontSize) * u < (movil ? 14 : 16) - .01).map(x => `${x.textContent} ${(parseFloat(getComputedStyle(x).fontSize) * u).toFixed(1)}`));
      const piezas = [...m.caja.querySelectorAll<HTMLElement>('[data-letrero]')].map(x => ({ n: x.dataset.letrero!, r: x.getBoundingClientRect() }));
      anota('encimado', piezas.flatMap((a, i) => piezas.slice(i + 1).filter(b => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1).map(b => `${a.n} con ${b.n}`)));
      anota('sin gritar ni inglés', textos.filter(x => /[A-ZÁÉÍÓÚÑ]{4,}/.test(x.textContent!) || /\b(boss|run|floor|skip|endless|warning)\b/i.test(x.textContent!)).map(x => x.textContent!));
      // Detrás de cada letra: lo que tenga su propio fondo, o lo que de verdad quedó pintado ahí.
      const lienzo = m.caja.querySelector<HTMLCanvasElement>(esc.tapa ? '.pt-corte canvas' : ':scope > canvas')!, L = lienzo.getBoundingClientRect(), g = lienzo.getContext('2d')!, oscuro: string[] = [];
      textos.forEach((x, i) => {
        let f: string | null = null; for (let y: HTMLElement | null = x; y && y !== m!.caja && !f; y = y.parentElement) { const c = getComputedStyle(y).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && !y.matches('.pt,.pt-corte')) f = c; }
        const [r0, g0, b0] = getComputedStyle(x).color.match(/[\d.]+/g)!.map(Number), t = luz(r0, g0, b0), contra = (v: number) => (Math.max(v, t) + .05) / (Math.min(v, t) + .05);
        if (f) { const [r, a, b] = f.match(/[\d.]+/g)!.map(Number), c = contra(luz(r, a, b)); if (c < 4.5) oscuro.push(`${x.textContent} ${c.toFixed(1)}`); return; }
        const k = lienzo.width / L.width, q = R[i], X = Math.max(0, Math.floor((q.left - L.left) * k)), Y = Math.max(0, Math.floor((q.top - L.top) * k)), d = g.getImageData(X, Y, Math.max(1, Math.ceil(q.width * k)), Math.max(1, Math.ceil(q.height * k))).data; let mal = 0;
        for (let j = 0; j < d.length; j += 4) if (contra(luz(d[j], d[j + 1], d[j + 2])) < 4.5) mal++; if (mal / (d.length / 4) > .03) oscuro.push(`${x.textContent}: ${(mal / (d.length / 4) * 100).toFixed(0)}% del fondo no contrasta`);
      });
      anota('se lee', oscuro);
      if (esc.tapa) {
        // Los letreros no tapan el banco: el edificio dice dónde quedó.
        const b = m.caja.querySelector<HTMLElement>('.pt-corte')!.dataset.edificio?.split(',').map(Number); if (!b) throw new Error('falta la medida del edificio');
        anota('el banco se ve', [...piezas.filter(p => p.n !== 'seguir' && p.r.left < b[2] - 1 && p.r.right > b[0] + 1 && p.r.top < b[3] - 1 && p.r.bottom > b[1] + 1).map(p => `${p.n} lo tapa`), ...(b[0] < -1 || b[2] > w + 1 ? [`se sale: ${b}`] : [])]);
      } else {
        const J = getContentOf(m.e).enemies.filter(q => q.isBoss), tapa: string[] = [];
        for (const b of J) { const a = aPantalla(m.cam, b.x - b.size * .15, b.y - b.size * .35), z = aPantalla(m.cam, b.x + b.size * 1.15, b.y + b.size * 1.1); if (a.x < 0 || a.y < 0 || z.x > w || z.y > h) tapa.push(`${b.bossType} no se ve completo`); for (const p of piezas) if (p.r.left < z.x && p.r.right > a.x && p.r.top < z.y && p.r.bottom > a.y) tapa.push(`${p.n} tapa a ${b.bossType}`); }
        anota('el jefe se ve', tapa);
      }
      m.quita(); m = null;
      if (w === 1280 || w === 844) {
        const q = m = monta(esc, w, h, movil, true); const foto = () => [...q.caja.querySelectorAll('canvas')].map(c => c.toDataURL()).join('|') + q.caja.querySelector('.pt')!.outerHTML;
        q.avanza(10); await cuadro(); q.pinta(); const a = foto(), s = q.e.state; q.avanza(s === S.FLOOR_CLEAR ? 40 : 50); await cuadro(); q.pinta(); anota('quieta con Menos movimiento', q.e.state !== s ? [`cambió a ${q.e.state}`] : foto() !== a ? ['la imagen cambia'] : []);
      }
    } catch (x) { inf.failures.push(`${donde}: ${String((x as Error).message)}`); }
    m?.quita();
  }
}
