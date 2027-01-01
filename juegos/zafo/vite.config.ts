import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const ruta = (r: string) => fileURLToPath(new URL(r, import.meta.url));
// Una sola versión para todo: el juego en el navegador del celular y la app de Android (ver herramientas/version.mjs).
const APP = JSON.parse(readFileSync(ruta('app.json'), 'utf8')) as { nombre: string; archivo: string };

// Escribe version.json para que quien tenga el juego abierto, o la app instalada, sepa que hay algo nuevo.
const version = (): Plugin => ({
  name: 'mdu-version', apply: 'build', enforce: 'post',
  generateBundle(_, bundle) {
    const web = Object.values(bundle).filter(f => (f.type === 'chunk' ? f.isEntry : f.fileName.endsWith('.css'))).map(f => basename(f.fileName)).sort().join(' ');
    // Todo lo que hay que tener guardado para jugar sin internet (ver publico/sw.js).
    this.emitFile({ type: 'asset', fileName: 'archivos.json', source: JSON.stringify(Object.keys(bundle).filter(f => f.startsWith('assets/')).map(f => basename(f)).sort()) });
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: APP.nombre, web, app: existsSync(ruta(`publico/descargas/${APP.archivo}`)) ? APP : null }) });
  },
});

/**
 * El juego se llamaba Me Debes Una y vivía en /me-debes-una/. Esa dirección tiene que seguir abriendo siempre: está en invitaciones
 * ya mandadas, en la app 1.2 y en iconos de pantallas de inicio. Es la misma página, con sus archivos en /zafo/ (ver src/casa.ts).
 */
const direccionDeAntes = (): Plugin => ({
  name: 'mdu-direccion-de-antes', apply: 'build', enforce: 'post',
  writeBundle({ dir }) {
    const antes = join(dir!, '../me-debes-una'), copia = (f: string, cambia = (t: string) => t) => writeFileSync(join(antes, f), cambia(readFileSync(join(dir!, f), 'utf8')));
    mkdirSync(antes, { recursive: true });
    copia('index.html', t => t.replace('href="/zafo/manifest.webmanifest"', 'href="/me-debes-una/manifest.webmanifest"'));
    // Con otro id, inicio o alcance, el celular creería que es otra app y no actualizaría la que ya tiene.
    copia('manifest.webmanifest', t => JSON.stringify({ ...JSON.parse(t), id: '/me-debes-una/', start_url: '/me-debes-una/', scope: '/me-debes-una/' }, null, 2) + '\n');
    copia('sw.js');
    copia('version.json');
  },
});

// Zafo se compila aparte de Duck Heist y queda en dist/zafo/.
export default defineConfig({
  root: ruta('.'),
  base: '/zafo/',
  publicDir: 'publico',
  define: { __VERSION_ZAFO__: JSON.stringify(APP.nombre) },
  plugins: [react(), version(), direccionDeAntes()],
  build: {
    outDir: ruta('../../dist/zafo'),
    emptyOutDir: true,
  },
});
