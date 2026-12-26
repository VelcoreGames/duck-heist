// Saca los iconos en PNG, los del sitio y los de la app de Android, a partir de publico/icono.svg. Uso: node juegos/me-debes-una/herramientas/iconos.mjs (necesita Playwright)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url)), PUBLICO = join(AQUI, '../publico'), RES = join(AQUI, '../android/app/src/main/res');
const svg = readFileSync(join(PUBLICO, 'icono.svg'), 'utf8');
// "Completo": sin esquinas redondas y con aire alrededor, porque el celular le da su propia forma.
const completo = svg.replace('rx="22" ', '').replace('viewBox="0 0 100 100"', 'viewBox="-9 -9 118 118"').replace('<rect width="100" height="100"', '<rect x="-9" y="-9" width="118" height="118"');

// Para Android: solo la carta, sin fondo. El frente del icono lleva más aire porque el sistema recorta la orilla.
const carta = svg.replace(/<rect width="100"[^>]*>/, '');
const frente = carta.replace('viewBox="0 0 100 100"', 'viewBox="-38.5 -38.5 177 177"');

const navegador = await chromium.launch();
const p = await navegador.newPage();
for (const [archivo, lado, dibujo] of [
  [join(PUBLICO, 'icono-192.png'), 192, svg], [join(PUBLICO, 'icono-512.png'), 512, svg], [join(PUBLICO, 'icono-completo-512.png'), 512, completo], [join(PUBLICO, 'icono-iphone.png'), 180, completo],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, svg], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, frente], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, carta],
]) {
  await p.setViewportSize({ width: lado, height: lado });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${dibujo}`);
  await p.screenshot({ path: archivo, omitBackground: true });
}
await navegador.close();
