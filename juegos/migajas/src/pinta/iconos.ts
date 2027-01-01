// Los dibujitos de la mochila, los botones y los avisos. Todos miden 20 × 20.
import type { Cosa, Pieza, Util } from '../motor/datos.ts';
import * as cosas from './cosas.ts';
import { enMano } from './gente.ts';
import { hex, Lienzo, R, TINTA } from './lienzo.ts';

const nuevo = () => new Lienzo(20, 20, 10, 10), cierra = (f: Lienzo) => f.orilla();
/** Una hogaza con cortes encima. */
function hogaza(f: Lienzo, sube = 0) { f.bola(10, 11, 8, 5.6, R.pan, { trama: .35, sube }); for (const x of [6, 10, 14]) f.linea(x - 1, 8, x + 1, 12, R.pan[1]).linea(x, 8, x + 2, 12, R.pan[4]); return f; }
const COSA: Record<Cosa, (f: Lienzo) => void> = {
  madera: f => { for (const [x, y] of [[2, 11], [5, 5]]) { f.tabla(x, y, 13, 5, R.corteza, 2); f.linea(x + 2, y + 2, x + 8, y + 2, R.corteza[1]); f.bola(x + 12.5, y + 2.5, 2.4, 2.8, [R.tabla[2], R.tabla[3], R.tabla[4]], { trama: 0 }); } },
  piedra: f => { f.bola(7.5, 12, 5.4, 4.6, R.piedra).bola(13.5, 9, 4.6, 4.4, R.piedra, { sube: .3 }).bola(14, 14.4, 3.4, 2.6, R.piedra); },
  fibra: f => { for (let k = 0; k < 7; k++) f.linea(4 + k * 1.1, 17, 2.5 + k * 2.4, 4 + Math.abs(k - 3) * .7, R.hoja[2 + k % 3]); f.caja(5, 11, 9, 3, R.cuero[3]).caja(5, 13, 9, 1, R.cuero[1]); },
  cobre: f => { f.poli(R.cobre[3], 3, 8, 7, 5, 17, 5, 14, 8).poli(R.cobre[2], 3, 8, 14, 8, 13, 14, 2, 14).poli(R.cobre[1], 14, 8, 17, 5, 17, 11, 13, 14); f.ps(R.cobre[4], 7, 6, 8, 6, 9, 6, 4, 9, 5, 9); f.caja(6, 10, 4, 2, R.cobre[3]); },
  hierro: f => { f.poli(R.hierro[3], 3, 8, 7, 5, 17, 5, 14, 8).poli(R.hierro[2], 3, 8, 14, 8, 13, 14, 2, 14).poli(R.hierro[1], 14, 8, 17, 5, 17, 11, 13, 14); f.ps(R.hierro[4], 7, 6, 8, 6, 9, 6, 4, 9, 5, 9); f.caja(6, 10, 4, 2, R.hierro[3]); },
  trigo: f => { for (const [a, b] of [[6, 4], [10, 2], [14, 4]]) { f.linea(10, 17, a, b + 5, R.trigo[1]); for (let k = 0; k < 7; k++) f.p(a, b + k, R.trigo[3]).p(a - 1, b + k, R.trigo[k % 2 ? 2 : 4]).p(a + 1, b + k, R.trigo[k % 2 ? 3 : 1]); } f.caja(8, 12, 5, 2, R.rojo[2]); },
  baya: f => { f.bola(7, 12, 4, 4, R.baya).bola(13, 13, 4, 4, R.baya).bola(10.5, 7.5, 4, 4, R.baya, { sube: .3 }); f.ps(R.tela[4], 5, 10, 11, 11, 9, 5); f.poli(R.hoja[3], 10, 4, 15, 1, 16, 5, 12, 6); },
  platano: f => { for (let k = 0; k < 3; k++) for (let q = 0; q <= 12; q++) { const t = q / 12 * 1.5 + .25, r = 9.5 - k * 2.2; f.caja(Math.round(14.5 - Math.sin(t) * r - k * .6), Math.round(3 + (1 - Math.cos(t)) * r * 1.05 + k), 3, 3, R.platano[q > 10 ? 1 : 3 - Number(k === 2)]); } f.caja(13, 2, 3, 3, R.platano[0]); f.linea(6, 9, 8, 13, R.platano[4]); },
  pescado: f => { f.poli(R.pez[1], 14, 10, 19, 5, 18, 10, 19, 15); f.bola(9, 10, 7, 4.6, R.pez, { trama: .4 }); f.poli(R.pez[1], 8, 6, 12, 3, 12, 7); f.ps(TINTA, 5, 9, 5, 10).p(4, 9, R.tela[4]); f.linea(8, 8, 8, 12, R.pez[1]); },
  pan: f => { hogaza(f); },
  pan_platano: f => { hogaza(f, .2); for (const x of [5, 10, 15]) f.bola(x, 10, 2.3, 2, [R.platano[2], R.platano[3], R.platano[4]], { trama: 0 }).p(x, 10, R.platano[1]); },
  pan_bayas: f => { hogaza(f, -.3); for (const [x, y] of [[5, 10], [9, 8], [13, 10], [8, 13], [15, 12], [12, 13]]) f.ps(R.baya[1], x, y, x + 1, y, x, y + 1, x + 1, y + 1).p(x, y, R.baya[3]); },
  empanada: f => { f.poli((x, y) => R.pan[y < 9 ? 4 : x > 13 ? 2 : 3], 2, 14, 3, 9, 7, 5, 13, 5, 17, 9, 18, 14); for (let x = 2; x < 19; x += 2) f.caja(x, 13, 2, 3, R.pan[x % 4 ? 2 : 3]); f.caja(2, 15, 17, 1, R.pan[1]); f.linea(8, 8, 9, 10, R.pan[1]).linea(12, 8, 11, 10, R.pan[1]); },
};
export const SIGNOS = {
  vida: (f: Lienzo) => { f.letras(3, 4, ['.aab...aab.', 'aabbb.abbbc', 'abbbbbbbbbc', 'abbbbbbbbbc', 'abbbbbbbbbc', '.bbbbbbbbc.', '..bbbbbbc..', '...bbbbc...', '....bbc....', '.....c.....'].map(s => s + ''), { a: R.rojo[4], b: R.rojo[2], c: R.rojo[1] }); },
  hambre: (f: Lienzo) => { hogaza(f); f.bola(17, 6, 4, 4, [0 as number], { trama: 0 }); },
  sol: (f: Lienzo) => { for (let k = 0; k < 8; k++) { const g = k * Math.PI / 4; f.linea(10 + Math.cos(g) * 6, 10 + Math.sin(g) * 6, 10 + Math.cos(g) * 8, 10 + Math.sin(g) * 8, R.oro[2], 2); } f.bola(10, 10, 5, 5, [R.oro[2], R.oro[3], R.oro[4]]); },
  luna: (f: Lienzo) => { f.bola(10, 10, 7.5, 7.5, [R.azul[3], R.azul[4], R.tela[4]]); f.bola(14, 7.5, 6, 6, [0 as number], { trama: 0 }); f.ps(R.oro[4], 15, 5, 16, 11, 14, 5, 16, 5, 15, 4, 15, 6); },
  lluvia: (f: Lienzo) => { f.bola(7, 8, 4.6, 4, R.noche, { sube: 1.6 }).bola(13, 8, 4.6, 4, R.noche, { sube: 1.4 }).bola(10, 6, 5, 4, R.noche, { sube: 1.8 }); for (const x of [5, 10, 15]) f.linea(x, 13, x - 2, 17, R.azul[3], 2); },
  tormenta: (f: Lienzo) => { f.bola(7, 7, 4.6, 4, R.noche).bola(13, 7, 4.6, 4, R.noche).bola(10, 5, 5, 4, R.noche, { sube: .5 }); f.poli(R.oro[3], 11, 9, 6, 14, 9, 14, 8, 19, 14, 12, 11, 12, 13, 9); },
  veloz: (f: Lienzo) => { f.poli(R.azul[2], 4, 4, 9, 4, 10, 11, 17, 13, 17, 16, 4, 16); f.caja(4, 15, 13, 2, R.tela[3]); f.ps(R.azul[3], 5, 5, 5, 6, 5, 7); f.linea(1, 7, 3, 7, R.tela[3]).linea(0, 10, 3, 10, R.tela[3]); },
  fuerte: (f: Lienzo) => { f.poli(R.cobre[3], 3, 15, 4, 8, 8, 3, 11, 4, 10, 8, 14, 8, 17, 11, 16, 16, 8, 17); f.bola(13, 11, 3.6, 3.4, [R.cobre[2], R.cobre[3], R.cobre[4]]); f.linea(8, 9, 10, 12, R.cobre[1]); },
  abrigado: (f: Lienzo) => { f.tabla(3, 5, 14, 5, R.rojo, 2, 2); f.tabla(10, 9, 5, 9, R.rojo, 2); f.ps(R.tela[3], 5, 7, 8, 7, 11, 7, 14, 7); f.caja(10, 16, 5, 1, R.tela[3]); },
  mochila: (f: Lienzo) => { f.tabla(4, 6, 13, 12, R.cuero, 2, 2); f.linea(7, 5, 8, 3, R.cuero[1], 2).linea(13, 5, 12, 3, R.cuero[1], 2).caja(8, 2, 5, 2, R.cuero[1]); f.tabla(4, 6, 13, 6, R.cuero, 3, 2); f.tabla(7, 12, 7, 5, R.cuero, 1); f.caja(9, 10, 3, 3, R.oro[3]).p(10, 12, R.oro[1]); },
  construir: (f: Lienzo) => { f.pega(enMano('martillo', 3, -.8), -18, -12); },
  hoja: (f: Lienzo) => { f.tabla(4, 3, 12, 14, R.hueso, 3); f.bola(4.5, 4, 2, 2, R.hueso).bola(15.5, 16, 2, 2, R.hueso); for (const y of [6, 9, 12]) f.linea(7, y, 13 - (y === 12 ? 3 : 0), y, R.cuero[1]); },
  barco: (f: Lienzo) => { f.poli(R.madera[2], 2, 13, 18, 13, 15, 18, 5, 18).caja(2, 13, 16, 1, R.madera[4]); f.caja(10, 2, 1, 11, R.madera[3]); f.poli(R.tela[3], 12, 3, 18, 11, 12, 11).poli(R.tela[2], 9, 4, 9, 11, 3, 11); },
  mapa: (f: Lienzo) => { f.poli(R.hueso[3], 2, 5, 7, 3, 7, 15, 2, 17).poli(R.hueso[2], 7, 3, 13, 5, 13, 17, 7, 15).poli(R.hueso[3], 13, 5, 18, 3, 18, 15, 13, 17); f.ps(R.rojo[2], 14, 8, 16, 8, 15, 9, 14, 10, 16, 10); for (const [x, y] of [[4, 12], [6, 11], [8, 10], [10, 11], [12, 10]]) f.p(x, y, R.madera[1]); },
  amigos: (f: Lienzo) => { for (const [x, y, K] of [[6, 8, R.azul], [14, 8, R.rojo]] as const) { f.tabla(x - 4, y + 3, 9, 7, K, 2, 2); f.bola(x + .5, y, 3.4, 3.4, [hex('#eab083'), hex('#ffd3a8')]); f.tabla(x - 3, y - 6, 7, 4, R.tela, 3); } },
  cuenta: (f: Lienzo) => { f.tabla(4, 12, 12, 6, R.rojo, 2, 2); f.bola(10, 8.5, 4.4, 4.2, [hex('#eab083'), hex('#ffd3a8')]); f.tabla(5, 1, 10, 5, R.tela, 3); },
  nube: (f: Lienzo) => { f.bola(6, 12, 5, 4, R.tela).bola(14, 12, 5, 4, R.tela).bola(10, 9, 5.5, 5, R.tela, { sube: .3 }); f.caja(5, 13, 10, 3, R.tela[2]); },
  ajustes: (f: Lienzo) => { for (let k = 0; k < 8; k++) { const g = k * Math.PI / 4; f.linea(10 + Math.cos(g) * 5, 10 + Math.sin(g) * 5, 10 + Math.cos(g) * 7.5, 10 + Math.sin(g) * 7.5, R.hierro[2], 3); } f.bola(10, 10, 6, 6, R.hierro).bola(10, 10, 2.4, 2.4, [TINTA], { trama: 0 }); },
  pausa: (f: Lienzo) => { f.tabla(5, 4, 4, 12, R.tela, 3, 0).tabla(11, 4, 4, 12, R.tela, 3, 0); },
  sigue: (f: Lienzo) => { f.poli(R.tela[3], 6, 3, 16, 10, 6, 17).linea(6, 4, 14, 10, R.tela[4]); },
  cierra: (f: Lienzo) => { f.linea(5, 5, 14, 14, R.tela[3], 3).linea(14, 5, 5, 14, R.tela[3], 3); },
  bien: (f: Lienzo) => { f.linea(4, 10, 8, 14, R.hoja[4], 3).linea(8, 14, 16, 5, R.hoja[4], 3); },
  candado: (f: Lienzo) => { f.linea(6, 9, 6, 6, R.hierro[2], 2).linea(13, 9, 13, 6, R.hierro[2], 2).linea(7, 4, 12, 4, R.hierro[3], 2); f.tabla(4, 9, 12, 9, R.oro, 2); f.caja(9, 12, 2, 4, TINTA); },
  quitar: (f: Lienzo) => { f.caja(4, 6, 12, 2, R.rojo[3]).caja(8, 4, 4, 2, R.rojo[2]); f.tabla(5, 8, 10, 10, R.rojo, 2); for (const x of [7, 10, 12]) f.caja(x, 10, 1, 6, R.rojo[0]); },
  lapiz: (f: Lienzo) => { for (let k = 0; k < 9; k++) f.caja(6 + k, 12 - k, 3, 3, R.trigo[k % 2 ? 3 : 2]); f.ps(R.trigo[4], 6, 12, 7, 11, 8, 10, 9, 9, 10, 8, 11, 7, 12, 6, 13, 5); f.caja(14, 2, 4, 4, R.rojo[3]).caja(13, 4, 2, 2, R.hierro[3]); f.poli(R.hueso[3], 4, 16, 5, 12, 8, 15); f.caja(3, 16, 2, 2, TINTA); },
  gira: (f: Lienzo) => { for (let k = 0; k < 26; k++) { const a = .6 + k * .2; f.caja(Math.round(9 + Math.cos(a) * 6), Math.round(9 + Math.sin(a) * 6), 3, 3, R.tela[3]); } f.poli(R.tela[3], 11, 8, 19, 8, 15, 14); },
  mano: (f: Lienzo) => { const K = [hex('#8a4a35'), hex('#c07a53'), hex('#eab083'), hex('#ffd3a8'), hex('#ffe7c8')]; f.tabla(5, 8, 10, 8, K, 2, 2); for (const [x, y] of [[5, 4], [8, 2], [11, 3]]) f.tabla(x, y, 3, 8, K, 3, 0); f.tabla(14, 6, 3, 6, K, 2, 1).tabla(3, 8, 3, 5, K, 2, 1); f.tabla(5, 15, 10, 4, R.rojo, 2, 0); },
  golpe: (f: Lienzo) => { f.pega(enMano('espada', 3, -.8), -18, -12); },
  sonido: (f: Lienzo) => { f.poli(R.tela[3], 3, 8, 7, 8, 11, 4, 11, 16, 7, 12, 3, 12); f.linea(14, 7, 15, 10, R.oro[3], 2).linea(15, 10, 14, 13, R.oro[3], 2); },
  ver: (f: Lienzo) => { f.tabla(3, 4, 14, 10, R.azul, 2); f.caja(5, 6, 10, 6, R.azul[3]); f.caja(8, 14, 4, 2, R.hierro[2]).caja(6, 16, 8, 2, R.hierro[3]); },
  control: (f: Lienzo) => { f.tabla(2, 6, 16, 9, R.noche, 3, 2); f.caja(5, 10, 5, 1, R.tela[3]).caja(7, 8, 1, 5, R.tela[3]); f.caja(12, 11, 2, 2, R.rojo[3]).caja(14, 8, 2, 2, R.oro[3]); },
} as const;
export type Signo = keyof typeof SIGNOS;
/** Recorta lo vacío y achica hasta que quepa en 20 × 20, para usar una figura grande como icono. */
function chico(g: Lienzo): Lienzo {
  let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.lee(x, y) >>> 24 === 255) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const w = x1 - x0 + 1, h = y1 - y0 + 1, lado = Math.max(w, h, 20), f = new Lienzo(lado, lado, lado / 2, lado / 2); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = g.lee(x0 + x, y0 + y); if (c >>> 24 === 255) f.p(Math.floor((lado - w) / 2) + x, Math.floor((lado - h) / 2) + y, c); } return f;
}
export const icono = (q: string): Lienzo => {
  const [tipo, n, k] = q.split(':'); if (tipo === 'cosa') { const f = nuevo(); COSA[n as Cosa](f); return cierra(f); } if (tipo === 'signo') { const f = nuevo(); SIGNOS[n as Signo](f); return cierra(f); }
  if (tipo === 'util') { const nivel = Math.max(1, +k); if (n === 'armadura') { const f = nuevo(), M = nivel === 3 ? R.hierro : R.cobre; f.tabla(5, 5, 10, 12, M, 3, 2); f.tabla(2, 4, 5, 5, M, 3, 1).tabla(13, 4, 5, 5, M, 2, 1); f.caja(8, 4, 4, 3, TINTA); f.linea(10, 8, 10, 15, M[1]).linea(6, 12, 13, 12, M[2]); return cierra(f); } return chico(enMano(({ hacha: 'hacha', pico: 'pico', lanza: 'lanza', cana: 'pesca', espada: 'espada' } as const)[n as Exclude<Util, 'armadura'>], n === 'cana' ? 1 : nivel, -.8)); }
  const P: Record<Pieza, () => Lienzo> = { piso: () => cosas.piso(1), pared: () => cosas.pared(0, 1), puerta: () => cosas.puerta(false, 10), fogata: () => cosas.fogata(1), cama: () => cosas.cama(), trigal: () => cosas.trigal(3), horno: () => cosas.horno(0), barco: () => cosas.barco(), trampa: () => cosas.trampa(), platanar: () => cosas.platanar(3), banco: () => cosas.banco(), cofre: () => cosas.cofre(), mesa: () => cosas.mesa(), silla: () => cosas.silla(), fragua: () => cosas.fragua(0) };
  return chico(P[n as Pieza]());
};
export const COSAS_CON_ICONO = Object.keys(COSA) as Cosa[];
