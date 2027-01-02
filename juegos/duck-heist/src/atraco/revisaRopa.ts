// Revisión de la ropa: los veintidós aspectos en las ocho direcciones y en cada paso, sin partes sueltas ni cortadas.
import { SKINS } from '../game/data';
import { altoPato, cuadroPato, drawKawaiiDuck, type KawaiiDuckPose, type KawaiiFace } from '../game/kawaiiDuck';
import { drawDuckSkin, kawaiiHandColors } from '../game/sprites';
import type { Prueba } from './pruebas';

const POSES: KawaiiDuckPose[] = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left'], PASOS = [0, 1, 2, 3, 4], IDS = SKINS.map(s => s.id);
/** Hasta qué renglón de la caja de 30 llegaban las patas antes de vestirlo: ahí deben seguir. */
const PATAS = 28;
type Foto = { w: number; h: number; d: Uint8ClampedArray };
const foto = (l: HTMLCanvasElement): Foto => ({ w: l.width, h: l.height, d: l.getContext('2d')!.getImageData(0, 0, l.width, l.height).data });
const lleno = (f: Foto, x: number, y: number) => x >= 0 && y >= 0 && x < f.w && y < f.h && f.d[(y * f.w + x) * 4 + 3] > 0;
const color = (f: Foto, x: number, y: number) => { const i = (y * f.w + x) * 4; return '#' + [f.d[i], f.d[i + 1], f.d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); };
const luz = (c: string) => (parseInt(c.slice(1, 3), 16) * .299 + parseInt(c.slice(3, 5), 16) * .587 + parseInt(c.slice(5, 7), 16) * .114) / 255;
const memo = new Map<string, Foto>();
const cuadro = (id: string, p: KawaiiDuckPose, n: number) => { const k = id + p + n; let f = memo.get(k); if (!f) { const q = cuadroPato(id, p, n); if (!q) throw new Error(`${id} no tiene ${p} ${n}`); memo.set(k, f = foto(q.lienzo)); } return f; };
const todos = (f: (id: string, p: KawaiiDuckPose, n: number) => string | false | null | undefined) => { const mal: string[] = []; for (const id of IDS) for (const p of POSES) for (const n of PASOS) { const r = f(id, p, n); if (r) mal.push(`${id} ${p} ${n}: ${r}`); } return mal; };
/** Cuántos pedazos separados hay. Tocarse en diagonal cuenta como estar juntos. */
function pedazos(f: Foto) {
  const visto = new Uint8Array(f.w * f.h); let n = 0;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (visto[y * f.w + x] || !lleno(f, x, y)) continue; n++; const pila = [[x, y]]; visto[y * f.w + x] = 1;
    while (pila.length) { const [a, b] = pila.pop()!; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = a + dx, Y = b + dy; if (lleno(f, X, Y) && !visto[Y * f.w + X]) { visto[Y * f.w + X] = 1; pila.push([X, Y]); } } }
  }
  return n;
}
const pinta = (id: string, p: KawaiiDuckPose, face: KawaiiFace, moving = false) => { const l = document.createElement('canvas'); l.width = 60; l.height = 60; drawKawaiiDuck(l.getContext('2d')!, 15, 20, 0, p, { face, moving, aspecto: id }); return l; };
const igual = (a: HTMLCanvasElement, b: HTMLCanvasElement) => a.toDataURL() === b.toDataURL();

export function revisaRopa(prueba: Prueba) {
  prueba('ropa, los veintidós aspectos tienen dibujo en ocho direcciones y cinco pasos', () => todos((id, p, n) => { const f = cuadro(id, p, n); let t = 0; for (let i = 3; i < f.d.length; i += 4) if (f.d[i]) t++; return t < 350 && `solo ${t} pixeles`; }));
  prueba('ropa, cada uno es de una sola pieza', () => todos((id, p, n) => { const k = pedazos(cuadro(id, p, n)); return k !== 1 && `${k} pedazos`; }));
  prueba('ropa, nada se corta en la orilla de su cuadro', () => todos((id, p, n) => { const f = cuadro(id, p, n); for (let x = 0; x < f.w; x++) if (lleno(f, x, 0)) return 'se corta arriba'; for (let y = 0; y < f.h; y++) if (lleno(f, 0, y) || lleno(f, f.w - 1, y)) return 'se corta de lado'; return null; }));
  prueba('ropa, las patas pisan donde siempre', () => todos((id, p, n) => { const q = cuadroPato(id, p, n)!, f = cuadro(id, p, n); let y = f.h - 1; while (y && ![...Array(f.w).keys()].some(x => lleno(f, x, y))) y--; return y - q.dy !== PATAS && `llegan a ${y - q.dy}`; }));
  prueba('ropa, dos aspectos nunca se confunden, tampoco de espaldas', () => {
    const mal: string[] = [];
    for (const p of POSES) for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) { const a = cuadro(IDS[i], p, 0), b = cuadro(IDS[j], p, 0); let d = 0; for (let k = 0; k < a.d.length; k += 4) if (a.d[k + 3] !== b.d[k + 3] || Math.abs(a.d[k] - b.d[k]) + Math.abs(a.d[k + 1] - b.d[k + 1]) + Math.abs(a.d[k + 2] - b.d[k + 2]) > 60) d++; if (d < 90) mal.push(`${IDS[i]} y ${IDS[j]} ${p}: ${d}`); }
    return mal;
  });
  prueba('ropa, el pico se ve siempre que no esté de espaldas', () => todos((id, p, n) => { if (/^up/.test(p)) return null; const f = cuadro(id, p, n); let t = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (lleno(f, x, y) && ['#ff8a3d', '#ffc27a', '#e0602c'].includes(color(f, x, y))) t++; return t < 4 && `${t} pixeles de pico`; }));
  prueba('ropa, la cara sigue siendo de pollito amarillo, salvo rosa y rey', () => todos((id, p, n) => { if (/^up/.test(p) || id === 'pink' || id === 'king') return null; const f = cuadro(id, p, n), dy = cuadroPato(id, p, n)!.dy; let t = 0; for (let y = dy + 8; y < dy + 20; y++) for (let x = 0; x < f.w; x++) { const c = color(f, x, y); if (lleno(f, x, y) && parseInt(c.slice(1, 3), 16) > 220 && parseInt(c.slice(3, 5), 16) > 140 && parseInt(c.slice(5, 7), 16) < 190) t++; } return t < 26 && `${t} pixeles amarillos`; }));
  prueba('ropa, cada paso se nota', () => { const mal: string[] = []; for (const id of IDS) for (const p of POSES) { const v = new Set(PASOS.map(n => [...cuadro(id, p, n).d].join())); if (v.size < 4) mal.push(`${id} ${p}: ${v.size} distintos`); } return mal; });
  prueba('ropa, los ojos caen sobre algo claro', () => todos((id, p, n) => { const q = cuadroPato(id, p, n)!, f = cuadro(id, p, n); for (const [x, y] of q.ojos) { let claro = 0; for (let j = -1; j < 4; j++) for (let i = -1; i < 3; i++) if (luz(color(f, x + q.dx + i, y + q.dy + j)) > .55) claro++; if (claro < 6) return `ojo en ${x},${y} con ${claro} pixeles claros alrededor`; } return null; }));
  prueba('ropa, parpadea, le duele y se marea', () => {
    const mal: string[] = [];
    for (const id of IDS) for (const p of ['down', 'down-right', 'down-left'] as const) { const a = pinta(id, p, 'open'); if (id !== 'pink' && id !== 'golden' && igual(a, pinta(id, p, 'blink'))) mal.push(`${id} ${p} no parpadea`); for (const c of ['hurt', 'dizzy'] as const) if (igual(a, pinta(id, p, c))) mal.push(`${id} ${p} no cambia con ${c}`); }
    return mal;
  });
  prueba('ropa, el parche del pirata siempre tapa el mismo ojo', () => {
    // De frente el ojo bueno queda a la izquierda de la pantalla; de lado se ve solo si mira a la derecha.
    const ojos = (p: KawaiiDuckPose) => cuadroPato('pirate', p, 0)!.ojos, mal = (['down', 'down-right', 'down-left'] as const).filter(p => ojos(p).length !== 1 || ojos(p)[0][0] > 13).map(p => `${p}: ${JSON.stringify(ojos(p))}`);
    return [...mal, ...(ojos('right').length !== 1 ? ['de lado bueno no se ve el ojo'] : []), ...(ojos('left').length ? ['de lado del parche se ve un ojo'] : [])];
  });
  prueba('ropa, en la partida se ve el mismo dibujo que en los menús', () => {
    const mal: string[] = [], giro: Partial<Record<KawaiiDuckPose, number>> = { down: Math.PI / 2, right: 0, up: -Math.PI / 2, left: Math.PI, 'down-right': Math.PI / 4, 'up-left': -Math.PI * .75 };
    for (const id of IDS) for (const p of Object.keys(giro) as KawaiiDuckPose[]) { const l = document.createElement('canvas'); l.width = l.height = 60; drawDuckSkin(l.getContext('2d')!, 23, 26, 60, id, 'down', false, false, false, false, false, true, giro[p]); if (!igual(l, pinta(id, p, 'open'))) mal.push(`${id} ${p}`); }
    return mal;
  });
  prueba('ropa, la mano que sostiene el arma es de su plumaje', () => { const v = new Set(IDS.map(id => kawaiiHandColors(id).hand)); return IDS.filter(id => { const f = cuadro(id, 'down', 0); let t = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (lleno(f, x, y) && color(f, x, y) === kawaiiHandColors(id).hand.toLowerCase()) t++; return t < 12; }).concat(v.size < 3 ? ['todos tienen la misma'] : []); });
  prueba('ropa, la altura del sombrero es la del dibujo', () => IDS.filter(id => { const q = cuadroPato(id, 'down', 0)!, f = cuadro(id, 'down', 0); let y = 0; while (![...Array(f.w).keys()].some(x => lleno(f, x, y))) y++; return y - q.dy !== altoPato(id); }).concat(altoPato('robber') < 0 || altoPato('baker') > -6 ? ['ladrón ' + altoPato('robber') + ', panadero ' + altoPato('baker')] : []));
  prueba('ropa, un aspecto desconocido se dibuja como ladrón', () => !igual(pinta('no_existe', 'down', 'open'), pinta('robber', 'down', 'open')) && 'es otro');
}
