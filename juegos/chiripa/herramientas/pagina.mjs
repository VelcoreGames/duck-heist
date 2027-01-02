// Pone los mosaicos, las caras y los retos en la página de Chiripa (sitio/paginas/chiripa.html, entre sus marcas, y sitio/codigo/chiripa.js) y dibuja su cartel, con los mismos dibujos, nombres y colores del juego.
// Uso: node juegos/chiripa/herramientas/pagina.mjs. Si cambia el cartel, súbele el número aquí y en sitio/juegos.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AMARILLO, MARCA } from '../src/dibujos/marca.ts';
import { ICONO } from '../src/dibujos/juegos.ts';
import { CARAS } from '../src/dibujos/caras.ts';
import { BOLSAS } from '../src/reto.ts';
import { GRUPOS, juegoDe } from './lista.mjs';

const de = r => fileURLToPath(new URL(r, import.meta.url)), SITIO = de('../../../sitio/');

const EN = { ajedrez: 'Chess', damas: 'Checkers', chinas: 'Chinese checkers', domino: 'Dominoes', cuatro: 'Four in a row', reversi: 'Flip', naval: 'Sea battle', timbiriche: 'Dots and boxes', gato: 'Tic-tac-toe', cinco: 'Five in a row', molino: 'Mill', mancala: 'Mancala', backgammon: 'Backgammon', ultima: 'Last card', conquian: 'Conquián', rummy: 'Rummy 500', poker: 'Poker', veintiuna: 'Twenty-one', brisca: 'Brisca', escoba: 'Escoba', siete: 'Seven and a half', dudo: 'Liar’s dice', burro: 'Donkey', mentirosa: 'Liar', presidente: 'President', piedad: 'No mercy', solitario: 'Solitaire', spider: 'Spider', blanca: 'Free cells', trece: 'Thirteens', picos: 'Three peaks', sudoku: 'Sudoku', minas: 'Mine finder', dosmil: '2048', nono: 'Hidden picture', quince: 'Fifteen', hanoi: 'Tower of Hanoi', senku: 'Jump and clear', secreta: 'Secret word', sopa: 'Word search', adivina: 'Guess the word', bloques: 'Blocks', mahjong: 'Mahjong', tubos: 'Sort the colors', memoria: 'Memory', repite: 'Repeat the tune' };
const GEN = { tableros: 'Boards', cartas: 'Cards', solitarios: 'Solitaire', pensar: 'Puzzles', palabras: 'Words', mana: 'Eye and hand' };
const par = (es, en) => es === en ? es : `[[${es}||${en}]]`;

// Lo mismo que el menú del juego: el título ocupa lo que sobra del renglón y los mosaicos van en damero.
const ocupa = (n, col) => col - (n % col), tono = (k, n, col) => { const c = k + ocupa(n, col); return (Math.floor(c / col) + (c % col)) % 2; };
const mosaicos = GRUPOS.map(({ g, corto, l }) => `<section class="ch-piso ch-${g}" style="--s3:${ocupa(l.length, 3)};--s6:${ocupa(l.length, 6)};--s9:${ocupa(l.length, 9)}"><h3 class="a${ocupa(l.length, 3)} b${ocupa(l.length, 9)}">${par(corto, GEN[g])}<small>${l.length} [[juegos||games]]</small></h3>${l.map((id, k) => `<a class="losa" href="/chiripa/?juego=${id}" data-id="${id}"${[3, 6, 9].map(c => tono(k, l.length, c) ? ` data-t${c}` : '').join('')}><svg viewBox="0 0 100 100" aria-hidden="true">${ICONO[id]}</svg><b>${par(juegoDe(id).t, EN[id] ?? (() => { throw new Error(`Falta el inglés de ${id}`); })())}</b></a>`).join('')}</section>`).join('\n');
/** Cambia lo que va entre la marca y su fin. */
const entre = (archivo, abre, cierra, nuevo) => { const t = readFileSync(archivo, 'utf8'), i = t.indexOf(abre), j = t.indexOf(cierra); if (i < 0 || j < i) throw new Error(`A ${archivo} le falta ${abre}`); writeFileSync(archivo, `${t.slice(0, i + abre.length)}\n${nuevo}\n${t.slice(j)}`); };
const pagina = `${SITIO}paginas/chiripa.html`;
entre(pagina, '<!-- mosaicos: los pone herramientas/pagina.mjs -->', '<!-- mosaicos: fin -->', mosaicos);
entre(pagina, '<!-- caras: las pone herramientas/pagina.mjs -->', '<!-- caras: fin -->', Object.values(CARAS).map(c => `<svg viewBox="0 0 100 100">${c.d}</svg>`).join(''));
entre(`${SITIO}codigo/chiripa.js`, '  /* retos: los pone herramientas/pagina.mjs */', '  /* retos: fin */', `  const BOLSAS = ${JSON.stringify(BOLSAS.map(b => b.map(([id]) => id)))};`);

const css = readFileSync(de('../src/casa.css'), 'utf8'), color = (g, otro) => css.match(new RegExp(`^\\.g-${g} \\{.*?--${otro ? 'otro' : 'fondo'}: (#\\w+)`, 'm'))[1];
const LADO = [['ajedrez', 'tableros', 2, 0], ['poker', 'cartas', 3, 0], ['sudoku', 'pensar', 2, 1], ['solitario', 'solitarios', 3, 1], ['bloques', 'mana', 0, 2], ['domino', 'tableros', 1, 2], ['secreta', 'palabras', 2, 2], ['brisca', 'cartas', 3, 2], ['blanca', 'solitarios', 0, 3], ['senku', 'pensar', 1, 3], ['mahjong', 'mana', 2, 3], ['damas', 'tableros', 3, 3], ['minas', 'pensar', 0, 4], ['ultima', 'cartas', 1, 4], ['picos', 'solitarios', 2, 4], ['memoria', 'mana', 3, 4]];
writeFileSync(`${SITIO}media/chiripa/cartel-v3.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 370"><path fill="#eef1ec" d="M0 0h300v370H0z"/><path fill="${AMARILLO}" d="M1.500 1.500h147v147h-147z"/><g transform="translate(15 15) scale(1.2)">${MARCA}</g>${LADO.map(([id, g, x, y]) => { const c = color(g, (x + y) % 2); return `<g transform="translate(${x * 75 + 1.5} ${y * 75 + 1.5})"><path fill="${c}" d="M0 0h72v72H0z"/><g transform="translate(10 10) scale(.52)">${ICONO[id]}</g></g>`; }).join('')}</svg>\n`);
console.log(`${GRUPOS.reduce((a, x) => a + x.l.length, 0)} mosaicos y el cartel, listos`);
