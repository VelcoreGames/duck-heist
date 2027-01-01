/* Une los módulos de src/ en una sola página, sin librerías, y la deja en dist/forjalma/ junto con lo de publico/.
   Lo corre `npm run build` del repositorio; también se puede correr solo: node juegos/forjalma/construir.js */
const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), src = path.join(__dirname, 'src'), sale = path.join(__dirname, '../../dist/forjalma');
const arte = path.join(__dirname, 'arte'), piezas = `/* piezas esculpidas de los personajes: ver arte/ */\nconst ARTE_IDX = ${fs.readFileSync(path.join(arte, 'piezas.json'), 'utf8')}, ARTE_IMG = '${fs.readFileSync(path.join(arte, 'piezas.webp')).toString('base64')}', ICO_IMG = '${fs.readFileSync(path.join(arte, 'iconos.webp')).toString('base64')}';`;
const idioma = require('./herramientas/idioma.js'), dic = idioma.diccionario();
const js = [piezas, ...fs.readdirSync(src).filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => idioma.traduce(fs.readFileSync(path.join(src, f), 'utf8').trimEnd(), dic))].join('\n\n');
new (require('vm').Script)(js, { filename: 'forjalma.js' });   // un error de sintaxis detiene la compilación
const plantilla = fs.readFileSync(path.join(src, 'pagina.html'), 'utf8'), marca = '/*{{JUEGO}}*/';
if (plantilla.split(marca).length !== 2) throw new Error('src/pagina.html debe tener una sola marca ' + marca);
const publico = path.join(__dirname, 'publico'), archivos = fs.readdirSync(publico).filter(f => f !== 'sw.js' && f !== 'descargas').sort();
/* Un solo número para el juego en la computadora, en el celular y la app de Android: vive en app.json (ver herramientas/version.mjs) */
const app = JSON.parse(fs.readFileSync(path.join(__dirname, 'app.json'), 'utf8')), huella = createHash('sha256').update(plantilla).update(js).update(app.nombre);
for (const f of archivos) huella.update(f).update(fs.readFileSync(path.join(publico, f)));
/* La versión sale del contenido: así el juego sabe si ya se publicó otra y el celular qué copia guardar para jugar sin internet */
const version = huella.digest('hex').slice(0, 12), pon = (txt, a, b) => { if (txt.split(a).length !== 2) throw new Error('Falta la marca ' + a); return txt.replace(a, () => b); };
const html = pon(pon(plantilla.replace(marca, () => `(() => {\n'use strict';\n${js}\n})();`), '{{VERSION}}', version), '{{NUMERO}}', app.nombre);
fs.rmSync(sale, { recursive: true, force: true }); fs.cpSync(publico, sale, { recursive: true });
fs.writeFileSync(path.join(sale, 'index.html'), html); fs.writeFileSync(path.join(sale, 'version.json'), JSON.stringify({ version: app.nombre, web: version, app: fs.existsSync(path.join(publico, 'descargas', app.archivo)) ? app : null }) + '\n');
fs.writeFileSync(path.join(sale, 'sw.js'), pon(pon(fs.readFileSync(path.join(publico, 'sw.js'), 'utf8'), '{{VERSION}}', version), "['{{ARCHIVOS}}']", JSON.stringify(archivos.filter(f => !f.startsWith('enlace') && !f.startsWith('icono-v1')).map(f => '/forjalma/' + f))));
console.log('dist/forjalma/index.html', (html.length / 1024).toFixed(0) + ' KB, versión ' + app.nombre + ' (' + version + ')');
