// El logo de Zafo: cuatro cartas, y la última se zafa. Las letras y los colores están en src/logo.json, que también usa el juego (src/piezas/Logo.tsx).
import { readFileSync } from 'node:fs';

const L = JSON.parse(readFileSync(new URL('../src/logo.json', import.meta.url), 'utf8'));
export const NOCHE = '#241631';
/** Dónde va cada carta: dos y dos para los iconos, o en fila para el nombre. */
const LUGAR = { cuadro: [[-18, -22.5, 0], [18, -22.5, 0], [-18, 22.5, 0], [21, 24.5, 15]], fila: [[0, 0, 0], [35, 0, 0], [70, 0, 0], [112, 3.5, 15]] };
const VISTA = { cuadro: '-35 -44 78 95', fila: '-16.5 -21 149.5 49' };
const n = v => +v.toFixed(2);
const papel = `M${-L.ancho / 2 + L.radio} ${-L.alto / 2}h${L.ancho - 2 * L.radio}a${L.radio} ${L.radio} 0 0 1 ${L.radio} ${L.radio}v${L.alto - 2 * L.radio}a${L.radio} ${L.radio} 0 0 1 ${-L.radio} ${L.radio}h${-(L.ancho - 2 * L.radio)}a${L.radio} ${L.radio} 0 0 1 ${-L.radio} ${-L.radio}v${-(L.alto - 2 * L.radio)}a${L.radio} ${L.radio} 0 0 1 ${L.radio} ${-L.radio}z`;

/** Las cuatro cartas, sin fondo. Con `silueta` quedan de un color y la letra es un hueco: así las pide Android para los avisos. */
export const cartas = (forma, { silueta } = {}) => LUGAR[forma].map(([x, y, giro], i) => {
  const f = L.fichas[i], dibujo = silueta ? `<path fill="${silueta}" fill-rule="evenodd" d="${papel}${f.d}"/>` : `<path fill="${f.fondo}" d="${papel}"/><path fill="${f.tinta}" d="${f.d}"/>`;
  return `<g class="z${i + 1}" transform="translate(${n(x)} ${n(y)})${giro ? ` rotate(${giro})` : ''}"><g>${dibujo}</g></g>`;
}).join('');
const svg = (vista, dentro, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vista}"${extra}>${dentro}</svg>`;
export const logo = (forma, { extra = '', ...o } = {}) => svg(VISTA[forma], cartas(forma, o), extra);
/** El icono: las cuatro cartas sobre la noche. `aire` agranda el fondo, para donde el celular recorta la orilla. */
export const icono = ({ aire = 0, redondo = false, fondo = true, silueta } = {}) => svg(`${-aire} ${-aire} ${100 + 2 * aire} ${100 + 2 * aire}`, `${fondo ? `<rect x="${-aire}" y="${-aire}" width="${100 + 2 * aire}" height="${100 + 2 * aire}"${redondo ? ' rx="22"' : ''} fill="${NOCHE}"/>` : ''}<g transform="translate(${aire ? 47.5 : 48.4} ${aire ? 47.8 : 48.6}) scale(.88)">${cartas('cuadro', { silueta })}</g>`);
