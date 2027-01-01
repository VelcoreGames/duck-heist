/* Lo que pasa al andar: cada suceso de lugar se pisa de verdad y se resuelve con todas sus respuestas; los de camino también. */
const { open } = require('./navegador.js'), { setup } = require('./partida.js');
(async () => {
  const { b, p, err } = await open('pc'); await setup(p);
  const out = await p.evaluate(async () => {
    const A = window.AF, G = () => A.G, W = () => A.world, res = [], ok = (c, m) => res.push([!!c, m]), ch = new MessageChannel(), nap = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); }), name = () => A.top?.constructor.name; A.Clock.speed = 0; let dicho = [], vistas = [], elige = 0;
    const until = async (f, n = 3000) => { for (let i = 0; i < n; i++) { if (f()) return; const s = A.top; if (name() === 'DialogScene') { if (dicho.at(-1) !== s.src) { dicho.push(s.src); if (/undefined|NaN|\[object/.test(s.src)) ok(0, 'texto roto: ' + s.src); } if (s.list) { vistas.push(s.list.items.length); s.list.choose(Math.min(elige, s.list.items.length - 1)); } else s.key('a'); } A.tick(60); if (i % 4 === 0) await nap(); } throw Error('no terminó: ' + name() + ' ' + (A.top.src || '')); };
    const free = () => name() === 'WorldScene' && !W().busy, E = A.Eventos; A.Fade.a = 0; await until(free); const real = W().battle; let pelea = 0, gana = 'win'; W().battle = async () => { pelea++; return gana; };
    const pasos = (m, a, b) => { const q = [[a, b]], v = new Set([a + ',' + b]); for (const [x, y] of q) for (const d of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const X = x + d[0], Y = y + d[1], k = X + ',' + Y; if (!v.has(k) && !W().solid(X, Y)) { v.add(k); q.push([X, Y]); } } return v; };
    const entra = (e, otras = {}) => { G().flags = { hola: 1, brasa: 1, salida: 1, ronda: 1, ...otras }; G().gold = 5000; W().load(e.mapa, e.zona[0], e.zona[1], 'down'); A.Fade.a = 0; W().busy = false; };
    const NEC = { ev_ezequiel: [{ ev_lalo: 1 }, { ev_lalo: 2 }], ev_marta: [{ ev_hoguera: 1 }], ev_caldo: [{ ev_desertor: 1 }], ev_todos: [{}, { ev_lalo: 1, ev_hoguera: 1, ev_hielo: 1 }, { ev_carreta: 1, ev_lalo: 1, ev_hoguera: 1, ev_desertor: 1, ev_hielo: 1, ev_sentencia: 1, ev_vela: 1, ev_turno: 1 }] };
    try {
      ok(E.lista.length >= 20 && new Set(E.lista.map(e => e.id)).size === E.lista.length, `${E.lista.length} sucesos de lugar, todos distintos`);
      for (const e of E.lista) {
        const [x0, y0, w, h] = e.zona, m = A.MAPS[e.mapa]; entra(e); const puerta = m.ents.find(q => q.k === 'warp' && q.edge), cel = []; const dentro = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(d => [puerta.x + d[0], puerta.y + d[1]]).find(([a, b]) => !W().solid(a, b)); for (const k in G().flags) void k;
        for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (!W().solid(x, y)) cel.push([x, y]); ok(cel.length && cel.every(([x, y]) => W().entAt(x, y)?.k !== 'escena'), e.id + ': se puede pisar y nada lo tapa'); const todo = pasos(m, cel[0][0], cel[0][1]); ok(todo.size > 120, `${e.id}: conectado con la zona (${todo.size})`); ok(cel.every(([x, y]) => todo.has(x + ',' + y)), e.id + ': una sola pieza'); void dentro;
        ok(!m.ents.some(q => q.k === 'escena' && q.id !== e.id && q.zona[0] < x0 + w && x0 < q.zona[0] + q.zona[2] && q.zona[1] < y0 + h && y0 < q.zona[1] + q.zona[3]), e.id + ': no se encima con otra escena');
        for (const otras of NEC[e.id] || [{}]) { let max = 1; for (elige = 0; elige < max; elige++) for (const r of ['win', 'lose']) {
          entra(e, otras); gana = r; pelea = 0; dicho = []; vistas = []; W().p.x = W().p.ox = cel[0][0]; W().p.y = W().p.oy = cel[0][1]; const n0 = W().ents.length; W().arrive(); ok(W().busy, e.id + ': empieza al pasar'); await until(free); max = Math.max(max, ...vistas, 1); const v = G().flags[e.id];
          if (r === 'lose' && pelea) ok(!v, `${e.id}/${elige}: si pierdes puedes volver`); else { ok(v === 1 || v === 2, `${e.id}/${elige}: se recuerda (${v})`); ok(!W().ents.some(q => /^ev_/.test(q.id) && q.k === 'npc'), `${e.id}/${elige}: nadie se queda tapando (${W().ents.filter(q => /^ev_/.test(q.id) && q.k === 'npc').length})`); const g0 = JSON.stringify([G().gold, G().bag]); W().arrive(); const otra = W().busy; if (otra) { gana = 'lose'; await until(free); gana = r; } ok(G().flags[e.id] === v && (otra || g0 === JSON.stringify([G().gold, G().bag])), e.id + ': solo una vez'); } ok(dicho !== 0 && G().gold >= 0, e.id + ': oro');
          if (!pelea) break; } }
        entra(e, { ...(NEC[e.id] || [{}])[0], fin: 1 }); W().p.x = cel[0][0]; W().p.y = cel[0][1]; const v0 = G().flags[e.id]; W().arrive(); ok(!G().flags[e.id] && !v0, e.id + ': en la paz ya no pasa'); gana = 'lose'; await until(free);
      }
      /* consecuencias */
      entra({ mapa: 'aldea', zona: [16, 17] }, { ev_lalo: 1 }); ok(W().ents.some(e => e.talk === 'lalo'), 'Lalo vive en la aldea si lo llevaste'); entra({ mapa: 'aldea', zona: [16, 17] }, { ev_lalo: 2 }); ok(!W().ents.some(e => e.talk === 'lalo'), 'y no está si lo dejaste');
      /* de camino */
      for (const ruta of E.camino) for (const [m, x, y] of [['pradera', 22, 20], ['ruinas', 20, 26], ['umbria', 20, 12]]) for (elige = 0; elige < 2; elige++) { entra({ mapa: m, zona: [x, y] }); gana = elige ? 'lose' : 'win'; const n0 = W().ents.length; W().event(() => ruta.run(W())); await until(free); if (gana === 'win') ok(!W().ents.some(q => /^ev_/.test(q.id) && q.k === 'npc'), `${ruta.id} en ${m}: se va ${JSON.stringify(W().ents.filter(q => /^ev_/.test(q.id) && q.k === 'npc').map(q => [q.id, q.x, q.y, q.mv]))}`); ok(free(), ruta.id + ' termina'); }
      entra({ mapa: 'pradera', zona: [22, 20] }); ok(!E.on, 'las pruebas no los disparan solas'); E.on = true; G().evp = 200; let hubo = 0; for (let i = 0; i < 900 && !hubo; i++) { W().sinceBattle = 0; G().evp = 200; if (W().arrive()) hubo = 1; } ok(hubo, 'aparecen solos al caminar'); elige = 1; gana = 'win'; await until(free); ok(G().evp === 0, 'y descansan antes del siguiente'); for (let i = 0; i < 100; i++) W().arrive(); ok(free(), 'nunca dos seguidos'); E.on = false;
      /* una pelea de verdad */
      W().battle = real; entra(E.lista.find(e => e.id === 'ev_peaje')); elige = 1; W().arrive(); for (let i = 0; i < 3000 && name() !== 'BattleScene'; i++) { const s = A.top; if (name() === 'DialogScene') s.list ? s.list.choose(1) : s.key('a'); A.tick(40); if (i % 4 === 0) await nap(); } ok(name() === 'BattleScene' && A.top.o.foe.length === 2 && A.top.o.foe[0].lv > 20, 'el bandido pelea a la altura de su zona'); A.render(16);
    } catch (e) { ok(0, 'se detuvo: ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
    return res;
  });
  const mal = out.filter(r => !r[0]); console.log(`eventos: ${out.length - mal.length}/${out.length}`); for (const m of new Set(mal.map(m => m[1]))) console.log('  FALLA', m); for (const e of new Set(err)) console.log('  ERROR', e); await b.close(); process.exit(mal.length || err.length ? 1 : 0);
})();
