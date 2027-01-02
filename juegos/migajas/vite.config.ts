import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const ruta = (r: string) => fileURLToPath(new URL(r, import.meta.url)), lee = (r: string) => readFileSync(ruta(r), 'utf8');
// Cómo se llama y dónde vive: todo sale de juego.json. La versión, la misma para la página y la app de Android, sale de app.json.
const JUEGO = JSON.parse(lee('juego.json')) as { nombre: string; ruta: string; lema: string; descripcion: string };
const APP = JSON.parse(lee('app.json')) as { nombre: string; archivo: string };
const manifiesto = () => JSON.stringify({
  id: JUEGO.ruta, name: JUEGO.nombre, short_name: JUEGO.nombre, description: JUEGO.descripcion, lang: 'es-MX', start_url: JUEGO.ruta, scope: JUEGO.ruta,
  display: 'fullscreen', orientation: 'landscape', display_override: ['fullscreen', 'standalone'], background_color: '#1a120e', theme_color: '#1a120e', categories: ['games'],
  icons: [['icono-v2-192.png', '192x192'], ['icono-v2-512.png', '512x512'], ['icono-v2-completo-512.png', '512x512', 'maskable']].map(([f, sizes, purpose]) => ({ src: JUEGO.ruta + f, sizes, type: 'image/png', ...(purpose && { purpose }) })),
}, null, 2);

const nombres = (): Plugin => ({
  name: 'mg-nombres',
  transformIndexHtml: { order: 'pre', handler: t => t.replace(/%(nombre|ruta|lema|descripcion)%/g, (_, k: keyof typeof JUEGO) => JUEGO[k]) },
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifiesto() }); },
  // Al programar no está el sitio: aquí se le presta su archivo de la cuenta.
  configureServer(s) {
    s.middlewares.use((q, r, sigue) => {
      if (q.url === '/cuenta.js') { r.setHeader('Content-Type', 'text/javascript'); r.end(lee('../../sitio/codigo/cuenta-velcore.js')); }
      else if (q.url === '/velcore-cloud.json') { r.setHeader('Content-Type', 'application/json'); r.end(lee('../../public/velcore-cloud.json')); }
      else if (q.url === `${JUEGO.ruta}manifest.webmanifest`) { r.setHeader('Content-Type', 'application/manifest+json'); r.end(manifiesto()); } else sigue();
    });
  },
});

// Escribe version.json para que quien tenga el juego abierto, o la app instalada, sepa que hay algo nuevo.
const version = (): Plugin => ({
  name: 'mg-version', apply: 'build', enforce: 'post',
  generateBundle(_, bundle) {
    const web = Object.values(bundle).filter(f => (f.type === 'chunk' ? f.isEntry : f.fileName.endsWith('.css'))).map(f => basename(f.fileName)).sort().join(' ');
    // Todo lo que hay que tener guardado para jugar sin internet (ver publico/sw.js).
    this.emitFile({ type: 'asset', fileName: 'archivos.json', source: JSON.stringify(Object.keys(bundle).filter(f => f.startsWith('assets/')).map(f => basename(f)).sort()) });
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: APP.nombre, web, app: existsSync(ruta(`publico/descargas/${APP.archivo}`)) ? APP : null }) });
  },
});

export default defineConfig({
  root: ruta('.'),
  base: JUEGO.ruta,
  publicDir: 'publico',
  define: { __VERSION__: JSON.stringify(APP.nombre), __NOMBRE__: JSON.stringify(JUEGO.nombre), __LEMA__: JSON.stringify(JUEGO.lema) },
  plugins: [react(), nombres(), version()],
  build: { outDir: ruta(`../../dist${JUEGO.ruta}`), emptyOutDir: true },
});
