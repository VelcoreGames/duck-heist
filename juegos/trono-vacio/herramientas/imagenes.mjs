// Guarda los iconos de la página y de la app, el cartel, el nombre y la imagen del enlace, con los dibujos del juego (escenario.js).
// Uso: NODE_PATH=$(npm root -g) node juegos/trono-vacio/herramientas/imagenes.mjs   (necesita Playwright y Python con Pillow)
// Si cambia una imagen, sube su número aquí y donde se usa (index.html, manifest, sitio/juegos.mjs): los celulares y WhatsApp guardan la anterior.
import { execFileSync } from 'node:child_process'; import { mkdirSync, rmSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), JUEGO = fileURLToPath(new URL('..', import.meta.url)), V = { icono: 'v1', enlace: 'v1', cartel: 'v1', nombre: 'v1', pagina: 'v1' };
const PUB = join(JUEGO, 'publico'), RES = join(JUEGO, 'android/app/src/main/res'), MEDIA = join(JUEGO, '../../sitio/media/trono-vacio');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => { throw e; });
await p.route('http://juego/**', (r) => { const u = new URL(r.request().url()).pathname; return u === '/' ? r.fulfill({ contentType: 'text/html', body: '<body>' }) : r.fulfill({ path: join(JUEGO, u === '/escenario.js' ? 'herramientas' : 'src', u) }); }); await p.goto('http://juego/');
/** archivo, qué se dibuja, cuántas veces se agranda */
const LISTA = [
  [join(PUB, `icono-${V.icono}-192.png`), 'icono(96)', 2], [join(PUB, `icono-${V.icono}-512.png`), 'icono(128)', 4], [join(PUB, `icono-${V.icono}-iphone.png`), 'icono(96)', 2], [join(PUB, `icono-${V.icono}-completo-512.png`), 'icono(128, { ve: 104 })', 4],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 'icono(96)', 2], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 'icono(108, { ve: 124, frente: true })', 4], [join(RES, 'drawable-xxxhdpi/icono_fondo.png'), 'icono(108, { fondo: true })', 4], [join(RES, 'drawable-xxxhdpi/portada.png'), 'nombre()', 4],
  [join(MEDIA, `nombre-${V.nombre}.png`), 'nombre(true)', 2], [join(MEDIA, `icono-${V.icono}.png`), 'icono(96)', 2], [join(MEDIA, `cartel-${V.cartel}.webp`), 'cartel()', 3], [join(PUB, `enlace-${V.enlace}.jpg`), 'enlace()', 3],
  [join(MEDIA, `portada-${V.pagina}.webp`), 'portada()', 2], ...['ciervo', 'ahogada', 'cabeza', 'hielo', 'quemado'].map((n, i) => [join(MEDIA, `rey-${n}-${V.pagina}.webp`), `retrato(${i})`, 2]),
];
for (const [f, que, k] of LISTA) {
  const url = await p.evaluate(async ([q, n]) => { const E = await import('/escenario.js'), c = await new Function('E', `return E.${q}`)(E), g = document.createElement('canvas'); g.width = c.width * n; g.height = c.height * n; const x = g.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, g.width, g.height); return g.toDataURL(); }, [que, k]);
  const png = f.endsWith('.png') ? f : f + '.png'; mkdirSync(dirname(f), { recursive: true }); writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\na,s=sys.argv[1:]; i=Image.open(a)\nif s.endswith('.jpg'): i.convert('RGB').save(s,quality=80)\nelif s.endswith('.webp'): i.convert('RGB').save(s,quality=86,method=6)\nelse: i.save(s,optimize=True)\nprint(s.split('/')[-1],i.size)`, png, f], { stdio: 'inherit' }); if (png !== f) rmSync(png);
}
await b.close();
