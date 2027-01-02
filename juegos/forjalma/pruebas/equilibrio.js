/* Equilibrio: cada familia peleando como de verdad se lleva (las de dos manos, solas; las demás, en todas sus parejas y también solas)
   contra todas las demás, con un cinturón de cinco para que la vida no dependa de la familia. Uso: node pruebas/equilibrio.js [combates por nivel] */
const c = require('./motor.js'), assert = require('assert'), N = +process.argv[2] || 7000, NIVELES = [6, 14, 30, 60, 90]; c.RND.f = c.mulberry(23); const R = n => Math.floor(c.RND.f() * n), al = l => l[R(l.length)];
const br = Object.keys(c.BRANCH), W = (f, lv, o = {}) => c.mkWeapon(f, al(c.TYPE_IDS), lv, { iv: 10, ...(lv >= 26 ? { br: al(br) } : {}), ...o });
const LLEVA = c.FAM_IDS.flatMap(a => c.DOS_MANOS.includes(a) ? [[a]] : c.FAM_IDS.filter(b => c.caben(c.mkWeapon(a, 'fuego', 5), c.mkWeapon(b, 'agua', 5))).map(b => [a, b]).concat([[a]]));
const por = {}, sola = {}, par = {}, niv = {}, suma = (o, k, w) => { (o[k] = o[k] || [0, 0])[w ? 0 : 1]++; }, pc = v => Math.round(100 * v[0] / (v[0] + v[1]));
const de = {}; for (const l of LLEVA) (de[l[0]] = de[l[0]] || []).push(l);
const saca = lv => { const f = al(c.FAM_IDS), p = de[f].filter(l => l.length > 1), l = p.length && R(5) ? al(p) : [f]; return { f, l, ws: l.map(q => W(q, lv)) }; };
for (const lv of NIVELES) for (let i = 0; i < N; i++) {
  const A = saca(lv), B = saca(lv), b = new c.Battle({ mine: A.ws, foe: B.ws, manos: A.l.length, foeManos: B.l.length, foeName: 'X', ai: 2 });
  for (const g of b.g) { g.mx = g.hp = c.vidaMax([...Array(5)].map(() => W(al(c.FAM_IDS), lv))); } b.g[1].fases = 1; let t = 0; while (!b.over && t++ < 200) b.turn(b.think(b.g[0]));
  for (const [q, w] of [[A, b.over === 'win'], [B, b.over !== 'win']]) { suma(por, q.f, w); suma(niv[q.f] = niv[q.f] || {}, lv, w); q.l.length > 1 ? suma(par, q.l.slice().sort().join('+'), w) : suma(sola, q.f, w); }
}
const v = c.FAM_IDS.map(f => [f, pc(por[f])]).sort((a, b) => b[1] - a[1]);
if (require.main === module) {
  console.log('familia       total  sola   ' + NIVELES.map(n => ('Nv' + n).padEnd(5)).join('')); for (const [f, x] of v) console.log(f.padEnd(13), (x + '%').padEnd(6), (pc(sola[f]) + '%').padEnd(6), NIVELES.map(n => (pc(niv[f][n]) + '%').padEnd(5)).join(''));
  const P = Object.entries(par).map(([k, q]) => [k, pc(q)]).sort((a, b) => b[1] - a[1]); console.log('parejas:', P.map(([k, x]) => k + ' ' + x + '%').join(', '));
  const [mx, mn] = [v[0], v[v.length - 1]]; console.log(`de ${mn[1]}% a ${mx[1]}%`); if (!process.env.MIDE) { assert(mx[1] <= 56 && mn[1] >= 45, 'hay armas que ganan o pierden de más: ' + mx + ' / ' + mn); for (const f in niv) for (const n in niv[f]) assert(pc(niv[f][n]) >= 38 && pc(niv[f][n]) <= 63, f + ' a nivel ' + n + ': ' + pc(niv[f][n]) + '%'); console.log('OK equilibrio'); }
}
