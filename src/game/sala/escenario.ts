// Guarda la sala ya pintada. El suelo y los muros se pintan una vez al entrar; la pared del
// fondo, que tiene vida, ocho veces por segundo en su propia tira.
import { MARGEN } from './paletas';
import { pintaPared } from './pared';
import { pintaFondo, type DatosSala } from './suelo';
import type { Pincel } from './pincel';

/** Pixeles por punto: la misma densidad con la que se dibuja la partida. */
const DENSO = 2, CADA = 8, ALTO_PARED = 32;
/** Cuántas veces se ha pintado cada capa; lo mira la revisión. */
export const repintadas = { fondo: 0, pared: 0 };

let fondo: Pincel | null = null, pared: Pincel | null = null, deQuien: number[][] | null = null, claveFondo = '', clavePared = '';
const capa = (c: Pincel | null, w: number, h: number, alfa: boolean) => {
  c ??= document.createElement('canvas').getContext('2d', { alpha: alfa })!;
  if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; claveFondo = clavePared = ''; }
  return c;
};

/** `f` = cuadro del juego. Con menos movimiento se manda siempre el mismo. */
export function pintaSala(ctx: Pincel, sala: DatosSala, f: number, alarma: boolean) {
  const w = sala.layout[0].length * 32, h = sala.layout.length * 32, clave = `${sala.piso}:${sala.tipo}:${sala.semilla}:${!!sala.cafe}:${sala.ocultas ?? ''}`;
  fondo = capa(fondo, (w + MARGEN * 2) * DENSO, (h + MARGEN * 2) * DENSO, false); pared = capa(pared, w * DENSO, ALTO_PARED * DENSO, true);
  if (deQuien !== sala.layout || claveFondo !== clave) {
    fondo.setTransform(DENSO, 0, 0, DENSO, MARGEN * DENSO, MARGEN * DENSO); pintaFondo(fondo, sala);
    deQuien = sala.layout; claveFondo = clave; clavePared = ''; repintadas.fondo++;
  }
  const cuadro = Math.floor(f / CADA) * CADA, tira = `${cuadro}:${alarma}`;
  if (clavePared !== tira) {
    pared.setTransform(DENSO, 0, 0, DENSO, 0, 0); pared.clearRect(0, 0, w, ALTO_PARED); pintaPared(pared, sala, cuadro, alarma); clavePared = tira; repintadas.pared++;
  }
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(fondo.canvas, -MARGEN, -MARGEN, w + MARGEN * 2, h + MARGEN * 2); ctx.drawImage(pared.canvas, 0, 0, w, ALTO_PARED); ctx.restore();
}
