/* Inglés del juego. Los textos viven en español en src/; idiomas/en.json dice cómo va cada uno en inglés.
   Al construir, cada texto traducido queda como ($E ? 'inglés' : 'español').
   node herramientas/idioma.js falta   → textos sin traducir (los que no llevan traducción se anotan con null) */
const fs = require('fs'), path = require('path'), acorn = require('./acorn/acorn.js'), RAIZ = path.join(__dirname, '..');
const lee = js => acorn.parse(js, { ecmaVersion: 2023, allowReturnOutsideFunction: true });
const hijos = x => Object.keys(x).filter(k => k !== 'type').map(k => x[k]).filter(v => v && typeof v === 'object').flat().filter(v => v && typeof v.type === 'string');
/* textos de un módulo, en orden: [{ n: nodo, k: clave, e: expresiones }]; no entran las llaves de los objetos */
function textos(js) {
  const sale = []; const ve = (x, dentro, prop) => {
    if (x.type === 'TaggedTemplateExpression') return; if (x.type === 'Literal') { if (typeof x.value === 'string') sale.push({ n: x, k: x.value, e: [], dentro, prop }); return; }
    if (x.type === 'TemplateLiteral') { const k = x.quasis.map((q, i) => q.value.cooked + (i < x.expressions.length ? `{${i}}` : '')).join(''); sale.push({ n: x, k, e: x.expressions, dentro, prop }); x.expressions.forEach(e => ve(e, true)); return; }
    if (x.type === 'Property') { if (x.computed) ve(x.key, dentro); ve(x.value, dentro, x.key.name || x.key.value); return; }
    hijos(x).sort((a, b) => a.start - b.start).forEach(h => ve(h, dentro, x.type === 'ArrayExpression' || x.type === 'ConditionalExpression' ? prop : undefined));
  }; ve(lee(js)); return sale;
}
const esTexto = t => { const s = t.k.replace(/\{\d+\}/g, '').trim(); if (!/[a-záéíóúñ]{2}|^[yoaeA-Z]$/i.test(s) || /^[#.][\w-]|#[0-9a-f]{3,8}\b|rgba?\(|=>|[=<>]|;\S|;$|\dpx|^\w+:\/\/|^\/|^[\w/-]+\.\w{2,5}$|[a-g]#?\d\.\d|^data:|^use strict$|^(?:[A-Z][a-z]+)+$(?<=Error)/.test(s)) return false; if (/[ÁÉÍÓÚÑáéíóúñ¡¿]/.test(s)) return true; if (/^[a-z]\w*(?: [a-z]\w*)*$/.test(s) && !t.dentro && !['n', 'd', 'v', 'q', 'z'].includes(t.prop)) return / /.test(s) && s.split(' ').some(p => /^(de|la|el|un|una|en|con|se|que|por|al|del|no|y|su|tu|los|las)$/.test(p)); if (t.e.length && / [a-zñ]{3,}(?: |$)|^[a-zñ]{3,} /.test(s) && !/^M|\bvar\(/.test(s)) return true; if (/^[a-z]+_\w*$|^[a-z]+[A-Z]\w+$/.test(s)) return false; return true; };
/* pone el inglés en el código */
function traduce(js, dic) {
  const T = textos(js).filter(t => dic[t.k] != null && dic[t.k] !== t.k), en = new Map(T.map(t => [t.n.start, dic[t.k]])), q = s => JSON.stringify(s), esc = s => s.replace(/[\\`]/g, '\\$&').replace(/\$\{/g, '\\${');
  /* código de un nodo con los cambios de adentro */
  const arma = x => { const r = x.type === 'Literal' || x.type === 'TemplateLiteral' ? en.get(x.start) : null, base = cuerpo(x); if (r == null) return base; if (x.type === 'Literal') return `($E?${q(r)}:${base})`; return `($E?\`${r.split(/(\{\d+\})/).map(p => { const m = p.match(/^\{(\d+)\}$/); if (!m) return esc(p); const e = x.expressions[m[1]]; if (!e) throw Error('La traducción pide una parte que no existe: ' + r); return '${' + arma(e) + '}'; }).join('')}\`:${base})`; };
  const cuerpo = x => { let o = '', p = x.start; const ps = x.type === 'Property' && !x.computed ? [x.value] : hijos(x); for (const h of ps.filter(h => h.type !== 'TemplateElement').sort((a, b) => a.start - b.start)) { if (h.start < p) continue; o += js.slice(p, h.start) + arma(h); p = h.end; } return o + js.slice(p, x.end); };
  const P = lee(js); let o = '', p = 0; for (const h of P.body) { o += js.slice(p, h.start) + arma(h); p = h.end; } return o + js.slice(p);
}
const modulos = () => fs.readdirSync(path.join(RAIZ, 'src')).filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => [f, fs.readFileSync(path.join(RAIZ, 'src', f), 'utf8')]);
const diccionario = () => Object.assign({}, ...fs.readdirSync(path.join(RAIZ, 'idiomas')).filter(f => /^en.*\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(path.join(RAIZ, 'idiomas', f), 'utf8'))));
const falta = () => { const dic = diccionario(), vio = new Set(), l = []; for (const [f, js] of modulos()) for (const t of textos(js)) if (!(t.k in dic) && !vio.has(t.k) && esTexto(t)) { vio.add(t.k); l.push({ f, k: t.k, e: t.e.map(e => js.slice(e.start, e.end)), p: t.prop, antes: js.slice(Math.max(0, t.n.start - 40), t.n.start) }); } return l; };
module.exports = { textos, traduce, diccionario, falta, modulos };
if (require.main === module && process.argv[2] === 'falta') { const l = falta(); for (const t of l) console.log(t.f, JSON.stringify(t.k), t.e.length ? '· ' + t.e.join(' · ') : ''); console.log(l.length, 'sin traducir'); process.exit(l.length ? 1 : 0); }
