// Lo que se ve de las habilidades de la banda dentro de la sala. Las reglas están en habilidades.ts.
import type { Enemy, GameEngine } from '../game/types';

const TINTA = '#1d1026', ORO = '#ffc23a', CLARO = '#fff3b0';
const RAYO = ['..xxxx', '.xooox', '.xoox.', 'xoooxx', 'xxooox', '.xoox.', '.xox..', '.xx...'];
/** El rayo que flota sobre una máquina sin corriente. */
export function pintaSinCorriente(ctx: CanvasRenderingContext2D, q: Enemy, f: number, quieto: boolean) {
  const x = Math.round(q.x + q.size / 2 - 6), y = Math.round(q.y - 22 + (quieto ? 0 : Math.sin(f * .09 + q.id) * 1.5));
  RAYO.forEach((fila, j) => [...fila].forEach((c, i) => { if (c === '.') return; ctx.fillStyle = c === 'x' ? TINTA : j < 3 ? CLARO : ORO; ctx.fillRect(x + i * 2, y + j * 2, 2, 2); }));
}

/** El frente de la embestida: el golpe que abre camino y el polvo que levanta. */
export function pintaEmbestida(ctx: CanvasRenderingContext2D, p: GameEngine['player'], f: number) {
  const a = Math.atan2(p.dashDir.y, p.dashDir.x), x = Math.round(p.x + 7), y = Math.round(p.y + 9);
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  for (const [r, c, w] of [[19, TINTA, 5], [19, ORO, 3], [16, CLARO, 1.5]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, -.8, .8); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const lado = (i % 2 ? 1 : -1) * (5 + (i * 7 + f * 3) % 8), k = (f * 4 + i * 9) % 26, s = 4 - Math.floor(k / 9); ctx.globalAlpha = .8 - k / 40; ctx.fillStyle = i % 3 ? '#fff3d8' : '#d9c7a4'; ctx.fillRect(-8 - k, lado, s, s); }
  ctx.restore();
}

/** Tres estrellitas dando vueltas: ese guardia está mareado y todavía no reacciona. */
export function pintaMareo(ctx: CanvasRenderingContext2D, q: Enemy, f: number) {
  const x = q.x + q.size / 2, y = q.y - 7;
  for (let i = 0; i < 3; i++) { const a = f * .1 + i * 2.1, X = Math.round(x + Math.cos(a) * 11), Y = Math.round(y + Math.sin(a) * 4); ctx.fillStyle = TINTA; ctx.fillRect(X - 2, Y - 1, 5, 3); ctx.fillRect(X - 1, Y - 2, 3, 5); ctx.fillStyle = '#ffe08a'; ctx.fillRect(X - 1, Y, 3, 1); ctx.fillRect(X, Y - 1, 1, 3); }
}
