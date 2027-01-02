// Revisión de la partida: cámara, pantalla de juego, pisos y presentaciones en seis tamaños de ventana.
// Solo se carga con ?auditoria=1&partida=1; no viaja con el juego normal.
import { LOGROS } from '../logros/logros';
import { RETOS, type IdReto, type Reto } from '../retos/retos';
import type { Quien } from '../banda/banda';
import { sitioJaula } from '../banda/celda';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { CANVAS_WIDTH as W, CANVAS_HEIGHT as H, DIR_VECTORS, DOOR_TILE, GameState, OPPOSITE, RoomType, TILE_SIZE } from '../game/constants';
import { agarrarPan, createEngine, startGame, updateEngine, getContentOf, currentRoomOf, cycleWeapon, enterRoom, type GameEngine } from '../game/engine';
import { ACTIVE_ITEMS, ITEMS, WEAPONS } from '../game/data';
import { BOSSES } from '../game/bossExpansion';
import { EVENTS } from '../game/events';
import { GamepadInput } from '../game/gamepad';
import { renderWorld } from '../game/render';
import { pocoContraste, RETIRADAS } from '../menus/revision';
import { acomodo } from '../menus/Menus';
import Hud, { type Reloj } from './Hud';
import { revisaMuebles } from './revisaMuebles';
import { revisaConsejos } from '../jefes/revisa';
import { revisaLetreros, revisaSaltos } from './revisaPresentaciones';
import { revisaSala } from './revisaSala';
import { marcas } from '../marcas/marcas';
import { nombre } from '../menus/nombres';
import { generateMap } from '../game/mapgen';
import { ENGANCHE, lugarMasa } from '../tren/salida';
import { ESCALERA } from '../tren/techo';
import { SUCURSAL, TREN } from '../tren/tren';
import { armaDe, nivelDe } from '../taller/taller';
import { subeAlerta } from '../atraco/alerta';
import { lugarOlla, nuevaRosca } from '../rosca/rosca';
import { aviso, crearRastro, leer, sigue } from './lectura';
import { TouchInput, touchState } from '../game/touchInput';
import { flechas } from './encima';
import { aMundo, aPantalla, crearCamara, encuadra, medir, seVe, type Camara, origen, tamanoLienzo } from './camara';

export interface Informe { passed: number; failures: string[] }
export const MEDIDAS: [number, number, boolean][] = [[667, 375, true], [844, 390, true], [1024, 768, false], [1280, 720, false], [1920, 1080, false], [2560, 1080, false]];

function motor(): GameEngine {
  const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!);
  e.testing = true; e.seedInput = 'GALERIA1'; startGame(e); e.floorIntroTimer = 0; e.state = GameState.PLAYING; getContentOf(e).enemies.length = 0; return e;
}
const enemigo = (_e: GameEngine, x: number, y: number, jefe = false) => ({ id: Math.round(x * 1000 + y), type: jefe ? 'boss' : 'security_pigeon', x, y, size: 20, hp: 10, maxHp: 10, spawnAnim: 0, isBoss: jefe, bossType: jefe ? 'toaster_9000' : '', telegraph: 0 }) as unknown as ReturnType<typeof getContentOf>['enemies'][number];
/** Deja que la cámara termine de acomodarse. */
const asienta = (c: Camara, e: GameEngine) => { for (let i = 0; i < 240; i++) encuadra(c, e, false); };

const LADO = { N: 'arriba', S: 'abajo', E: 'a la derecha', W: 'a la izquierda' };
export const NOMBRES = () => ESCENAS.map(x => x.nombre);
async function revisar(): Promise<Informe> {
  const inf: Informe = { passed: 0, failures: [] };
  const prueba = (nombre: string, f: () => string | string[] | null | undefined | false) => {
    let mal: string[]; try { const r = f(); mal = !r ? [] : Array.isArray(r) ? r : [r]; } catch (x) { mal = [String((x as Error).message)]; }
    if (mal.length) inf.failures.push(`${nombre}: ${[...new Set(mal)].slice(0, 6).join('; ')}`); else inf.passed++;
  };
  // &parte=camara o &parte=pantalla revisa solo esa, para repartir el trabajo en varias pestañas.
  const parte = new URLSearchParams(location.search).get('parte'), toca = (x: string) => !parte || parte === x;
  if (toca('camara')) camara(prueba);
  if (toca('sala')) revisaSala(prueba);
  if (toca('muebles')) revisaMuebles(prueba);
  if (toca('consejos')) revisaConsejos(prueba);
  if (toca('presentaciones')) { revisaSaltos(prueba); await revisaLetreros(inf, medidas()); }
  if (toca('tarjeta')) { tarjeta(prueba); avisos(prueba); control(prueba); await dedos(inf); }
  if (toca('pantalla')) await pantalla(inf);
  return inf;
}
/** &medida=0..5 deja una sola ventana, para repartir el trabajo. */
const medidas = () => { const solo = new URLSearchParams(location.search).get('medida'); return MEDIDAS.filter((_, i) => solo === null || Number(solo) === i); };
type Prueba = (nombre: string, f: () => string | string[] | null | undefined | false) => void;

function camara(prueba: Prueba) {
  const ESQ = [[0, 0], [W, 0], [0, H], [W, H], [W / 2, H / 2]];
  for (const [w, h, movil] of MEDIDAS) {
    const en = `a ${w}×${h}`, e = motor(), c = crearCamara(); medir(c, w, h, movil);
    prueba(`cámara, ida y vuelta ${en}`, () => {
      const mal: string[] = [];
      for (const jefe of [false, true]) for (const [x, y] of ESQ) {
        getContentOf(e).enemies = jefe ? [enemigo(e, W / 2, 80, true)] : []; e.player.x = x; e.player.y = y;
        for (let i = 0; i < 12; i++) { // también a medio camino, mientras se mueve y se acerca
          encuadra(c, e, false);
          for (const [a, b] of ESQ) { const p = aPantalla(c, a, b), q = aMundo(c, p.x, p.y); if (Math.hypot(q.x - a, q.y - b) > .01) mal.push(`(${a},${b}) vuelve como (${q.x.toFixed(2)},${q.y.toFixed(2)})`); }
        }
      }
      return mal;
    });
    prueba(`cámara, el dibujo llena la ventana ${en}`, () => (Math.abs(c.vw * c.z - w) > .01 || Math.abs(c.vh * c.z - h) > .01) && `se ve ${c.vw * c.z}×${c.vh * c.z}`);
    if (!movil) prueba(`cámara, la sala entera se ve ${en}`, () => {
      const mal: string[] = []; getContentOf(e).enemies = [];
      for (const [x, y] of ESQ) { e.player.x = x; e.player.y = y; asienta(c, e); for (const [a, b] of ESQ) { const p = aPantalla(c, a, b); if (p.x < -.6 || p.y < -.6 || p.x > w + .6 || p.y > h + .6) mal.push(`la esquina (${a},${b}) queda en ${p.x.toFixed(0)},${p.y.toFixed(0)}`); } }
      const a = aPantalla(c, 0, 0), b = aPantalla(c, W, H); if (Math.abs(a.x + b.x - w) > 1.5 || Math.abs(a.y + b.y - h) > 1.5) mal.push('no está centrada');
      return mal;
    });
    else {
      prueba(`cámara, el pollito sale de abajo de los botones en las esquinas ${en}`, () => {
        const mal: string[] = [], u = h / 390; getContentOf(e).enemies = [];
        for (const [x, y] of [[33, 33], [W - 47, 33], [33, H - 50], [W - 47, H - 50]]) { e.player.x = x; e.player.y = y; asienta(c, e); const p = aPantalla(c, x + 7, y + 8);
          if (p.x < 130 * u || w - p.x < 130 * u) mal.push(`a ${Math.round(Math.min(p.x, w - p.x))} px del lado`); if (h - p.y < 105 * u) mal.push(`a ${Math.round(h - p.y)} px de abajo`); if (p.y < 30 * u) mal.push(`a ${Math.round(p.y)} px de arriba`); }
        return mal;
      });
      prueba(`cámara, contra un jefe se ven los dos ${en}`, () => {
        const mal: string[] = [];
        for (const [px, py] of [[60, 280], [W - 80, 280], [W / 2, 250]]) for (const [bx, by] of [[80, 60], [W / 2, 60], [W - 110, 90]]) {
          if (Math.abs(px - bx) > W * .72) continue; // de pared a pared no caben los dos: ahí avisa la flecha
          const b = enemigo(e, bx, by, true); b.size = 36; getContentOf(e).enemies = [b]; e.player.x = px; e.player.y = py; asienta(c, e);
          if (!seVe(c, px + 7, py + 8, -10)) mal.push(`pollito en ${px},${py} fuera de la vista`); if (!seVe(c, bx + 18, by + 18, -4)) mal.push(`jefe en ${bx},${by} fuera, con el pollito en ${px},${py}`);
          if (aPantalla(c, bx + 18, by).y < 40 * (h / 390)) mal.push('la barra tapa al jefe');
        }
        return mal;
      });
      prueba(`flechas, una por cada enemigo que no se ve ${en}`, () => {
        const mal: string[] = [], zona = { x: w - 230, y: h - 190, w: 230, h: 190 };
        for (const [px, py] of [[60, 60], [W - 80, 290], [W / 2, 170]]) {
          getContentOf(e).enemies = []; e.player.x = px; e.player.y = py; asienta(c, e);
          const todos = Array.from({ length: 24 }, (_, i) => enemigo(e, 34 + (i * 137) % (W - 90), 34 + (i * 89) % (H - 90))); todos[3].hp = 0; todos[5].telegraph = .9;
          getContentOf(e).enemies = todos; const f = flechas(c, e, [zona]);
          const oculto = (q: typeof todos[number]) => { const a = aPantalla(c, q.x + 10, q.y + 10); return a.x < 0 || a.y < 0 || a.x > w || a.y > h || a.x > zona.x && a.y > zona.y; };
          for (const q of todos) { const mia = f.find(x => x.id === q.id), falta = q.hp > 0 && oculto(q);
            if (falta && !mia) mal.push(`sin flecha para el de ${q.x},${q.y}`); if (!falta && mia) mal.push(`flecha de más para el de ${q.x},${q.y}`); if (!mia) continue;
            if (mia.x < 10 || mia.y < 10 || mia.x > w - 10 || mia.y > h - 10) mal.push('flecha fuera de la pantalla'); if (mia.x > zona.x && mia.y > zona.y) mal.push('flecha debajo de un botón');
            const a = aPantalla(c, q.x + 10, q.y + 10), d = Math.abs(Math.atan2(Math.sin(mia.a - Math.atan2(a.y - mia.y, a.x - mia.x)), Math.cos(mia.a - Math.atan2(a.y - mia.y, a.x - mia.x)))); if (d > .02) mal.push(`la flecha no lo señala (${d.toFixed(2)})`);
            if (mia.urge !== (q.telegraph > .62)) mal.push('no distingue al que va a disparar'); }
        }
        return mal;
      });
      prueba(`puntería, primero lo que se ve ${en}`, () => {
        e.touchMode = true; const t = new TouchInput(), mal: string[] = [];
        e.player.x = W * .3; e.player.y = H / 2; const lejos = enemigo(e, 0, H / 2), cerca = enemigo(e, 0, H / 2);
        getContentOf(e).enemies = []; asienta(c, e); lejos.x = c.x - 30; cerca.x = Math.min(c.x + c.vw - 40, e.player.x + 220); lejos.y = cerca.y = e.player.y; // el tapado está más cerca que el visible
        touchState.fire.down = true; touchState.fire.x = touchState.fire.y = 0;
        const ve = (x: number, y: number) => seVe(c, x, y);
        getContentOf(e).enemies = [lejos, cerca]; t.poll(e, () => {}, ve); if (e.touchAim?.x !== cerca.x + 10) mal.push('le apunta a uno que no se ve');
        getContentOf(e).enemies = [lejos]; t.poll(e, () => {}, ve); if (e.touchAim?.x !== lejos.x + 10) mal.push('si nadie está a la vista, no apunta a nadie');
        t.reset(e); return mal;
      });
    }
    prueba(`cámara, con menos movimiento no se desliza ${en}`, () => {
      const q = crearCamara(); medir(q, w, h, movil); getContentOf(e).enemies = []; e.player.x = 60; e.player.y = 60; encuadra(q, e, true); e.player.x = W - 90; e.player.y = H - 90; encuadra(q, e, true);
      const [x, y] = [q.x, q.y]; encuadra(q, e, true); return (x !== q.x || y !== q.y) && 'siguió moviéndose sin que nadie se moviera';
    });
  }
}

/** Números al azar propios: la revisión siempre prueba los mismos casos. */
function dado(semilla: number) { let a = semilla; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ARMAS = Object.keys(WEAPONS), OBJETOS = Object.keys(ITEMS), ACTIVOS = Object.keys(ACTIVE_ITEMS);

/** La tarjeta nombra justo lo que el motor toma al apretar usar, aunque haya varias cosas juntas. */
function tarjeta(prueba: Prueba) {
  prueba('tarjeta, el evento no estorba mientras dura su pelea', () => {
    const e = motor(), c = getContentOf(e), p = e.player; c.items = []; currentRoomOf(e).type = RoomType.EVENT; c.event = { kind: 'interrogation', x: p.x, y: p.y, selected: 0, used: false, message: '' } as typeof c.event;
    if (leer(e).cerca?.clase !== 'evento') return 'en calma no sale'; c.dangerEventActive = true; return leer(e).cerca && 'sale en plena pelea, cuando el motor no la deja usar';
  });
  prueba('avisos, el consejo del mapa solo sale con el mapa a la vista', () => {
    const mal: string[] = [];
    for (const dedo of [false, true]) for (const pelea of [false, true]) {
      const e = motor(), c = getContentOf(e); e.touchMode = dedo; c.items = []; c.enemies = []; currentRoomOf(e).cleared = !pelea; e.tutorialHint = { kind: 'map', timer: 100 } as GameEngine['tutorialHint'];
      const f = leer(e); if ((f.pista === 'map') !== f.mapa || f.mapa === pelea) mal.push(`${dedo ? 'celular' : 'PC'} ${pelea ? 'peleando' : 'en calma'}: consejo ${f.pista}, mapa ${f.mapa}`);
      e.tutorialHint = { kind: 'dash', timer: 100 } as GameEngine['tutorialHint']; if (leer(e).pista !== 'dash') mal.push('se pierde el consejo de esquivar');
    }
    // Si le tocó salir a media pelea, espera a que se limpie la sala; y si ya abriste el mapa, no sale.
    for (const ya of [false, true]) {
      const e = motor(), c = getContentOf(e), rastro = crearRastro(e); c.items = []; c.enemies = []; currentRoomOf(e).cleared = false; e.tutorial.map = false; e.tutorialHint = { kind: 'map', timer: 3 } as GameEngine['tutorialHint'];
      sigue(rastro, e); leer(e, rastro); e.tutorialHint = null; for (let i = 0; i < 400; i++) sigue(rastro, e); currentRoomOf(e).cleared = true; e.tutorial.map = ya; sigue(rastro, e);
      if ((leer(e, rastro).pista === 'map') === ya) mal.push(ya ? 'sale aunque ya abriste el mapa' : 'se pierde si salió a media pelea'); for (let i = 0; i < 400; i++) { sigue(rastro, e); leer(e, rastro); } if (leer(e, rastro).pista) mal.push('no se quita nunca');
    }
    return mal;
  });
  prueba('tarjeta, distingue lo que ves por primera vez, lo que tomas y el arma que cambias', () => {
    const mal: string[] = [];
    for (const [tipo, pelea] of [[RoomType.SHOP, false], [RoomType.SHOP, true]] as [RoomType, boolean][]) {
      const e = motor(), p = e.player, rastro = crearRastro(e), k = [...e.map.rooms].find(([, r]) => r.type === tipo)![0], que = pelea ? 'peleando' : 'en calma'; e.discovered.items = []; e.discovered.weapons = [];
      const lee = () => { sigue(rastro, e); return leer(e, rastro); };
      e.pickupCard = null; enterRoom(e, k, null); e.state = GameState.PLAYING; p.iFrames = 1e6; const c = getContentOf(e); p.x = 60; p.y = 60; updateEngine(e); currentRoomOf(e).cleared = !pelea; c.pickups = []; c.enemies = [];
      const vio = e.pickupCard as GameEngine['pickupCard'], f = lee(), cosa = vio && c.shopItems!.find(q => q.itemId === vio.itemId);
      if (!vio?.first || !cosa) { mal.push(`${que}: el motor no enseñó nada nuevo`); continue; }
      if (/Tomaste/.test(f.aviso ?? '')) mal.push(`${que}: dice "${f.aviso}" y nadie tomó nada`);
      if (!pelea && (f.cerca?.x !== cosa.x || f.cerca.y !== cosa.y || !f.cerca.precio || f.cerca.accion)) mal.push(`en calma: la tarjeta no sale en la cosa, con su precio (${JSON.stringify(f.cerca)})`);
      if (pelea && f.cerca) mal.push('peleando: sale una tarjeta');
      // Ahora sí se toma.
      e.pickupCard = null; lee(); p.crumbs = 900; p.x = cosa.x - 7; p.y = cosa.y + 8; e.keys[e.bindings.interact] = true; updateEngine(e); if (e.activeSwap) { mal.push(`${que}: pidió cambiar`); continue; }
      currentRoomOf(e).cleared = !pelea; const g = lee(); if (!e.pickupCard) mal.push(`${que}: no se tomó`); else if (pelea ? !/^Tomaste /.test(g.aviso ?? '') : g.cerca?.id !== cosa.itemId || !!g.cerca.precio) mal.push(`${que}: al tomarlo dice ${JSON.stringify([g.aviso, g.cerca?.nombre])}`);
      // Cambiar de arma solo dice cuál es.
      p.weapons[1] = { ...WEAPONS[ARMAS.find(q => q !== p.weapons[0]!.id)!] } as typeof p.weapons[1]; p.activeWeapon = 0; e.pickupCard = null; lee(); p.x = 60; p.y = 60; cycleWeapon(e, 1);
      const h = lee(), arma = nombre(p.weapons[1]!.name); if (h.aviso !== `${arma}.` || h.cerca) mal.push(`${que}: al cambiar a ${arma} dice ${JSON.stringify([h.aviso, h.cerca?.nombre])}`);
    }
    return mal;
  });
  prueba('tarjeta, con dos armas dice cuál dejas, y es la que de verdad se queda', () => {
    const mal: string[] = [];
    for (const id of ARMAS) for (const mano of [0, 1]) {
      const e = motor(), p = e.player, c = getContentOf(e); currentRoomOf(e).cleared = true; p.iFrames = 999; c.items = [{ x: p.x, y: p.y, itemId: id, isWeapon: true, isActive: false }]; c.enemies = []; c.pickups = [];
      if (leer(e).cerca?.deja) mal.push(`${id}: con una sola arma dice que dejas algo`);
      const otras = ARMAS.filter(q => q !== id); p.weapons = [armaDe(otras[0], 2), armaDe(otras[1])]; p.activeWeapon = mano; const t = leer(e).cerca, antes = p.weapons[mano]!;
      if (t?.accion !== 'Cambiar' || !t.deja?.nombre.startsWith(nombre(antes.name)) || !t.deja.nombre.endsWith(`nivel ${nivelDe(antes)}`) || !/^La nueva .+\.$/.test(t.deja.dice)) mal.push(`${id} por ${antes.id}: ${JSON.stringify(t?.deja)}`);
      e.keys[e.bindings.interact] = true; updateEngine(e); if (p.weapons[mano]?.id !== id || c.items.length !== 1 || c.items[0].itemId !== antes.id) mal.push(`${id} por ${antes.id}: se quedó ${c.items.map(q => q.itemId)}`);
    }
    return mal;
  });
  prueba('tarjeta, nombra lo que de verdad se toma', () => {
    const mal: string[] = [], cuenta: Record<string, number> = {};
    for (let n = 0; n < 1900; n++) {
      const d = dado(n + 1), e = motor(), c = getContentOf(e), r = currentRoomOf(e), p = e.player, uno = <T,>(l: readonly T[]) => l[Math.floor(d() * l.length)];
      r.cleared = true; p.x = 200 + d() * 60; p.y = 150 + d() * 40; p.crumbs = d() < .75 ? 900 : 3; p.bankKeys = d() < .7 ? 3 : 0; p.iFrames = 999; e.swapGuard = d() < .1 ? 5 : 0; p.hp = d() < .5 ? p.maxHp : 1; e.mouseX = p.x + 50; e.mouseY = p.y;
      if (d() < .5) p.weapons[1] = { ...WEAPONS[uno(ARMAS)] } as typeof p.weapons[1]; if (d() < .5) p.activeItem = uno(ACTIVOS);
      const junto = (lejos: number) => { const a = d() * 7, m = d() * lejos; return { x: p.x + 7 + Math.cos(a) * m, y: p.y + 8 + Math.sin(a) * m }; };
      const algo = () => { const k = d(); return k < .4 ? { itemId: uno(ARMAS), isWeapon: true } : { itemId: uno(k < .75 ? OBJETOS : ACTIVOS), isWeapon: false }; };
      c.items = []; c.pickups = []; c.enemies = [];
      if (d() < .45) for (let i = 0; i < 1 + d() * 3; i++) { const q = junto(34), a = algo(); c.items.push({ x: q.x - 8, y: q.y - 8, ...a, isActive: !!ACTIVE_ITEMS[a.itemId] } as typeof c.items[number]); }
      if (d() < .3) { const q = junto(56); c.pedestal = { x: q.x - 12, y: q.y - 18, ...algo(), taken: false } as typeof c.pedestal; }
      if (d() < .2) c.choices = [0, 1, 2].map(() => { const q = junto(60); return { x: q.x - 12, y: q.y - 18, ...algo(), taken: false }; }) as typeof c.choices;
      if (d() < .2) { const q = junto(54); c.event = { kind: uno(Object.keys(EVENTS)), x: q.x - 8, y: q.y - 8, selected: 1, used: false, message: '' } as unknown as typeof c.event; }
      if (d() < .25) { const q = junto(38); c.chest = { x: q.x - 10, y: q.y - 8, opened: false }; }
      c.jaula = d() < .2 ? { ...junto(60), quien: 'radio', abierta: d() < .2 ? 300 : 0 } : undefined; e.banda.liberados = ['radio']; // ya libre: abrirla no toca lo guardado
      if (d() < .35) c.shopItems = [0, 1, 2].map(() => { const q = junto(40), a = d() < .25 ? { itemId: 'sandwich', isWeapon: false, isFood: true } : algo(); return { ...q, ...a, cost: 10, sold: d() < .2 }; }) as typeof c.shopItems;
      if (d() < .2) { const q = junto(46); c.soborno = { ...q, usado: false }; e.alert = d() < .6 ? 60 : 20; } else c.soborno = undefined;
      if (d() < .2) { const q = junto(46); c.stairs = { x: q.x - 16, y: q.y - 16, unlocked: true, glow: 1 }; }
      if (d() < .3) { if (d() < .6) { c.items = []; c.pedestal = c.choices = c.event = c.chest = c.shopItems = c.soborno = c.stairs = c.jaula = undefined; } const dir = r.doors[0], v = DIR_VECTORS[dir], t = DOOR_TILE[dir], sala = e.map.rooms.get(`${r.gx + v.x},${r.gy + v.y}`)!; sala.type = uno([RoomType.SHOP, RoomType.TREASURE, RoomType.SECRET, RoomType.COMBAT]); sala.revealed = true; sala.keyUnlocked = false; const lejos = { x: t.x * TILE_SIZE + 16 - v.x * 40 - 7, y: t.y * TILE_SIZE + 16 - v.y * 40 - 8 }, dx = lejos.x - p.x, dy = lejos.y - p.y;
        p.x += dx; p.y += dy; for (const q of [...c.items, c.pedestal, ...(c.choices ?? []), c.event, c.chest, ...(c.shopItems ?? []), c.soborno, c.stairs, c.jaula]) if (q) { q.x += dx; q.y += dy; } }
      const antes = { items: [...c.items], sala: e.map.floorIndex, tienda: c.shopItems?.map(s => s.sold), llaves: p.bankKeys }, ped = c.pedestal, ev = c.event, cofre = c.chest, tienda = c.shopItems, elige = c.choices, jaula = c.jaula, cerrada = jaula?.abierta === 0;
      const dice = leer(e).cerca; e.toast = ''; e.keys[e.bindings.interact] = true; updateEngine(e);
      const toma = (): [string, string] | null => {
        const s = e.activeSwap; if (s) return [s.from === 'shop' ? 'tienda' : 'objeto', s.itemId];
        const falta = antes.items.find(i => !c.items.includes(i)); if (falta) return ['objeto', falta.itemId];
        if (ped?.taken) return ['objeto', ped.itemId]; if (c.choiceTaken && elige) return ['objeto', '*'];
        if (ev && (ev.used || ev.message)) return ['evento', ev.kind]; if (cofre?.opened) return ['cofre', 'cofre']; if (cerrada && jaula!.abierta) return ['jaula', 'radio'];
        const v = tienda?.findIndex((x, i) => x.sold !== antes.tienda![i]) ?? -1; if (v >= 0) return ['tienda', tienda![v].itemId]; if (c.soborno?.usado) return ['soborno', 'soborno'];
        if (e.state === GameState.FLOOR_CLEAR || e.map.floorIndex !== antes.sala) return ['escalera', 'escalera']; if (p.bankKeys < antes.llaves) return ['puerta', '*']; return null;
      };
      const hizo = toma(), puede = dice?.accion ? dice : null; cuenta[hizo?.[0] ?? 'nada'] = (cuenta[hizo?.[0] ?? 'nada'] ?? 0) + 1;
      // Si no alcanza el dinero o las llaves, el motor avisa y no toma nada: la tarjeta tampoco ofrece la acción.
      if (!hizo !== !puede) mal.push(`caso ${n}: la tarjeta ofrece ${puede ? `${puede.accion} ${puede.nombre}` : 'nada'} y el motor toma ${hizo ?? 'nada'}`);
      else if (hizo && puede && (hizo[0] !== puede.clase || hizo[1] !== '*' && hizo[1] !== puede.id)) mal.push(`caso ${n}: dice ${puede.clase} ${puede.id} y se toma ${hizo}`);
    }
    for (const k of ['objeto', 'evento', 'cofre', 'jaula', 'tienda', 'soborno', 'escalera', 'puerta', 'nada']) if ((cuenta[k] ?? 0) < 8) mal.push(`solo ${cuenta[k] ?? 0} casos de ${k}`);
    return mal;
  });
}

/** Los avisos del motor vienen en mayúsculas y con palabras viejas: en pantalla salen como frases. */
function avisos(prueba: Prueba) {
  prueba('avisos, salen como frases normales', () => ['RONDA 4 LISTA · SIGUE 5', 'MIGAS INSUFICIENTES', 'RECICLADO · +13 MIGAS', 'PRESIÓN 100% · REFUERZOS', '¡REFUERZOS EN CAMINO!', 'LLAVE BANCARIA · 1', 'LLAVES BANCARIAS · 3', 'PUERTA ABIERTA · -1 LLAVE',
    'CERRADURA MAESTRA ABIERTA · -2 LLAVES', 'REQUIERE 1 LLAVE BANCARIA', '3 SALAS · IMPECABLE', 'OBJETO REPETIDO · +5 MIGAJAS', '¡HOY NO!', 'BOTÍN DEL JEFE', 'RECOGIENDO BOTÍN...', 'MÓDULO DESTRUIDO · LEFT HEATER', 'ENRAGE · CAPITÁN HONK', 'PISO ENCERADO', 'PELIGRO · LÁSER', 'RONDA PERFECTA · +12 MIGAS']
    .map(t => aviso(t)).filter(t => /\p{Lu}{3}/u.test(t) || / · |ENRAGE|\bmigas\b|heater/i.test(t)).map(t => `mal dicho: ${t}`));
}

/** Control: View corto abre el mapa; sostenido enseña todo, como Tab. */
function control(prueba: Prueba) {
  prueba('control, View corto y sostenido', () => {
    const e = motor(), g = new GamepadInput(), hizo: string[] = [], mal: string[] = [], de = navigator.getGamepads; let baja = false, t = 1000;
    const pasa = (ms: number) => { for (const fin = t + ms; t < fin; t += 16) g.poll(e, a => hizo.push(a), t); };
    navigator.getGamepads = () => [{ connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 8 && baja, value: i === 8 && baja ? 1 : 0 })) }] as unknown as Gamepad[];
    try {
      pasa(50); baja = true; pasa(100); if (hizo.length) mal.push('abre el mapa antes de soltar'); baja = false; pasa(50); if (hizo.join() !== 'map') mal.push(`corto: ${hizo.join() || 'nada'}`);
      hizo.length = 0; baja = true; pasa(600); if (!e.keys.tab) mal.push('sostenido no enseña todo'); baja = false; pasa(50); if (e.keys.tab) mal.push('se queda abierto al soltar'); if (hizo.length) mal.push('sostenido también abre el mapa');
      baja = true; pasa(600); e.state = GameState.PAUSED; pasa(50); if (e.keys.tab) mal.push('se queda abierto en la pausa');
    } finally { navigator.getGamepads = de; }
    return mal;
  });
}

/** Cada botón del celular hace lo suyo, y soltar siempre suelta. */
async function dedos(inf: Informe) {
  const captura = Element.prototype.setPointerCapture; Element.prototype.setPointerCapture = () => {}; // un dedo de mentira no se puede capturar
  const caja = document.createElement('div'), raiz = createRoot(caja), pedidos: string[] = []; caja.style.cssText = 'position:fixed;left:0;top:0;width:844px;height:390px;z-index:9999'; document.body.append(caja);
  const abre = (nombre: string) => { const e = motor(), cam = crearCamara(), reloj: Reloj = new Set(); prepara(e, cam, ESCENAS.find(x => x.nombre === nombre)!, 844, 390, true); flushSync(() => raiz.render(null)); flushSync(() => raiz.render(<Hud e={e} cam={cam} reloj={reloj} movil medida={{ w: 844, h: 390 }} toca={(q, n) => pedidos.push(q + (n ?? ''))} />)); return e; };
  const dedo = (el: Element, tipo: string, dx = 0, dy = 0) => { const r = el.getBoundingClientRect(); flushSync(() => el.dispatchEvent(new PointerEvent('pointer' + tipo, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height / 2 + dy }))); }, b = (q: string) => caja.querySelector(q)!;
  const es = (que: string, va: unknown, debe: unknown) => { if (JSON.stringify(va) === JSON.stringify(debe)) inf.passed++; else inf.failures.push(`dedos, ${que}: sale ${JSON.stringify(va)} y debe ser ${JSON.stringify(debe)}`); }, pide: string[] = [], cola = () => pide.splice(0);
  touchState.queue.push = (...a) => { pide.push(...a); return 0; }; // se anota al salir: en la página de celular, el juego de fondo vacía la fila en cada cuadro
  try {
    touchState.pressed.clear(); abre('sin fin entre rondas, con algo que reciclar');
    for (const [q, accion] of [['.pt-esquivar', 'dash'], ['.pt-cambia', 'nextWeapon'], ['.pt-cuac', 'active']]) { dedo(b(q), 'down'); es(accion, cola(), [accion]); dedo(b(q), 'up'); es(`${accion} al soltar`, [cola(), touchState.pressed.size], [[], 0]); }
    dedo(b('.pt-usar'), 'down'); es('usar espera a que sueltes', cola(), []); dedo(b('.pt-usar'), 'up'); es('usar', cola(), ['interact']);
    dedo(b('.pt-usar'), 'down'); await new Promise(r => setTimeout(r, 520)); dedo(b('.pt-usar'), 'up'); es('sostener usar recicla y nada más', cola(), ['recycle']);
    dedo(b('.pt-usar'), 'down'); dedo(b('.pt-usar'), 'cancel'); es('si el sistema cancela el toque no toma nada', cola(), []);
    dedo(b('.pt-tiro'), 'down'); es('disparar', touchState.fire.down, true); dedo(b('.pt-tiro'), 'move', 60, 0); es('apuntar a mano', [touchState.fire.x > .9, Math.abs(touchState.fire.y) < .1], [true, true]); dedo(b('.pt-tiro'), 'up'); es('dejar de disparar', touchState.fire, { down: false, x: 0, y: 0 });
    dedo(b('.pt-zona'), 'down'); const antes = b('.pt-zona').getBoundingClientRect(), nudo = () => b('.pt-palanca').getBoundingClientRect(); es('la palanca sale bajo el pulgar', [Math.round(nudo().left + nudo().width / 2 - antes.left - antes.width / 2), Math.round(nudo().top + nudo().height / 2 - antes.top - antes.height / 2)], [0, 0]);
    dedo(b('.pt-zona'), 'move', 0, -80); es('caminar', [touchState.move.x, touchState.move.y < -.95], [0, true]); dedo(b('.pt-zona'), 'move', 90, 0);
    { const r = b('.pt-palanca i').getBoundingClientRect(); es('la palanca se ve completa al jalarla', document.elementsFromPoint(r.right - 4, r.top + r.height / 2).some(x => x === b('.pt-palanca i')), true); }
    dedo(b('.pt-zona'), 'up'); es('dejar de caminar', touchState.move, { x: 0, y: 0 });
    dedo(b('.pt-zona'), 'down'); dedo(b('.pt-zona'), 'move', 50, 0); dedo(b('.pt-tiro'), 'down'); flushSync(() => raiz.render(null)); es('si se quita la pantalla se suelta todo', [touchState.move, touchState.fire.down], [{ x: 0, y: 0 }, false]);
    pedidos.length = 0; abre('sala limpia'); dedo(b('.pt-pausa'), 'down'); dedo(b('.pt-mapa'), 'down'); abre('evento'); dedo(caja.querySelectorAll('.pt-opciones button')[1], 'down'); es('pausa, mapa y opción', pedidos.filter(x => x !== 'pantalla'), ['pause', 'map', 'opcion1']);
  } catch (error) { inf.failures.push(`dedos: ${String(error)}`); }
  finally { Element.prototype.setPointerCapture = captura; raiz.unmount(); caja.remove(); delete (touchState.queue as { push?: unknown }).push; touchState.pressed.clear(); }
}

type Escena = { nombre: string; pelea?: boolean; pon: (e: GameEngine) => void; /** Lo que tiene que decir, y lo que no. */ dice?: RegExp[]; no?: RegExp };
const larga = (ids: string[], de: Record<string, { name: string; description?: string }>) => [...ids].sort((a, b) => (de[b].name + (de[b].description ?? '')).length - (de[a].name + (de[a].description ?? '')).length)[0];
const limpia = (e: GameEngine) => { currentRoomOf(e).cleared = true; getContentOf(e).enemies = []; };
/** Un vagón de los que tienen escalera. */
const enUnTren = (e: GameEngine) => { e.map = generateMap(TREN, 'TREN1'); e.contents = new Map(); enterRoom(e, '2,0', null); };
const junta = (e: GameEngine, x: number, y: number) => { e.player.x = x; e.player.y = y; };
const jefeDe = (e: GameEngine, id: string, x = W / 2) => { const b = enemigo(e, x, 80, true); b.bossType = id; b.size = 40; b.hp = 6; return b; };
const mapaEntero = (e: GameEngine) => { for (const r of e.map.rooms.values()) { r.visited = true; r.revealed = true; } };
const JEFE_LARGO = larga(Object.keys(BOSSES), BOSSES as unknown as Record<string, { name: string }>);
const ESCENAS: Escena[] = [
  { nombre: 'pelea', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; } },
  { nombre: 'pelea con poca vida y alerta', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; e.player.hp = 1; e.alert = 70; e.player.shield = 3; } },
  { nombre: 'sala limpia', pon: e => { limpia(e); mapaEntero(e); } },
  { nombre: 'un reto con la sala limpia', pon: e => { limpia(e); mapaEntero(e); conReto(e, 'limpias', { van: 1 }); } },
  { nombre: 'un reto largo con todo lleno', pon: e => { limpia(e); mapaEntero(e); conReto(e, 'cuidado', { van: 1.5 }); e.player.maxHp = e.player.hp = 20; e.player.crumbs = 9999; e.player.bankKeys = 12; e.player.shield = 6; e.alert = 90; esElla(e, ['baguette', 'torta', 'hp']); e.player.maxHp = e.player.hp = 20; } },
  { nombre: 'un reto recién cumplido peleando', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; conReto(e, 'rafaga', { van: 5, de: 5, estado: 'ya', avisa: e.run.time + 99, paga: 44 }); e.alert = 90; } },
  { nombre: 'un reto perdido peleando con el jefe', pelea: true, pon: e => { currentRoomOf(e).type = RoomType.BOSS; getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO)]; conReto(e, 'jefe', { estado: 'no', avisa: e.run.time + 99 }); } },
  { nombre: 'un logro con ropa peleando', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; conReto(e, 'rafaga', { van: 5, de: 5, estado: 'ya', avisa: e.run.time + 99 }); e.run.avisoLogro = { ids: ['enemy_1000', 'boss_30', 'boss_10'], hasta: e.run.time + 99 }; e.alert = 90; } },
  { nombre: 'un logro de nombre largo con todo lleno', pon: e => { limpia(e); mapaEntero(e); conReto(e, 'cuidado', { van: 1.5 }); e.run.avisoLogro = { ids: [[...LOGROS].sort((a, b) => b.nombre.length - a.nombre.length)[0].id], hasta: e.run.time + 99 }; e.player.maxHp = e.player.hp = 20; e.player.crumbs = 9999; e.player.bankKeys = 12; e.player.shield = 6; e.alert = 90; } },
  { nombre: 'un reto junto a la tienda', pon: e => { ESCENAS.find(x => x.nombre === 'tienda')!.pon(e); conReto(e, 'prisa', { van: 9000, de: 14400 }); } },
  { nombre: 'sala limpia con todo lleno', pon: e => { limpia(e); mapaEntero(e); e.player.maxHp = e.player.hp = 20; e.player.crumbs = 9999; e.player.bankKeys = 12; e.player.shield = 6; e.alert = 90; } },
  { nombre: 'con Tab y muchos objetos', pon: e => { diario(e); limpia(e); mapaEntero(e); e.player.maxHp = e.player.hp = 20; e.player.shield = 2; e.alert = 60; e.player.crumbs = 9999; e.player.items = [...OBJETOS].sort((a, b) => ITEMS[b].description.length - ITEMS[a].description.length).slice(0, 26); e.keys.tab = true; } },
  { nombre: 'tienda', pon: e => { limpia(e); currentRoomOf(e).type = RoomType.SHOP; e.player.crumbs = 900; const c = getContentOf(e); c.shopItems = [larga(ARMAS, WEAPONS), larga(OBJETOS, ITEMS), 'sandwich', 'croissant'].map((id, i) => ({ x: W / 2 - 108 + i * 72, y: 170, itemId: id, cost: 40, sold: false, isWeapon: i === 0, isFood: i > 1 })) as typeof c.shopItems; c.merchantLine = 'Mira, pero no toques.'; c.merchantUntil = 1e9; junta(e, W / 2 - 43, 180); } },
  { nombre: 'tienda sin migajas', pon: e => { ESCENAS.find(x => x.nombre === 'tienda')!.pon(e); e.player.crumbs = 3; junta(e, W / 2 + 101, 180); } },
  { nombre: 'premios que combinan', pon: e => { limpia(e); e.player.items = ['hot_sauce', 'double_yolk', 'mother_duck']; e.player.weapons = [{ ...WEAPONS.rolling_bat }, { ...WEAPONS.breadcrumb_shotgun }]; getContentOf(e).choices = ['burnt_bread', 'crumb_bag', 'eggshell'].map((itemId, i) => ({ x: W / 2 - 96 + i * 80, y: 150, itemId, isWeapon: false, taken: false })) as never; junta(e, W / 2 - 88, 172); } },
  { nombre: 'un arma que combina con dos cosas', pon: e => { limpia(e); e.player.items = ['hot_sauce', 'uranium_bread']; getContentOf(e).items = [{ x: 250, y: 160, itemId: 'baguette_launcher', isWeapon: true, isActive: false }]; junta(e, 262, 160); } },
  { nombre: 'jefe', pelea: true, pon: e => { currentRoomOf(e).type = RoomType.BOSS; getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO)]; e.alert = 50; } },
  { nombre: 'jefe en diario con 20 corazones', pelea: true, pon: e => { diario(e); getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO)]; e.player.maxHp = e.player.hp = 20; e.alert = 50; } },
  { nombre: 'evento', pon: e => { limpia(e); getContentOf(e).event = { kind: 'interrogation', x: 220, y: 150, selected: 0, used: false, message: '' } as unknown as ReturnType<typeof getContentOf>['event']; junta(e, 240, 150); } },
  { nombre: 'sin fin', pelea: true, pon: e => { sinFin(e); getContentOf(e).enemies = [enemigo(e, 300, 150)]; } },
  { nombre: 'el aviso de la curva en el tren', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; getContentOf(e).suceso = { falta: 900, van: 1, que: 'curva', avisa: 60, dura: 180, lado: -1 }; } },
  { nombre: 'el aviso del frenón con un minijefe', pelea: true, pon: e => { getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO, 180)]; getContentOf(e).suceso = { falta: 900, van: 1, que: 'frenon', avisa: 60, dura: 28, lado: 1, sueltos: [] }; } },
  { nombre: 'el aviso del puente bajo en el techo del tren', pelea: true, pon: e => { currentRoomOf(e).techo = true; getContentOf(e).enemies = [enemigo(e, 300, 150)]; getContentOf(e).viga = { falta: 500, avisa: 60, pasa: 0 }; } },
  { nombre: 'escalera al techo', pon: e => { enUnTren(e); limpia(e); junta(e, ESCALERA.x - 7, ESCALERA.y - 4); } },
  { nombre: 'cofre cerrado hasta limpiar', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; getContentOf(e).chest = { x: 100, y: 100, opened: false }; junta(e, 118, 108); } },
  { nombre: 'sin fin con dos jefes', pelea: true, pon: e => { sinFin(e); getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO, 180), jefeDe(e, 'toaster_9000', 360)]; } },
  { nombre: 'puros jefes', pelea: true, dice: [/Pelea 7/], no: /[Rr]onda|[Ff]uria/, pon: e => { puros(e, 7); getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO, 180)]; } },
  { nombre: 'puros jefes, dos enfurecidos y veinte corazones', pelea: true, dice: [/Pelea 120/, /Furia 2/], no: /[Rr]onda/, pon: e => { puros(e, 120, 2); getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO, 180), jefeDe(e, 'toaster_9000', 360)]; e.player.maxHp = e.player.hp = 20; e.player.shield = 2; } },
  { nombre: 'sin fin entre rondas, con algo que reciclar', pon: e => { sinFin(e); e.endless.roundActive = false; const c = getContentOf(e); c.items = [{ x: 250, y: 160, itemId: larga(ARMAS, WEAPONS), isWeapon: true, isActive: false }]; junta(e, 262, 160); e.player.crumbs = 9999; } },
  { nombre: 'diario', pelea: true, pon: e => { diario(e); getContentOf(e).enemies = [enemigo(e, 300, 150)]; } },
  { nombre: 'diario con la sala limpia', pon: e => { diario(e); limpia(e); mapaEntero(e); e.player.crumbs = 9999; e.player.bankKeys = 12; } },
  { nombre: 'diario siguiendo a alguien de nombre largo', pelea: true, pon: e => { diario(e); lleva(e, 17420); getContentOf(e).enemies = [enemigo(e, 300, 150)]; e.player.maxHp = e.player.hp = 20; e.player.shield = 2; e.alert = 60; } },
  { nombre: 'diario en primer lugar con la sala limpia', pon: e => { diario(e); lleva(e, 9000); limpia(e); mapaEntero(e); e.player.crumbs = 9999; e.player.bankKeys = 12; } },
  { nombre: 'sin fin al pasar a alguien', pelea: true, pon: e => { sinFin(e); marcas.finge({ pasaste: { quienes: ['Mariana'], dice: 'Su récord en Difícil es la ronda 106.' } }); getContentOf(e).enemies = [enemigo(e, 300, 150)]; } },
  { nombre: 'sin fin al pasar a dos de nombre largo', pelea: true, pon: e => { sinFin(e); marcas.finge({ pasaste: { quienes: [1, 2].map(i => 'Dani_dani_dani_dani' + i), dice: 'Ya vas en la ronda 107.' } }); getContentOf(e).enemies = [jefeDe(e, JEFE_LARGO, 180)]; e.player.maxHp = e.player.hp = 20; } },
  { nombre: 'evento con tiempo', pelea: true, pon: e => { currentRoomOf(e).type = RoomType.EVENT; Object.assign(getContentOf(e), { dangerEventActive: true, dangerEventTimer: 754, dangerEventTotal: 1200, enemies: [enemigo(e, 300, 150)] }); } },
  { nombre: 'cofre', pon: e => { limpia(e); getContentOf(e).chest = { x: 100, y: 100, opened: false }; junta(e, 118, 108); } },
  ...(['N', 'S', 'E', 'W'] as const).flatMap((d): Escena[] => [
    { nombre: `puerta con llave ${LADO[d]}`, pon: e => junto(e, d) },
    { nombre: `puerta con llave ${LADO[d]} y el piso ya visto`, pon: e => { junto(e, d); mapaEntero(e); e.player.crumbs = 9999; e.player.bankKeys = 12; } },
    { nombre: `puerta gratis con la ganzúa ${LADO[d]}`, pon: e => { junto(e, d); e.player.quien = 'ganzua'; e.player.manoFina = true; e.player.bankKeys = 0; } },
  ]),
  { nombre: 'el piso es una tira a lo ancho', pon: e => tira(e, 11, 1) },
  { nombre: 'el piso es una tira a lo alto', pon: e => tira(e, 1, 11) },
  { nombre: 'escalera', pon: e => { limpia(e); getContentOf(e).stairs = { x: W / 2 - 16, y: H - 83, unlocked: true, glow: 1 }; junta(e, W / 2 + 20, H - 78); } },
  { nombre: 'el Pan Dorado en su pedestal', pon: e => { limpia(e); getContentOf(e).pan = { x: W / 2, y: H / 2 - 40, luz: 1 }; junta(e, W / 2 - 7, H / 2 - 4); } },
  { nombre: 'la fuga', pelea: true, pon: e => enFuga(e, 90 * 60, 5) },
  { nombre: 'la fuga con las últimas migajas y los últimos segundos', pelea: true, pon: e => { enFuga(e, 9 * 60, 1); e.player.maxHp = 20; e.player.hp = 1; } },
  { nombre: 'la fuga cuando ya vienen por ti', pelea: true, pon: e => { enFuga(e, -200, 0); e.player.maxHp = e.player.hp = 20; e.player.shield = 6; } },
  { nombre: 'los ahorros de la sucursal en su pedestal', pon: e => { e.map.floorIndex = SUCURSAL + 2; e.run.lugar = 'sucursal'; limpia(e); getContentOf(e).pan = { x: W / 2, y: H / 2 - 40, luz: 1 }; junta(e, W / 2 - 7, H / 2 - 4); } },
  { nombre: 'la Masa Madre junto a la caldera', pon: e => { enLaMaquina(e); limpia(e); const p = getContentOf(e).pan = { ...lugarMasa(getContentOf(e)), luz: 1 }; junta(e, p.x - 7, p.y + 30); } },
  { nombre: 'la salida del tren por el techo', pelea: true, pon: e => enSalida(e, 3, 90 * 60, 5) },
  { nombre: 'la salida del tren con la última burbuja y los últimos segundos', pelea: true, pon: e => { enSalida(e, 1, 9 * 60, 1); e.player.maxHp = 20; e.player.hp = 1; } },
  { nombre: 'la salida del tren cuando ya vienen por ti, con el puente encima', pelea: true, pon: e => { enSalida(e, 2, -200, 0); e.player.maxHp = e.player.hp = 20; e.player.shield = 6; getContentOf(e).viga = { falta: 500, avisa: 60, pasa: 0 }; } },
  { nombre: 'junto al enganche del furgón', pelea: true, pon: e => { enSalida(e, 0, 30 * 60, 3); junta(e, ENGANCHE.x - 20, ENGANCHE.y + 6); } },
  { nombre: 'jalando el enganche del furgón', pelea: true, pon: e => { enSalida(e, 0, 5 * 60, 0); e.fuga!.jala = 100; junta(e, ENGANCHE.x - 20, ENGANCHE.y + 6); e.keys[e.bindings.interact] = true; e.pad.usa = true; } },
  { nombre: 'elección', pon: e => { limpia(e); const c = getContentOf(e); c.choices = [0, 1, 2].map(i => ({ x: W / 2 - 108 + 96 * i, y: H / 2 - 14, itemId: [larga(ARMAS, WEAPONS), larga(OBJETOS, ITEMS), 'pan_dorado'][i], isWeapon: i === 0, isFood: i === 2, taken: false, bossLoot: true })) as typeof c.choices; junta(e, W / 2 - 7, H / 2 + 14); } },
  { nombre: 'un arma en el piso con las dos manos llenas', pon: e => { limpia(e); const p = e.player, l = [...ARMAS].sort((a, b) => WEAPONS[b].name.length - WEAPONS[a].name.length); p.weapons = [armaDe(l[0], 4, 1), armaDe(l[1], 4, 0)]; p.activeWeapon = 0; p.items = ['hot_sauce', 'uranium_bread', 'recharged_quack', 'crumb_bag']; getContentOf(e).items = [{ x: 250, y: 160, itemId: 'baguette_launcher', isWeapon: true, isActive: false }]; junta(e, 262, 160); } },
  { nombre: 'objeto nuevo', pon: e => { limpia(e); const it = ITEMS[larga(OBJETOS, ITEMS)]; e.pickupCard = { name: it.name, desc: it.description, itemId: it.id, isWeapon: false, rarity: 4, timer: 80, first: true } as GameEngine['pickupCard']; } },
  { nombre: 'aviso, combinación y pista a la vez', pon: e => { limpia(e); e.toast = 'CERRADURA MAESTRA ABIERTA · -2 LLAVES'; e.toastTimer = 60; e.synergyNotice = { name: 'PANADERÍA DE GUERRA', description: '', timer: 60 }; e.tutorialRun = true; e.tutorialHint = { kind: 'wheel', timer: 100 }; e.roomLabelTimer = 60; currentRoomOf(e).type = RoomType.GUN_VAN; } },
  { nombre: 'la celda con guardias junto a la jaula', pelea: true, pon: e => { enCelda(e, 'tupper', 0); getContentOf(e).enemies = [enemigo(e, 300, 150)]; currentRoomOf(e).cleared = false; e.toast = 'PRESO · tupper'; e.toastTimer = 60; } },
  { nombre: 'la jaula lista para abrirse', pon: e => { enCelda(e, 'tupper', 0); mapaEntero(e); e.player.crumbs = 9999; e.player.bankKeys = 12; } },
  { nombre: 'Doña Tupper recién liberada', pon: e => { enCelda(e, 'tupper', 50); e.toast = 'LIBRE · tupper'; e.toastTimer = 60; } },
  { nombre: 'Doña Tupper peleando con el tupper lleno', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; esElla(e, ['baguette', 'torta', 'hp']); e.alert = 60; e.player.shield = 2; } },
  { nombre: 'Doña Tupper en el diario con 20 corazones', pon: e => { diario(e); limpia(e); mapaEntero(e); esElla(e, ['croissant']); e.player.maxHp = e.player.hp = 20; e.player.shield = 2; e.alert = 60; e.player.crumbs = 9999; e.player.items = [...OBJETOS]; e.keys.tab = true; } },
  { nombre: 'comida que ya no cabe en el tupper', pon: e => { limpia(e); esElla(e, ['baguette', 'torta', 'hp']); getContentOf(e).pickups = [{ x: 250, y: 160, type: 'sandwich', value: 1, lifetime: 99999 }]; junta(e, 262, 170); } },
  { nombre: 'rosca, una rebanada en su mueble', pon: e => { conRosca(e, 7, null); getContentOf(e).rebanada = { x: 240, y: 144, en: 'mueble' }; junta(e, 233, 160); } },
  { nombre: 'rosca, todo lleno y la olla caliente', pon: e => { conRosca(e, 8, 4); mapaEntero(e); e.player.maxHp = e.player.hp = 20; e.player.crumbs = 9999; e.player.bankKeys = 12; e.player.shield = 6; e.alert = 90; } },
  { nombre: 'rosca, la olla de este piso ya se abrió', pon: e => { conRosca(e, 6, 0); mapaEntero(e); e.run.rosca!.hecha = e.map.floorIndex; e.player.crumbs = 9999; e.player.bankKeys = 12; } },
  { nombre: 'rosca, el nombre de una sala especial con todo lleno', pon: e => { conRosca(e, 7, 3); mapaEntero(e); e.player.crumbs = 9999; e.player.bankKeys = 12; e.toast = 'CERRADURA MAESTRA ABIERTA · -2 LLAVES'; e.toastTimer = 60; e.roomLabelTimer = 60; currentRoomOf(e).type = RoomType.GUN_VAN; } },
  { nombre: 'rosca, salió el muñequito', pon: e => { conRosca(e, 4, 0); mapaEntero(e); e.run.rosca!.fiesta = 200; e.player.crumbs = 9999; e.player.bankKeys = 12; } },
  { nombre: 'rosca, al abrir la olla subió la alerta', pon: e => { conRosca(e, 6, 0); mapaEntero(e); e.player.crumbs = 9999; e.player.bankKeys = 12; e.alert = 15; subeAlerta(e, 'tamales'); } },
  { nombre: 'olla de tamales', pon: e => { conRosca(e, 5, 4); const o = getContentOf(e).olla = lugarOlla(currentRoomOf(e), getContentOf(e)); junta(e, o.x - 34, o.y - 4); e.toast = 'OLLA LISTA'; e.toastTimer = 60; } },
  { nombre: 'olla abierta, el tamal rojo', pon: e => { conRosca(e, 5, 0); const o = getContentOf(e).olla = { ...lugarOlla(currentRoomOf(e), getContentOf(e)), abre: 99 }; junta(e, o.x + o.tres[1][0] - 7, o.y + o.tres[1][1] + 2); } },
  { nombre: 'olla abierta, el tamal verde con la vida completa', pon: e => { conRosca(e, 5, 0); const o = getContentOf(e).olla = { ...lugarOlla(currentRoomOf(e), getContentOf(e)), abre: 99 }; junta(e, o.x + o.tres[0][0] - 7, o.y + o.tres[0][1] + 2); } },
  { nombre: 'rosca, peleando con corona', pelea: true, pon: e => { conRosca(e, 5, 2); currentRoomOf(e).cleared = false; getContentOf(e).enemies = [enemigo(e, 300, 150)]; e.player.picante = true; } },
  { nombre: 'mantener R', pelea: true, pon: e => { getContentOf(e).enemies = [enemigo(e, 300, 150)]; e.restartHold = 30; } },
];
/** Con ese reto a medias en este piso. */
function conReto(e: GameEngine, id: IdReto, con: Partial<Reto>) { e.run.reto = { id, piso: e.map.floorIndex, van: 0, de: RETOS[id].de?.(e) ?? 1, estado: 'va', paga: 18, golpes: 0, desde: 0, sirenas: 0, avisa: 0, ...con }; }
/** Con la sala limpia y `van` rebanadas; con `calor`, le salió el muñequito. */
function conRosca(e: GameEngine, van: number, calor: number | null) { limpia(e); e.run.rosca = { ...nuevaRosca(), van, corona: calor === null ? null : 0, calor: calor ?? 0 }; if (calor !== null) { e.player.corona = true; e.player.maxHp++; e.player.hp++; } }
/** Al lado de la puerta de una sala que pide llave, con la puerta en ese lado. */
function junto(e: GameEngine, d: 'N' | 'S' | 'E' | 'W') {
  limpia(e); const r = currentRoomOf(e), v = DIR_VECTORS[d], t = DOOR_TILE[d], k = `${r.gx + v.x},${r.gy + v.y}`; e.map.rooms.set(k, { ...r, gx: r.gx + v.x, gy: r.gy + v.y, type: RoomType.GUN_VAN, doors: [OPPOSITE[d]], visited: false, cleared: false, keyUnlocked: false });
  r.doors = [...new Set([...r.doors, d])]; e.player.bankKeys = 1; junta(e, t.x * 32 + 9 - v.x * 36, t.y * 32 + 8 - v.y * 36);
}
/** Un piso visto completo que solo crece para un lado. */
function tira(e: GameEngine, ancho: number, alto: number) { limpia(e); const r = currentRoomOf(e), k = e.currentKey; e.map.rooms = new Map([[k, r], ...Array.from({ length: Math.max(ancho, alto) - 1 }, (_, i) => { const gx = r.gx + (ancho > 1 ? i + 1 : 0), gy = r.gy + (alto > 1 ? i + 1 : 0); return [`${gx},${gy}`, { ...r, gx, gy, type: RoomType.COMBAT, visited: true }] as const; })]); }
const enLaMaquina = (e: GameEngine) => { e.map = generateMap(TREN + 3, 'TREN1'); e.contents = new Map(); e.run.lugar = 'tren'; enterRoom(e, '8,0', null); e.state = GameState.PLAYING; e.contents.get(e.currentKey)!.enemies.length = 0; };
/** Con la Masa Madre en la espalda, en el vagón `n` de la salida: el 0 es el furgón. */
function enSalida(e: GameEngine, n: number, tiempo: number, trozos: number) { enLaMaquina(e); limpia(e); getContentOf(e).pan = { x: W / 2, y: H / 2, luz: 1 }; agarrarPan(e); enterRoom(e, `${n},0`, 'W'); e.transition.active = false; Object.assign(e.fuga!, { tiempo, trozos }); getContentOf(e).enemies = [enemigo(e, 300, 150)]; e.toastTimer = 0; }
function enFuga(e: GameEngine, tiempo: number, trozos: number) { e.map.floorIndex = 5; getContentOf(e).pan = { x: W / 2, y: H / 2, luz: 1 }; agarrarPan(e); e.transition.active = false; Object.assign(e.fuga!, { tiempo, trozos }); getContentOf(e).enemies = [enemigo(e, 300, 150)]; e.toastTimer = 0; }
/** En una celda con la jaula al lado; `abierta` son los cuadros desde que se abrió. */
function enCelda(e: GameEngine, quien: Quien, abierta: number) { limpia(e); const r = currentRoomOf(e), v = DIR_VECTORS[r.doors[0]]; r.preso = quien; const j = getContentOf(e).jaula = { ...sitioJaula(r), quien, abierta }; junta(e, j.x + v.x * 40, j.y - 22 + v.y * 42); }
function esElla(e: GameEngine, tupper: string[]) { e.player.quien = 'tupper'; e.player.maxHp = e.player.hp = 7; e.player.tupper = tupper; }
function diario(e: GameEngine) { e.gameMode = 'daily'; Object.assign(e.daily, { score: 15980 }); }
/** La tabla de hoy tiene a un amigo con esos puntos. */
function lleva(e: GameEngine, puntos: number) { marcas.finge({ estado: 'lista', dia: e.daily.key, gente: [{ u: 'Dani_dani_dani_dani1', aspecto: 'king', puntos, piso: 6 }] }); }
function puros(e: GameEngine, round: number, furia = 0) { sinFin(e); e.soloJefes = true; Object.assign(e.endless, { jefes: true, round, furia, pressure: 62 }); }
function sinFin(e: GameEngine) { e.gameMode = 'endless'; Object.assign(e.endless, { round: 107, pressure: 78, roundActive: true, threatRank: 'VETERANO', milestone: null }); currentRoomOf(e).cleared = false; e.alert = 60; }

function prepara(e: GameEngine, cam: Camara, esc: Escena, w: number, h: number, movil: boolean) {
  e.touchMode = movil; if (movil) e.lastInput = 'gamepad'; if (esc.pelea) currentRoomOf(e).cleared = false; marcas.finge(null);
  esc.pon(e); medir(cam, w, h, movil); asienta(cam, e);
}
/** Deja a la vista una escena de la revisión, con su sala dibujada. Sirve para tomar capturas. */
export function muestra(cual: string | Escena, movil: boolean) {
  const w = innerWidth, h = innerHeight, l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!), cam = crearCamara(), reloj: Reloj = new Set();
  e.testing = true; e.seedInput = 'GALERIA1'; startGame(e); e.floorIntroTimer = 0; e.state = GameState.PLAYING; getContentOf(e).enemies.length = 0;
  prepara(e, cam, typeof cual === 'string' ? ESCENAS.find(x => x.nombre === cual)! : cual, w, h, movil);
  const t = tamanoLienzo(cam), o = origen(cam), caja = document.createElement('div'), encima = document.createElement('div'); l.width = t.w; l.height = t.h;
  l.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;image-rendering:pixelated;width:${t.w / 2 * cam.z}px;height:${t.h / 2 * cam.z}px;transform:translate(${(o.x - cam.x) * cam.z}px,${(o.y - cam.y) * cam.z}px)`;
  caja.id = 'muestra'; caja.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:hidden;background:#1d1026'; caja.append(l, encima); document.getElementById('muestra')?.remove(); document.body.append(caja);
  e.ctx.setTransform(2, 0, 0, 2, -o.x * 2, -o.y * 2); e.ctx.imageSmoothingEnabled = false; renderWorld(e, { x: o.x, y: o.y, w: t.w / 2, h: t.h / 2 });
  createRoot(encima).render(<Hud e={e} cam={cam} reloj={reloj} movil={movil} medida={{ w, h }} toca={() => {}} />);
  let n = 0; const va = () => { reloj.forEach(f => f()); if (n++ < 20) requestAnimationFrame(va); }; requestAnimationFrame(va);
}

async function pantalla(inf: Informe) {
  await document.fonts.ready;
  for (const [w, h, movil] of medidas()) {
    const caja = document.createElement('div'); caja.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:9999;overflow:hidden`; document.body.append(caja);
    const { u } = acomodo({ w, h }), raiz = createRoot(caja), minimo = movil ? 14 : 16;
    for (const esc of ESCENAS) {
      const donde = `pantalla, ${esc.nombre} a ${w}×${h}`, anota = (que: string, mal: string[]) => { if (mal.length) inf.failures.push(`${donde}, ${que}: ${[...new Set(mal)].slice(0, 6).join('; ')}`); else inf.passed++; };
      try {
        const e = motor(), cam = crearCamara(), reloj: Reloj = new Set(); prepara(e, cam, esc, w, h, movil);
        flushSync(() => raiz.render(null)); flushSync(() => raiz.render(<Hud e={e} cam={cam} reloj={reloj} movil={movil} medida={{ w, h }} toca={() => {}} />));
        for (let i = 0; i < 3; i++) { flushSync(() => reloj.forEach(f => f())); await new Promise(r => requestAnimationFrame(r)); }
        for (const an of caja.getAnimations({ subtree: true })) if (an.effect?.getComputedTiming().iterations !== Infinity) an.finish();
        const hud = caja.querySelector<HTMLElement>('.pt')!, piezas = [...hud.querySelectorAll<HTMLElement>('[data-pieza]')].filter(x => x.checkVisibility({ visibilityProperty: true })), de = (x: HTMLElement) => x.dataset.pieza!, mal: string[] = [];
        if (!piezas.some(x => de(x) === 'vida')) throw new Error('no se ve la vida');
        for (const x of [...piezas, ...hud.querySelectorAll<HTMLElement>('p,b,h3,small,li,em,kbd,button')]) { const r = x.getBoundingClientRect(); if (r.width && x.checkVisibility({ visibilityProperty: true }) && (r.left < -1 || r.top < -1 || r.right > w + 1 || r.bottom > h + 1)) mal.push(`se sale: ${x.dataset.pieza ?? x.textContent}`); }
        const R = piezas.map(x => x.getBoundingClientRect());
        for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (Math.min(R[i].right, R[j].right) - Math.max(R[i].left, R[j].left) > 2 && Math.min(R[i].bottom, R[j].bottom) - Math.max(R[i].top, R[j].top) > 2) mal.push(`encimados: ${de(piezas[i])} y ${de(piezas[j])}`);
        // La tarjeta sale junto al objeto sin tapar al pollito.
        const pollo = aPantalla(cam, e.player.x + 7, e.player.y + 8), carta = piezas.find(x => de(x) === 'tarjeta')?.getBoundingClientRect();
        if (carta && pollo.x > carta.left && pollo.x < carta.right && pollo.y > carta.top && pollo.y < carta.bottom) mal.push('la tarjeta tapa al pollito');
        if ((['tienda', 'tienda sin migajas', 'evento', 'cofre', 'cofre cerrado hasta limpiar', 'escalera', 'escalera al techo', 'elección', 'un arma en el piso con las dos manos llenas', 'objeto nuevo', 'la Masa Madre junto a la caldera', 'junto al enganche del furgón', 'jalando el enganche del furgón', 'sin fin entre rondas, con algo que reciclar'].includes(esc.nombre) || /^puerta|^olla|mueble$/.test(esc.nombre)) && !carta) mal.push('falta la tarjeta');
        const vida = piezas.find(x => de(x) === 'vida')!.getBoundingClientRect(), t = DOOR_TILE.N, a = aPantalla(cam, t.x * 32, 0), b = aPantalla(cam, t.x * 32 + 32, 32);
        if (!movil && vida.right > a.x && vida.left < b.x && vida.top < b.y && vida.bottom > a.y) mal.push('los corazones tapan la puerta de arriba');
        anota('acomodo', mal);
        const chicas = [...hud.querySelectorAll<HTMLElement>('*')].filter(x => [...x.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) && x.getClientRects().length && parseFloat(getComputedStyle(x).fontSize) * u < minimo - .1);
        anota('letra', chicas.map(x => `${x.textContent!.trim().slice(0, 24)} (${(parseFloat(getComputedStyle(x).fontSize) * u).toFixed(1)} px)`));
        if (movil) anota('botones', [...hud.querySelectorAll<HTMLElement>('button')].map(x => [x, x.getBoundingClientRect()] as const).filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5)).map(([x, r]) => `${x.getAttribute('aria-label') ?? x.textContent} (${Math.round(r.width)}×${Math.round(r.height)})`));
        if (esc.pelea) anota('en pelea, lo mínimo', [...hud.querySelectorAll<HTMLElement>(/fuga|salida|furgón/.test(esc.nombre) ? '[data-pieza=mapa] button,[data-pieza=mapa][data-tapa]' : '[data-pieza=mapa],[data-pieza=cuentas]')].map(x => `sale ${de(x)}`));
        else if (!movil && !esc.nombre.includes('sin fin')) anota('con la sala limpia', hud.querySelector('[data-pieza=mapa]') && hud.querySelector('[data-pieza=cuentas]') ? [] : ['faltan mapa o migajas']);
        if (movil && carta && hud.querySelector('[data-pieza=mapa]')) anota('mapa y tarjeta', ['salen a la vez']);
        const texto = hud.innerText, grito = texto.match(/\p{Lu}{4,}/u)?.[0], vieja = texto.match(RETIRADAS)?.[0] ?? texto.match(/\b(migas|llave bancaria|minijefe|enrage|HP)\b/)?.[0];
        anota('palabras', [grito, vieja].filter(Boolean).map(x => `dice ${x}`)); if (esc.dice) anota('lo que dice', [...esc.dice.filter(x => !x.test(texto)).map(x => `no dice ${x.source}`), ...(esc.no?.test(texto) ? [`dice ${texto.match(esc.no)![0]}`] : [])]); anota('contraste', pocoContraste(hud));
      } catch (error) { inf.failures.push(`${donde}: ${String(error)}`); }
    }
    raiz.unmount(); caja.remove(); marcas.finge(null);
  }
}

/** En desarrollo React monta el juego dos veces: las dos comparten una sola corrida, porque los toques de una se mezclarían con los de la otra. */
let corrida: Promise<Informe> | null = null;
export const revisarPartida = () => corrida ??= revisar();
