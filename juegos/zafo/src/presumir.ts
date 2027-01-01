// La imagen para presumir: se dibuja aquí mismo, en el celular, y no sale de él hasta que alguien la manda.
import { DIBUJO_MODO, trazo, type Dibujo } from './dibujos';
import { cara, type Pinta } from './dibujos/caras';
import L from './logo.json';
import { T, modoDe } from './textos';
import { H } from './textosNoche';
import type { Tipo } from './tipos';

export interface Ganador { nombre: string; puntos: number; lugar: number; color: string; cara: number; }
/** `tipo`: el juego que acabó, o null si es la noche completa. */
export interface Presumible { tipo: Tipo | null; titulo: string; sub?: string; gente: Ganador[]; }

const ANCHO = 1080, ALTO = 1920, MESA = '#241631', TINTA = '#1b1320', AMARILLO = '#ffc42e';
const titulo = (t: number) => `400 ${t}px "Lilita One", Impact, sans-serif`, texto = (t: number, peso = 800) => `${peso} ${t}px Figtree, sans-serif`;
type Lienzo = CanvasRenderingContext2D;

/** Los colores de un juego viven en la hoja de estilos. */
function coloresDe(tipo: Tipo): Record<string, string> {
  const e = document.createElement('i');
  e.className = `f-${modoDe(tipo).color}`; e.hidden = true;
  document.body.append(e);
  const v = getComputedStyle(e), c = Object.fromEntries(['fondo', 'letra', 'hondo', 'claro', 'oscuro'].map(k => [k, v.getPropertyValue(`--${k}`).trim()]));
  e.remove();
  return c;
}
function enCuadro(c: Lienzo, x: number, y: number, tam: number, dibujar: () => void) { c.save(); c.translate(x, y); c.scale(tam / 100, tam / 100); dibujar(); c.restore(); }
function pintar(c: Lienzo, d: Pinta[]) {
  c.lineCap = c.lineJoin = 'round';
  for (const p of d) {
    const forma = new Path2D(p.d);
    if (p.relleno) { c.fillStyle = p.relleno; c.fill(forma); }
    if (p.linea) { c.strokeStyle = p.linea; c.lineWidth = p.grosor; c.stroke(forma); }
  }
}
function trazar(c: Lienzo, d: Dibujo, color: Record<string, string>) {
  c.lineCap = c.lineJoin = 'round';
  for (const capa of d) {
    if (typeof capa !== 'string') { c.save(); c.translate(capa.x, capa.y); c.rotate(capa.g * Math.PI / 180); c.scale(capa.e, capa.e); trazar(c, capa.n, color); c.restore(); continue; }
    const t = trazo(capa), forma = new Path2D(t.d), tono = color[{ h: 'hondo', n: 'oscuro', c: 'claro', f: 'fondo' }[t.tono]!];
    if (t.grosor) { c.strokeStyle = tono; c.lineWidth = t.grosor; c.stroke(forma); } else { c.fillStyle = tono; c.fill(forma); }
  }
}
/** Achica la letra hasta que quepa. */
function cabe(c: Lienzo, t: string, ancho: number, tam: number, fuente: (t: number) => string) {
  do { c.font = fuente(tam); if (c.measureText(t).width <= ancho) break; tam -= 2; } while (tam > 24);
  return tam;
}
/** Parte en dos renglones lo que no cabe en uno, lo más parejo que se pueda. */
function renglones(c: Lienzo, t: string, ancho: number): string[] {
  const p = t.split(' ');
  if (c.measureText(t).width <= ancho || p.length < 2) return [t];
  let mejor = [t], peor = Infinity;
  for (let i = 1; i < p.length; i++) { const dos = [p.slice(0, i).join(' '), p.slice(i).join(' ')], m = Math.max(...dos.map(x => c.measureText(x).width)); if (m < peor) { peor = m; mejor = dos; } }
  return mejor;
}
const caja = (c: Lienzo, x: number, y: number, an: number, al: number, r: number | number[]) => { c.beginPath(); c.roundRect(x, y, an, al, r); c.fill(); };

export async function hacerImagen({ tipo, titulo: dice, sub, gente }: Presumible): Promise<Blob> {
  await Promise.all([document.fonts.load(titulo(80)), document.fonts.load(texto(40)), document.fonts.load(texto(40, 600))]).catch(() => {});
  const lienzo = document.createElement('canvas'), c = lienzo.getContext('2d')!;
  lienzo.width = ANCHO; lienzo.height = ALTO;
  c.fillStyle = MESA; c.fillRect(0, 0, ANCHO, ALTO);
  // Rayos detrás de quien ganó.
  c.save(); c.translate(ANCHO / 2, 1010); c.fillStyle = '#ffc42e1f';
  for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(-130, -1500); c.lineTo(130, -1500); c.fill(); }
  c.restore();
  // Papelitos siempre en el mismo lugar, lejos de las letras.
  const papel = ['#ffc42e', '#8fb4ff', '#c3a6ff', '#ff9fb1', '#ff8432', '#36cc80'];
  for (let i = 0; i < 46; i++) {
    const x = (i * 397) % ANCHO, y = 40 + ((i * 683) % 1420), orilla = x < 120 || x > ANCHO - 120 || y < 110;
    if (!orilla) continue;
    c.save(); c.translate(x, y); c.rotate(i); c.fillStyle = papel[i % 6]; c.fillRect(-13, -8, 26, 16); c.restore();
  }
  // El logo, igual que en piezas/Logo.tsx.
  c.save(); c.translate(ANCHO / 2 - 262, 210); c.scale(4.6, 4.6);
  L.fichas.forEach((f, i) => {
    c.save();
    if (i < 3) c.translate(i * 35, 0); else { c.translate(112, 3.5); c.rotate(Math.PI / 12); }
    c.fillStyle = f.fondo; caja(c, -L.ancho / 2, -L.alto / 2, L.ancho, L.alto, L.radio);
    c.fillStyle = f.tinta; c.fill(new Path2D(f.d));
    c.restore();
  });
  c.restore();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  // A qué jugaron.
  const que = tipo ? modoDe(tipo).t : H.noche, color = tipo ? coloresDe(tipo) : { fondo: AMARILLO, letra: TINTA };
  cabe(c, que, 620, 62, titulo);
  const an = c.measureText(que).width + (tipo ? 190 : 100), x0 = (ANCHO - an) / 2;
  c.fillStyle = color.fondo; caja(c, x0, 386, an, 124, 36);
  c.fillStyle = color.letra; c.fillText(que, x0 + (an + (tipo ? 100 : 0)) / 2, 470);
  if (tipo && tipo !== 'infinito') enCuadro(c, x0 + 34, 402, 92, () => trazar(c, DIBUJO_MODO[tipo], color));
  // Quién ganó.
  c.fillStyle = '#fff'; c.font = titulo(112);
  const r = renglones(c, dice, 940), tam = Math.min(...r.map(x => cabe(c, x, 940, 112, titulo)));
  c.font = titulo(tam);
  const y1 = r.length > 1 ? 640 : 690;
  r.forEach((x, i) => c.fillText(x, ANCHO / 2, y1 + i * tam * 1.02));
  if (sub) { c.fillStyle = '#d9cbe6'; cabe(c, sub, 900, 40, t => texto(t, 600)); c.fillText(sub, ANCHO / 2, y1 + (r.length - 1) * tam * 1.02 + 66); }
  // El podio.
  const tres = gente.slice(0, 3), orden = tres.length > 2 ? [tres[1], tres[0], tres[2]] : tres, suelo = gente.length > 3 ? 1560 : 1600, paso = 306;
  orden.forEach((g, i) => {
    const x = ANCHO / 2 + (i - (orden.length - 1) / 2) * paso, alto = { 1: 440, 2: 320, 3: 240 }[g.lugar] ?? 240, y = suelo - alto;
    c.fillStyle = g.color; caja(c, x - 140, y, 280, alto, [36, 36, 0, 0]);
    c.fillStyle = TINTA; c.font = titulo(118); c.fillText(String(g.puntos), x, y + 138);
    c.font = titulo(52); c.fillText(T.lugar(g.lugar), x, suelo - 34);
    c.fillStyle = '#fff'; cabe(c, g.nombre, 290, 48, texto); c.fillText(g.nombre, x, y - 30);
    c.fillStyle = g.color; c.beginPath(); c.arc(x, y - 178, 88, 0, 7); c.fill();
    enCuadro(c, x - 78, y - 256, 156, () => pintar(c, cara(g.cara).d));
    if (g.lugar === 1) { c.fillStyle = AMARILLO; c.strokeStyle = TINTA; c.lineWidth = 8; c.lineJoin = 'round'; const k = new Path2D(`M${x - 62} ${y - 268} l-10 -78 l42 30 l30 -50 l30 50 l42 -30 l-10 78 Z`); c.stroke(k); c.fill(k); }
  });
  c.fillStyle = '#ffffff2b'; c.fillRect(60, suelo, ANCHO - 120, 6);
  if (gente.length > 3) {
    const resto = gente.slice(3).map(g => `${T.lugar(g.lugar)} ${g.nombre}`).join('   ');
    c.fillStyle = '#d9cbe6'; cabe(c, resto, 940, 38, t => texto(t, 700)); c.fillText(resto, ANCHO / 2, suelo + 62);
  }
  // Dónde se juega.
  c.fillStyle = AMARILLO; caja(c, 90, 1680, ANCHO - 180, 168, 44);
  c.fillStyle = TINTA; c.font = texto(38, 700); c.fillText(H.pieImagen, ANCHO / 2, 1744);
  c.font = titulo(62); c.fillText('velcoregames.com/zafo', ANCHO / 2, 1812);
  return new Promise((si, no) => lienzo.toBlob(b => (b ? si(b) : no(new Error('sin imagen'))), 'image/png'));
}
