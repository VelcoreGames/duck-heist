// Los grupos y los nombres de los juegos, tomados de src/textos.ts, para usarlos fuera del navegador: la página del sitio y sus pruebas.
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

globalThis.location ??= { search: '' }; globalThis.matchMedia ??= () => ({ matches: false });
const codigo = buildSync({ entryPoints: [fileURLToPath(new URL('../src/textos.ts', import.meta.url))], bundle: true, format: 'esm', write: false, logLevel: 'error' }).outputFiles[0].text;
export const { GRUPOS, JUEGOS, juegoDe } = await import(`data:text/javascript;base64,${Buffer.from(codigo).toString('base64')}`);
