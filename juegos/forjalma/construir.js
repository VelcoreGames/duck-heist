/* Une los módulos de src/ en una sola página, sin librerías, y la deja en dist/forjalma/ junto con lo de publico/.
   Lo corre `npm run build` del repositorio; también se puede correr solo: node juegos/forjalma/construir.js */
const fs = require('fs'), path = require('path'), src = path.join(__dirname, 'src'), sale = path.join(__dirname, '../../dist/forjalma');
const js = fs.readdirSync(src).filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(src, f), 'utf8').trimEnd()).join('\n\n');
const plantilla = fs.readFileSync(path.join(src, 'pagina.html'), 'utf8'), marca = '/*{{JUEGO}}*/';
if (plantilla.split(marca).length !== 2) throw new Error('src/pagina.html debe tener una sola marca ' + marca);
const html = plantilla.replace(marca, () => `(() => {\n'use strict';\n${js}\n})();`);
fs.rmSync(sale, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, 'publico'), sale, { recursive: true });
fs.writeFileSync(path.join(sale, 'index.html'), html); console.log('dist/forjalma/index.html', (html.length / 1024).toFixed(0) + ' KB');
