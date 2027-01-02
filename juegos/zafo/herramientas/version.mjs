// Una sola versión para todo Zafo: el juego en el navegador del celular y la app de Android. El número vive en app.json.
//   node juegos/zafo/herramientas/version.mjs        revisa que todo traiga el mismo número
//   node juegos/zafo/herramientas/version.mjs 0.2.5  sube la versión: cambia el número y compila la app con él (pide MDU_LLAVE y el SDK de Android)
// El número lleva tres partes desde la 0.2.4, que es la misma 2.4 de antes. El "codigo" solo sube: de él depende que la app pida actualizarse, no del nombre.
// Quien tenga la app anterior ve "Actualiza la app" al abrirla, y quien tenga el juego abierto ve "Hay una versión nueva".
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const JUEGO = fileURLToPath(new URL('..', import.meta.url)), APP = join(JUEGO, 'app.json'), DESCARGAS = join(JUEGO, 'publico/descargas');
const lee = () => JSON.parse(readFileSync(APP, 'utf8'));
const git = (...a) => execFileSync('git', a, { cwd: JUEGO, encoding: 'utf8' }).trim();

/** Saca un archivo de un zip (un APK es un zip). */
function delZip(zip, nombre) {
  let fin = zip.length - 22; while (fin >= 0 && zip.readUInt32LE(fin) !== 0x06054b50) fin--;
  for (let n = zip.readUInt16LE(fin + 10), i = zip.readUInt32LE(fin + 16); n--;) {
    const largo = zip.readUInt16LE(i + 28), este = zip.toString('utf8', i + 46, i + 46 + largo);
    if (este === nombre) { const l = zip.readUInt32LE(i + 42), desde = l + 30 + zip.readUInt16LE(l + 26) + zip.readUInt16LE(l + 28), datos = zip.subarray(desde, desde + zip.readUInt32LE(i + 20)); return zip.readUInt16LE(i + 10) ? inflateRawSync(datos) : datos; }
    i += 46 + largo + zip.readUInt16LE(i + 30) + zip.readUInt16LE(i + 32);
  }
  throw new Error(`El APK no trae ${nombre}`);
}
/** El número que de verdad trae un APK por dentro, leído de su manifiesto. */
export function versionDelApk(apk) {
  const m = delZip(apk, 'AndroidManifest.xml'), textos = [], pool = 8, inicio = pool + m.readUInt32LE(pool + 20), utf8 = m.readUInt32LE(pool + 16) & 256;
  for (let i = 0; i < m.readUInt32LE(pool + 8); i++) {
    let p = inicio + m.readUInt32LE(pool + 28 + i * 4);
    if (utf8) { p += m[p] & 128 ? 2 : 1; const n = m[p] & 128 ? ((m[p] & 127) << 8) | m[p + 1] : m[p]; p += m[p] & 128 ? 2 : 1; textos.push(m.toString('utf8', p, p + n)); }
    else { const n = m.readUInt16LE(p); textos.push(m.toString('utf16le', p + 2, p + 2 + n * 2)); }
  }
  const ids = pool + m.readUInt32LE(pool + 4), idDe = i => (ids + 8 + i * 4 < ids + m.readUInt32LE(ids + 4) ? m.readUInt32LE(ids + 8 + i * 4) : 0), sale = {};
  for (let p = ids; p < m.length; p += m.readUInt32LE(p + 4)) {
    if (m.readUInt16LE(p) !== 0x0102) continue; // la primera etiqueta es <manifest>
    for (let i = 0, a = p + 16 + m.readUInt16LE(p + 24); i < m.readUInt16LE(p + 28); i++, a += 20) {
      const id = idDe(m.readUInt32LE(a + 4)), dato = m.readUInt32LE(a + 16);
      if (id === 0x0101021b) sale.codigo = dato; if (id === 0x0101021c) sale.nombre = textos[dato];
    }
    return sale;
  }
}

/** Lo que no cuadra. Vacío si el juego y la app traen el mismo número y nada cambió desde que se puso. */
export function revisa() {
  const app = lee(), mal = [], apk = join(DESCARGAS, app.archivo), guardados = readdirSync(DESCARGAS).filter(f => f.endsWith('.apk'));
  if (app.archivo !== `zafo-${app.nombre}.apk`) mal.push(`app.json: el archivo ${app.archivo} no es el de la ${app.nombre}`);
  if (guardados.length !== 1 || !existsSync(apk)) mal.push(`En publico/descargas debe estar solo ${app.archivo}; está: ${guardados.join(', ') || 'nada'}`);
  if (existsSync(apk)) { const v = versionDelApk(readFileSync(apk)); if (v.nombre !== app.nombre || v.codigo !== app.codigo) mal.push(`El APK trae la ${v.nombre} (${v.codigo}) y el juego la ${app.nombre} (${app.codigo})`); }
  const DEL_JUEGO = ['src', 'publico', 'index.html'];
  if (!git('status', '--porcelain', '--', 'app.json')) {
    const desde = git('log', '-1', '--format=%H', '--', 'app.json'), despues = [git('log', '--format=%h %s', `${desde}..HEAD`, '--', ...DEL_JUEGO), git('status', '--porcelain', '--', ...DEL_JUEGO)].filter(Boolean).join('\n');
    if (despues) mal.push(`El juego cambió después de la ${app.nombre}: sube la versión para que la app también se actualice.\n${despues}`);
  }
  return mal;
}

/** Si "nombre" puede venir después de "antes". Los de dos partes son de antes de la 0.2.4 y cuentan como 0.N.N: solo al pasar de dos a tres partes se vale que sea la misma. */
export function sigue(nombre, antes) {
  const partes = v => v.split('.').map(Number), orden = v => [0, ...partes(v)].slice(-3).reduce((s, n) => s * 1000 + n, 0);
  return /^\d+\.\d+\.\d+$/.test(nombre) && (orden(nombre) > orden(antes) || (orden(nombre) === orden(antes) && partes(antes).length === 2));
}

function sube(nombre) {
  const antes = lee();
  if (!sigue(nombre, antes.nombre)) throw new Error(`La versión nueva lleva tres partes y tiene que ser mayor que la ${antes.nombre}, por ejemplo 0.2.5`);
  if (!process.env.MDU_LLAVE) throw new Error('Falta MDU_LLAVE: sin la llave de siempre nadie podría actualizar la app');
  writeFileSync(APP, `{ "codigo": ${antes.codigo + 1}, "nombre": "${nombre}", "archivo": "zafo-${nombre}.apk" }\n`);
  try { execFileSync('gradle', ['--console=plain', '-q', ...(process.env.MDU_GRADLE ?? '').split(' ').filter(Boolean), ':app:testReleaseUnitTest', ':app:publicar'], { cwd: join(JUEGO, 'android'), stdio: 'inherit' }); }
  catch (e) { writeFileSync(APP, JSON.stringify(antes) + '\n'); throw e; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2]) sube(process.argv[2]);
  const mal = revisa(), { nombre } = lee();
  console.log(mal.length ? mal.map(m => `MAL  ${m}`).join('\n') : `Todo en la ${nombre}: el juego en el navegador del celular y la app de Android`);
  process.exitCode = mal.length ? 1 : 0;
}
