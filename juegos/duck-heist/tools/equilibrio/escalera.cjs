// La misma persona en cada dificultad: se fija qué tan bien juega con lo que gana en la primera y se ve cuánto gana en las demás.
//   NODE_PATH=$(npm root -g) GUARDA=normal.json node tools/tren_prueba.cjs dureza http://127.0.0.1:5199 48 normal pc banco   (y lo mismo con easy, hard y mad)
//   node tools/equilibrio/escalera.cjs normal.json easy.json hard.json mad.json
// No lo confundas con compara.cjs: ahí «58 en Difícil» quiere decir que quien ganaba 50 en Difícil en la versión de antes ahora gana 58, no que Difícil se gane más que Normal.
const fs = require('fs'), t = fs.readFileSync(__dirname + '/../tren_prueba.cjs', 'utf8'), i = t.indexOf('function gana('), f = t.indexOf('(async () => {\n  const nav');
const { gana, busca } = eval('(()=>{' + t.slice(i, f) + ';return {gana,busca}})()'), lee = n => Object.values(JSON.parse(fs.readFileSync(n)))[0], nombre = n => n.replace(/^.*\//, '').replace('.json', ''), [, , base, ...otros] = process.argv, b = lee(base);
for (const meta of [.35, .5, .65, .8]) { const x = busca(b, meta); console.log(`quien gana ${meta * 100} en ${nombre(base)}: ` + otros.map(o => `${nombre(o)} ${(100 * gana(lee(o), x, 300)).toFixed(0)}`).join(' · ')); }
for (const o of [base, ...otros]) { const l = lee(o), n = Math.max(...l.map(q => q.tramos.length)), m = j => { const p = l.map(q => q.tramos[j]).filter(Boolean); return p.reduce((a, q) => a + q.golpes, 0) / p.length; }; console.log(`   ${nombre(o)}, ${l.length} corridas, golpes por piso: ${Array.from({ length: n }, (_, j) => m(j).toFixed(1)).join(' · ')}`); }
