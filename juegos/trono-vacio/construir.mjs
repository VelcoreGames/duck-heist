// Junta src/ y lo deja en dist/trono-vacio/ con lo de publico/. Lo corre `npm run build` del repositorio; también solo: node juegos/trono-vacio/construir.mjs
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';

const aqui = fileURLToPath(new URL('.', import.meta.url)), src = join(aqui, 'src'), publico = join(aqui, 'publico'), sale = join(aqui, '../../dist/trono-vacio'), RUTA = '/trono-vacio/';
const lee = f => readFileSync(join(src, f), 'utf8'), huellaDe = (...l) => { const h = createHash('sha256'); for (const x of l) h.update(x); return h; };
const pon = (txt, a, b) => { if (txt.split(a).length !== 2) throw new Error(`La marca ${a} debe estar una sola vez`); return txt.replace(a, () => b); };
const app = JSON.parse(readFileSync(join(aqui, 'app.json'), 'utf8')); // el número, el mismo en la PC, el celular y la app de Android

rmSync(sale, { recursive: true, force: true }); cpSync(publico, sale, { recursive: true }); mkdirSync(join(sale, 'assets'), { recursive: true });
/** Cada archivo lleva la huella de su contenido en el nombre: el navegador lo recuerda un año y nunca enseña uno viejo. */
const guarda = (nombre, ext, datos) => { const f = `${nombre}-${huellaDe(datos).digest('base64url').slice(0, 8)}.${ext}`; writeFileSync(join(sale, 'assets', f), datos); return RUTA + 'assets/' + f; };
const letra = guarda('forja', 'woff2', readFileSync(join(src, 'fuente.woff2')));
const css = (await transform(pon(lee('estilo.css'), 'fuente.woff2', letra), { loader: 'css', minify: true, target: 'es2022', charset: 'utf8' })).code;
const { outputFiles: [{ contents: js }] } = await build({ entryPoints: [join(src, 'js/juego.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', write: false, logLevel: 'error' });
const estilo = guarda('estilo', 'css', css), juego = guarda('juego', 'js', js);

// La huella sale del contenido: así el juego sabe si ya se publicó otra versión, y el celular qué copia guardar para jugar sin internet.
const plantilla = lee('index.html'), archivos = readdirSync(publico).filter(f => f !== 'sw.js' && f !== 'descargas').sort();
const huella = huellaDe(plantilla, estilo, juego, letra, app.nombre, ...archivos.flatMap(f => [f, readFileSync(join(publico, f))])).digest('hex').slice(0, 12);
let html = pon(pon(plantilla, '{{NUMERO}}', app.nombre), '{{HUELLA}}', huella);
for (const [a, b] of [['href="fuente.woff2"', `href="${letra}"`], ['href="estilo.css"', `href="${estilo}"`], ['src="js/juego.js"', `src="${juego}"`]]) html = pon(html, a, b);
writeFileSync(join(sale, 'index.html'), html);
writeFileSync(join(sale, 'version.json'), JSON.stringify({ version: app.nombre, web: huella, app: existsSync(join(publico, 'descargas', app.archivo)) ? app : null }) + '\n');
writeFileSync(join(sale, 'sw.js'), pon(pon(readFileSync(join(publico, 'sw.js'), 'utf8'), '{{VERSION}}', huella), "['{{ARCHIVOS}}']", JSON.stringify([letra, estilo, juego, ...archivos.filter(f => !f.startsWith('enlace')).map(f => RUTA + f)])));
console.log(`dist/trono-vacio/: juego ${(js.length / 1024).toFixed(0)} KB, estilo ${(css.length / 1024).toFixed(0)} KB, versión ${app.nombre} (${huella})`);
