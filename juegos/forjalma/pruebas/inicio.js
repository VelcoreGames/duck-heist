/* La primera media hora: una partida nueva desde el título, con botones de verdad. Cuenta lo que se lee antes de la primera pelea
   y revisa que la pelea guiada enseñe, que perder no rompa nada y que al final se pueda salir con dos armas. Uso: node pruebas/inicio.js [pc|movil] [fotos] */
const { open } = require('./navegador.js'), fs = require('fs'), [, , T = 'pc', FOTOS] = process.argv;
(async () => {
  const { b, p, err } = await open(T); const juega = (fam, el, pierde, foto) => p.evaluate(async ([fam, el, pierde, foto]) => {
    const A = window.AF, r = { cajas: 0, palabras: 0, antes: 0, antesP: 0, turnos: 0, consejos: [], fotos: [], dice: [] }, ch = new MessageChannel(), nap = () => new Promise(q => { ch.port1.onmessage = q; ch.port2.postMessage(0); }), name = () => A.top?.constructor.name, pal = s => s.split(/\s+/).filter(Boolean).length;
    localStorage.clear(); A.Scenes.length = 0; A.Clock.timers.length = 0; A.Clock.speed = 0; A.OPTS.tino = 1; A.BattleScene.auto = false; let fin = 0; (async () => { if (await A.newGame()) { A.playWorld(); fin = 1; } })();
    let ult = null, msg = '', elig = 0; const retrata = k => { if (foto && !r.fotos.some(f => f[0] === k)) { const s = A.top; if (s.len) s.n = s.len; if (s.msg) s.typed = s.msg.length; A.render(16); A.render(400); r.fotos.push([k, A.View.cv.toDataURL()]); } };
    for (let i = 0; i < 60000; i++) {
      const s = A.top, n = name(); if (n === 'DialogScene') { if (s !== ult) { ult = s; r.cajas++; r.palabras += pal(s.src); r.dice.push(s.src); if (!r.turnos) { r.antes++; r.antesP += pal(s.src); } } if (i % 12 === 0) { retrata('habla' + r.cajas); if (s.list) s.list.choose(s.src.includes('nombre') ? 0 : 0); else s.key('a'); } }
      else if (n === 'CustomizeScene') { if (i % 30 === 0) s.done(true); } else if (n === 'StarterScene') { if (i % 30 === 0 && !s.lock) { if (!s.s) { s.sel(['espada', 'katana', 'hacha'].indexOf(fam)); retrata('arma'); s.key('a'); elig++; } else { s.sel(s.els.indexOf(el)); s.key('a'); } } }
      else if (n === 'BattleScene') { const B = s.b; if (pierde && B.g[0].hp > 1) B.g[0].hp = 1; if (s.msg !== msg) { msg = s.msg; if (/Es tu turno|Ímpetu/.test(msg)) r.consejos.push(msg); } if (s.ar) { if (Math.abs(s.ar.t - s.ar.d) < 40 && !pierde) s.golpeaAro(); } else if (s.mode === 'cmd' && s.list && i % 6 === 0) { retrata('pelea'); r.turnos++; const k = s.list.items.findIndex(q => q.full); s.list.choose(pierde ? 2 : k >= 0 ? k : 0); } else if (s.mode === 'moves' && s.list && i % 6 === 0) s.list.choose(0); else if (s.msgP && i % 10 === 0) { if (/Ímpetu lleno|Es tu turno/.test(s.msg)) retrata(s.msg.slice(0, 5)); s.key('a'); } }
      if (fin && n === 'WorldScene' && !s.busy && A.G.flags.hola && r.turnos && i % 20 === 0) { retrata('libre'); break; } A.tick(1000 / 30); await nap();
    }
    return { ...r, name: name(), armas: A.G.arsenal.map(w => w.f + ' ' + w.t), flags: { ...A.G.flags }, vida: A.G.vida, oro: A.G.gold, mapa: A.world?.map.id, paso: A.objective(), gente: A.world?.ents.filter(e => e.duerme).length };
  }, [fam, el, pierde, foto]);
  let mal = 0; const ok = (c, t) => { console.log((c ? 'bien ' : 'MAL  ') + t); if (!c) mal++; };
  for (const [f, e, q] of [['espada', 'fuego', 0], ['katana', 'sombra', 0], ['hacha', 'agua', 1]]) { const r = await juega(f, e, q, !q && f === 'espada' && FOTOS), t = `${f} de ${e}${q ? ', perdiendo' : ''}: `;
    ok(r.name === 'WorldScene' && r.mapa === 'herreria', t + 'termina libre en la herrería'); ok(r.antes <= 9, t + `${r.antes} textos y ${r.antesP} palabras antes de pelear`); ok(r.turnos > 0 && r.turnos < 12, t + r.turnos + ' órdenes en la pelea'); ok(q || r.consejos.length >= 2, t + 'consejos: ' + r.consejos.join(' / ')); ok(r.armas.length === 2 && r.flags.brasa && r.flags.hola, t + 'sale con ' + r.armas.join(' y ')); ok(r.vida === 1 && r.oro >= 500, t + 'vida completa y sin perder oro'); ok(/Vera/.test(r.paso), t + 'sigue: ' + r.paso); ok(!r.gente, t + 'el leñador ya no estorba en la herrería'); console.log('     en total ' + r.cajas + ' textos y ' + r.palabras + ' palabras');
    for (const [k, d] of r.fotos) fs.writeFileSync(`${FOTOS}/${k}.png`, Buffer.from(d.split(',')[1], 'base64')); }
  if (err.length) ok(false, 'errores: ' + err[0]); await b.close(); console.log(mal ? mal + ' fallas' : 'OK inicio ' + T); process.exit(mal ? 1 : 0);
})();
