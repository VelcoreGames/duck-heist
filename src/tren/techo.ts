// El techo: la otra manera de pasar al vagón que sigue. Menos guardias y casi nada de botín, con viento en contra y puentes bajos.
// Se sube por la escalera del tercero y del sexto vagón; quien cruza primero decide y lo que escogió se queda.
import { CANVAS_WIDTH, OBSTACLE_BASE as BASE, OBSTACLES_PER_FLOOR as POR, TILE_SIZE as T } from '../game/constants';
import { generateRoomLayout, key, type GameMap, type MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import type { Enemy, GameEngine, RoomContent } from '../game/types';
import { VOLTEOS } from '../salas/planos';
import { tieneEscalera } from './mapa';
import { TECHOS } from './planos';
import { NIVEL_TECHO } from './tren';

/** Dónde se usa la escalera, pegada a la pared del fondo, y desde qué tan lejos. */
export const ESCALERA = { x: CANVAS_WIDTH / 2, y: T + 8 }, ALCANCE_ESCALERA = 34;
/** De cada moneda que soltaría un guardia, qué parte queda arriba: con la mitad de guardias da un tercio del vagón. */
export const BOTIN_ARRIBA = 2 / 3;
/** De un puente a otro, cuánto dura su sombra, qué tan ancha es la viga y cuánto avanza en cada cuadro. */
export const CADA_PUENTE = 540, SOMBRA = 90, VIGA = 26, RAPIDO = 15;
const PASA = Math.ceil((CANVAS_WIDTH + 90) / RAPIDO), VIENTO = 1.1 / 5, SALIDA = T * 1.55, EN_BALAS = .25, CHIMENEA = BASE + NIVEL_TECHO * POR + 5;

/** ¿A este vagón se puede llegar por arriba? Es el que sigue de uno con escalera. */
export const trasEscalera = (r: MapRoom) => tieneEscalera({ ...r, gx: r.gx - 1 });
/** El vagón al que lleva la escalera de este, o nulo si no tiene, si todavía hay guardias o si ya pasaron por dentro. */
export function alTecho(e: GameEngine, r: MapRoom): string | null {
  if (!r.cleared || !tieneEscalera(r)) return null; const k = key(r.gx + 1, r.gy), o = e.map.rooms.get(k); return o && (o.techo || !o.visited) ? k : null;
}
/** Deja ese vagón en su versión de arriba. Sale del código del atraco: el mismo código da el mismo techo. */
export function ponTecho(m: GameMap, k: string, semilla: string) {
  const r = m.rooms.get(k); if (!r || r.techo || r.visited) return; const azar = seededRandom(`${semilla}:techo:${m.floorIndex}:${k}`), ids = Object.keys(TECHOS);
  r.techo = true; r.template = ids[Math.floor(azar() * ids.length)] + VOLTEOS[Math.floor(azar() * VOLTEOS.length)]; r.layout = generateRoomLayout(r, azar, r.template);
}

/** Lo que el motor le presta. */
export interface ManosTecho { libre: (x: number, y: number, w: number, h: number) => boolean; golpea: () => void; marea: (q: Enemy) => void; suena: (que: 'campana' | 'viga' | 'viento') => void }
/** Un cuadro allá arriba. `ajenos`: a los guardias los mueve otro aparato. */
export function pasoTecho(e: GameEngine, r: MapRoom, c: RoomContent, m: ManosTecho, ajenos = false) {
  if (!r.techo) return; const p = e.player, d = p.speed * VIENTO;
  // El viento nunca empuja hasta la salida: ahí se decide caminando.
  if (p.hp > 0 && p.x + 7 - d > SALIDA + 2 && m.libre(p.x - d, p.y, 14, 16)) p.x -= d;
  if (!ajenos) for (const q of c.enemies) if (q.hp > 0 && !q.isBoss && q.spawnAnim <= 0 && !quieto(q) && q.x - d > T + 2 && m.libre(q.x - d, q.y, q.size, q.size)) q.x -= d;
  if (e.frame % 170 === 0) m.suena('viento'); puente(e, r, c, m, ajenos);
}
const quieto = (q: Enemy) => q.behavior === 'turret' || q.behavior === 'camera' || q.behavior === 'mobileCam';

function puente(e: GameEngine, r: MapRoom, c: RoomContent, m: ManosTecho, ajenos: boolean) {
  const v = c.viga ??= { falta: 240 + Math.floor(seededRandom(`${e.run.seed}:puente:${e.map.floorIndex}:${e.currentKey}`)() * 120), avisa: 0, pasa: 0 };
  // En la salida las puertas no se cierran, así que ahí el puente pasa mientras quede alguien.
  if (r.cleared && r.piso === undefined || !c.enemies.some(q => q.hp > 0)) { v.avisa = v.pasa = 0; return; }
  if (!ajenos && --v.falta <= 0) { v.falta = CADA_PUENTE; v.avisa = SOMBRA; v.pasa = 0; m.suena('campana'); return; }
  if (v.avisa > 0) { if (--v.avisa) return; v.pasa = PASA; v.dados = []; m.suena('viga'); return; }
  if (v.pasa <= 0) return; v.pasa--; const X = v.x = dondeVa(v.pasa), dados = v.dados ??= [], toca = (x: number, w: number) => x < X + VIGA && x + w > X;
  const p = e.player; if (p.hp > 0 && !dados.includes(-1) && toca(p.x, 14)) { dados.push(-1); if (!cubierto(r.layout, p.x + 7, p.y + 10)) m.golpea(); }
  if (!ajenos) for (const q of [...c.enemies]) if (q.hp > 0 && !dados.includes(q.id) && toca(q.x, q.size)) { dados.push(q.id); if (!cubierto(r.layout, q.x + q.size / 2, q.y + q.size / 2 + 2)) m.marea(q); }
}
const dondeVa = (pasa: number) => CANVAS_WIDTH + 30 - (PASA - pasa) * RAPIDO;

/** El hueco a salvo detrás de cada chimenea: del lado de la cola, porque el puente viene de la máquina. */
export function resguardos(l: number[][]) { return l.flatMap((f, y) => f.flatMap((t, x) => t === CHIMENEA ? [{ x: x * T - 40, y: y * T - 6, w: 46, h: 44 }] : [])); }
export const cubierto = (l: number[][], x: number, y: number) => resguardos(l).some(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);
/** Contra el viento las balas van más lento y a favor más rápido, sin torcerse: tuyas y de ellos. */
export const enElAire = (vx: number, vy: number) => 1 - EN_BALAS * vx / (Math.hypot(vx, vy) || 1);
/** El aviso de arriba de la pantalla: dura lo que la sombra. */
export const avisaPuente = (c?: RoomContent) => (c?.viga?.avisa ?? 0) > 0;
