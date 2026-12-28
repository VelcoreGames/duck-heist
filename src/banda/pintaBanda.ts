// Lo que se ve de las habilidades de la banda dentro de la sala. Las reglas están en habilidades.ts.
import type { Enemy } from '../game/types';

const TINTA = '#1d1026', ORO = '#ffc23a', CLARO = '#fff3b0';
const RAYO = ['..xxxx', '.xooox', '.xoox.', 'xoooxx', 'xxooox', '.xoox.', '.xox..', '.xx...'];
/** El rayo que flota sobre una máquina sin corriente. */
export function pintaSinCorriente(ctx: CanvasRenderingContext2D, q: Enemy, f: number, quieto: boolean) {
  const x = Math.round(q.x + q.size / 2 - 6), y = Math.round(q.y - 22 + (quieto ? 0 : Math.sin(f * .09 + q.id) * 1.5));
  RAYO.forEach((fila, j) => [...fila].forEach((c, i) => { if (c === '.') return; ctx.fillStyle = c === 'x' ? TINTA : j < 3 ? CLARO : ORO; ctx.fillRect(x + i * 2, y + j * 2, 2, 2); }));
}
