/**
 * Cómo se ve cada juego en el escenario del inicio. Un juego que no esté aquí sale con su cartel y sus colores.
 *   fondo, tinta: colores de su escena. luz: un segundo color para el fondo.
 *   titulo: su nombre dibujado (si no, sale escrito).
 *   video: archivo de sitio/media/inicio, sin extensión, de unos 10 segundos y 1280 × 720.
 *   celes: tres celulares. Cada uno es un video (con su .webp) o una imagen. Los de Zafo son la misma partida: los graba sitio/herramientas/zafo-partida.mjs.
 * El catálogo también usa estos videos: salen sobre el cartel que señalas.
 */
export const ESCENAS = {
  'duck-heist': { fondo: '#14122e', tinta: '#fff', video: 'duck-heist-v1', titulo: '<img class="px" src="/media/dh-logo-v6.png" width="564" height="84" alt="">' },
  zafo: { fondo: '#241631', luz: '#5b2f8f', tinta: '#fff', logo: true, celes: ['zafo/partida-ana-v1', 'zafo/partida-beto-v1', 'zafo/partida-lupe-v1'] },
  retumbo: { fondo: '#0f1a1c', tinta: '#fff6e6', video: 'retumbo-v2', titulo: '<svg viewBox="0 0 525 84"><use href="#m-ret"/></svg>' },
  forjalma: { fondo: '#1c0a1c', tinta: '#fff3dc', video: 'forjalma-v4', titulo: '<img class="px" src="/media/forj-nombre-v4.webp" width="255" height="65" alt="">' },
  migajas: { fondo: '#1a120e', luz: '#3a2a16', tinta: '#f6e7c8', video: 'migajas-v3', titulo: '<img class="px" src="/media/migajas/nombre-v2.png" width="432" height="104" alt="">' },
  chiripa: { fondo: '#f2b632', luz: '#ffd56b', tinta: '#12302b', clara: true, titulo: '<span class="t-chiripa">Ch<b>¡</b>r<b>!</b>pa</span>', celes: ['chiripa/juega-solitario-v1', 'chiripa/juega-piedad-v1', 'chiripa/juega-cuatro-v1'] },
};
