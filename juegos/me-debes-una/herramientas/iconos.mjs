// Saca los iconos en PNG, los del sitio y los de la app de Android, a partir de publico/icono-v2.svg. Si cambia el dibujo, sube el número en todos los nombres: los celulares guardan el icono anterior. Uso: node juegos/me-debes-una/herramientas/iconos.mjs (necesita Playwright)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url)), PUBLICO = join(AQUI, '../publico'), RES = join(AQUI, '../android/app/src/main/res');
const svg = readFileSync(join(PUBLICO, 'icono-v2.svg'), 'utf8');
// Sin esquinas redondas, porque el celular le da su propia forma. "Completo" lleva además aire alrededor, por si lo recorta en círculo.
const cuadrado = svg.replace('rx="22" ', '');
const completo = cuadrado.replace('viewBox="0 0 100 100"', 'viewBox="-9 -9 118 118"').replace('<rect width="100" height="100"', '<rect x="-9" y="-9" width="118" height="118"');

// Para Android: solo las cartas, sin fondo. El frente del icono lleva más aire porque el sistema recorta la orilla.
const cartas = svg.replace(/<rect width="100"[^>]*>/, '');
const frente = cartas.replace('viewBox="0 0 100 100"', 'viewBox="-38.5 -38.5 177 177"');

const navegador = await chromium.launch();
const p = await navegador.newPage();
for (const [archivo, lado, dibujo] of [
  [join(PUBLICO, 'icono-v2-192.png'), 192, svg], [join(PUBLICO, 'icono-v2-512.png'), 512, svg], [join(PUBLICO, 'icono-v2-completo-512.png'), 512, completo], [join(PUBLICO, 'icono-v2-iphone.png'), 180, cuadrado],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, svg], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, frente], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, cartas],
]) {
  await p.setViewportSize({ width: lado, height: lado });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${dibujo}`);
  await p.screenshot({ path: archivo, omitBackground: true });
}
await navegador.close();
