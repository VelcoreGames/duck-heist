// Pone los 39 mosaicos en la página de Chiripa (sitio/paginas/chiripa.html, entre sus dos marcas) y dibuja su cartel, con los mismos dibujos, nombres y colores del juego.
// Uso: node juegos/chiripa/herramientas/pagina.mjs. Si cambia el cartel, súbele el número aquí y en sitio/juegos.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { MARCA } from '../src/dibujos/marca.ts';
import { DIBUJO } from '../src/dibujos/juegos.ts';
import { trazo } from '../src/dibujos/trazo.ts';

const de = r => fileURLToPath(new URL(r, import.meta.url)), SITIO = de('../../../sitio/');
globalThis.location ??= { search: '' }; globalThis.matchMedia ??= () => ({ matches: false });
const { code } = { code: buildSync({ entryPoints: [de('../src/textos.ts')], bundle: true, format: 'esm', write: false, logLevel: 'error' }).outputFiles[0].text };
const { GRUPOS, juegoDe } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

const EN = { ajedrez: 'Chess', damas: 'Checkers', chinas: 'Chinese checkers', domino: 'Dominoes', cuatro: 'Four in a row', reversi: 'Flip', naval: 'Sea battle', timbiriche: 'Dots and boxes', gato: 'Tic-tac-toe', cinco: 'Five in a row', molino: 'Mill', mancala: 'Mancala', backgammon: 'Backgammon', ultima: 'Last card', conquian: 'Conquián', poker: 'Poker', veintiuna: 'Twenty-one', brisca: 'Brisca', escoba: 'Escoba', solitario: 'Solitaire', spider: 'Spider', blanca: 'Free cells', trece: 'Thirteens', picos: 'Three peaks', sudoku: 'Sudoku', minas: 'Mine finder', dosmil: '2048', nono: 'Hidden picture', quince: 'Fifteen', hanoi: 'Tower of Hanoi', senku: 'Jump and clear', secreta: 'Secret word', sopa: 'Word search', adivina: 'Guess the word', bloques: 'Blocks', mahjong: 'Mahjong', tubos: 'Sort the colors', memoria: 'Memory', repite: 'Repeat the tune' };
const GEN = { tableros: 'Boards', cartas: 'Cards', solitarios: 'Solitaire', pensar: 'Puzzles', palabras: 'Words', mana: 'Eye and hand' };
const TONO = { h: 'h', n: 'n', c: 'c', f: 'f' }, par = (es, en) => es === en ? es : `[[${es}||${en}]]`;
const trazos = (d, color) => d.map(c => { if (typeof c !== 'string') return `<g transform="translate(${c.x} ${c.y}) rotate(${c.g}) scale(${c.e})">${trazos(c.n, color)}</g>`; const t = trazo(c), v = color(TONO[t.tono]); return `<path d="${t.d}" ${t.grosor ? `style="fill:none;stroke:${v};stroke-width:${t.grosor};stroke-linecap:round;stroke-linejoin:round"` : `style="fill:${v}"`}/>`; }).join('');

// Lo mismo que el menú del juego: el título ocupa lo que sobra del renglón y los mosaicos van en damero.
const ocupa = (n, col) => col - (n % col), tono = (k, n, col) => { const c = k + ocupa(n, col); return (Math.floor(c / col) + (c % col)) % 2; };
const mosaicos = GRUPOS.map(({ g, corto, l }) => `<section class="ch-piso ch-${g}" style="--s3:${ocupa(l.length, 3)};--s6:${ocupa(l.length, 6)};--s9:${ocupa(l.length, 9)}"><h3 class="a${ocupa(l.length, 3)} b${ocupa(l.length, 9)}">${par(corto, GEN[g])}</h3>${l.map((id, k) => `<a class="losa" href="/chiripa/?juego=${id}" data-id="${id}"${[3, 6, 9].map(c => tono(k, l.length, c) ? ` data-t${c}` : '').join('')}><svg viewBox="0 0 100 100" aria-hidden="true">${trazos(DIBUJO[id], t => `var(--${t})`)}</svg><b>${par(juegoDe(id).t, EN[id] ?? (() => { throw new Error(`Falta el inglés de ${id}`); })())}</b></a>`).join('')}</section>`).join('\n');
const pagina = `${SITIO}paginas/chiripa.html`, [antes, , despues] = readFileSync(pagina, 'utf8').split(/<!-- mosaicos:.*?-->/);
if (despues === undefined) throw new Error('A sitio/paginas/chiripa.html le faltan las dos marcas de los mosaicos');
writeFileSync(pagina, `${antes}<!-- mosaicos: los pone herramientas/pagina.mjs -->\n${mosaicos}\n<!-- mosaicos: fin -->${despues}`);

const css = readFileSync(de('../src/casa.css'), 'utf8'), color = (g, claro) => { const r = css.match(new RegExp(`^\\.g-${g} \\{(.*)\\}`, 'm'))[1], v = n => r.match(new RegExp(`--${claro ? 'p-' : ''}${n}: (#\\w+)`))[1]; return { h: v('hondo'), n: v('oscuro'), c: v('claro'), f: v('fondo') }; };
const LADO = [['ajedrez', 'tableros', 2, 0], ['poker', 'cartas', 3, 0], ['sudoku', 'pensar', 2, 1], ['solitario', 'solitarios', 3, 1], ['bloques', 'mana', 0, 2], ['domino', 'tableros', 1, 2], ['secreta', 'palabras', 2, 2], ['brisca', 'cartas', 3, 2], ['blanca', 'solitarios', 0, 3], ['senku', 'pensar', 1, 3], ['mahjong', 'mana', 2, 3], ['damas', 'tableros', 3, 3], ['minas', 'pensar', 0, 4], ['ultima', 'cartas', 1, 4], ['picos', 'solitarios', 2, 4], ['memoria', 'mana', 3, 4]];
writeFileSync(`${SITIO}media/chiripa/cartel-v1.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 370"><path fill="#eef1ec" d="M0 0h300v370H0z"/><g transform="translate(-4.500 -4.500) scale(1.56)">${MARCA}</g>${LADO.map(([id, g, x, y]) => { const c = color(g, (x + y) % 2); return `<g transform="translate(${x * 75 + 1.5} ${y * 75 + 1.5})"><path fill="${c.f}" d="M0 0h72v72H0z"/><g transform="translate(13 13) scale(.46)">${trazos(DIBUJO[id], t => c[t])}</g></g>`; }).join('')}</svg>\n`);
console.log('39 mosaicos y el cartel, listos');
