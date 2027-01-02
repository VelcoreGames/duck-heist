// Una sola versión para todo Duck Heist: el juego en la PC y el celular, y la app de Android. El número vive en movil/app.json.
//   node juegos/duck-heist/movil/herramientas/version.mjs        revisa que todo traiga el mismo número
//   node juegos/duck-heist/movil/herramientas/version.mjs 0.2.4  sube la versión: cambia el número y compila la app con él (pide DH_LLAVE y el SDK de Android)
// El número lleva tres partes desde la 0.2.3, como en los demás juegos: la 2.2 de antes es la 0.2.2. El "codigo" solo sube, y de él depende que la app pida actualizarse.
// Con el número que ya tiene, vuelve a compilar la app; solo se puede mientras esa versión no se haya publicado.
// Quien tenga la app anterior ve "Actualiza la app" al abrirla, y quien tenga el juego abierto ve "Hay una versión nueva".
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sigue, versionDelApk } from '../../../zafo/herramientas/version.mjs';

const JUEGO = fileURLToPath(new URL('../..', import.meta.url)), APP = join(JUEGO, 'movil/app.json'), DESCARGAS = join(JUEGO, 'movil/publico/descargas');
/** Si algo de esto cambia, es otra versión. */
const DEL_JUEGO = ['src', 'index.html', 'movil/publico', 'movil/android'];
const lee = () => JSON.parse(readFileSync(APP, 'utf8'));
const git = (...a) => execFileSync('git', a, { cwd: JUEGO, encoding: 'utf8' }).trim();

/** Lo que no cuadra. Vacío si el juego y la app traen el mismo número y nada cambió desde que se puso. */
export function revisa() {
  const app = lee(), mal = [], apk = join(DESCARGAS, app.archivo), guardados = readdirSync(DESCARGAS).filter(f => f.endsWith('.apk'));
  if (app.archivo !== `duck-heist-${app.nombre}.apk`) mal.push(`app.json: el archivo ${app.archivo} no es el de la ${app.nombre}`);
  if (guardados.length !== 1 || !existsSync(apk)) mal.push(`En movil/publico/descargas debe estar solo ${app.archivo}; está: ${guardados.join(', ') || 'nada'}`);
  if (existsSync(apk)) { const v = versionDelApk(readFileSync(apk)); if (v.nombre !== app.nombre || v.codigo !== app.codigo) mal.push(`El APK trae la ${v.nombre} (${v.codigo}) y el juego la ${app.nombre} (${app.codigo})`); }
  if (!git('status', '--porcelain', '--', 'movil/app.json')) {
    const desde = git('log', '-1', '--format=%H', '--', 'movil/app.json'), despues = [git('log', '--format=%h %s', `${desde}..HEAD`, '--', ...DEL_JUEGO), git('status', '--porcelain', '--', ...DEL_JUEGO)].filter(Boolean).join('\n');
    if (despues) mal.push(`El juego cambió después de la ${app.nombre}: sube la versión para que la app también se actualice.\n${despues}`);
  }
  return mal;
}

/** Una versión está publicada cuando su número ya está en main. Si no se puede saber, se toma como publicada. */
function publicada(nombre) { try { return JSON.parse(git('show', 'origin/main:./movil/app.json')).nombre === nombre; } catch { return true; } }

function sube(nombre) {
  const antes = lee(), misma = nombre === antes.nombre && !publicada(nombre);
  if (!misma && !sigue(nombre, antes.nombre)) throw new Error(`La versión nueva lleva tres partes y tiene que ser mayor que la ${antes.nombre}, por ejemplo ${[0, ...antes.nombre.split('.')].slice(-3).join('.').replace(/\d+$/, n => +n + 1)}`);
  if (!process.env.DH_LLAVE) throw new Error('Falta DH_LLAVE: sin la llave de siempre nadie podría actualizar la app');
  writeFileSync(APP, `{ "codigo": ${antes.codigo + 1}, "nombre": "${nombre}", "archivo": "duck-heist-${nombre}.apk" }\n`);
  try { execFileSync('gradle', ['--console=plain', '-q', ...(process.env.DH_GRADLE ?? '').split(' ').filter(Boolean), ':app:testReleaseUnitTest', ':app:publicar'], { cwd: join(JUEGO, 'movil/android'), stdio: 'inherit' }); }
  catch (e) { writeFileSync(APP, `{ "codigo": ${antes.codigo}, "nombre": "${antes.nombre}", "archivo": "${antes.archivo}" }\n`); throw e; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2]) sube(process.argv[2]);
  const mal = revisa(), { nombre } = lee();
  console.log(mal.length ? mal.map(m => `MAL  ${m}`).join('\n') : `Todo en la ${nombre}: el juego en la PC, en el celular y la app de Android`);
  process.exitCode = mal.length ? 1 : 0;
}
