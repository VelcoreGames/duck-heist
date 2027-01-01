// La imagen para presumir: un piso de mosaicos con lo que lograste en medio. Se dibuja aquí mismo y no sale del aparato hasta que alguien la manda.
import { NOMBRE } from './casa';
import { CARAS } from './dibujos/caras';
import { ICONO } from './dibujos/juegos';
import { ABRE, AMARILLO, CIERRA } from './dibujos/marca';
import { gustos } from './gustos';
import { GRUPOS, grupoDe, juegoDe, reloj } from './textos';
import { NIVELES, retosDe, van } from './reto';

const AN = 1080, AL = 1920, LOSA = 180, TINTA = '#12302b', PAPEL = '#eef1ec', ROJO = '#b43c26';
/** El color de los mosaicos de cada grupo, el mismo del menú. */
const PISO: Record<string, string> = { tableros: '#146350', cartas: '#b43c26', solitarios: '#2b3f94', pensar: '#e6a91f', palabras: '#2b3936', mana: '#ea84a0' };
type Lienzo = CanvasRenderingContext2D;
const letra = (t: number, peso = 800) => `${peso} semi-condensed ${t}px "Bricolage Grotesque Variable", "Arial Narrow", sans-serif`, llana = (t: number, peso = 700) => `${peso} ${t}px "Atkinson Hyperlegible Next", sans-serif`;
const imagen = (dentro: string, caja = '0 0 100 100') => new Promise<HTMLImageElement>((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja}" width="600" height="600">${dentro}</svg>`)}`; });
const pinta = async (c: Lienzo, id: string, x: number, y: number, t: number) => c.drawImage(await imagen(ICONO[id], '-6 -6 112 112'), x - t * .06, y - t * .06, t * 1.12, t * 1.12);
/** Escribe centrado, achicando la letra si no cabe. */
function dice(c: Lienzo, t: string, y: number, tam: number, fuente: (t: number) => string, color = TINTA, ancho = 900, x = AN / 2) { let k = tam; do { c.font = fuente(k); k -= 2; } while (c.measureText(t).width > ancho && k > 24); c.fillStyle = color; c.fillText(t, x, y); return c.measureText(t).width; }

/** El piso arriba y abajo, con sus juegos, y la marca. `evita`: los que ya salen en medio. */
async function lienzo(evita: string[]): Promise<[HTMLCanvasElement, Lienzo]> {
  await Promise.all([letra(80), llana(40), llana(40, 600)].map(f => document.fonts.load(f))).catch(() => {});
  const h = document.createElement('canvas'), c = h.getContext('2d')!; h.width = AN; h.height = AL;
  c.fillStyle = PAPEL; c.fillRect(0, 0, AN, AL);
  // Se toman de grupo en grupo para que los colores salgan revueltos.
  const l: string[] = []; for (let i = 0; l.length < 18 && i < 20; i++) for (const q of GRUPOS) { const id = q.l[i]; if (id && !evita.includes(id) && l.length < 18) l.push(id); }
  for (const [f, y] of [-40, LOSA - 40, AL - LOSA + 30].entries()) for (let x = 0; x < 6; x++) { const id = l[f * 6 + ((x + f * 2) % 6)]; c.fillStyle = PISO[grupoDe(id)]; c.fillRect(x * LOSA + 4, y + 4, LOSA - 8, LOSA - 8); await pinta(c, id, x * LOSA + 32, y + 32, LOSA - 64); }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  // La marca y, a su lado, mi cara.
  const q = gustos().cara, mia = q && CARAS[q] ? q : null;
  c.drawImage(await imagen(`<rect x="-12" y="-12" width="124" height="124" rx="26" fill="${AMARILLO}"/><g transform="rotate(7 50 50)">${ABRE}${CIERRA}</g>`, '-12 -12 124 124'), mia ? AN / 2 - 192 : AN / 2 - 90, 378, 180, 180);
  if (mia) { c.save(); c.beginPath(); c.roundRect(AN / 2 + 12, 378, 180, 180, 38); c.clip(); c.drawImage(await imagen(CARAS[mia].d), AN / 2 + 12, 378, 180, 180); c.restore(); }
  // El nombre, con los signos de la marca en lugar de las íes.
  const uno = NOMBRE.indexOf('i'), trozos = [...NOMBRE].map((t, n) => (t === 'i' ? (n === uno ? '¡' : '!') : t)); c.font = letra(96); let x = (AN - c.measureText(trozos.join('')).width) / 2; c.textAlign = 'left';
  for (const t of trozos) { c.fillStyle = '¡!'.includes(t) ? ROJO : TINTA; c.fillText(t, x, 656); x += c.measureText(t).width; } c.textAlign = 'center';
  c.fillStyle = TINTA; c.beginPath(); c.roundRect(170, AL - 330, 740, 92, 12); c.fill();
  dice(c, 'velcoregames.com/chiripa', AL - 270, 46, llana, '#fff', 690);
  return [h, c];
}
const acaba = (h: HTMLCanvasElement) => new Promise<Blob>((si, no) => h.toBlob(b => (b ? si(b) : no(new Error('sin imagen'))), 'image/png'));

/** Cómo me fue en el Reto del día. */
export async function presumeReto(dia: string, l: (number | null)[], racha: number): Promise<Blob> {
  const tres = retosDe(dia), [h, c] = await lienzo(tres.map(r => r.id)), v = van(l);
  dice(c, v.hechos === 3 ? '¡Reto completo!' : 'Mi Reto del día', 782, 104, letra, ROJO);
  dice(c, new Date(`${dia}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }) + (v.hechos === 3 ? ` · ${reloj(v.seg)} en total` : ''), 848, 46, t => llana(t, 600), '#3f5a54');
  for (const r of tres) {
    const y = 896 + r.n * 186, ya = (l[r.n] ?? 0) > 0;
    c.fillStyle = PISO[grupoDe(r.id)]; c.globalAlpha = ya ? 1 : 0.35; c.beginPath(); c.roundRect(90, y, 900, 172, 12); c.fill();
    await pinta(c, r.id, 112, y + 18, 136); c.globalAlpha = 1;
    const tinta = ['pensar', 'mana'].includes(grupoDe(r.id)) && ya ? '#2c1d00' : ya ? '#fff' : TINTA;
    c.textAlign = 'left'; dice(c, juegoDe(r.id)!.t, y + 84, 58, letra, tinta, 430, 282); dice(c, NIVELES[r.n], y + 134, 38, llana, tinta, 400, 282);
    c.textAlign = 'right'; dice(c, ya ? reloj(l[r.n]!) : 'Pendiente', y + 108, ya ? 70 : 40, letra, tinta, 250, 956); c.textAlign = 'center';
  }
  if (racha > 1) dice(c, `${racha} días seguidos`, 1516, 52, letra, ROJO);
  return acaba(h);
}
/** Una partida que salió bien. `dato` es la marca o lo que se logró, y `nivel` cómo se jugó. */
export async function presumeMarca({ id, titulo, dato, nivel }: { id: string; titulo: string; dato?: string; nivel?: string }): Promise<Blob> {
  const [h, c] = await lienzo([id]), g = grupoDe(id), clara = ['pensar', 'mana'].includes(g), tinta = clara ? '#2c1d00' : '#fff';
  dice(c, titulo, 790, 108, letra, ROJO);
  c.fillStyle = PISO[g]; c.beginPath(); c.roundRect(90, 842, 900, 640, 16); c.fill();
  // Una orilla de mosaicos, como la del cartel de cada juego.
  c.globalAlpha = 0.16; c.fillStyle = '#fff'; for (let i = 0; i < 20; i += 2) { c.fillRect(90 + i * 45, 842, 45, 24); c.fillRect(135 + i * 45, 866, 45, 24); } c.globalAlpha = 1;
  await pinta(c, id, 380, 916, 320);
  dice(c, juegoDe(id)!.t, dato ? 1326 : 1350, 84, letra, tinta, 820);
  if (dato) dice(c, dato, 1400, 60, letra, clara ? tinta : '#ffd974', 820);
  if (nivel) dice(c, nivel, dato ? 1452 : 1420, 40, llana, tinta, 820);
  return acaba(h);
}
/** ¿Este aparato puede mandar imágenes a otra app? */
export const puedeMandar = (f: File) => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
