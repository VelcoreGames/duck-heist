import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Me Debes Una se compila aparte de Duck Heist y queda en dist/me-debes-una/.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/me-debes-una/',
  publicDir: 'publico',
  plugins: [react()],
  build: {
    outDir: fileURLToPath(new URL('../../dist/me-debes-una', import.meta.url)),
    emptyOutDir: true,
  },
});
