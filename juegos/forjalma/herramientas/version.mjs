// Una sola versión para todo Forjalma: el juego en la computadora y el celular, y la app de Android. El número vive en app.json.
//   node juegos/forjalma/herramientas/version.mjs        revisa que todo traiga el mismo número
//   node juegos/forjalma/herramientas/version.mjs 0.4.4  sube la versión: cambia el número y compila la app con él (pide FORJ_LLAVE y ANDROID_HOME)
// Quien tenga la app anterior ve "Actualiza la app" al abrirla, y quien tenga el juego abierto ve "Versión 0.4.4: actualizar".
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { versionDelApk } from '../../zafo/herramientas/version.mjs';

const JUEGO = fileURLToPath(new URL('..', import.meta.url)), APP = join(JUEGO, 'app.json'), DESCARGAS = join(JUEGO, 'publico/descargas');
const lee = () => JSON.parse(readFileSync(APP, 'utf8')), escribe = a => writeFileSync(APP, `{ "codigo": ${a.codigo}, "nombre": "${a.nombre}", "archivo": "${a.archivo}" }\n`);
const git = (...a) => execFileSync('git', a, { cwd: JUEGO, encoding: 'utf8' }).trim();

/** Lo que no cuadra. Vacío si el juego y la app traen el mismo número y nada cambió desde que se puso. */
export function revisa() {
  const app = lee(), mal = [], apk = join(DESCARGAS, app.archivo), guardados = existsSync(DESCARGAS) ? readdirSync(DESCARGAS).filter(f => f.endsWith('.apk')) : [];
  if (app.archivo !== `forjalma-${app.nombre}.apk`) mal.push(`app.json: el archivo ${app.archivo} no es el de la ${app.nombre}`);
  if (guardados.length !== 1 || !existsSync(apk)) mal.push(`En publico/descargas debe estar solo ${app.archivo}; está: ${guardados.join(', ') || 'nada'}`);
  if (existsSync(apk)) { const v = versionDelApk(readFileSync(apk)); if (v.nombre !== app.nombre || v.codigo !== app.codigo) mal.push(`El APK trae la ${v.nombre} (${v.codigo}) y el juego la ${app.nombre} (${app.codigo})`); }
  if (!git('status', '--porcelain', '--', 'app.json')) {
    const desde = git('log', '-1', '--format=%H', '--', 'app.json'), despues = [git('log', '--format=%h %s', `${desde}..HEAD`, '--', 'src', 'publico', 'idiomas'), git('status', '--porcelain', '--', 'src', 'publico', 'idiomas')].filter(Boolean).join('\n');
    if (despues) mal.push(`El juego cambió después de la ${app.nombre}: sube la versión para que la app también se actualice.\n${despues}`);
  }
  return mal;
}

function sube(nombre) {
  const antes = lee(), vieja = antes.nombre.split('.').length === 2, orden = v => v.split('.').map(Number).reduce((s, n) => s * 1000 + n, 0), primera = nombre === antes.nombre && !existsSync(join(DESCARGAS, antes.archivo));
  if (!/^\d+\.\d+\.\d+$/.test(nombre)) throw new Error('La versión lleva tres números, por ejemplo 0.4.4');
  // la 4.3 pasó a llamarse 0.4.3: una de dos números vale lo mismo que con un 0 al frente
  if (!primera && !(vieja && nombre === `0.${antes.nombre}`) && orden(nombre) <= orden(antes.nombre)) throw new Error(`La versión nueva tiene que ser mayor que la ${antes.nombre}`);
  if (!process.env.FORJ_LLAVE) throw new Error('Falta FORJ_LLAVE: sin la llave de siempre nadie podría actualizar la app');
  mkdirSync(DESCARGAS, { recursive: true }); escribe({ codigo: antes.codigo + (primera ? 0 : 1), nombre, archivo: `forjalma-${nombre}.apk` });
  try { execFileSync('gradle', ['--console=plain', '-q', ...(process.env.FORJ_GRADLE ?? '').split(' ').filter(Boolean), ':app:testReleaseUnitTest', ':app:publicar'], { cwd: join(JUEGO, 'android'), stdio: 'inherit' }); }
  catch (e) { escribe(antes); throw e; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2]) sube(process.argv[2]);
  const mal = revisa(), { nombre } = lee();
  console.log(mal.length ? mal.map(m => `MAL  ${m}`).join('\n') : `Todo en la ${nombre}: el juego en la computadora, en el celular y la app de Android`);
  process.exitCode = mal.length ? 1 : 0;
}
