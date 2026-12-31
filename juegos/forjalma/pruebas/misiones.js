/* Encargos, historia de Kael, nombres de armas y partidas viejas, a tiempo acelerado. */
const { open } = require('./navegador.js'), { setup } = require('./partida.js');
(async () => {
  const { b, p, err } = await open('pc'); await setup(p);
  const out = await p.evaluate(async () => {
    const A = window.AF, G = () => A.G, W = () => A.world, res = [], ok = (c, m) => res.push([!!c, m]), ch = new MessageChannel(), nap = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); }), name = () => A.top?.constructor.name; A.Clock.speed = 0; let pick = [], dicho = [];
    const step = async () => { A.tick(40); await nap(); }, until = async (f, n = 6000) => { for (let i = 0; i < n; i++) { if (f()) return; const s = A.top; if (name() === 'DialogScene') { if (dicho[dicho.length - 1] !== s.src) dicho.push(s.src); if (i % 2) s.list ? s.list.choose(pick.length ? pick.shift() : 0) : s.key('a'); } await step(); } throw Error('no terminó: ' + name() + ' ' + (A.top.src || '')); };
    const free = () => name() === 'WorldScene' && !W().busy, al = e => { const s = W().spotAt(e); W().p.x = s[0]; W().p.y = s[1]; W().p.mv = false; };
    const usa = async (map, sel, o = []) => { W().load(map, 1, 1, 'down'); const e = W().ents.find(sel); if (!e) throw Error('falta alguien en ' + map); pick = o.slice(); dicho = []; al(e); W().event(() => W().use(e)); await step(); await until(free); return e; };
    A.Fade.a = 0; await until(free);
    try {
      /* encargos */
      const DA = { dagas: ['aldea', 'nina'], medalla: ['aldea', 'viejo'], nombre: ['casa_j', 'abuela'], rebano: ['pradera', 'pastora'], botica: ['bosque', 'runa'], veta: ['volcan', 'petra'], abrigo: ['ruinas', 'nils'], guardia: ['bastion', 'oda'] }, F = G().flags, M = A.Misiones; F.abuela = 1; G().bag = {}; G().arsenal[1] = A.mkWeapon('hacha', 'natura', 11); G().arsenal[2] = A.mkWeapon('baston', 'natura', 12); for (const w of G().arsenal) w.nick = null;
      ok(Object.keys(DA).join() === Object.keys(A.QUESTS).join(), 'hay prueba para cada encargo');
      const cumple = { dagas: () => G().arsenal[0] = A.mkWeapon('dagas', 'rayo', 9), medalla: () => usa('pradera', q => q.k === 'brillo'), nombre: () => G().arsenal[0].nick = 'Rigel', rebano: () => { for (let i = 0; i < 6; i++) M.gano('pradera'); }, botica: () => A.addItem('nucleo_natura', 2), veta: () => A.addItem('acero', 5), abrigo: () => G().arsenal[1] = A.mkWeapon('espada', 'fuego', 20), guardia: () => F.t_s1 = F.t_s2 = F.t_s3 = 1 };
      for (const id in DA) {
        const q = A.QUESTS[id], [m, t] = DA[id], who = e => e.talk === t; await usa(m, who, [1]); ok(M.st(id) === 0, id + ': se puede decir que no'); await usa(m, who, [0]); ok(M.st(id) === 1 && !M.ok(id), id + ': queda anotado y pendiente'); await usa(m, who); ok(M.st(id) === 1, id + ': no paga antes de tiempo');
        await cumple[id](); ok(M.lista()[0].id === id && M.lista()[0].lista, id + ': aparece como listo'); const antes = { ...G().bag }, oro = G().gold; await usa(m, who);
        ok(M.st(id) === 2 && G().gold === oro + q.oro && Object.keys(q.pago).every(k => G().bag[k] === (antes[k] || 0) + q.pago[k] - (q.toma?.[k] || 0)), id + ': entrega el premio'); ok(Object.keys(q.toma || {}).every(k => (G().bag[k] || 0) === (antes[k] || 0) - q.toma[k] + (q.pago[k] || 0)), id + ': toma solo lo pedido'); const b2 = JSON.stringify(G().bag); await usa(m, who); ok(JSON.stringify(G().bag) === b2 && dicho.length, id + ': no paga dos veces');
      }
      ok(A.readSave().flags.q_guardia === 2, 'los encargos se guardan');
      /* Kael: aparece en cada etapa, camina hasta ti, pierde, cuenta su parte y se va */
      const real = W().battle; let gana = 'win', visto = null; W().battle = async o => { visto = o; return gana; };
      const etapa = async (t, map, emb) => { G().emb = emb; W().load(map, 1, 1, 'down'); const e = W().ents.find(q => q.t === t); if (!e) throw Error('Kael no está: ' + t); return e; };
      for (const [t, map, emb] of [['k1', 'pradera', [0, 0, 0]], ['k2', 'bosque', [0, 0, 0]], ['k4', 'ruinas', [1, 1, 0]], ['k5', 'bastion', [1, 1, 0]]]) {
        const [x, y, w, h] = (await etapa(t, map, emb)).zona, c = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!W().solid(i, j)) c.push([i, j]);
        gana = 'lose'; for (const [i, j] of c) { delete G().flags['r_' + t]; const e = await etapa(t, map, emb); Object.assign(W().p, { x: i, y: j, mv: false }); W().arrive(); await step(); await until(free); if (Math.abs(e.x - i) + Math.abs(e.y - j) !== 1) { ok(0, `${t}: no llega junto a ti desde ${i},${j}`); break; } if (W().ents.some(q => q !== e && q.x === e.x && q.y === e.y)) { ok(0, `${t}: pisa a alguien en ${e.x},${e.y}`); break; } }
        ok(c.length > 2 && G().flags['r_' + t] && !G().flags['t_' + t], t + ': te alcanza desde toda su zona y perder no lo borra'); const e = await etapa(t, map, emb); W().p.x = c[0][0]; W().p.y = c[0][1]; ok(!W().sees(e), t + ': no te persigue si ya te retó'); gana = 'win'; dicho = []; al(e); W().event(() => W().use(e)); await step(); await until(free);
        ok(dicho.includes(A.TR[t].r) && G().flags['t_' + t] && !W().ents.includes(e) && visto.foe.length === A.TR[t].party.length, t + ': la revancha avanza la historia'); W().load(map, 1, 1, 'down'); ok(!W().ents.some(q => q.t === t), t + ': ya no vuelve a aparecer');
      }
      ok(visto.foe.some(w => w.nick === 'Antares'), 'su katana ya se llama Antares'); G().flags.fin = 1; G().emb = [1, 1, 1]; await usa('aldea', q => q.t === 'k6'); ok(G().flags.t_k6, 'tras el final te espera en la aldea'); await usa('aldea', q => q.t === 'k6', [0]); ok(visto.foe[0].lv > 1 && dicho[0].includes('revancha'), 'y acepta la revancha'); W().battle = real;
      /* nombres */
      const w = G().arsenal[0]; w.nick = null; const orig = A.especie(w); G().box = [A.mkWeapon('mazo', 'tierra', 8)]; const bautiza = async (abre, i, t) => { pick = [i]; abre(); await until(() => name() === 'NameScene'); const s = A.top; ok(s.w, t + ': muestra el arma'); for (let k = 0; k < 12; k++) { const j = s.list.items.findIndex(q => q.f === 'rnd'); s.list.choose(j); if (!s.v || s.v.length > s.max) { ok(0, 'nombre al azar inválido: ' + s.v); break; } } s.v = 'Vega'; s.fresh = false; s.finish(); await step(); };
      const ar = new A.ArsenalScene(); A.run(ar); await bautiza(() => ar.list.choose(0), 2, 'Arsenal'); ok(w.nick === 'Vega' && A.especie(w) === orig, 'el nombre propio convive con el del modelo'); await bautiza(() => ar.list.choose(0), 2, 'Arsenal'); w.nick = 'Vega'; pick = [2]; ar.list.choose(0); await until(() => name() === 'NameScene'); A.top.v = orig; A.top.fresh = false; A.top.finish(); await step(); ok(w.nick === null, 'escribir el nombre original lo devuelve'); w.nick = 'Vega'; pick = [2]; ar.list.choose(0); await until(() => name() === 'NameScene'); A.top.del(); A.top.v = ''; A.top.finish(); await step(); ok(w.nick === null, 'dejarlo vacío también'); await until(() => A.top === ar); ar.done(); await step();
      const bx = new A.BoxScene(); A.run(bx); await bautiza(() => bx.B.choose(0), 3, 'Baúl'); ok(G().box[0].nick === 'Vega', 'también en el Baúl'); await until(() => A.top === bx); bx.done(); await step();
      /* partidas y nombres */
      ok(A.newState().name === 'Aldebaran', 'el protagonista se llama Aldebaran'); const v = JSON.parse(JSON.stringify(G())); v.name = 'Aren'; v.flags = { hola: 1, brasa: 1, t_v4: 1 }; v.emb = [1, 1, 0]; const r = A.readSave(JSON.stringify(v)); ok(r && r.name === 'Aldebaran' && r.flags.t_v4, 'una partida vieja se abre; el nombre de fábrica anterior pasa a Aldebaran'); v.name = 'Luna'; ok(A.readSave(JSON.stringify(v)).name === 'Luna', 'el nombre que eligió el jugador no se toca'); Object.assign(A.G, r); W().load('ruinas', 1, 1, 'down'); ok(W().ents.some(q => q.t === 'k4'), 'y retoma la historia de Kael donde le toca');
    } catch (e) { ok(0, 'se detuvo: ' + e.message); } return res;
  });
  let mal = 0; for (const [c, m] of out) if (!c) { mal++; console.log('✗', m); } console.log(`${out.length - mal}/${out.length} comprobaciones de misiones`); console.log(err.slice(0, 3)); await b.close(); process.exit(mal || err.length ? 1 : 0);
})();
