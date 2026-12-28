// Revisión de las salas: que los guardias rodeen los muebles, y que las distribuciones de cada piso se puedan jugar y no se repitan.
import { CANVAS_WIDTH, GameState, OBSTACLE_BASE, ROOM_WIDTH, TILE_SIZE } from '../game/constants';
import { ENEMIES } from '../game/data';
import { currentRoomOf, updateEngine, type GameEngine } from '../game/engine';
import { TouchInput, touchState } from '../game/touchInput';
import type { Enemy } from '../game/types';
import { motorDe, type Prueba } from '../atraco/pruebas';
import { pon } from '../atraco/revisaGuardias';

const CX = Math.floor(ROOM_WIDTH / 2), T = TILE_SIZE;
/** Pone el cajero del piso 1 en cada casilla de la lista. */
const muebles = (e: GameEngine, l: [number, number][]) => { const s = currentRoomOf(e); for (const [x, y] of l) s.layout[y][x] = OBSTACLE_BASE; };
/** Los que caminan hacia el pollito. Los que se quedan lejos o vuelan no cuentan. */
const CAMINAN = ['policia_pato', 'policia_rapido', 'policia_porra', 'guard_goose', 'policia_antidisturbios', 'evil_croissant', 'guardia_real', 'ganso_k9'];
/** Una U abierta hacia la izquierda, con el guardia adentro y el pollito del otro lado, a la derecha. */
const U: [number, number][] = [[CX - 1, 3], [CX, 3], [CX + 1, 3], [CX + 2, 3], [CX + 2, 4], [CX + 2, 5], [CX + 2, 6], [CX + 2, 7], [CX + 1, 7], [CX, 7], [CX - 1, 7]];
/** Un mostrador largo a media sala: el guardia arriba y el pollito abajo, uno frente al otro. */
const MOSTRADOR: [number, number][] = [-3, -2, -1, 0, 1, 2, 3].map(d => [CX + d, 5]);
function llega(id: string, cerca: number, segundos: number, l = U) {
  const e = motorDe(), p = e.player, larga = l === MOSTRADOR, q = pon(e, id, (CX + .5) * T, (larga ? 3 : 5.5) * T, { fireRate: 9e9, fireCooldown: 9e9 }) as Enemy; let mejor = Infinity;
  for (let i = 0; i < segundos * 60; i++) {
    muebles(e, l); p.x = larga ? (CX + .5) * T - 7 : (CX + 5) * T; p.y = larga ? 8 * T : 5 * T + 8; p.vx = p.vy = 0; p.hp = p.maxHp; p.iFrames = 99; q.fireCooldown = 9e9; updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING;
    mejor = Math.min(mejor, Math.hypot(q.x + q.size / 2 - p.x - 7, q.y + q.size / 2 - p.y - 8)); if (mejor <= cerca) return { mejor, s: i / 60 };
  }
  return { mejor, s: Infinity };
}

export function revisaSalas(prueba: Prueba) {
  prueba('salas, un guardia rodea los muebles para llegar hasta ti', () => CAMINAN.filter(id => ENEMIES[id]).flatMap(id => [U, MOSTRADOR].map(l => { const r = llega(id, 90, 20, l); return r.s === Infinity ? `${id} se queda a ${Math.round(r.mejor)} ${l === U ? 'en la U' : 'tras el mostrador'}` : ''; })).filter(Boolean));
  prueba('salas, sin nada en medio camina derecho', () => {
    const e = motorDe(), p = e.player, q = pon(e, 'policia_pato', (CX - 4) * T, 5.5 * T, { fireRate: 9e9, fireCooldown: 9e9 }), y0 = q.y;
    for (let i = 0; i < 90; i++) { p.x = (CX + 5) * T; p.y = q.y + q.size / 2 - 8; p.iFrames = 99; updateEngine(e); }
    return Math.abs(q.y - y0) > 6 && `se desvió ${(q.y - y0).toFixed(1)}`;
  });
  prueba('salas, en celular apunta a quien no tiene un mueble en medio', () => {
    const e = motorDe(), p = e.player; p.x = CX * T; p.y = 5 * T + 8; muebles(e, [[CX + 2, 5]]);
    const tapado = pon(e, 'policia_pato', (CX + 3.5) * T, 5.5 * T), libre = pon(e, 'policia_pato', (CX - 4) * T, 5.5 * T); void tapado;
    const toca = new TouchInput(); touchState.fire.down = true; touchState.fire.x = touchState.fire.y = 0; e.state = GameState.PLAYING; toca.poll(e, () => {}, () => true); touchState.fire.down = false; const a = e.touchAim; toca.reset(e);
    return !a?.locked ? 'no apuntó' : Math.abs(a.x - libre.x - libre.size / 2) > 4 && `apuntó a ${Math.round(a.x)} de ${CANVAS_WIDTH}, al que está detrás del mueble`;
  });
}
