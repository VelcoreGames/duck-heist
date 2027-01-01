// La cámara de la partida. En PC se ve siempre la sala completa, centrada, y la pared del banco
// sigue hasta el borde de la ventana. En celular sigue al pollito de cerca, y contra un jefe se
// aleja para que quepan los dos. El motor no la conoce: solo sirve para dibujar y para traducir
// lo que se toca en la pantalla a un punto de la sala.
import { CANVAS_WIDTH as W, CANVAS_HEIGHT as H, GameState } from '../game/constants';
import type { Enemy, GameEngine } from '../game/types';
import { medidaDe } from '../jefes/estilos';

export interface Camara {
  /** Esquina de arriba a la izquierda de lo que se ve, y cuánto se ve, en medidas de la sala. */
  x: number; y: number; vw: number; vh: number;
  /** Pixeles de pantalla por cada punto de la sala; `zMin` es el acercamiento más bajo de esta ventana. */
  z: number; zMin: number;
  ancho: number; alto: number; movil: boolean;
  base: number; cx: number; cy: number; sala: string; lista: boolean;
}

const CERCA = 1.5, CON_JEFE = 1.2, PRESENTA_PC = 1.75, PRESENTA_CEL = 2, PRESENTA_DOS = 1.2;
/** En celular la vista pasa un poco de las paredes para que el pollito nunca quede debajo de un botón. */
const LADO = 66, ABAJO = 46, ARRIBA = 14, ARRIBA_JEFE = 46;
/** Parte de arriba de la pantalla que ocupa la barra del jefe en celular. */
const BARRA = .12;
/** Lo alto que es un jefe y dónde apoya los pies. */
const alto = (q: Enemy) => medidaDe(q.bossType, q.bossPhase).alto, pies = (q: Enemy) => q.y + q.size * .8;
const entre = (v: number, a: number, b: number) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));

export const crearCamara = (): Camara => ({ x: 0, y: 0, vw: W, vh: H, z: 1, zMin: 1, ancho: 0, alto: 0, movil: false, base: 1, cx: W / 2, cy: H / 2, sala: '', lista: false });

/** Al cambiar el tamaño de la ventana. La cámara brinca a su lugar en el siguiente cuadro. */
export function medir(c: Camara, ancho: number, alto: number, movil: boolean) {
  c.ancho = Math.max(1, ancho); c.alto = Math.max(1, alto); c.movil = movil;
  c.base = Math.min(c.ancho / W, c.alto / H); c.zMin = c.base * (movil ? CON_JEFE : 1); c.lista = false;
  fija(c, W / 2, H / 2, c.zMin);
}
function fija(c: Camara, cx: number, cy: number, z: number) {
  c.cx = cx; c.cy = cy; c.z = z; c.vw = c.ancho / z; c.vh = c.alto / z; c.x = cx - c.vw / 2; c.y = cy - c.vh / 2;
}

/** Una vez por cuadro dibujado, después de mover el juego. `pasos` = cuántos cuadros avanzó el juego. */
export function encuadra(c: Camara, e: GameEngine, quieto: boolean, pasos = 1) {
  const p = e.player, presenta = e.state === GameState.BOSS_INTRO, jefes = (e.contents.get(e.currentKey)?.enemies ?? []).filter(q => q.isBoss), j = jefes[0];
  const z = c.base * (presenta && j ? jefes[1] ? PRESENTA_DOS * (c.movil ? .9 : 1) : Math.min(c.movil ? PRESENTA_CEL : PRESENTA_PC, H / (alto(j) * (alto(j) > 160 ? 1.5 : 1.38))) : !c.movil ? 1 : j ? CON_JEFE : CERCA), vw = c.ancho / z, vh = c.alto / z;
  let cx = W / 2, cy = H / 2;
  if (presenta && jefes[1]) {
    // Dos a la vez: se ven los dos, en la mitad de arriba, y el letrero va abajo.
    cx = jefes.reduce((s, q) => s + q.x + q.size / 2, 0) / jefes.length; cy = pies(j) - alto(j) * .45 + vh * .16;
  } else if (presenta && j) {
    cx = jefes.reduce((s, q) => s + q.x + q.size / 2, 0) / jefes.length + vw * (c.movil ? .245 : .235); cy = pies(j) - alto(j) * (alto(j) > 160 ? .54 : .5);
  } else if (c.movil) {
    const px = p.x + 7, py = p.y + 8;
    cx = px; cy = py + 4;
    if (j) {
      // Los dos en el cuadro; si no caben, manda el pollito.
      const jx = j.x + j.size / 2, jy = j.y + j.size / 2; cx = px * .55 + jx * .45; cy = Math.min(py * .5 + jy * .5, pies(j) - alto(j) + vh / 2 - BARRA * vh); // la barra del jefe no lo tapa
      cx = entre(cx, px - vw * .36, px + vw * .36); cy = entre(cy, py - vh * .4, py + vh * .36);
    } else if (!quieto) { const v = Math.hypot(p.vx, p.vy); if (v > .3) { cx += p.vx / v * 16; cy += p.vy / v * 9; } }
    cx = entre(cx, vw / 2 - LADO, W + LADO - vw / 2); cy = entre(cy, vh / 2 - (j ? ARRIBA_JEFE : ARRIBA), H + ABAJO - vh / 2);
  }
  const sala = `${e.map.floorIndex}:${e.currentKey}`, brinca = quieto || !c.lista || c.sala !== sala && !presenta;
  c.lista = true; c.sala = sala;
  const k = brinca ? 1 : 1 - .87 ** pasos, cerca = Math.abs(cx - c.cx) < .2 && Math.abs(cy - c.cy) < .2 && Math.abs(z / c.z - 1) < .002;
  if (brinca || cerca) fija(c, cx, cy, z); else fija(c, c.cx + (cx - c.cx) * k, c.cy + (cy - c.cy) * k, c.z * (z / c.z) ** k);
}

export const aMundo = (c: Camara, px: number, py: number) => ({ x: c.x + px / c.z, y: c.y + py / c.z });
export const aPantalla = (c: Camara, x: number, y: number) => ({ x: (x - c.x) * c.z, y: (y - c.y) * c.z });
/** ¿Ese punto se ve? Con `r` positivo cuenta también lo que apenas asoma. */
export const seVe = (c: Camara, x: number, y: number, r = 0) => x > c.x - r && x < c.x + c.vw + r && y > c.y - r && y < c.y + c.vh + r;

/** El lienzo se dibuja siempre a 2 pixeles por punto y mide lo que cabe con el acercamiento más bajo: nunca cambia de tamaño a media pelea. */
export const tamanoLienzo = (c: Camara) => ({ w: Math.ceil(c.ancho / c.zMin) * 2 + 4, h: Math.ceil(c.alto / c.zMin) * 2 + 4 });
/** Esquina de la sala que cae en el primer pixel del lienzo: medida exacta en pixeles para que no se abran rayitas entre baldosas. */
export const origen = (c: Camara) => ({ x: Math.floor(c.x * 2) / 2, y: Math.floor(c.y * 2) / 2 });
