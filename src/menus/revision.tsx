// Revisión de los menús: abre cada pantalla en seis tamaños y comprueba que todo quepa, que se
// llegue a todos los botones con flechas y que Volver regrese a donde debe.
// Solo se carga con ?auditoria=1&menus=1; no viaja con el juego normal.
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GameState, createEngine, startGame, type GameEngine } from '../game/engine';
import { WEAPONS } from '../game/data';
import { visibleRoomKeys, knownPath } from '../game/floorMap';
import { crearAcciones, type Acciones } from './acciones';
import { Mando } from './mando';
import Menus, { type Medida } from './Menus';
import type { Dir } from './foco';

const MEDIDAS: [Medida, boolean][] = [[{ w: 667, h: 375 }, true], [{ w: 844, h: 390 }, true], [{ w: 1024, h: 768 }, false],
  [{ w: 1280, h: 720 }, false], [{ w: 1920, h: 1080 }, false], [{ w: 2560, h: 1080 }, false]];
const S = GameState;
interface Escena { nombre: string; pon(e: GameEngine, a: Acciones): void; vuelve?: GameState; soloPc?: boolean }
const enAtraco = (e: GameEngine, modo: 'heist' | 'endless' | 'daily' = 'heist') => {
  startGame(e); e.gameMode = modo;
  e.player.items = ['hot_sauce', 'double_yolk', 'butter', 'fortunate_plume', 'reinforced_shell', 'greasy_wings', 'monocle', 'getaway_map'];
  e.player.weapons[1] = WEAPONS.breadcrumb_shotgun; e.player.activeItem = 'emergency_quack'; e.player.bankKeys = 2; e.player.crumbs = 29;
};
const limpio = (e: GameEngine) => { e.swap = null; e.activeSwap = null; e.confirmKind = null; e.controlResetConfirm = false; e.controlCapture = false; e.endless.marketOpen = false; e.dailyResult = null; e.paidContracts = []; };
const carrera = (tab: number): Escena => ({ nombre: `carrera ${tab + 1}`, vuelve: S.MENU, pon: (e, a) => {
  e.runHistory = Array.from({ length: 9 }, (_, i) => ({ id: `${Date.now() - i * 4e7}-X`, mode: (['heist', 'endless', 'daily'] as const)[i % 3], difficulty: (['normal', 'mad', 'hard'] as const)[i % 3],
    outcome: (['death', 'victory', 'abandoned'] as const)[i % 3], floor: 6, round: i % 3 === 1 ? 123 : 0, time: 60 * 6122, enemies: 1143, bosses: 13, damage: 98123, damageTaken: 17, items: 29, weapons: 3, golden: 336,
    seed: 'PAN-DULCE-CON-CHOCOLATE-2026', weaponIds: [], itemIds: [], activeItemId: null, synergyIds: [], dailyScore: 14200 })) as unknown as GameEngine['runHistory'];
  a.abrir('carrera'); e.careerTab = tab; } });
const ESCENAS: Escena[] = [
  { nombre: 'guarida', pon: (_, a) => a.aGuarida() },
  { nombre: 'plan', vuelve: S.MENU, pon: (e, a) => { e.heistCheckpointFloor = 0; e.seedInput = 'PAN-DULCE-CON-CHOCOLATE-2026'; a.abrir('atraco'); } },
  { nombre: 'sin fin', vuelve: S.MENU, pon: (e, a) => { e.endlessCheckpointRound = 0; a.abrir('sinfin'); } },
  { nombre: 'guardado', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, { heistCheckpointFloor: 4, heistCheckpointDifficulty: 'mad', heistCheckpointSeed: 'PAN-DULCE-CON-CHOCOLATE-2026' }); a.abrir('atraco'); } },
  { nombre: 'empezar otro', vuelve: S.ENDLESS_RESUME, pon: (_, a) => { a.abrir('atraco'); a.empezarOtro(); } },
  { nombre: 'diario', vuelve: S.MENU, pon: (_, a) => a.abrir('diario') },
  { nombre: 'mejoras', vuelve: S.MENU, pon: (e, a) => { e.metaLevels = { hp: 1, damage: 3 }; e.totalGoldenCrumbs = 99999; a.abrir('mejoras'); } },
  { nombre: 'armario', vuelve: S.MENU, pon: (_, a) => a.abrir('armario') },
  ...(['items', 'weapons', 'enemies', 'bosses', 'skins', 'synergies'] as const).map((t): Escena => ({ nombre: `colección ${t}`, vuelve: S.MENU,
    pon: (e, a) => { a.abrir('coleccion'); e.collectionTab = t as GameEngine['collectionTab']; e.collectionIndex = 0; } })),
  ...[0, 1, 2, 3, 4, 5].map(carrera),
  ...(['sonido', 'pantalla', 'comodidad'] as const).map((v): Escena => ({ nombre: `ajustes ${v}`, vuelve: S.MENU, pon: (_, a) => { a.abrir('ajustes'); a.verAjustes(v); } })),
  { nombre: 'controles', vuelve: S.MENU, soloPc: true, pon: (_, a) => { a.abrir('ajustes'); a.verAjustes('controles'); } },
  { nombre: 'controles de siempre', vuelve: S.CONTROLS, soloPc: true, pon: (_, a) => { a.abrir('ajustes'); a.verAjustes('controles'); a.pedirControlesDeSiempre(); } },
  ...(['controles', 'receta'] as const).map((v): Escena => ({ nombre: `cómo jugar ${v}`, vuelve: S.MENU, pon: (_, a) => { a.abrir('como'); a.verComo(v); } })),
  { nombre: 'pausa', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); } },
  { nombre: 'lo que llevo', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); a.loQueLlevo(); } },
  { nombre: 'ajustes en pausa', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); a.ajustesDesdePausa(); } },
  { nombre: 'abandonar', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); a.confirmar('quit'); } },
  { nombre: 'mapa', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); for (const r of e.map.rooms.values()) r.revealed = true; a.irA(S.PAUSED); a.mapa();
    e.mapView.selected = [...visibleRoomKeys(e)].sort((x, y) => knownPath(e, y).length - knownPath(e, x).length)[0]; } },
  { nombre: 'mapa con la celda', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); for (const r of e.map.rooms.values()) r.revealed = true; const [k, r] = [...e.map.rooms].find(([k, q]) => q.type === 'COMBAT' && k !== e.currentKey)!; r.preso = 'tupper'; r.visited = r.cleared = true; a.irA(S.PAUSED); a.mapa(); e.mapView.selected = k; } },
  { nombre: 'cambio de arma', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PLAYING); e.swap = { itemId: 'rubber_duck_cannon', slot: 0, from: 'floor', srcIndex: 0, worldX: 0, worldY: 0 } as GameEngine['swap']; } },
  { nombre: 'cambio de objeto', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PLAYING); e.activeSwap = { itemId: 'bread_grenade', from: 'floor', srcIndex: 0 } as GameEngine['activeSwap']; } },
  { nombre: 'recompensa', vuelve: S.CONFIRM, pon: (e, a) => { enAtraco(e, 'endless'); Object.assign(e.endless, { round: 107, alert: 10, pressure: 96, score: 985210, awaitingReward: true, rewardIndex: 0, rewardOptions: [
    { kind: 'item', itemId: 'hot_sauce', label: 'SALSA PICANTE', description: 'Tus disparos queman a los enemigos durante 2 segundos.' },
    { kind: 'weapon', itemId: 'baguette_sniper', label: 'BAGUETTE DE PRECISIÓN', description: 'Atraviesa a todos los de la fila. Mantén el tiro para afinar.' },
    { kind: 'crumbs', amount: 27, label: 'PREMIO DE RIESGO', description: 'Convierte el desafío en migas.' }] }); a.irA(S.ENDLESS_REWARD); } },
  { nombre: 'recompensa de cuatro cajas', vuelve: S.CONFIRM, pon: (e, a) => { enAtraco(e, 'endless'); e.player.quien = 'ganzua'; Object.assign(e.endless, { round: 107, alert: 10, pressure: 96, score: 985210, awaitingReward: true, rewardIndex: 0, rewardOptions: [
    { kind: 'item', itemId: 'hot_sauce', label: 'SALSA PICANTE', description: 'Tus disparos queman a los enemigos durante 2 segundos.' },
    { kind: 'weapon', itemId: 'baguette_sniper', label: 'BAGUETTE DE PRECISIÓN', description: 'Atraviesa a todos los de la fila. Mantén el tiro para afinar.' },
    { kind: 'item', itemId: 'steel_wings', label: 'ALAS DE ACERO', description: 'El esquive causa 12 de daño a los enemigos que atraviesas.' },
    { kind: 'crumbs', amount: 27, label: 'PREMIO DE RIESGO', description: 'Convierte el desafío en migas.' }] }); a.irA(S.ENDLESS_REWARD); } },
  { nombre: 'mercado', vuelve: S.CONFIRM, pon: (e, a) => { enAtraco(e, 'endless'); Object.assign(e.endless, { round: 110, marketOpen: true }); a.irA(S.ENDLESS_REWARD); } },
  ...([['perdido', 'heist', S.GAME_OVER], ['ganado', 'heist', S.VICTORY], ['sin fin perdido', 'endless', S.GAME_OVER], ['diario perdido', 'daily', S.GAME_OVER]] as const).map(([n, modo, st]): Escena => ({
    nombre: `ticket ${n}`, vuelve: S.MENU, pon: (e, a) => { enAtraco(e, modo); e.player.items = [...e.player.items, ...e.player.items, ...e.player.items];
      Object.assign(e.run, { floorReached: 6, bosses: 12, goldenEarned: 1336, time: 60 * 7322 }); Object.assign(e.stats, { roomsCleared: 127, enemiesDefeated: 11143, breadStolen: 6400 }); e.endless.round = 107;
      e.paidContracts = [{ name: 'LIMPIEZA GENERAL', reward: 8 }, { name: 'SIN HORA DE SALIDA', reward: 25 }] as GameEngine['paidContracts'];
      if (modo === 'daily') e.dailyResult = { score: 17420, medal: 'SILVER', reward: 12, newBest: true, outcome: 'death' } as unknown as GameEngine['dailyResult'];
      a.irA(st); } })),
];

/** Lo que está mal en la pantalla que se ve. Lista vacía: todo bien. */
function problemas(raiz: HTMLElement, m: Medida, movil: boolean, mando: Mando): string[] {
  const mal: string[] = [], caja = raiz.getBoundingClientRect(), capa = mando.foco.capa();
  if (!capa) return ['no hay pantalla'];
  const texto = (el: Element) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 32);
  for (const el of capa.querySelectorAll<HTMLElement>('button,input,h1,h2,p,dt,dd,b,small,li,th,td')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (!el.closest('[data-desliza]') && (r.left < caja.left - 1 || r.top < caja.top - 1 || r.right > caja.left + m.w + 1 || r.bottom > caja.top + m.h + 1)) mal.push(`se sale: ${texto(el)}`);
    if (el.matches('button') && getComputedStyle(el).display !== 'inline' && el.scrollWidth > el.clientWidth + 2 && !el.matches('.mn-estacion,.mn-sala')) mal.push(`no cabe el texto: ${texto(el)}`);
  }
  const botones = mando.foco.lista(), sueltos = botones.filter(b => !b.closest('[data-desliza]')), cajas = sueltos.map(b => b.getBoundingClientRect());
  if (movil) for (const b of botones) {
    // En la guarida el letrero también es parte del botón.
    const r = [b, ...b.querySelectorAll('.mn-placa')].map(x => x.getBoundingClientRect());
    const ancho = Math.max(...r.map(x => x.right)) - Math.min(...r.map(x => x.left)), alto = Math.max(...r.map(x => x.bottom)) - Math.min(...r.map(x => x.top));
    if (ancho < 43.5 || alto < 43.5) mal.push(`difícil de tocar: ${texto(b)} (${Math.round(ancho)}×${Math.round(alto)})`);
  }
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i], b = cajas[j];
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) mal.push(`encimados: ${texto(sueltos[i])} y ${texto(sueltos[j])}`);
  }
  return mal;
}
/** Palabras que ya no se usan en los menús (sección 5 del diseño). */
export const RETIRADAS = /\b(runs?|meta|intentos?|sinergias?|contratos?|protocolo|operaci[oó]n|dossier|expediente de|reciclar \(|seeds?|semilla|stats|buffs?|hitbox|legacy|clic izq)\b/i;
const tono = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return c.startsWith('color(') ? [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1] : [n[0], n[1], n[2], n[3] ?? 1]; };
const luz = (c: number[]) => { const [r, g, b] = c.map(v => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
/** Textos con contraste menor a 4.5 a 1 sobre su propio fondo. Si detrás solo hay un dibujo, no se puede medir y se salta. */
export function pocoContraste(capa: HTMLElement): string[] {
  const mal: string[] = [];
  for (const el of capa.querySelectorAll<HTMLElement>('*')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || !el.getClientRects().length) continue;
    const letra = tono(getComputedStyle(el).color); let fondo: number[] | null = null;
    for (let x: HTMLElement | null = el; x && !fondo; x = x.parentElement) { const c = getComputedStyle(x), f = tono(c.backgroundColor); if (f[3] > .95) fondo = f; else if (c.backgroundImage !== 'none') break; if (x === capa) break; }
    if (!fondo) continue;
    const mezcla = letra.slice(0, 3).map((v, i) => v * letra[3] + fondo![i] * (1 - letra[3])), [a, b] = [luz(mezcla), luz(fondo.slice(0, 3))].sort((p, q) => q - p), c = (a + .05) / (b + .05);
    if (c < 4.5) mal.push(`${el.textContent!.trim().slice(0, 24)} (${c.toFixed(1)})`);
  }
  return mal;
}
/** Botones a los que no se llega con flechas desde donde abre la pantalla. */
function sinLlegar(mando: Mando, pinta: () => void): string[] {
  const id = (el: HTMLElement | null) => el?.dataset.id ?? '', inicio = id(mando.foco.actual());
  if (!inicio) return ['nada quedó elegido al abrir'];
  const vistos = new Set([inicio]), cola = [inicio], todos = mando.foco.lista().map(id);
  if (todos.some(x => !x)) return ['hay un botón sin nombre'];
  while (cola.length && vistos.size < todos.length) {
    const de = cola.shift()!;
    for (const d of ['arriba', 'abajo', 'izquierda', 'derecha'] as Dir[]) {
      mando.foco.ponerId(de); pinta(); mando.foco.mover(d);
      const a = id(mando.foco.actual()); if (a && !vistos.has(a)) { vistos.add(a); cola.push(a); }
    }
  }
  return todos.filter(x => !vistos.has(x)).map(x => `no se llega con flechas: ${x}`);
}

let enCurso: Promise<{ passed: number; failures: string[] }> | null = null;
/** Una sola a la vez: dos revisiones se quitarían la selección una a la otra. */
export const revisarMenus = () => (enCurso ??= revisar());

async function revisar(): Promise<{ passed: number; failures: string[] }> {
  const informe = { passed: 0, failures: [] as string[] };
  await document.fonts.ready;
  // &medida=2 revisa solo esa, para poder repartir el trabajo en varias pestañas.
  const una = new URLSearchParams(window.location.search).get('medida');
  for (const [m, movil] of una === null ? MEDIDAS : [MEDIDAS[Number(una)]]) {
    const caja = document.createElement('div'); caja.style.cssText = `position:fixed;left:0;top:0;width:${m.w}px;height:${m.h}px;z-index:9999`; document.body.append(caja);
    const lienzo = document.createElement('canvas'), e = createEngine(lienzo, lienzo.getContext('2d')!); e.testing = true;
    const raiz = createRoot(caja); let montado = false;
    const pinta = () => { if (montado) flushSync(() => raiz.render(<Menus e={e} a={a} mando={mando} movil={movil} medida={m} />)); };
    const a = crearAcciones(e, { refrescar: () => {}, pantallaCompleta: () => {} }), mando = new Mando(e, a, () => {});
    mando.teclas = true; montado = true;
    for (const esc of ESCENAS) {
      if (movil && esc.soloPc) continue;
      const donde = `${esc.nombre} a ${m.w}×${m.h}`;
      const anota = (que: string, mal: string[]) => { if (mal.length) informe.failures.push(`${donde}, ${que}: ${[...new Set(mal)].slice(0, 6).join('; ')}`); else informe.passed++; };
      try {
        limpio(e); e.state = S.PLAYING; pinta(); esc.pon(e, a); pinta(); a.aviso.texto = '';
        await new Promise(r => requestAnimationFrame(r));
        for (const an of caja.getAnimations({ subtree: true })) if (an.effect?.getComputedTiming().iterations !== Infinity) an.finish();
        anota('acomodo', problemas(caja.querySelector<HTMLElement>('.mn')!, m, movil, mando));
        const capa = mando.foco.capa(), palabra = capa?.textContent?.match(RETIRADAS)?.[0];
        anota('palabras', palabra ? [palabra] : []);
        anota('contraste', capa ? pocoContraste(capa) : []);
        const peligro = mando.foco.actual()?.classList.contains('es-peligro');
        anota('al abrir', peligro ? ['empieza en el botón peligroso'] : []);
        if (!esc.nombre.startsWith('colección') || esc.nombre.endsWith('items') === false || !movil) anota('flechas', sinLlegar(mando, pinta));
        if (esc.vuelve) { mando.volver(); pinta(); anota('volver', e.state === esc.vuelve ? [] : [`regresa a ${e.state} y no a ${esc.vuelve}`]); }
      } catch (error) { informe.failures.push(`${donde}: ${String(error)}`); }
    }
    raiz.unmount(); caja.remove();
  }
  return informe;
}
