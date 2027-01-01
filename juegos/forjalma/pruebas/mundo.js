/* Alcance del mundo: recorre todos los mapas desde el inicio respetando colisiones, llaves y hielo.
   Falla si algún cofre, personaje, veta o salida queda fuera, o si un rival puede encerrar al jugador. */
const { open } = require('./navegador.js'), { setup } = require('./partida.js');
(async () => {
  const { b, p, err } = await open('pc'); await setup(p, { flags: {} });
  const res = await p.evaluate(() => {
    const W = AF.world, G = AF.G, D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, out = { stages: [], bad: [], trap: [] };
    /* cada suelo se pinta una vez, para ver que sus dibujos no fallan; después se omite: aquí solo importan las colisiones */
    const pinta = AF.Tiles.suelo; for (const m in AF.MAPS) AF.Tiles.suelo(AF.MAPS[m]); AF.Tiles.suelo = () => null;
    const load = m => { W.load(m, 1, 1, 'down'); W.p.x = W.p.y = -9; W.fol.x = W.fol.y = -9; };
    const flood = (m, starts, ents) => {                 // casillas donde el jugador puede quedar quieto
      const seen = new Set(), q = starts.map(s => [...s]), warps = [], touch = new Set(); q.forEach(s => seen.add(s.join()));
      for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const d in D) { let [a, b] = D[d], X = x + a, Y = y + b; const e = W.entAt(X, Y); if (W.solid(X, Y)) { if (e) { touch.add(e.id); if (e.k === 'counter') { const n = W.entAt(X + a, Y + b); if (n) touch.add(n.id); } } continue; }
          for (let k = 0; k < 60; k++) { const w = W.ents.find(e => e.k === 'warp' && e.x === X && e.y === Y); if (w) { warps.push(w); X = null; break; } if (W.map.g[Y][X] === 'x' && !W.frozen.has(X + ',' + Y) && !W.solid(X + a, Y + b)) { X += a; Y += b; continue; } break; }
          if (X === null) continue; const key = X + ',' + Y; if (!seen.has(key)) { seen.add(key); q.push([X, Y]); } } }
      return { seen, warps, touch }; };
    /* mapas con interruptores: se recorre cada sala con la corriente de un lado y del otro */
    const recorre = (m, starts) => { load(m); const I = W.ents.filter(e => e.k === 'inter'); if (!I.length) return flood(m, starts); const c = I[0].cir, v0 = +!!G.flags[c], S = [starts, starts], r = { seen: new Set(), warps: [], touch: new Set() }; let n = -1;
      while (n !== S[0].length + S[1].length) { n = S[0].length + S[1].length; for (const v of [0, 1]) { G.flags[c] = v; load(m); const f = flood(m, S[v]); for (const k of f.seen) r.seen.add(k); for (const k of f.touch) r.touch.add(k); for (const w of f.warps) if (!r.warps.includes(w)) r.warps.push(w); for (const e of I) if (f.touch.has(e.id)) for (const d in D) { const s = [e.x + D[d][0], e.y + D[d][1]]; if (f.seen.has(s.join()) && !S[1 - v].some(q => q.join() === s.join())) S[1 - v] = [...S[1 - v], s]; } } }
      G.flags[c] = v0; load(m); return r; };
    const explore = field => {                            // punto fijo: abre lo que se pueda tocar
      const vis = {}, st = { herreria: [[6, 6]] }, got = new Set(); let ch = true;
      while (ch) { ch = false; for (const m of Object.keys(st)) { const r = recorre(m, st[m]); vis[m] = r; for (const w of r.warps) { st[w.to] = st[w.to] || []; if (!st[w.to].some(s => s[0] === w.tx && s[1] === w.ty)) { st[w.to].push([w.tx, w.ty]); ch = true; } }
          { const L = W.ents.filter(e => e.k === 'espejo' && r.touch.has(e.id)), q = L.map(e => G.flags[e.id]); if (L.length) { for (let i = 0; i < 1 << L.length; i++) { L.forEach((e, j) => G.flags[e.id] = i >> j & 1); for (const p of AF.traza(W).P) if (!G.flags[p.id]) { G.flags[p.id] = 1; ch = true; } } L.forEach((e, j) => G.flags[e.id] = q[j]); } }
          for (const id of r.touch) { const e = W.ents.find(q => q.id === id); if (!e) continue; if (!got.has(id)) { got.add(id); ch = true; }
            if ((field && !e.hondo && ['rock', 'thorn', 'freeze', 'monolith'].includes(e.k) || G.orbes[AF.FIELD[e.k]?.orbe]) && !G.flags[e.id]) { G.flags[e.id] = 1; if (e.k === 'brasero' && [1, 2, 3].every(i => G.flags['hoguera' + i])) G.flags.abre_archivo = 1; ch = true; }
            if (e.k === 'palanca' && !G.flags[id]) { G.flags[id] = 1; if (typeof e.msg === 'function') e.msg(); ch = true; } if (e.k === 'trainer' && !G.flags['t_' + e.t]) { G.flags['t_' + e.t] = 1; if (AF.TR[e.t].orbe) G.flags['orbe_' + AF.TR[e.t].orbe] = G.orbes[AF.TR[e.t].orbe] = 1; ch = true; }
            if (e.k === 'rune' && field && !G.flags.puerta_runas) { G.flags.puerta_runas = 1; ch = true; }
            if (e.k === 'guard' && (e.si ? e.si() : AF.emblems() >= e.need || G.flags.parte3) && !G.flags[id]) { G.flags[id] = 1; ch = true; }
            if (e.k === 'gate' && e.need && AF.emblems() >= e.need && !W.gateOpen(e)) { G.flags[e.twin || e.id] = 1; ch = true; } } } }
      return { vis, got }; };
    const boss = r => ['vera', 'silvana', 'nerea', 'ignar', 'tarek', 'eira', 'zenon', 'aurelio'].filter(t => Object.keys(AF.MAPS).some(m => AF.MAPS[m].ents.some(e => e.t === t && r.got.has(e.id))));
    /* la historia, etapa por etapa: cada una debe abrir justo lo suyo */
    const quiere = (n, r, si, no) => { out.stages.push([n, Object.keys(r.vis).join(' '), boss(r).join()]); for (const m of si) if (!r.vis[m]) out.bad.push(`${n}: falta ${m}`); for (const m of no) if (r.vis[m]) out.bad.push(`${n}: ${m} no debería estar abierto`); };
    const H = {}, etapa = (f, campo) => { Object.assign(H, f); G.flags = { ...H }; G.orbes = {}; for (const k in H) if (k.startsWith('orbe_')) G.orbes[k.slice(5)] = 1; return explore(campo); }, CER = ['volcan', 'ruinas', 'bastion'];
    quiere('inicio', etapa({}), ['pradera', 'bosque', 'fragua_pradera', 'fragua_bosque'], ['vendaval', 'raices', 'costa', ...CER]); let r = etapa({ vera1: 1, vera2: 1, abre_vendaval: 1 }); quiere('Viento', r, ['vendaval'], ['raices', 'costa', ...CER]); if (!boss(r).includes('vera')) out.bad.push('no se llega a Vera');
    r = etapa({ orbe_viento: 1, brasa2: 1, silv1: 1, abre_raices: 1 }); quiere('Natura', r, ['raices', 'costa', 'puerto', 'fragua_puerto', 'tienda_puerto', 'casa_nerea'], ['templo', ...CER]); if (!boss(r).includes('silvana')) out.bad.push('no se llega a Silvana');
    r = etapa({ orbe_natura: 1, abre_templo: 1 }); quiere('Agua, sin habilidades de campo', r, ['templo'], CER); if (!boss(r).includes('nerea')) out.bad.push('no se llega a Nerea'); r = etapa({ orbe_agua: 1, parte1: 1 }, true); quiere('parte 1 completa', r, ['volcan', 'fragua_volcan'], ['horno', 'canon', 'ruinas', 'bastion']);
    r = etapa({ lumbre1: 1, abre_horno: 1 }); quiere('Fuego, sin habilidades de campo', r, ['horno'], ['ruinas', 'bastion', 'archivo', 'mina']); if (!boss(r).includes('ignar')) out.bad.push('no se llega a Ignar');
    r = etapa({ orbe_fuego: 1 }); quiere('Cañón', r, ['canon', 'fragua_canon', 'casa_tarek'], ['mina', 'ruinas', 'bastion']); r = etapa({ kael_herido: 1, tarek1: 1, min1: 1, min2: 1, min3: 1, kael_hablo: 1, abre_mina: 1 }); quiere('Tierra', r, ['mina'], ['bastion']); if (!boss(r).includes('tarek')) out.bad.push('no se llega a Tarek');
    r = etapa({ orbe_tierra: 1 }); quiere('Hielo', r, ['ruinas', 'fragua_ruinas', 'archivo'], ['bastion']); if (!boss(r).includes('eira')) out.bad.push('no se llega a Eira'); r = etapa({ orbe_hielo: 1, parte2: 1 }, true); quiere('parte 2 completa', r, ['cumbre', 'fragua_cumbre', 'torre'], []); if (!boss(r).includes('zenon')) out.bad.push('no se llega a Zenón');
    r = etapa({ orbe_rayo: 1 }, true); quiere('Luz', r, ['bastion', 'fragua_bastion', 'capilla'], []); if (!boss(r).includes('aurelio')) out.bad.push('no se llega a Aurelio');
    r = etapa({ orbe_luz: 1, parte3: 1 }, true); quiere('todo abierto', r, CER, []);
    for (const m in AF.MAPS) for (const e of AF.MAPS[m].ents) { if (['warp', 'barrel', 'shelf', 'plant', 'rack', 'table', 'throne', 'bed'].includes(e.k)) { if (e.k === 'warp' && !r.vis[m]?.warps.some(w => w.x === e.x && w.y === e.y)) out.bad.push(`${m}: salida ${e.x},${e.y} → ${e.to}`); continue; } if (e.when || e.k === 'guard') continue; if (!r.got.has(e.id) && !(e.k === 'gate' && W.gateOpen(e))) out.bad.push(`${m}: ${e.k} ${e.x},${e.y} ${e.id}`); }
    for (const m in AF.MAPS) for (const w of AF.MAPS[m].ents.filter(e => e.k === 'warp')) { load(w.to); if (W.solid(w.tx, w.ty)) out.bad.push(`${m}: la salida ${w.x},${w.y} cae sobre un obstáculo en ${w.to} ${w.tx},${w.ty}`); if (W.entAt(w.tx, w.ty)?.k === 'warp') out.bad.push(`${m}: rebote en ${w.to} ${w.tx},${w.ty}`); }
    // rivales que caminan hacia el jugador: ¿queda salida?
    const keep = { ...G.flags }; for (const free of [0, 1]) { G.flags = free ? { ...keep } : { puerta_maestros: 1, valvula1: 1, valvula2: 1, valvula3: 1, prisma1: 1 }; for (const c of [0, 1]) for (const m in AF.MAPS) { if (c && !AF.MAPS[m].ents.some(e => e.k === 'inter')) continue; G.flags.cir_torre = c; load(m); for (const e of W.ents.filter(e => e.k === 'trainer' && e.sight)) { const [a, b] = D[e.dir], x0 = e.x, y0 = e.y; for (let i = 1; i <= e.sight; i++) { const X = x0 + a * i, Y = y0 + b * i; if (W.solid(X, Y)) break; e.x = X - a; e.y = Y - b; const f = flood(m, [[X, Y]]); if (!f.warps.length && ![...f.touch].some(i => W.ents.find(q => q.id === i)?.k === 'inter')) out.trap.push(`${m} ${e.t} en ${e.x},${e.y}`); e.x = x0; e.y = y0; } } } }
    // quienes aparecen solo en cierto momento: con todo abierto, ¿se llega a ellos, a su zona, y dejan salida?
    for (const m in AF.MAPS) for (const e0 of AF.MAPS[m].ents.filter(e => e.when)) { if (e0.k === 'arco') continue; const w0 = e0.when; e0.when = null; G.flags = { ...keep }; load(m); const e = W.ents.find(q => q.x === e0.x && q.y === e0.y && q.k === e0.k), f = (m === 'torre' ? recorre : flood)(m, m === 'torre' ? [[17, 44]] : r.vis[m].warps.map(w => W.spotAt(w))); if (W.map.g[e.y][e.x] === 'w' || !f.touch.has(e.id)) out.bad.push(`${m}: ${e.t || e.id} no se alcanza`); if (e0.zona) { const [x, y, w, h] = e0.zona; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!W.solid(i, j) && !f.seen.has(i + ',' + j)) out.bad.push(`${m}: zona de ${e.t} aislada en ${i},${j}`); if (!f.warps.length) out.trap.push(m + ' ' + e.t); } e0.when = w0; }
    for (const id of ['aldea', 'pradera', 'bosque', 'puerto', 'volcan', 'canon', 'ruinas', 'cumbre', 'bastion']) { G.flags = {}; W.goAnvil(id); if (W.solid(W.p.x, W.p.y)) out.bad.push('yunque ' + id); }
    const M = e => { const m = Object.values(AF.MAPS).find(q => q.ents.includes(e)); return m.o[e.y + 1]?.[e.x] === 'T' || m.o[e.y + 2]?.[e.x] === 'T'; };
    for (const e of Object.values(AF.MAPS).flatMap(m => m.ents)) if (e.k === 'brillo' && M(e)) out.bad.push('tapado por un árbol: ' + e.id); else if (e.k === 'trainer' && !AF.TR[e.t]) out.bad.push('sin datos: ' + e.t); else if ((e.k === 'npc' || e.k === 'counter') && !AF.TALK[e.talk]) out.bad.push('sin diálogo: ' + e.talk);
    AF.Tiles.suelo = pinta; W.load('aldea', 16, 17, 'down'); return out;
  });
  res.stages.forEach(s => console.log(s.join(' | '))); console.log('FUERA DE ALCANCE', res.bad); console.log('ENCIERROS', res.trap); console.log(err.slice(0, 3)); await p.waitForTimeout(400); await b.close(); process.exit(res.bad.length || res.trap.length || err.length ? 1 : 0);
})();
