// La corona de papel de quien trae el muñequito, y el muñequito. Va aparte del resto de la Rosca porque la pinta el pollito mismo.
import { INK, lienzo, r, type Pincel } from '../tren/pinta/pluma';

/** Orilla oscura alrededor de lo ya pintado. */
export function orilla(c: Pincel) {
  const { width: w, height: h } = c.canvas, im = c.getImageData(0, 0, w, h), d = im.data, lleno = new Uint8Array(w * h), t = [1, 3, 5].map(i => parseInt(INK.slice(i, i + 2), 16));
  for (let i = 0; i < w * h; i++) lleno[i] = d[i * 4 + 3] ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (lleno[i] || !(x && lleno[i - 1] || x < w - 1 && lleno[i + 1] || y && lleno[i - w] || y < h - 1 && lleno[i + w])) continue; d.set([...t, 255], i * 4); }
  c.putImageData(im, 0, 0); return c;
}
/** Dibujo chico escrito por renglones: cada letra es un color. */
export const filas = (c: Pincel, x: number, y: number, l: string[], col: Record<string, string>) => { l.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (col[f[i]]) r(c, x + i, y + j, 1, 1, col[f[i]]); }); return c; };
const dibujo = (w: number, h: number, x: number, y: number, l: string[], col: Record<string, string>) => { let q: HTMLCanvasElement | null = null; return () => { if (!q) { const c = lienzo(w, h); filas(c, x, y, l, col); q = orilla(c).canvas as HTMLCanvasElement; } return q; }; };

export const corona = dibujo(17, 11, 1, 1, ['.g.....G.....g.', '.gg...gGg...gg.', '.GGg.gGGGg.gGg.', '.GGGgGGGGGgGGd.', '.GrGGGbGGGrGGd.', '.GGGGGGGGGGGdd.', '..ddddddddddd..'], { g: '#fff0a3', G: '#ffc23a', d: '#d98a24', r: '#e8455a', b: '#2f7fd0' });
export const muneco = dibujo(17, 21, 2, 2, ['....hhhhh....', '...hhhhhhq...', '..hpphpppqq..', '..pppppppqq..', '..pkpppkpqq..', '..cpppppcqq..', '...pprrppq...', 'pp..ppppq..pq', '.pppppppppqq.', '..pppppppqq..', '...pppppqq...', '...wwwwwwv...', '...wwwwwvv...', '...ppq.ppq...', '...ppq.ppq...', '..pppq.pppq..'], { p: '#ffd6bf', q: '#e5a88c', c: '#ff9184', k: '#3a2030', r: '#c9485a', h: '#c98a52', w: '#ffffff', v: '#c9d0e6' });
