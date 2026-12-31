// Saca los iconos del sitio y de la app de Android a partir del logo (logo.mjs). Si cambia el dibujo, sube V: los celulares guardan el icono anterior.
// Uso: node juegos/zafo/herramientas/iconos.mjs (necesita Playwright)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { icono, logo } from './logo.mjs';

const V = 'v3', AVISO = 'v2';
const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url)), PUBLICO = join(AQUI, '../publico'), RES = join(AQUI, '../android/app/src/main/res'), MEDIA = join(AQUI, '../../../sitio/media/zafo');

const redondo = icono({ redondo: true });
// Sin esquinas redondas, porque el celular le da su propia forma. "Completo" lleva además aire alrededor, por si lo recorta en círculo.
const cuadrado = icono(), completo = icono({ aire: 14 });
// Para Android: solo las cartas, sin fondo. El frente del icono lleva más aire porque el sistema recorta la orilla.
const frente = icono({ aire: 34, fondo: false }), portada = icono({ fondo: false });
// La marca de los avisos: el sistema solo usa la silueta y la pinta de su color.
const marca = icono({ aire: -7, fondo: false, silueta: '#fff' });

writeFileSync(join(PUBLICO, `icono-${V}.svg`), redondo + '\n');
writeFileSync(join(PUBLICO, 'logo-cuadro-v1.svg'), logo('cuadro') + '\n');
writeFileSync(join(MEDIA, 'logo-cuadro-v1.svg'), logo('cuadro') + '\n');
writeFileSync(join(MEDIA, `icono-${V}.svg`), redondo + '\n');
const navegador = await chromium.launch();
const p = await navegador.newPage();
for (const [archivo, lado, dibujo] of [
  [join(PUBLICO, `icono-${V}-192.png`), 192, redondo], [join(PUBLICO, `icono-${V}-512.png`), 512, redondo], [join(PUBLICO, `icono-${V}-completo-512.png`), 512, completo], [join(PUBLICO, `icono-${V}-iphone.png`), 180, cuadrado],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, redondo], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, frente], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, portada], [join(PUBLICO, `aviso-${AVISO}.png`), 96, marca], [join(RES, 'drawable-xxxhdpi/ic_aviso.png'), 96, marca],
]) {
  await p.setViewportSize({ width: lado, height: lado });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${dibujo}`);
  await p.screenshot({ path: archivo, omitBackground: true });
}
await navegador.close();
