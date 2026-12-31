// Guarda la sala ya pintada. El suelo y los muros se pintan una vez al entrar; la pared del
// fondo, que tiene vida, ocho veces por segundo en su propia tira.
import { MARGEN } from './paletas';
import { pintaPared, ventanasDe } from './pared';
import { pintaAfuera } from '../../tren/pinta/vagon';
import { pintaFondo, type DatosSala } from './suelo';
import type { Pincel } from './pincel';

/** Pixeles por punto: la misma densidad con la que se dibuja la partida. */
const DENSO = 2, CADA = 8, ALTO_PARED = 32;
/** Cuántas veces se ha pintado cada capa; lo mira la revisión. */
export const repintadas = { fondo: 0, pared: 0 };

let ventanas: number[] = [], fondo: Pincel | null = null, oscuro: Pincel | null = null, claveOscuro = '', pared: Pincel | null = null, deQuien: number[][] | null = null, claveFondo = '', clavePared = '';
const capa = (c: Pincel | null, w: number, h: number, alfa: boolean) => {
  c ??= document.createElement('canvas').getContext('2d', { alpha: alfa })!;
  if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; claveFondo = clavePared = ''; }
  return c;
};

/** Luz de pelea: un velo azul noche sobre el piso, sin tocar la pared. */
const velo = (c: Pincel, w: number, h: number, k: number) => { c.globalAlpha = .13 * k; c.fillStyle = '#1d1a5a'; c.fillRect(32, 32, w - 64, h - 64); c.globalAlpha = 1; };

/** `f` = cuadro del juego (con menos movimiento se manda siempre el mismo); `pelea` = qué tanto bajó la luz, de 0 a 1. */
export function pintaSala(ctx: Pincel, sala: DatosSala, f: number, alarma: boolean, pelea = 0, tunel = 0) {
  const w = sala.layout[0].length * 32, h = sala.layout.length * 32, clave = `${sala.piso}:${sala.tipo}:${sala.semilla}:${!!sala.cafe}:${sala.ocultas ?? ''}:${sala.techo ? 't' : ''}${sala.escalera ? 'e' : ''}:${sala.busca ? sala.busca.aspecto + sala.busca.nivel : ''}`;
  fondo = capa(fondo, (w + MARGEN * 2) * DENSO, (h + MARGEN * 2) * DENSO, false); pared = capa(pared, w * DENSO, ALTO_PARED * DENSO, true);
  if (deQuien !== sala.layout || claveFondo !== clave) {
    fondo.setTransform(DENSO, 0, 0, DENSO, MARGEN * DENSO, MARGEN * DENSO); pintaFondo(fondo, sala);
    deQuien = sala.layout; claveFondo = clave; clavePared = claveOscuro = ''; repintadas.fondo++; ventanas = ventanasDe(sala);
  }
  // La sala en penumbra se guarda aparte: así la pelea no paga un velo entero en cada cuadro.
  if (pelea === 1 && claveOscuro !== clave) {
    oscuro = capa(oscuro, fondo.canvas.width, fondo.canvas.height, false); oscuro.setTransform(1, 0, 0, 1, 0, 0); oscuro.drawImage(fondo.canvas, 0, 0);
    oscuro.setTransform(DENSO, 0, 0, DENSO, MARGEN * DENSO, MARGEN * DENSO); velo(oscuro, w, h, 1); claveOscuro = clave;
  }
  const cuadro = Math.floor(f / CADA) * CADA, tira = `${cuadro}:${alarma}`;
  if (clavePared !== tira) {
    pared.setTransform(DENSO, 0, 0, DENSO, 0, 0); pared.clearRect(0, 0, w, ALTO_PARED); pintaPared(pared, sala, cuadro, alarma); clavePared = tira; repintadas.pared++;
  }
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage((pelea === 1 ? oscuro! : fondo).canvas, -MARGEN, -MARGEN, w + MARGEN * 2, h + MARGEN * 2); if (sala.piso > 5) pintaAfuera(ctx, sala, ventanas, f, tunel);
  ctx.drawImage(pared.canvas, 0, 0, w, ALTO_PARED); if (pelea > 0 && pelea < 1) velo(ctx, w, h, pelea); ctx.restore();
}
