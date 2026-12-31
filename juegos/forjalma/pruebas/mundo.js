/* Alcance del mundo: recorre todos los mapas desde el inicio respetando colisiones, llaves y hielo.
   Falla si algún cofre, personaje, veta o salida queda fuera, o si un rival puede encerrar al jugador. */
const { open } = require('./navegador.js'), { setup } = require('./partida.js');
(async () => {
  const { b, p, err } = await open('pc'); await setup(p, { flags: {} });
  const res = await p.evaluate(() => {
    const W = AF.world, G = AF.G, D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, out = { stages: [], bad: [], trap: [] };
    const load = m => { W.load(m, 1, 1, 'down'); W.p.x = W.p.y = -9; W.fol.x = W.fol.y = -9; };
    const flood = (m, starts, ents) => {                 // casillas donde el jugador puede quedar quieto
      const seen = new Set(), q = starts.map(s => [...s]), warps = [], touch = new Set(); q.forEach(s => seen.add(s.join()));
      for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const d in D) { let [a, b] = D[d], X = x + a, Y = y + b; const e = W.entAt(X, Y); if (W.solid(X, Y)) { if (e) { touch.add(e.id); if (e.k === 'counter') { const n = W.entAt(X + a, Y + b); if (n) touch.add(n.id); } } continue; }
          for (let k = 0; k < 60; k++) { const w = W.ents.find(e => e.k === 'warp' && e.x === X && e.y === Y); if (w) { warps.push(w); X = null; break; } if (W.map.g[Y][X] === 'x' && !W.frozen.has(X + ',' + Y) && !W.solid(X + a, Y + b)) { X += a; Y += b; continue; } break; }
          if (X === null) continue; const key = X + ',' + Y; if (!seen.has(key)) { seen.add(key); q.push([X, Y]); } } }
      return { seen, warps, touch }; };
    const explore = field => {                            // punto fijo: abre lo que se pueda tocar
      const vis = {}, st = { herreria: [[6, 6]] }, got = new Set(); let ch = true;
      while (ch) { ch = false; for (const m of Object.keys(st)) { load(m); const r = flood(m, st[m]); vis[m] = r; for (const w of r.warps) { st[w.to] = st[w.to] || []; if (!st[w.to].some(s => s[0] === w.tx && s[1] === w.ty)) { st[w.to].push([w.tx, w.ty]); ch = true; } }
          for (const id of r.touch) { const e = W.ents.find(q => q.id === id); if (!e) continue; if (!got.has(id)) { got.add(id); ch = true; }
            if (field && ['rock', 'thorn', 'freeze', 'monolith'].includes(e.k) && !G.flags[id]) { G.flags[id] = 1; ch = true; }
            if (e.k === 'rune' && field && !G.flags.puerta_runas) { G.flags.puerta_runas = 1; ch = true; }
            if (e.k === 'guard' && AF.G.emb.reduce((a, b) => a + b, 0) >= e.need && !G.flags[id]) { G.flags[id] = 1; ch = true; }
            if (e.k === 'gate' && e.need && G.emb.reduce((a, b) => a + b, 0) >= e.need && !W.gateOpen(e)) { G.flags[e.twin || e.id] = 1; ch = true; } } } }
      return { vis, got }; };
    const boss = r => ['m1', 'm2', 'm3'].filter(t => Object.keys(AF.MAPS).some(m => AF.MAPS[m].ents.some(e => e.t === t && r.got.has(e.id))));
    G.flags = {}; G.emb = [0, 0, 0]; let r = explore(false); out.stages.push(['sin emblemas', Object.keys(r.vis).join(' '), boss(r).join()]);
    G.emb = [1, 0, 0]; r = explore(false); out.stages.push(['1 emblema', Object.keys(r.vis).join(' '), boss(r).join()]); G.emb = [1, 1, 0]; r = explore(false); out.stages.push(['2 emblemas, sin habilidades de campo', Object.keys(r.vis).join(' '), boss(r).join()]);
    r = explore(true); out.stages.push(['todo abierto', Object.keys(r.vis).join(' '), boss(r).join()]);
    for (const m in AF.MAPS) for (const e of AF.MAPS[m].ents) { if (['warp', 'barrel', 'shelf', 'plant', 'rack', 'table', 'throne', 'bed'].includes(e.k)) { if (e.k === 'warp' && !r.vis[m]?.warps.some(w => w.x === e.x && w.y === e.y)) out.bad.push(`${m}: salida ${e.x},${e.y} → ${e.to}`); continue; } if (e.when) continue; if (!r.got.has(e.id) && !(e.k === 'gate' && W.gateOpen(e))) out.bad.push(`${m}: ${e.k} ${e.x},${e.y} ${e.id}`); }
    for (const m in AF.MAPS) for (const w of AF.MAPS[m].ents.filter(e => e.k === 'warp')) { load(w.to); if (W.solid(w.tx, w.ty)) out.bad.push(`${m}: la salida ${w.x},${w.y} cae sobre un obstáculo en ${w.to} ${w.tx},${w.ty}`); if (W.entAt(w.tx, w.ty)?.k === 'warp') out.bad.push(`${m}: rebote en ${w.to} ${w.tx},${w.ty}`); }
    // rivales que caminan hacia el jugador: ¿queda salida?
    const keep = { ...G.flags }; for (const free of [0, 1]) { G.flags = free ? { ...keep } : { puerta_maestros: 1 }; for (const m in AF.MAPS) { load(m); for (const e of W.ents.filter(e => e.k === 'trainer' && e.sight)) { const [a, b] = D[e.dir], x0 = e.x, y0 = e.y; for (let i = 1; i <= e.sight; i++) { const X = x0 + a * i, Y = y0 + b * i; if (W.solid(X, Y)) break; e.x = X - a; e.y = Y - b; const f = flood(m, [[X, Y]]); if (!f.warps.length) out.trap.push(`${m} ${e.t} en ${e.x},${e.y}`); e.x = x0; e.y = y0; } } } }
    // quienes aparecen solo en cierto momento: con todo abierto, ¿se llega a ellos, a su zona, y dejan salida?
    for (const m in AF.MAPS) for (const e0 of AF.MAPS[m].ents.filter(e => e.when)) { const w0 = e0.when; e0.when = null; G.flags = { ...keep }; load(m); const e = W.ents.find(q => q.x === e0.x && q.y === e0.y && q.k === e0.k), f = flood(m, r.vis[m].warps.map(w => W.spotAt(w))); if (W.map.g[e.y][e.x] === 'w' || !f.touch.has(e.id)) out.bad.push(`${m}: ${e.t || e.id} no se alcanza`); if (e0.zona) { const [x, y, w, h] = e0.zona; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!W.solid(i, j) && !f.seen.has(i + ',' + j)) out.bad.push(`${m}: zona de ${e.t} aislada en ${i},${j}`); if (!f.warps.length) out.trap.push(m + ' ' + e.t); } e0.when = w0; }
    for (const id of ['aldea', 'pradera', 'bosque', 'volcan', 'ruinas', 'bastion']) { G.flags = {}; W.goAnvil(id); if (W.solid(W.p.x, W.p.y)) out.bad.push('yunque ' + id); }
    return out;
  });
  res.stages.forEach(s => console.log(s.join(' | '))); console.log('FUERA DE ALCANCE', res.bad); console.log('ENCIERROS', res.trap); console.log(err.slice(0, 3)); await b.close(); process.exit(res.bad.length || res.trap.length || err.length ? 1 : 0);
})();
