// Saca los iconos en PNG, los del sitio y los de la app de Android, a partir del pollito de sitio/media/pato-frente-v2.png. Si cambia el dibujo, sube el número en todos los nombres: los celulares guardan el icono anterior. Uso: NODE_PATH=$(npm root -g) node movil/herramientas/iconos.mjs (necesita Playwright)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url)), PUBLICO = join(AQUI, '../publico'), RES = join(AQUI, '../android/app/src/main/res');
const pollito = `data:image/png;base64,${readFileSync(join(AQUI, '../../../../sitio/media/pato-frente-v2.png')).toString('base64')}`;
// El dibujo mide 22 × 29 cuadros de 12 px y empieza en (12, 28). Cada icono usa cuadros enteros para que el pixelado salga parejo.
const FONDO = '#17707a', CUADROS = [22, 29];

const navegador = await chromium.launch();
const p = await navegador.newPage();
for (const [archivo, lado, cuadro, arriba, fondo, redondo] of [
  [join(PUBLICO, 'icono-v1-192.png'), 192, 7, 20, FONDO, 42], [join(PUBLICO, 'icono-v1-512.png'), 512, 18, 56, FONDO, 112],
  // "Completo" y el de iPhone van sin esquinas: el celular les da su forma. El completo lleva más aire por si lo recortan en círculo.
  [join(PUBLICO, 'icono-v1-completo-512.png'), 512, 14, 106, FONDO, 0], [join(PUBLICO, 'icono-v1-iphone.png'), 180, 6, 24, FONDO, 0],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, 7, 20, FONDO, 42], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, 10, 116, 'none', 0], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, 20, 30, 'none', 0],
]) {
  await p.setViewportSize({ width: lado, height: lado });
  await p.setContent(`<style>*{margin:0}main{position:relative;width:${lado}px;height:${lado}px;overflow:hidden;background:${fondo};border-radius:${redondo}px}
    i{position:absolute;left:${Math.round((lado - CUADROS[0] * cuadro) / 2)}px;top:${arriba}px;width:${CUADROS[0] * cuadro}px;height:${CUADROS[1] * cuadro}px;image-rendering:pixelated;background:url(${pollito}) ${-cuadro}px ${-28 / 12 * cuadro}px/${288 / 12 * cuadro}px ${376 / 12 * cuadro}px no-repeat}</style><main><i></i></main>`);
  await p.screenshot({ path: archivo, omitBackground: true });
}
await navegador.close();
