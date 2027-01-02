/**
 * Junta los iconos de los juegos en un solo archivo para la página de Zafo: cada uno es un <symbol> con el id del juego.
 * Cuando cambie un icono: súbele el número al archivo aquí y en sitio/piezas.mjs, y corre `node juegos/zafo/herramientas/iconos-pagina.mjs`.
 */
import { writeFileSync } from 'node:fs';
import { ICONO } from '../src/dibujos/iconos.ts';

const sale = new URL('../../../sitio/media/zafo/iconos-v2.svg', import.meta.url);
writeFileSync(sale, `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(ICONO).map(([id, d]) => `<symbol id="${id}" viewBox="0 0 100 100">${d}</symbol>`).join('')}</svg>\n`);
console.log(Object.keys(ICONO).length, 'iconos');
