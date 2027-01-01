// Lo que disparan los jefes: cada estilo con la suya. Todas llevan la orilla roja de lo que lastima y van centradas en el cero.
import { r, type Pincel } from '../../tren/pinta/pluma';
import { CREMA, ORO, pegaGira, ROJO, silla } from './cosas';

const elipse = (c: Pincel, x: number, y: number, rx: number, ry: number, color: string) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fill(); };
const SUYAS = new Set(['silla', 'estrella', 'perno', 'pluma_acero', 'bola_masa']);
export const esDeJefe = (tipo: string) => SUYAS.has(tipo);
/** ¿Apunta hacia donde va? */
export const apuntada = (tipo: string) => tipo === 'perno' || tipo === 'pluma_acero';
const pico = (c: Pincel, R: number, r0: number, a: number, color: string) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < 10; i++) { const d = i % 2 ? r0 : R, b = a + i * .6283; c.lineTo(Math.cos(b) * d, Math.sin(b) * d); } c.fill(); };
export function pintaBalaNueva(c: Pincel, tipo: string, f: number) {
  switch (tipo) {
    case 'silla': { elipse(c, 0, 0, 11, 11, 'rgba(200,50,74,.35)'); pegaGira(c, silla(), 0, 0, f * .32, .72, .72); return; }
    case 'estrella': { const a = f * .16; pico(c, 8.5, 4.2, a, ROJO); pico(c, 6.8, 3.2, a, ORO); pico(c, 4, 2, a, CREMA); return; }
    case 'perno': for (const [x, y, w, h, color] of [[-7, -3, 11, 6, ROJO], [2, -5, 6, 10, ROJO], [-6, -2, 9, 4, '#8f9ab8'], [-6, -2, 9, 1, '#e6ecfa'], [3, -4, 4, 8, '#c3cce2'], [3, -4, 2, 8, '#ffffff']] as const) r(c, x, y, w, h, color); for (let i = 0; i < 3; i++) r(c, -5 + i * 3, -2, 1, 4, '#555f80'); return;
    case 'pluma_acero': { const cae = (color: string, m: number) => { for (let x = -6; x <= 7; x++) { const h = [1, 2, 3, 3, 4, 4, 4, 3, 3, 2, 2, 1, 1, 1][x + 6] + m; r(c, x, -h, 1 + m, h * 2, color); } }; cae(ROJO, 1); cae('#9fb0d0', 0); for (let x = -6; x <= 5; x++) r(c, x, -[1, 2, 3, 3, 4, 4, 4, 3, 3, 2, 2, 1][x + 6], 1, 2, '#eef4ff'); r(c, -9, -1, 16, 1, '#3c4566'); for (const x of [-3, 1]) r(c, x, 1, 1, 3, '#4f5b80'); return; }
    case 'bola_masa': { const p = Math.sin(f * .3) * .6; elipse(c, 0, 0, 7.4 + p, 7.4 - p, ROJO); elipse(c, 0, 0, 6.2 + p, 6.2 - p, '#5b3728'); elipse(c, -1, -1.4, 4.6, 4, '#8a5738'); r(c, -3, -1, 3, 1, '#ffcf5a'); r(c, 0, -1, 1, 3, '#ffcf5a'); r(c, 1, 1, 3, 1, '#ff8a3d'); r(c, -3, -4, 2, 1, '#e8b98a'); return; }
  }
}
