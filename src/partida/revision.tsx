// Revisión de la partida: cámara, pantalla de juego, pisos y presentaciones en seis tamaños de ventana.
// Solo se carga con ?auditoria=1&partida=1; no viaja con el juego normal.
import { CANVAS_WIDTH as W, CANVAS_HEIGHT as H, GameState } from '../game/constants';
import { createEngine, startGame, getContentOf, type GameEngine } from '../game/engine';
import { TouchInput, touchState } from '../game/touchInput';
import { flechas } from './encima';
import { aMundo, aPantalla, crearCamara, encuadra, medir, seVe, type Camara } from './camara';

export interface Informe { passed: number; failures: string[] }
export const MEDIDAS: [number, number, boolean][] = [[667, 375, true], [844, 390, true], [1024, 768, false], [1280, 720, false], [1920, 1080, false], [2560, 1080, false]];

function motor(): GameEngine {
  const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!, null);
  e.testing = true; e.seedInput = 'GALERIA1'; startGame(e); e.floorIntroTimer = 0; e.state = GameState.PLAYING; getContentOf(e).enemies.length = 0; return e;
}
const enemigo = (_e: GameEngine, x: number, y: number, jefe = false) => ({ id: Math.round(x * 1000 + y), type: jefe ? 'boss' : 'security_pigeon', x, y, size: 20, hp: 10, maxHp: 10, spawnAnim: 0, isBoss: jefe, bossType: jefe ? 'toaster_9000' : '', telegraph: 0 }) as unknown as ReturnType<typeof getContentOf>['enemies'][number];
/** Deja que la cámara termine de acomodarse. */
const asienta = (c: Camara, e: GameEngine) => { for (let i = 0; i < 240; i++) encuadra(c, e, false); };

export async function revisarPartida(): Promise<Informe> {
  const inf: Informe = { passed: 0, failures: [] };
  const prueba = (nombre: string, f: () => string | string[] | null | undefined | false) => {
    let mal: string[]; try { const r = f(); mal = !r ? [] : Array.isArray(r) ? r : [r]; } catch (x) { mal = [String((x as Error).message)]; }
    if (mal.length) inf.failures.push(`${nombre}: ${[...new Set(mal)].slice(0, 6).join('; ')}`); else inf.passed++;
  };
  camara(prueba);
  return inf;
}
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
