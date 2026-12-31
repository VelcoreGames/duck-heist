// Lo que se ve al viajar: la oscuridad del túnel con luz alrededor de cada quien, y las flechas del piso en la curva.
import { CANVAS_HEIGHT, OBSTACLE_BASE, ROOM_HEIGHT as H, ROOM_WIDTH as W, TILE_SIZE as T } from '../../game/constants';
import type { Enemy, GameEngine, RoomContent, Suceso } from '../../game/types';
import { rayos } from '../../atraco/guardias';
import { DURA, LEJOS, oscuridad } from '../sucesos';

type Pincel = CanvasRenderingContext2D;
let velo: Pincel | null = null, foco: HTMLCanvasElement | null = null;
const lienzo = (w: number, h: number) => { const l = document.createElement('canvas'); l.width = w; l.height = h; return l.getContext('2d')!; };
/** Una mancha de luz: llena al centro y suave en la orilla. Se pinta una vez y se estira. */
function mancha() {
  if (foco) return foco; const c = lienzo(128, 128), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#000'); g.addColorStop(.5, 'rgba(0,0,0,.97)'); g.addColorStop(.8, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return foco = c.canvas;
}
/** Hasta dónde alumbra cada pollito: lo mismo que alcanzan a verlo los guardias. */
const ALUMBRA = LEJOS + 26;
/** El túnel. Tapa todo lo que se ve menos a los pollitos, las balas y los avisos de ataque, que además brillan. */
export function pintaTunel(c: Pincel, e: GameEngine, sala: RoomContent, x: number, y: number, w: number, h: number, rumbo: (q: Enemy) => { ang: number; largo: number }) {
  const negro = oscuridad(sala); if (negro <= 0) return;
  const aw = Math.ceil(w / 2) + 2, ah = Math.ceil(h / 2) + 2; if (!velo) velo = lienzo(aw, ah); if (velo.canvas.width !== aw || velo.canvas.height !== ah) { velo.canvas.width = aw; velo.canvas.height = ah; }
  const o = velo, luz = mancha(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, aw, ah); o.fillStyle = '#0c0718'; o.globalAlpha = .95 * negro; o.fillRect(0, 0, aw, ah);
  o.setTransform(.5, 0, 0, .5, -x / 2, -y / 2); o.globalCompositeOperation = 'destination-out';
  const abre = (a: number, b: number, r: number, k = 1) => { o.globalAlpha = k; o.drawImage(luz, a - r, b - r, r * 2, r * 2); }, raya = (a: number, b: number, a2: number, b2: number, g: number) => { o.globalAlpha = .9; o.lineWidth = g; o.lineCap = 'round'; o.beginPath(); o.moveTo(a, b); o.lineTo(a2, b2); o.stroke(); };
  for (const p of e.juntos?.todos ?? [e.player]) abre(p.x + 7, p.y + 8, ALUMBRA);
  for (const b of e.projectiles) abre(b.x, b.y, b.friendly ? 13 : 17); for (const g of e.grenades) abre(g.x, g.y - g.z, 20);
  for (const a of sala.airStrikes ?? []) abre(a.x, a.y, a.radius * 1.5); for (const r of rayos(sala)) raya(r.x1, r.y1, r.x2, r.y2, 26);
  for (const q of sala.enemies) if (q.telegraph > .05 || q.chargeTimer > 0) { const cx = q.x + q.size / 2, cy = q.y + q.size / 2, v = rumbo(q); abre(cx, cy, q.size * 1.5); if (v.largo) raya(cx, cy, cx + Math.cos(v.ang) * v.largo, cy + Math.sin(v.ang) * v.largo, 12); }
  c.save(); c.imageSmoothingEnabled = true; c.drawImage(o.canvas, x, y, aw * 2, ah * 2);
  c.globalCompositeOperation = 'lighter'; for (const b of e.projectiles) { c.globalAlpha = .3 * negro; c.fillStyle = b.friendly ? '#ffdf90' : '#ff5a3c'; c.beginPath(); c.arc(b.x, b.y, b.friendly ? 7 : 9, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

/** La curva: flechas en el piso hacia el lado al que te va a cargar. Parpadean en el aviso y corren cuando empuja. */
export function pintaFlechas(c: Pincel, s: Suceso | undefined, plano: number[][], f: number, quieto: boolean) {
  if (s?.que !== 'curva') return; const avisa = s.avisa > 0, corre = quieto ? 0 : avisa ? 0 : (DURA.curva - s.dura) * .9 % 16;
  c.save(); c.globalAlpha = avisa ? quieto || Math.floor(f / 8) % 2 ? .85 : .4 : Math.min(.75, s.dura / 20);
  for (let x = 2; x < W - 1; x += 3) for (let k = 0; k < 2; k++) {
    const ty = k ? H - 4 : 3; if ([-1, 0, 1].some(d => plano[ty + d][x] >= OBSTACLE_BASE)) continue; const cx = x * T + 16, cy = ty * T + 16;
    for (let n = -1; n < 2; n++) { const y = Math.round(cy + s.lado * (n * 16 + corre - 8)); if (y < T + 20 || y > CANVAS_HEIGHT - T - 6) continue; for (const [col, d] of [['#3a1d1a', 2], ['#ffd23f', 0]] as const) { c.fillStyle = col; for (let i = 0; i < 6; i++) { const yy = y - s.lado * i * 1.5 + d; c.fillRect(cx - i * 2 - 2, yy, 4, 4); c.fillRect(cx + i * 2 - 2, yy, 4, 4); } } }
  }
  c.restore();
}

/** El dibujo del aviso, de 20 por 16: la boca del túnel, la vía que dobla o la maleta que se va. */
export function pintaSuceso(c: Pincel, que: NonNullable<Suceso['que']> | 'puente', lado: number) {
  const r = (f: string, x: number, y: number, w: number, h: number) => { c.fillStyle = f; c.fillRect(x, y, w, h); }, K = '#3a1d1a';
  if (que === 'tunel') {
    r('#8a7768', 2, 4, 16, 12); r('#8a7768', 4, 2, 12, 2); r('#8a7768', 6, 1, 8, 1); r('#b9a48f', 4, 2, 12, 1); r('#b9a48f', 2, 4, 2, 1); r(K, 5, 6, 10, 10); r(K, 6, 5, 8, 1); r(K, 7, 4, 6, 1);
    r('#6b5a4e', 2, 8, 3, 1); r('#6b5a4e', 15, 8, 3, 1); r('#6b5a4e', 2, 12, 3, 1); r('#6b5a4e', 15, 12, 3, 1); r('#ffd23f', 9, 10, 2, 2); r('#fff3b0', 9, 10, 1, 1); r('#c9b8a8', 7, 14, 1, 2); r('#c9b8a8', 12, 14, 1, 2); return;
  }
  if (que === 'puente') { // la viga pasa y el pollito se agacha
    r(K, 0, 0, 20, 6); r('#6b3f3a', 0, 1, 20, 4); r('#a0645a', 0, 1, 20, 1); for (let x = 2; x < 19; x += 5) r('#ffd23f', x, 3, 1, 1); r(K, 3, 5, 3, 11); r('#6b3f3a', 4, 5, 1, 11);
    r(K, 9, 10, 8, 6); r('#fff3c4', 10, 11, 6, 4); r('#ff9a3d', 16, 12, 3, 2); r(K, 13, 12, 1, 1); r('#e2483d', 11, 7, 1, 2); r('#e2483d', 13, 7, 1, 2); r('#e2483d', 15, 7, 1, 2); return;
  }
  if (que === 'curva') { // la vía dobla y la flecha dice a qué lado te carga
    const y = (n: number) => lado > 0 ? n : 15 - n; for (let i = 0; i < 10; i++) { const s = Math.round(i * i / 9); r('#a9805a', i, y(3 + s) - 1, 1, 4); r(K, i, y(2 + s), 1, 1); r(K, i, y(5 + s), 1, 1); }
    r(K, 13, lado > 0 ? 2 : 5, 4, 9); r('#e2483d', 14, lado > 0 ? 2 : 5, 2, 8); for (let i = 0; i < 5; i++) { r(K, 14 - i, y(14 - i), 2 + i * 2, 1); if (i) r('#e2483d', 15 - i, y(14 - i), i * 2, 1); } return;
  }
  r(K, 8, 4, 11, 11); r('#c9743d', 9, 5, 9, 9); r('#e8995c', 9, 5, 9, 1); r('#8f4c26', 9, 13, 9, 1); r('#ffd23f', 11, 5, 1, 9); r('#ffd23f', 15, 5, 1, 9); r(K, 11, 2, 5, 1); r(K, 11, 2, 1, 2); r(K, 15, 2, 1, 2);
  r(K, 1, 6, 6, 1); r(K, 3, 9, 4, 1); r(K, 0, 12, 7, 1);
}
