// Lo que se ve de las habilidades de la banda dentro de la sala. Las reglas están en habilidades.ts.
import { coronilla } from '../guardias/medida';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DIR_VECTORS, type Dir } from '../game/constants';
import { drawDuckSkin } from '../game/sprites';
import type { Enemy, GameEngine, RoomContent } from '../game/types';

const TINTA = '#1d1026', ORO = '#ffc23a', CLARO = '#fff3b0';
const RAYO = ['..xxxx', '.xooox', '.xoox.', 'xoooxx', 'xxooox', '.xoox.', '.xox..', '.xx...'];
/** El rayo que flota sobre una máquina sin corriente. */
export function pintaSinCorriente(ctx: CanvasRenderingContext2D, q: Enemy, f: number, quieto: boolean) {
  const x = Math.round(q.x + q.size / 2 - 6), y = Math.round(coronilla(q) - 20 + (quieto ? 0 : Math.sin(f * .09 + q.id) * 1.5));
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
  const x = q.x + q.size / 2, y = coronilla(q) - 2;
  for (let i = 0; i < 3; i++) { const a = f * .1 + i * 2.1, X = Math.round(x + Math.cos(a) * 11), Y = Math.round(y + Math.sin(a) * 4); ctx.fillStyle = TINTA; ctx.fillRect(X - 2, Y - 1, 5, 3); ctx.fillRect(X - 1, Y - 2, 3, 5); ctx.fillStyle = '#ffe08a'; ctx.fillRect(X - 1, Y, 3, 1); ctx.fillRect(X, Y - 1, 1, 3); }
}

const entre = (x: number) => Math.max(0, Math.min(1, x)), BRINCO = 36, FIESTA = 78, PASO = 2.1;
/** Quien salió de la jaula: brinca por encima del pollito, festeja un momento y se va por la puerta. Nulo cuando ya se fue. */
function quienSale(j: NonNullable<RoomContent['jaula']>, puerta: Dir, quieto: boolean) {
  const v = DIR_VECTORS[puerta], n = j.abierta, lejos = v.x ? 96 : 88, y0 = j.y - 3, hasta = (v.x ? CANVAS_WIDTH : CANVAS_HEIGHT) - 60 - lejos;
  if (quieto) return n < 150 ? { x: j.x + v.x * lejos, y: y0 + v.y * lejos, anda: false, dir: 'down' as const, alfa: 1 } : null;
  if (n < BRINCO) { const k = entre((n - 6) / (BRINCO - 6)); return { x: j.x + v.x * lejos * k, y: y0 + v.y * lejos * k - Math.sin(k * Math.PI) * 34, anda: false, dir: 'down' as const, alfa: 1 }; }
  if (n < FIESTA) return { x: j.x + v.x * lejos, y: y0 + v.y * lejos - Math.abs(Math.sin((n - BRINCO) * .22)) * 7, anda: false, dir: 'down' as const, alfa: 1 };
  const va = Math.min(hasta, (n - FIESTA) * PASO), alfa = entre((hasta - va) / 24); if (!alfa) return null;
  return { x: j.x + v.x * (lejos + va), y: y0 + v.y * (lejos + va), anda: true, dir: (v.x > 0 ? 'right' : v.x < 0 ? 'left' : v.y > 0 ? 'down' : 'up') as 'down', alfa };
}
/** La jaula con quien esté adentro. (x, y) es el centro de su base. `quien`: para dibujar a otro, por ejemplo su silueta. */
export function pintaJaula(ctx: CanvasRenderingContext2D, j: NonNullable<RoomContent['jaula']>, f: number, quieto: boolean, lista = false, quien?: () => void) {
  const x = Math.round(j.x), y = Math.round(j.y), sube = j.abierta ? quieto ? 1 : entre(j.abierta / 16) : 0, caja = (c: string, a: number, b: number, w: number, h: number) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  caja('rgba(15,11,28,.35)', -27, -2, 54, 7); caja('#17131f', -22, -50, 44, 46); caja('#221d31', -20, -48, 40, 42); caja('#2b2640', -22, -6, 44, 9); caja('#666089', -22, -6, 44, 2);
  if (!j.abierta && quien) quien();
  else if (!j.abierta) { const da = !quieto && f % 260 > 236; drawDuckSkin(ctx, x - 7, y - 21 - (da ? Math.abs(Math.sin(f * .26)) * 3 : 0), quieto ? 0 : f, j.quien, 'down'); }
  const largo = Math.round(47 - 41 * sube); for (let i = 0; i < 6; i++) caja('#c3c0dc', -21 + i * 8, -52, 2, largo);
  caja('#3d3752', -24, -56, 48, 6); caja('#8d88b3', -24, -56, 48, 2); caja('#1b172b', -24, -56, 2, 59); caja('#1b172b', 22, -56, 2, 59);
  if (!j.abierta) { // El candado va a un lado para no taparle la cara. Late cuando ya se puede abrir.
    const late = lista && !quieto ? Math.round(Math.max(0, Math.sin(f * .12)) * 2) : 0;
    caja(TINTA, 9, -31 - late, 13, 12); caja('#8d88b3', 11, -34 - late, 9, 2); caja('#8d88b3', 11, -34 - late, 2, 5); caja('#8d88b3', 18, -34 - late, 2, 5); caja(ORO, 10, -30 - late, 11, 10); caja('#ffe08a', 10, -30 - late, 11, 2); caja('#3a1d1a', 14, -27 - late, 3, 5);
  }
}
/** Va encima de todo lo del suelo: quien salió no se queda detrás de los muebles. */
export function pintaLiberado(ctx: CanvasRenderingContext2D, j: NonNullable<RoomContent['jaula']>, puerta: Dir, f: number, quieto: boolean) {
  const q = j.abierta ? quienSale(j, puerta, quieto) : null; if (!q) return;
  ctx.save(); ctx.globalAlpha = q.alfa; drawDuckSkin(ctx, q.x - 7, q.y - 18, quieto ? 0 : f, j.quien, q.dir, q.anda); ctx.restore();
}
