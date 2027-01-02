// Saca los dibujos de la letra de Forjalma (la misma del usuario) a fuente.json. Uso: node herramientas/fuente.mjs <06-texto-ui.js>
import { readFileSync, writeFileSync } from 'node:fs';
const s = readFileSync(process.argv[2], 'utf8'), i = s.indexOf('const GLYPH = (() => {'), j = s.indexOf('})();', i);
const G = new Function(s.slice(i, j + 5) + ';return GLYPH')();
const espejo = (c) => [...c].reverse(); G['→'] = { c: espejo(G['←'].c), w: G['←'].w }; G['−'] = { c: [32, 32, 32, 32, 32], w: 5 }; G['–'] = { c: [32, 32, 32, 32], w: 4 }; G['\u00a0'] = G[' '];
writeFileSync(new URL('fuente.json', import.meta.url), JSON.stringify(Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.c]))));
console.log(Object.keys(G).length, 'letras');
