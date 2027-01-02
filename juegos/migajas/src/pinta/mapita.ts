// La isla vista desde el cielo: un cuadrito por casilla.
import { C, N, type Isla } from '../motor/datos.ts';
import type { Bioma } from '../motor/biomas.ts';
import { fijo } from '../motor/azar.ts';
import type { Tierra } from '../motor/mundo.ts';
import { css, hex, type Color } from './lienzo.ts';
import { ROPAS } from './gente.ts';
import { techoPlano } from './pueblos.ts';
import { planos, TINTES } from './tintes.ts';

const COSA: Record<number, string> = { [C.arbol]: '#35501f', [C.palmera]: '#658237', [C.palmera_sola]: '#658237', [C.arbusto]: '#476328', [C.roca]: '#959189', [C.pena]: '#4f4a47', [C.veta_cobre]: '#cf8e5c', [C.veta_hierro]: '#b9c6c9', [C.pared]: '#4d2a1c', [C.puerta]: '#be8b57', [C.muro]: '#252836', [C.fogata]: '#ee8a2a', [C.trigal]: '#d9b757', [C.platanar]: '#8ea44e', [C.trampa]: '#96392f', [C.banco]: '#70432a', [C.fragua]: '#c74a1b', [C.mesa]: '#70432a', [C.puesto]: '#70432a', [C.barril]: '#70432a', [C.horno_viejo]: '#96623c', [C.faro]: '#eae0cc', [C.pozo]: '#426178', [C.cerca]: '#70432a', [C.carreta]: '#8c5c34', [C.letrero]: '#8c5c34', [C.maceta]: '#a3475a', [C.arco]: '#eae0cc', [C.lapida]: '#959189', [C.banca]: '#8c5c34', [C.redes]: '#8f6a49', [C.flor]: '#a3475a', [C.fruto]: '#d9713f', [C.caballete]: '#eae0cc', [C.colmena]: '#d9b757' };
/** Lo que cambia de color con el clima: la copa de los árboles, las peñas y la planta propia. */
const SUYO: Partial<Record<Bioma, Record<number, string>>> = { sakura: { [C.fruto]: '#f2c9d2' }, otono: { [C.fruto]: '#ee8a2a' }, desierto: { [C.fruto]: '#c43f60' }, pantano: { [C.fruto]: '#6fd3b4' }, nevado: { [C.fruto]: '#935c33' }, volcan: { [C.fruto]: '#d8342a' } };
export interface Opcion { /** Píxeles por casilla. */ escala?: number; /** Solo la silueta. */ sombra?: boolean; gente?: { x: number; y: number; yo: boolean; color: number }[]; /** La gente del pueblo; `mio` es la pareja. */ vecinos?: { x: number; y: number; mio: boolean }[]; senas?: boolean; puerto?: boolean }
export function pintaMapita(c: HTMLCanvasElement, t: Tierra, isla: Isla, o: Opcion = {}) {
  const k = o.escala ?? 1, g = c.getContext('2d')!, b = t.bioma, col = planos(b), copa = TINTES[b].hojas, techo = techoPlano(b), e = new Uint32Array(N * N), cosa = new Map<number, Color>(Object.entries(COSA)  .map(([a, b]) => [+a, hex(b)]));
  cosa.set(C.pena, TINTES[b].pena[1]).set(C.roca, TINTES[b].pena[3]).set(C.arbusto, TINTES[b].verde[1]); for (const [a, q] of Object.entries(SUYO[b] ?? {})) cosa.set(+a, hex(q));
  for (let i = 0; i < N * N; i++) { const s = t.suelo[i], x = i % N, y = (i - x) / N; if (o.sombra) { e[i] = s < 1 ? 0 : s < 2 ? hex('#4a7f80') : hex('#26474f'); continue; } let v = col[s]; if (s === 0 && fijo(x, y, 9) > .96) v = TINTES[b].mar[3]; const c0 = t.cosa[i], q = c0 === C.arbol ? copa[(x * 3 + y * 5) % copa.length][b === 'sakura' || b === 'otono' ? 2 : 1] : cosa.get(c0); if (t.zona[i] && (t.techo[i] || c0 === C.muro_p || c0 === C.puerta_p)) v = techo[c0 === C.puerta_p ? 1 : (y & 1)]; else if (q) v = q; else if (t.piso[i]) v = hex(t.piso[i] === 2 ? '#8e867b' : '#b07f4b'); e[i] = v; }
  const l = document.createElement('canvas'); l.width = l.height = N; const lg = l.getContext('2d')!, d = lg.createImageData(N, N); new Uint32Array(d.data.buffer).set(e); lg.putImageData(d, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(l, 0, 0, N * k, N * k); if (!o.senas) return;
  const sena = (x: number, y: number, f: string, r = 1.6, fo = '#26110f') => { const s = Math.round(r * 2 * k), X = Math.round(x * k - s / 2), Y = Math.round(y * k - s / 2), b = Math.max(1, Math.round(k * .45)); g.fillStyle = fo; g.fillRect(X - b, Y - b, s + b * 2, s + b * 2); g.fillStyle = f; g.fillRect(X, Y, s, s); };
  for (let i = 0; i < N * N; i++) { const q = t.cosa[i], x = i % N + .5, y = Math.floor(i / N) + .5; if (q === C.barco) sena(x, y, '#ffffff'); else if (q === C.cofre) sena(x, y, '#e3bd55', 1.2); else if (q === C.cama) sena(x, y, '#7ba0b4', 1.2); else if (q === C.horno) sena(x, y, '#dd8434', 1.2); else if (q === C.baul) sena(x, y, '#f4d27a', 1.5); }
  if (isla === 'naufragio' || isla === 'cobre' || isla === 'hierro') sena(t.gente % N + .5, Math.floor(t.gente / N) + .5, '#729f90', 1.5); if (o.puerto) sena(t.gente % N + .5, Math.floor(t.gente / N) + .5, '#8d7fa6', 1.8);
  for (const q of o.vecinos ?? []) sena(q.x, q.y, q.mio ? '#d9667a' : '#eac6a0', q.mio ? 1.4 : .9);
  for (const q of [...(o.gente ?? [])].sort((a, b) => Number(a.yo) - Number(b.yo))) sena(q.x, q.y, q.yo ? '#d9503f' : css(ROPAS[q.color % ROPAS.length][3]), q.yo ? 1.7 : 1.4, '#ffffff');
}
