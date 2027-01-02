// Revisión de los menús: abre cada pantalla en seis tamaños y comprueba que todo quepa, que se
// llegue a todos los botones con flechas y que Volver regrese a donde debe.
// Solo se carga con ?auditoria=1&menus=1; no viaja con el juego normal.
import { ponReto } from '../retos/retos';
import { armaDe } from '../taller/taller';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GameState, createEngine, startGame, type GameEngine } from '../game/engine';
import { ITEMS, WEAPONS } from '../game/data';
import { visibleRoomKeys, knownPath } from '../game/floorMap';
import { delDia, type Quien } from '../banda/banda';
import { crearAcciones, type Acciones } from './acciones';
import { Mando } from './mando';
import Menus, { type Medida } from './Menus';
import { conAmigos, sinFingir } from './revisaAmigos';
import { buscas, yaEscucha } from './revisaBusca';
import { roscas, sinRosca } from './revisaRosca';
import { conMarcas, sinMarcas } from './revisaMarcas';
import { trenes } from './revisaTren';
import { sucursales } from './revisaSucursal';
import { logrosDe, sinLogros } from './revisaLogros';
import type { Dir } from './foco';
import { yaInstalada } from '../movil/instalar';
import { CATALOG } from '../game/catalog';
import ajenas from './ajenas.json';
import { PISO } from './escenas/azotea';

const MEDIDAS: [Medida, boolean][] = [[{ w: 667, h: 375 }, true], [{ w: 844, h: 390 }, true], [{ w: 1024, h: 768 }, false],
  [{ w: 1280, h: 720 }, false], [{ w: 1920, h: 1080 }, false], [{ w: 2560, h: 1080 }, false]];
const S = GameState;
export interface Escena { nombre: string; pon(e: GameEngine, a: Acciones): void; vuelve?: GameState; soloPc?: boolean; soloCel?: boolean;
  /** Lo que esa pantalla tiene que decir o hacer, además de caber. */
  comprueba?(x: { e: GameEngine; a: Acciones; mando: Mando; caja: HTMLElement; pinta(): void; dice(): string; toca(id: string): void; acomodo(): Promise<string[]> }): (string | false)[] | Promise<(string | false)[]> }
const conReto = (e: GameEngine, estado: 'va' | 'ya' | 'no') => { e.tutorialRun = false; ponReto(e); Object.assign(e.run.reto!, { id: 'limpias', de: 3, van: 1, estado }); };
const enAtraco = (e: GameEngine, modo: 'heist' | 'endless' | 'daily' = 'heist') => {
  startGame(e); e.gameMode = modo; if (modo === 'heist') Object.assign(e.run, { retosVistos: ['limpias', 'rafaga', 'bolsa', 'prisa', 'jefe', 'cuidado'], retosYa: ['limpias', 'rafaga', 'bolsa', 'cuidado'] });
  e.player.items = ['hot_sauce', 'double_yolk', 'butter', 'fortunate_plume', 'reinforced_shell', 'greasy_wings', 'monocle', 'getaway_map'];
  e.player.weapons[1] = WEAPONS.breadcrumb_shotgun; e.player.activeItem = 'emergency_quack'; e.player.bankKeys = 2; e.player.crumbs = 29;
};
const limpio = (e: GameEngine) => { sinFingir(); sinRosca(); sinLogros(e); sinMarcas(e); e.swap = null; e.activeSwap = null; e.confirmKind = null; e.controlResetConfirm = false; e.controlCapture = false; e.endless.marketOpen = false; e.dailyResult = null; e.paidContracts = [];
  e.banda = { liberados: [], escogido: 'pollito', marcas: [] }; e.settings.reduceMotion = false; e.heistCheckpointQuien = e.endlessCheckpointQuien = 'pollito';
  e.madUnlocked = false; e.seBusca = { ganados: [], va: 0, estela: null }; e.nivel = e.heistCheckpointNivel = 0; e.lugar = 'banco'; e.heistCheckpointFuga = false; e.fuga = null; };
const carrera = (tab: number): Escena => ({ nombre: `carrera ${tab + 1}`, vuelve: S.MENU, pon: (e, a) => {
  e.runHistory = Array.from({ length: 9 }, (_, i) => ({ id: `${Date.now() - i * 4e7}-X`, mode: (['heist', 'endless', 'daily'] as const)[i % 3], difficulty: (['normal', 'mad', 'hard'] as const)[i % 3],
    outcome: (['death', 'victory', 'abandoned'] as const)[i % 3], floor: 6, round: i % 3 === 1 ? 123 : 0, time: 60 * 6122, enemies: 1143, bosses: 13, damage: 98123, damageTaken: 17, items: 29, weapons: 3, golden: 336,
    seed: 'PAN-DULCE-CON-CHOCOLATE-2026', weaponIds: [], itemIds: [], activeItemId: null, synergyIds: [], dailyScore: 14200 })) as unknown as GameEngine['runHistory'];
  a.abrir('carrera'); e.careerTab = tab; } });
/** El fondo del inicio: llena su lado sin huecos, toda la gente pisa la azotea y solo se mueve si no pediste menos movimiento. */
export const enAzotea = async (caja: HTMLElement, mueve = true): Promise<(string | false)[]> => {
  const l = caja.querySelector<HTMLCanvasElement>('.mn-sala-fondo canvas'), sala = caja.querySelector('.mn-sala')!.getBoundingClientRect(); if (!l) return ['no está pintada la azotea'];
  await new Promise(r => requestAnimationFrame(r));
  const q = l.getBoundingClientRect(), d = l.getContext('2d')!.getImageData(0, 0, l.width, l.height).data, antes = l.toDataURL(), k = q.height / (l.height / (caja.querySelector('[data-acomodo=compacto]') ? 2 : 3)), orilla = q.bottom - PISO * k; let hueco = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 255) hueco++;
  await new Promise(r => setTimeout(r, 260)); const cambio = l.toDataURL() !== antes;
  const vuela = [...caja.querySelectorAll('.mn-compi')].filter(p => p.getBoundingClientRect().bottom < orilla).length;
  return [(q.left > sala.left + 1 || q.top > sala.top + 1 || q.right < sala.right - 1 || q.bottom < sala.bottom - 1) && 'la azotea no llena su lado', hueco > 0 && `quedan ${hueco} puntos sin pintar`, vuela > 0 && `${vuela} de la banda no pisan la azotea`, cambio !== mueve && (mueve ? 'la azotea no se mueve' : 'la azotea se mueve aunque pidas menos movimiento')];
};
const ESCENAS: Escena[] = [
  { nombre: 'guarida', pon: (_, a) => a.aGuarida(), comprueba: async ({ caja, mando }) => [caja.querySelectorAll('.mn-compi').length !== 1 && 'el pollito no está solo en la entrada', !mando.foco.lista().some(b => b.dataset.id === 'equipo') && 'falta la banda en la entrada', ...await enAzotea(caja)] },
  { nombre: 'guarida con menos movimiento', pon: (e, a) => { e.settings.reduceMotion = true; a.aGuarida(); }, comprueba: ({ caja }) => enAzotea(caja, false) },
  ...([['app', 'Actualiza la app', 'Descargar la 12.34'], ['web', 'Hay una versión nueva', 'Actualizar']] as const).map(([tipo, titulo, boton]): Escena => ({ nombre: `versión nueva (${tipo})`, vuelve: S.MENU, soloCel: tipo === 'app',
    pon: (_, a) => { a.aGuarida(); a.salioOtra(tipo === 'app' ? { tipo, version: '12.34', app: { codigo: 99, nombre: '12.34', archivo: 'x.apk' } } : { tipo, version: '12.34', huella: 'x' }); },
    comprueba: ({ dice, mando }) => [!dice().includes(titulo) && 'no dice su título', !dice().includes('la 12.34.') && 'no dice qué versión salió', mando.foco.actual()?.dataset.id !== 'aceptar' && 'no empieza en actualizar', !mando.foco.lista().some(b => b.textContent === boton) && `falta el botón ${boton}`] })),
  { nombre: 'plan', vuelve: S.MENU, pon: (e, a) => { e.heistCheckpointFloor = 0; e.seedInput = 'PAN-DULCE-CON-CHOCOLATE-2026'; a.abrir('atraco'); } },
  { nombre: 'sin fin', vuelve: S.MENU, pon: (e, a) => { e.endlessCheckpointRound = 0; a.abrir('sinfin'); } },
  { nombre: 'guardado', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, { heistCheckpointFloor: 4, heistCheckpointDifficulty: 'mad', heistCheckpointSeed: 'PAN-DULCE-CON-CHOCOLATE-2026' }); a.abrir('atraco'); } },
  { nombre: 'empezar otro', vuelve: S.ENDLESS_RESUME, pon: (_, a) => { a.abrir('atraco'); a.empezarOtro(); } },
  { nombre: 'diario', vuelve: S.MENU, pon: (_, a) => a.abrir('diario') },
  { nombre: 'mejoras', vuelve: S.MENU, pon: (e, a) => { e.metaLevels = { hp: 1, damage: 3 }; e.totalGoldenCrumbs = 99999; a.abrir('mejoras'); } },
  { nombre: 'armario', vuelve: S.MENU, pon: (_, a) => a.abrir('armario') },
  ...(['items', 'weapons', 'enemies', 'bosses', 'skins', 'synergies'] as const).map((t): Escena => ({ nombre: `colección ${t}`, vuelve: S.MENU,
    pon: (e, a) => { a.abrir('coleccion'); e.collectionTab = t as GameEngine['collectionTab']; e.collectionIndex = 0; } })),
  { nombre: 'colección, un guardia y sus cinco fachas', vuelve: S.MENU, pon: (e, a) => { e.discovered.enemies = CATALOG.filter(c => c.category === 'enemies').map(c => c.id); a.abrir('coleccion'); e.collectionTab = 'enemies'; e.collectionIndex = 0; },
    comprueba: ({ caja }) => [caja.querySelectorAll('.mn-facha i > i').length === 5 ? '' : 'no salen sus cinco fachas', caja.querySelectorAll('.mn-facha i > i[data-va]').length === 1 ? '' : 'no marca cuál es'] },
  ...[0, 1, 2, 3, 4, 5].map(carrera),
  ...(['sonido', 'pantalla', 'comodidad'] as const).map((v): Escena => ({ nombre: `ajustes ${v}`, vuelve: S.MENU, pon: (_, a) => { a.abrir('ajustes'); a.verAjustes(v); } })),
  { nombre: 'controles', vuelve: S.MENU, soloPc: true, pon: (_, a) => { a.abrir('ajustes'); a.verAjustes('controles'); } },
  { nombre: 'controles de siempre', vuelve: S.CONTROLS, soloPc: true, pon: (_, a) => { a.abrir('ajustes'); a.verAjustes('controles'); a.pedirControlesDeSiempre(); } },
  ...(['controles', 'receta'] as const).map((v): Escena => ({ nombre: `cómo jugar ${v}`, vuelve: S.MENU, pon: (_, a) => { a.abrir('como'); a.verComo(v); } })),
  { nombre: 'pausa', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); } },
  { nombre: 'lo que llevo', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); a.loQueLlevo(); } },
  { nombre: 'ajustes en pausa', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); a.ajustesDesdePausa(); } },
  { nombre: 'abandonar', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); a.irA(S.PAUSED); a.confirmar('quit'); } },
  { nombre: 'mapa', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); conReto(e, 'va'); for (const r of e.map.rooms.values()) r.revealed = true; a.irA(S.PAUSED); a.mapa();
    e.mapView.selected = [...visibleRoomKeys(e)].sort((x, y) => knownPath(e, y).length - knownPath(e, x).length)[0]; } },
  { nombre: 'mapa con el reto perdido', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); conReto(e, 'no'); a.irA(S.PAUSED); a.mapa(); } },
  { nombre: 'mapa con la celda', vuelve: S.PAUSED, pon: (e, a) => { enAtraco(e); for (const r of e.map.rooms.values()) r.revealed = true; const [k, r] = [...e.map.rooms].find(([k, q]) => q.type === 'COMBAT' && k !== e.currentKey)!; r.preso = 'tupper'; r.visited = r.cleared = true; a.irA(S.PAUSED); a.mapa(); e.mapView.selected = k; } },
  { nombre: 'cambio de arma', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PLAYING); e.swap = { itemId: 'rubber_duck_cannon', slot: 0, from: 'floor', srcIndex: 0, worldX: 0, worldY: 0 } as GameEngine['swap']; } },
  { nombre: 'cambio de arma que combina', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PLAYING); e.player.items = ['hot_sauce', 'uranium_bread', 'recharged_quack', 'crumb_bag']; e.swap = { itemId: 'baguette_launcher', slot: 0, from: 'floor', srcIndex: 0, worldX: 0, worldY: 0 } as GameEngine['swap']; },
    comprueba: ({ caja }) => { const t = [...caja.querySelectorAll('.mn-combina')].map(x => x.textContent ?? ''); return [t.length !== 3 && `salen ${t.length} avisos de tres`, !/Combina con .* y 1 más/.test(t[0] ?? '') && `no dice con cuántas combina: ${t[0]}`, t.slice(1).some(x => !x.includes('Va con')) && 'no dice lo que ya va con tus armas']; } },
  { nombre: 'cambio de objeto', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PLAYING); e.activeSwap = { itemId: 'bread_grenade', from: 'floor', srcIndex: 0 } as GameEngine['activeSwap']; } },
  ...([['primera vez', [armaDe('quack_blaster'), null], 60], ['dos armas', [armaDe('golden_egg_revolver', 2), armaDe('quack_katana', 3)], 1840], ['sin nada que subir', [armaDe('breadcrumb_shotgun', 4, 0), armaDe('baguette_sniper', 4, 1)], 12034]] as [string, GameEngine['player']['weapons'], number][]).map(([n, armas, traes]): Escena => ({
    nombre: `taller, ${n}`, vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PLAYING); e.player.weapons = armas.map(w => w && { ...w }) as GameEngine['player']['weapons']; e.player.activeWeapon = 0; e.player.crumbs = traes; e.taller = { en: e.currentKey }; },
    comprueba: async ({ e, caja, toca, mando }) => { await yaEscucha(mando); const l = armas.filter(w => !!w).length, mal: (string | false)[] = [caja.querySelectorAll('.mn-taller .mn-carta').length !== l && `no salen ${l} armas`, caja.querySelectorAll('.mn-taller .mn-niveles').length !== l && 'no dice los niveles'];
      if (n === 'dos armas') { const antes = e.player.crumbs; toca('mejora-0'); mal.push(e.player.weapons[0]?.nivel !== 3 && 'el botón no mejora', e.player.crumbs >= antes && 'no cobra', e.taller?.elige !== undefined && 'pide escoger antes de tiempo'); await yaEscucha(mando); toca('mejora-1'); mal.push(e.taller?.elige !== 1 && 'no da a escoger el cambio', e.player.weapons[1]?.nivel !== 3 && 'sube sin escoger'); }
      else { toca('mejora-0'); mal.push(e.player.crumbs !== traes && 'cobra sin poder'); } return mal; } })),
  { nombre: 'taller, escoger el cambio', vuelve: S.PLAYING, pon: (e, a) => { enAtraco(e); a.irA(S.PLAYING); e.player.weapons = [armaDe('rubber_duck_cannon', 3), armaDe('baguette_launcher', 3)]; e.player.crumbs = 1210; e.taller = { en: e.currentKey, elige: 0 }; },
    comprueba: async ({ e, caja, toca, mando }) => { await yaEscucha(mando); const n = caja.querySelectorAll('.mn-taller-cambio').length; toca('cambio-1'); return [n !== 2 && `salen ${n} cambios`, e.player.weapons[0]?.cambio !== 1 && 'no pone el que escogiste', e.taller?.elige !== undefined && 'no regresa a la mesa']; } },
  { nombre: 'recompensa', vuelve: S.CONFIRM, pon: (e, a) => { enAtraco(e, 'endless'); Object.assign(e.endless, { round: 107, alert: 10, pressure: 96, score: 985210, awaitingReward: true, rewardIndex: 0, rewardOptions: [
    { kind: 'item', itemId: 'hot_sauce', label: 'SALSA PICANTE', description: 'Tus disparos queman a los enemigos durante 2 segundos.' },
    { kind: 'weapon', itemId: 'baguette_sniper', label: 'BAGUETTE DE PRECISIÓN', description: 'Atraviesa a todos los de la fila. Mantén el tiro para afinar.' },
    { kind: 'crumbs', amount: 27, label: 'PREMIO DE RIESGO', description: 'Convierte el desafío en migas.' }] }); a.irA(S.ENDLESS_REWARD); } },
  { nombre: 'recompensa de cuatro cajas', vuelve: S.CONFIRM, pon: (e, a) => { enAtraco(e, 'endless'); e.player.quien = 'ganzua'; Object.assign(e.endless, { round: 107, alert: 10, pressure: 96, score: 985210, awaitingReward: true, rewardIndex: 0, rewardOptions: [
    { kind: 'item', itemId: 'hot_sauce', label: 'SALSA PICANTE', description: 'Tus disparos queman a los enemigos durante 2 segundos.' },
    { kind: 'weapon', itemId: 'baguette_sniper', label: 'BAGUETTE DE PRECISIÓN', description: 'Atraviesa a todos los de la fila. Mantén el tiro para afinar.' },
    { kind: 'item', itemId: 'steel_wings', label: 'ALAS DE ACERO', description: 'El esquive causa 12 de daño a los enemigos que atraviesas.' },
    { kind: 'crumbs', amount: 27, label: 'PREMIO DE RIESGO', description: 'Convierte el desafío en migas.' }] }); a.irA(S.ENDLESS_REWARD); } },
  { nombre: 'recompensa que combina', vuelve: S.CONFIRM, pon: (e, a) => { enAtraco(e, 'endless'); e.player.quien = 'ganzua'; e.player.weapons = [armaDe('rolling_bat'), armaDe('breadcrumb_shotgun')]; Object.assign(e.endless, { round: 107, alert: 10, pressure: 96, score: 985210, awaitingReward: true, rewardIndex: 0, rewardOptions: [
    ...['burnt_bread', 'goalkeeper_gloves', 'industrial_butter'].map(itemId => ({ kind: 'item', itemId, label: ITEMS[itemId].name, description: ITEMS[itemId].description })),
    { kind: 'weapon', itemId: 'baguette_launcher', label: WEAPONS.baguette_launcher.name, description: WEAPONS.baguette_launcher.special }] }); a.irA(S.ENDLESS_REWARD); },
    comprueba: ({ caja }) => { const n = caja.querySelectorAll('.mn-combina').length; return [n !== 3 && `avisan ${n} cajas de tres`, !/Con tu arma: pega/.test(caja.textContent ?? '') && 'no dice qué hace con un arma de cerca']; } },
  { nombre: 'mercado', vuelve: S.CONFIRM, pon: (e, a) => { enAtraco(e, 'endless'); Object.assign(e.endless, { round: 110, marketOpen: true }); a.irA(S.ENDLESS_REWARD); } },
  ...([['perdido', 'heist', S.GAME_OVER], ['ganado', 'heist', S.VICTORY], ['sin fin perdido', 'endless', S.GAME_OVER], ['diario perdido', 'daily', S.GAME_OVER]] as const).map(([n, modo, st]): Escena => ({
    nombre: `ticket ${n}`, vuelve: S.MENU, pon: (e, a) => { enAtraco(e, modo); e.player.items = [...e.player.items, ...e.player.items, ...e.player.items];
      Object.assign(e.run, { floorReached: 6, bosses: 12, goldenEarned: 1336, time: 60 * 7322 }); Object.assign(e.stats, { roomsCleared: 127, enemiesDefeated: 11143, breadStolen: 6400 }); e.endless.round = 107;
      e.paidContracts = [{ name: 'LIMPIEZA GENERAL', reward: 8 }, { name: 'SIN HORA DE SALIDA', reward: 25 }] as GameEngine['paidContracts'];
      if (modo === 'daily') e.dailyResult = { score: 17420, medal: 'SILVER', reward: 12, newBest: true, outcome: 'death' } as unknown as GameEngine['dailyResult'];
      a.irA(st); } })),
];

// ---- la banda
const TODOS_LIBRES: Quien[] = ['radio', 'bolillo', 'tupper', 'ganzua'], DIAS = Array.from({ length: 28 }, (_, i) => `2027-02-${String(i + 1).padStart(2, '0')}`);
const liberados = (e: GameEngine, l: Quien[], escogido: Quien = 'pollito', marcas: Quien[] = []) => { e.banda = { liberados: [...l], escogido, marcas: [...marcas] }; };
const espera = (ms: number) => new Promise(r => setTimeout(r, ms));
const foto = (caja: HTMLElement) => caja.querySelector<HTMLCanvasElement>('.mn-muestra canvas')?.toDataURL() ?? '';
const enBanda = (nombre: string, l: Quien[], extra: Partial<Escena> & { va?: Quien; ve?: Quien; marcas?: Quien[] } = {}): Escena => ({ nombre: `la banda ${nombre}`, vuelve: S.MENU,
  pon: (e, a) => { liberados(e, l, extra.va, extra.marcas); a.abrir('banda'); if (extra.ve) a.verCompa(extra.ve); }, ...extra });
const BANDAS: Escena[] = [
  { nombre: 'guarida con dos libres', pon: (e, a) => { liberados(e, ['radio', 'ganzua']); a.aGuarida(); }, comprueba: ({ caja }) => { const n = caja.querySelectorAll('.mn-compi').length; return [n !== 3 && `hay ${n} en la entrada y deben ser 3`]; } },
  { nombre: 'guarida con la banda completa', pon: (e, a) => { liberados(e, TODOS_LIBRES, 'radio'); a.aGuarida(); }, comprueba: async ({ e, caja, toca }) => {
    const n = caja.querySelectorAll('.mn-compi').length, fondo = await enAzotea(caja); toca('equipo'); return [...fondo, n !== 5 && `hay ${n} en la entrada y deben ser 5`, e.state !== S.CREW && `tocarlos lleva a ${e.state}`]; } },
  enBanda('con todos presos', [], { comprueba: ({ e, a, caja, dice, toca, pinta }) => {
    const mal: (string | false)[] = [caja.querySelectorAll('.mn-compa[data-preso]').length !== 4 && 'no salen cuatro presos'];
    for (const [id, nombre, piso] of [['radio', 'Radio', '2 · Oficinas de seguridad'], ['bolillo', 'Bolillo', '3 · Almacén de pan'], ['tupper', 'Doña Tupper', '4 · Panadería subterránea'], ['ganzua', 'Ganzúa', '5 · Bóveda de alta seguridad']] as const) {
      toca(`compa-${id}`); mal.push(!dice().includes(nombre) && `${id}: no dice su nombre`, !dice().includes(`piso ${piso}`) && `${id}: no dice dónde está`);
      a.aviso.texto = ''; toca('escoger'); mal.push(e.banda.escogido !== 'pollito' && `${id}: se dejó escoger preso`, !a.aviso.texto.includes(nombre) && `${id}: no avisa que sigue preso (${a.aviso.texto})`, e.state !== S.CREW && `${id}: se salió a ${e.state}`);
    }
    a.aviso.texto = ''; pinta(); return mal; } }),
  enBanda('con dos libres', ['radio', 'tupper'], { ve: 'tupper', marcas: ['pollito', 'tupper'], comprueba: ({ e, dice, toca, caja }) => {
    const antes = e.banda.escogido, ficha = dice(); toca('escoger');
    return [antes !== 'pollito' && 'verla ya la escogió', !/Para llevar/.test(ficha) && 'no dice su habilidad', !/Búmeran de pan/i.test(ficha) && 'no dice su arma', caja.querySelectorAll('.mn-corazones i').length !== 7 && 'no enseña sus siete corazones',
      e.banda.escogido !== 'tupper' && `escogerla deja a ${e.banda.escogido}`, !/Ya va a entrar/.test(dice()) && 'no dice que ya va a entrar', caja.querySelectorAll('.mn-compa-datos .mn-panecito').length !== 1 && 'falta el panecito de que ya escapó con el pan']; } }),
  enBanda('completa', TODOS_LIBRES, { va: 'bolillo', marcas: ['pollito', ...TODOS_LIBRES], comprueba: async ({ e, a, caja, dice, pinta, toca, acomodo }) => {
    const mal: string[] = []; for (const id of ['pollito', ...TODOS_LIBRES] as Quien[]) for (const suelto of [true, false]) if (suelto || id !== 'pollito') { liberados(e, suelto ? TODOS_LIBRES : [], 'pollito', suelto ? ['pollito', ...TODOS_LIBRES] : []); toca(`compa-${id}`); mal.push(...(await acomodo()).map(x => `${id}${suelto ? '' : ' en su celda'}: ${x}`)); }
    liberados(e, TODOS_LIBRES, 'bolillo'); a.abrir('banda'); pinta(); const abre = dice(), una = foto(caja); await espera(320); const dos = foto(caja); e.settings.reduceMotion = true; pinta(); await espera(60); const tres = foto(caja); await espera(320); const cuatro = foto(caja); e.settings.reduceMotion = false; pinta();
    return [...mal, !/Embestida/.test(abre) && 'no abre en quien escogiste', !una && 'no hay muestra', una === dos && 'la muestra no se mueve', tres !== cuatro && 'con menos movimiento la muestra se sigue moviendo']; } }),
  ...(['heist', 'endless'] as const).map((modo): Escena => ({ nombre: `la banda desde el plan (${modo})`, vuelve: S.DIFFICULTY, pon: (e, a) => { liberados(e, ['radio']); e.heistCheckpointFloor = e.endlessCheckpointRound = 0; a.abrir(modo === 'heist' ? 'atraco' : 'sinfin'); a.elegirDificultad(2); a.bandaDesdePlan(); },
    comprueba: ({ e, a, toca, dice, pinta }) => { toca('compa-radio'); toca('escoger'); const mal = [e.state !== S.DIFFICULTY && `escoger lleva a ${e.state} y no al plan`, !/Entra Radio/.test(dice()) && 'el plan no dice que entra Radio', e.pendingMode !== modo && `cambió a ${e.pendingMode}`, e.difficultyIndex !== 2 && 'perdió la dificultad que habías escogido'];
      toca('quien'); mal.push(e.state !== S.CREW && 'Cambiar no abre la banda'); if (e.state !== S.CREW) { a.bandaDesdePlan(); pinta(); } return mal; } })),
  { nombre: 'plan con doña Tupper', vuelve: S.MENU, pon: (e, a) => { liberados(e, TODOS_LIBRES, 'tupper'); e.heistCheckpointFloor = 0; a.abrir('atraco'); }, comprueba: ({ dice }) => [!/Entra (Doña )?Tupper/.test(dice()) && 'no dice quién entra'] },
  { nombre: 'sin fin con doña Tupper', vuelve: S.MENU, pon: (e, a) => { liberados(e, TODOS_LIBRES, 'tupper'); e.endlessCheckpointRound = 0; a.abrir('sinfin'); }, comprueba: ({ dice }) => [!/Entra (Doña )?Tupper/.test(dice()) && 'no dice quién entra'] },
  ...([[false, 'presa'], [true, 'libre']] as const).map(([suelta, como]): Escena => ({ nombre: `diario con doña Tupper ${como}`, vuelve: S.MENU, pon: (e, a) => { liberados(e, suelta ? ['tupper'] : []); a.abrir('diario'); e.daily.key = DIAS.find(k => delDia(k) === 'tupper')!; },
    comprueba: ({ dice }) => [!/Hoy entra Doña Tupper/.test(dice()) && 'no dice a quién presta', /celda/.test(dice()) === suelta && 'no dice bien si sigue en su celda'] })),
  { nombre: 'guardado con doña Tupper', vuelve: S.MENU, pon: (e, a) => { liberados(e, ['tupper']); Object.assign(e, { heistCheckpointFloor: 4, heistCheckpointDifficulty: 'mad', heistCheckpointSeed: 'PAN-DULCE-CON-CHOCOLATE-2026', heistCheckpointQuien: 'tupper' }); a.abrir('atraco'); }, comprueba: ({ dice }) => [!/Doña Tupper/.test(dice()) && 'no dice quién va'] },
  { nombre: 'guardado sin fin con Radio', vuelve: S.MENU, pon: (e, a) => { liberados(e, ['radio']); Object.assign(e, { endlessCheckpointRound: 37, endlessCheckpointDifficulty: 'normal', endlessCheckpointQuien: 'radio' }); a.abrir('sinfin'); }, comprueba: ({ dice }) => [!/Radio/.test(dice()) && 'no dice quién va'] },
  { nombre: 'ticket con liberados', vuelve: S.MENU, pon: (e, a) => { enAtraco(e); e.player.quien = 'bolillo'; Object.assign(e.run, { floorReached: 6, bosses: 12, goldenEarned: 1336, time: 60 * 7322, liberados: [...TODOS_LIBRES] }); e.paidContracts = [{ name: 'LIMPIEZA GENERAL', reward: 8 }, { name: 'SIN HORA DE SALIDA', reward: 25 }] as GameEngine['paidContracts']; a.irA(S.GAME_OVER); },
    comprueba: ({ dice }) => [!/Liberaste a.*Radio, Bolillo, Doña Tupper y Ganzúa/.test(dice()) && 'no dice a quién liberaste'] },
];

/** Dónde está pintado un dibujo de verdad, sin su orilla transparente. */
function pintado(c: HTMLCanvasElement): { top: number; bottom: number } | null {
  const r = c.getBoundingClientRect(), d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data; if (!d || !r.height) return null;
  let de = -1, a = -1; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { a = Math.floor(i / 4 / c.width); if (de < 0) de = a; }
  return de < 0 ? null : { top: r.top + de * r.height / c.height, bottom: r.top + (a + 1) * r.height / c.height };
}
/** Lo que está mal en la pantalla que se ve. Lista vacía: todo bien. */
function problemas(raiz: HTMLElement, m: Medida, movil: boolean, mando: Mando): string[] {
  const mal: string[] = [], caja = raiz.getBoundingClientRect(), capa = mando.foco.capa();
  if (!capa) return ['no hay pantalla'];
  const texto = (el: Element) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 32);
  for (const el of capa.querySelectorAll<HTMLElement>('button,input,h1,h2,p,dt,dd,b,small,li,th,td')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (!el.closest('[data-desliza]') && (r.left < caja.left - 1 || r.top < caja.top - 1 || r.right > caja.left + m.w + 1 || r.bottom > caja.top + m.h + 1)) mal.push(`se sale: ${texto(el)}`);
    // Lo que se desliza hacia abajo puede seguir después de la orilla, pero nunca hacia los lados.
    const lista = el.closest('[data-desliza]:not(.mn-mapa-area)')?.getBoundingClientRect(); /* El mapa grande sí se desliza de lado. */ if (lista && (r.left < lista.left - 1 || r.right > lista.right + 1)) mal.push(`se sale de su lista: ${texto(el)}`);
    if (el.matches('button') && getComputedStyle(el).display !== 'inline' && el.scrollWidth > el.clientWidth + 2 && !el.matches('.mn-riel [aria-current]')) mal.push(`no cabe el texto: ${texto(el)}`);
    // Los botones llevan las esquinas recortadas: lo que se pase de su orilla no se ve.
    if (el.matches('button') && getComputedStyle(el).clipPath !== 'none') for (const x of el.querySelectorAll<HTMLElement>('b,small,span,canvas')) {
      const q = x instanceof HTMLCanvasElement ? pintado(x) : x.getBoundingClientRect(); if (!q || q.bottom === q.top) continue;
      if (q.top < r.top - 1 || q.bottom > r.bottom + 1) mal.push(`recortado ${Math.round(Math.max(r.top - q.top, q.bottom - r.bottom))} px: ${texto(el)}, ${x.tagName.toLowerCase()}`);
    }
  }
  for (const f of capa.querySelectorAll('.mn-pestanas')) if (f.scrollWidth > f.clientWidth + 1) mal.push(`las pestañas se salen ${f.scrollWidth - f.clientWidth} px: ${texto(f)}`);
  const botones = mando.foco.lista(), sueltos = botones.filter(b => !b.closest('[data-desliza]')), cajas = sueltos.map(b => b.getBoundingClientRect());
  if (movil) for (const b of botones) {
    // Un campo para escribir se toca en toda su fila.
    const { width: ancho, height: alto } = (b.matches('input') && b.closest('label') || b).getBoundingClientRect();
    if (ancho < 43.5 || alto < 43.5) mal.push(`difícil de tocar: ${texto(b)} (${Math.round(ancho)}×${Math.round(alto)})`);
  }
  // La banda es un botón tan ancho como la sala: lo que se pone delante de ella lo dice con data-delante, y le puede tapar hasta un tercio.
  const delante = (x: HTMLElement, y: HTMLElement) => !!x.dataset.delante && x.dataset.delante === y.dataset.id;
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i], b = cajas[j], x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if ((delante(sueltos[i], sueltos[j]) || delante(sueltos[j], sueltos[i])) && x * y < Math.max(a.width * a.height, b.width * b.height) / 3) continue;
    if (x > 2 && y > 2) mal.push(`encimados: ${texto(sueltos[i])} y ${texto(sueltos[j])}`);
  }
  return mal;
}
/** Palabras que ya no se usan en los menús (sección 5 del diseño). */
/** Todo lo que dice una pantalla, a la vista o al oído, con cada letrero por separado. */
function todoTexto(capa: HTMLElement) {
  const l: string[] = [], w = document.createTreeWalker(capa, NodeFilter.SHOW_TEXT); while (w.nextNode()) l.push(w.currentNode.textContent!);
  for (const x of capa.querySelectorAll('[aria-label],[title],[placeholder]')) for (const k of ['aria-label', 'title', 'placeholder']) l.push(x.getAttribute(k) ?? '');
  return l.join(' | ');
}
export const RETIRADAS = /\b(runs?|meta|intentos?|sinergias?|contratos?|protocolo|operaci[oó]n|dossier|expediente de|reciclar \(|seeds?|semilla|stats|buffs?|hitbox|legacy|clic izq)\b/i;
const tono = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return c.startsWith('color(') ? [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1] : [n[0], n[1], n[2], n[3] ?? 1]; };
const luz = (c: number[]) => { const [r, g, b] = c.map(v => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
/** Textos con contraste menor a 4.5 a 1 sobre su propio fondo. Si detrás solo hay un dibujo, no se puede medir y se salta. */
export function pocoContraste(capa: HTMLElement): string[] {
  const mal: string[] = [];
  for (const el of capa.querySelectorAll<HTMLElement>('*')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || !el.getClientRects().length) continue;
    const letra = tono(getComputedStyle(el).color); let fondo: number[] | null = null;
    for (let x: HTMLElement | null = el; x && !fondo; x = x.parentElement) { const deTras = x.matches('.mn-escenario') && x.firstElementChild, c = getComputedStyle(deTras || x), f = tono(c.backgroundColor); if (f[3] > .95) fondo = f; else if (deTras || c.backgroundImage !== 'none') break; if (x === capa) break; }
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
  // Al recorrerlos pueden aparecer otros botones (como el del armario en un logro con ropa): se sigue hasta dar con todos los del principio.
  while (cola.length && todos.some(x => !vistos.has(x))) {
    const de = cola.shift()!;
    for (const d of ['arriba', 'abajo', 'izquierda', 'derecha'] as Dir[]) {
      mando.foco.ponerId(de); pinta(); mando.foco.mover(d);
      const a = id(mando.foco.actual()); if (a && !vistos.has(a)) { vistos.add(a); cola.push(a); }
    }
  }
  return todos.filter(x => !vistos.has(x)).map(x => `no se llega con flechas: ${x}`);
}

/** Monta las pantallas sueltas para verlas o fotografiarlas: tools/menus_galeria.cjs. */
export async function galeria(m: Medida, movil: boolean) {
  await document.fonts.ready;
  const caja = document.createElement('div'); caja.style.cssText = `position:fixed;left:0;top:0;width:${m.w}px;height:${m.h}px;z-index:9999;background:#1d1026`; document.body.append(caja);
  const lienzo = document.createElement('canvas'), e = createEngine(lienzo, lienzo.getContext('2d')!); e.testing = true;
  const raiz = createRoot(caja); let montado = false; const pinta = () => { if (montado) flushSync(() => raiz.render(<Menus e={e} a={a} mando={mando} movil={movil} medida={m} />)); };
  const a = crearAcciones(e, { refrescar: pinta, pantallaCompleta: () => {} }), mando = new Mando(e, a, () => {}); montado = true;
  const todas = [...ESCENAS, ...BANDAS, ...buscas(enAtraco), ...trenes(enAtraco), ...sucursales(enAtraco), ...logrosDe(enAtraco), ...roscas(enAtraco), ...conAmigos, ...conMarcas(enAtraco)].filter(x => !(movil ? x.soloPc : x.soloCel));
  return { e, a, mando, pinta, nombres: todas.map(x => x.nombre), ve(nombre: string) { limpio(e); e.state = S.PLAYING; pinta(); todas.find(x => x.nombre === nombre)!.pon(e, a); pinta(); a.aviso.texto = ''; pinta(); } };
}

let enCurso: Promise<{ passed: number; failures: string[] }> | null = null;
/** Una sola a la vez: dos revisiones se quitarían la selección una a la otra. */
export const revisarMenus = () => (enCurso ??= revisar());

async function revisar(): Promise<{ passed: number; failures: string[] }> {
  const informe = { passed: 0, failures: [] as string[] };
  await document.fonts.ready;
  // &medida=2 revisa solo esa, para poder repartir el trabajo en varias pestañas; &solo=banda, solo las que se llaman así.
  const una = new URLSearchParams(window.location.search).get('medida');
  const solo = new URLSearchParams(window.location.search).get('solo');
  for (const [m, movil] of una === null ? MEDIDAS : [MEDIDAS[Number(una)]]) {
    const caja = document.createElement('div'); caja.style.cssText = `position:fixed;left:0;top:0;width:${m.w}px;height:${m.h}px;z-index:9999`; document.body.append(caja);
    const lienzo = document.createElement('canvas'), e = createEngine(lienzo, lienzo.getContext('2d')!); e.testing = true;
    const raiz = createRoot(caja); let montado = false;
    const pinta = () => { if (montado) flushSync(() => raiz.render(<Menus e={e} a={a} mando={mando} movil={movil} medida={m} />)); };
    const a = crearAcciones(e, { refrescar: () => {}, pantallaCompleta: () => {} }), mando = new Mando(e, a, () => {});
    mando.teclas = true; montado = true;
    for (const esc of [...ESCENAS, ...BANDAS, ...buscas(enAtraco), ...trenes(enAtraco), ...sucursales(enAtraco), ...logrosDe(enAtraco), ...roscas(enAtraco), ...conAmigos, ...conMarcas(enAtraco)].filter(x => !solo || x.nombre.includes(solo))) {
      if (movil ? esc.soloPc : esc.soloCel) continue;
      const donde = `${esc.nombre} a ${m.w}×${m.h}`;
      const anota = (que: string, mal: string[]) => { if (mal.length) informe.failures.push(`${donde}, ${que}: ${[...new Set(mal)].slice(0, 6).join('; ')}`); else informe.passed++; };
      try {
        limpio(e); e.state = S.PLAYING; pinta(); esc.pon(e, a); pinta(); a.aviso.texto = '';
        const asienta = async () => { await new Promise(r => requestAnimationFrame(r)); for (const an of caja.getAnimations({ subtree: true })) if (an.effect?.getComputedTiming().iterations !== Infinity) an.finish(); };
        await asienta();
        anota('acomodo', problemas(caja.querySelector<HTMLElement>('.mn')!, m, movil, mando));
        const capa = mando.foco.capa(), palabra = capa?.textContent?.match(RETIRADAS)?.[0];
        anota('palabras', palabra ? [palabra] : []);
        // Con &app=1 en la dirección se revisa como la app.
        const lado = !movil ? 'pc' : yaInstalada ? 'app' : 'celular', otra = capa && todoTexto(capa).match(RegExp(ajenas[lado]))?.[0];
        anota(`cada cosa en su lugar (${lado})`, otra ? [`dice «${otra}»`] : []);
        anota('contraste', capa ? pocoContraste(capa) : []);
        const peligro = mando.foco.actual()?.classList.contains('es-peligro');
        anota('al abrir', peligro ? ['empieza en el botón peligroso'] : []);
        if (!esc.nombre.startsWith('colección') || esc.nombre.endsWith('items') === false || !movil) anota('flechas', sinLlegar(mando, pinta));
        if (esc.comprueba) {
          // Las flechas ya movieron la selección: se empieza de nuevo.
          limpio(e); e.state = S.PLAYING; pinta(); esc.pon(e, a); pinta(); a.aviso.texto = '';
          const toca = (id: string) => { caja.querySelector<HTMLElement>(`[data-id="${id}"]`)?.click(); pinta(); };
          anota('contenido', (await esc.comprueba({ e, a, mando, caja, pinta, toca, acomodo: async () => { await asienta(); return problemas(caja.querySelector<HTMLElement>('.mn')!, m, movil, mando); }, dice: () => caja.querySelector('.mn')?.textContent?.replace(/\u00a0/g, ' ') ?? '' })).filter((x): x is string => !!x));
          await asienta(); anota('acomodo después', problemas(caja.querySelector<HTMLElement>('.mn')!, m, movil, mando)); a.aviso.texto = ''; pinta();
        }
        if (esc.vuelve) { mando.volver(); pinta(); anota('volver', e.state === esc.vuelve ? [] : [`regresa a ${e.state} y no a ${esc.vuelve}`]); }
      } catch (error) { informe.failures.push(`${donde}: ${String(error)}`); }
    }
    sinFingir(); sinRosca(); raiz.unmount(); caja.remove();
  }
  return informe;
}
