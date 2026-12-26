import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const ruta = (r: string) => fileURLToPath(new URL(r, import.meta.url));

// Escribe version.json para que quien tenga el juego abierto, o la app instalada, sepa que hay algo nuevo.
const version = (): Plugin => ({
  name: 'mdu-version', apply: 'build', enforce: 'post',
  generateBundle(_, bundle) {
    const web = Object.values(bundle).filter(f => (f.type === 'chunk' ? f.isEntry : f.fileName.endsWith('.css'))).map(f => basename(f.fileName)).sort().join(' ');
    const app = JSON.parse(readFileSync(ruta('app.json'), 'utf8')) as { archivo: string };
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ web, app: existsSync(ruta(`publico/descargas/${app.archivo}`)) ? app : null }) });
  },
});

// Me Debes Una se compila aparte de Duck Heist y queda en dist/me-debes-una/.
export default defineConfig({
  root: ruta('.'),
  base: '/me-debes-una/',
  publicDir: 'publico',
  plugins: [react(), version()],
  build: {
    outDir: ruta('../../dist/me-debes-una'),
    emptyOutDir: true,
  },
});
