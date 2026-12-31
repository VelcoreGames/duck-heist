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

// La marca de los avisos: el sistema solo usa la silueta y la pinta de su color.
const tarjeta = giro => `<rect x="28" y="19" width="44" height="62" rx="9" transform="rotate(${giro} 50 96)"`;
const marca = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 108 108"><mask id="m"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/><rect x="24" y="14" width="52" height="72" rx="13" fill="#000"/></mask><g fill="#fff"><g mask="url(#m)">${tarjeta(-24)}/>${tarjeta(24)}/></g><path fill-rule="evenodd" d="M37.5 19h25a8.5 8.5 0 0 1 8.5 8.5v45a8.5 8.5 0 0 1-8.5 8.5h-25a8.5 8.5 0 0 1-8.5-8.5v-45a8.5 8.5 0 0 1 8.5-8.5zM55 27 37 53H48.5L44 73 63 45H51.5z"/></g></svg>`;

const navegador = await chromium.launch();
const p = await navegador.newPage();
for (const [archivo, lado, dibujo] of [
  [join(PUBLICO, 'icono-v2-192.png'), 192, svg], [join(PUBLICO, 'icono-v2-512.png'), 512, svg], [join(PUBLICO, 'icono-v2-completo-512.png'), 512, completo], [join(PUBLICO, 'icono-v2-iphone.png'), 180, cuadrado],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, svg], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, frente], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, cartas], [join(PUBLICO, 'aviso-v1.png'), 96, marca], [join(RES, 'drawable-xxxhdpi/ic_aviso.png'), 96, marca],
]) {
  await p.setViewportSize({ width: lado, height: lado });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${dibujo}`);
  await p.screenshot({ path: archivo, omitBackground: true });
}
await navegador.close();
