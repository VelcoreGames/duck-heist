/* Zaah en guerra: la ronda del portón, los dos ataques a la aldea, los textos que cambian y la paz del final. */
const { open } = require('./navegador.js'), { setup } = require('./partida.js');
(async () => {
  const { b, p, err } = await open('pc'); await setup(p);
  const out = await p.evaluate(async () => {
    const A = window.AF, G = () => A.G, W = () => A.world, res = [], ok = (c, m) => res.push([!!c, m]), ch = new MessageChannel(), nap = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); }), name = () => A.top?.constructor.name; A.Clock.speed = 0; let dicho = [];
    const until = async (f, n = 6000) => { for (let i = 0; i < n; i++) { if (f()) return; const s = A.top; if (name() === 'DialogScene') { if (dicho.at(-1) !== s.src) dicho.push(s.src); if (i % 2) s.list ? s.list.choose(0) : s.key('a'); } A.tick(40); await nap(); } throw Error('no terminó: ' + name() + ' ' + (A.top.src || '')); };
    const free = () => name() === 'WorldScene' && !W().busy, oido = () => dicho.join(' '); A.Fade.a = 0; await until(free);
    const usa = async (m, sel) => { W().load(m, 1, 1, 'down'); const e = W().ents.find(sel); if (!e) throw Error('falta alguien en ' + m); const s = W().spotAt(e); W().p.x = s[0]; W().p.y = s[1]; dicho = []; W().event(() => W().use(e)); A.tick(40); await until(free); return e; };
    const camina = async (x, y, d) => { dicho = []; W().load('aldea', x, y, d); A.Fade.a = 0; W().busy = false; W().step(d); for (let i = 0; i < 40; i++) { A.tick(16); await nap(); } await until(free); };
    try {
      const F = G().flags; ok(A.EN_GUERRA(), 'al empezar Zaah está en guerra');
      /* música: cada melodía dura lo que su acompañamiento */
      for (const k of ['aldea', 'campo', 'bosque']) { const s = A.SONGS[k], t = s.mel.split(/\s+/).reduce((a, n) => a + +n.split('.').pop(), 0); ok(s.ch.split(' ').length * 16 === t && A.SONGS[k + '_paz'] && s.bpm < A.SONGS[k + '_paz'].bpm, `la melodía de ${k} cuadra (${t}) y es más lenta que la de paz`); }
      for (const k of ['campana', 'cuervo', 'lejos', 'viento_l', 'rebato']) ok(typeof A.SFX[k] === 'function', 'suena ' + k);
      /* primera salida */
      await camina(16, 6, 'up'); ok(F.ronda && oido().includes('Hilario') && oido().includes('son de tu color'), 'el guardia detiene a quien sale por primera vez'); await camina(16, 6, 'up'); ok(!dicho.length, 'y solo una vez');
      await usa('aldea', e => e.dib === 'tablon'); ok(oido().includes('SE BUSCAN') && oido().includes('El papel es nuevo'), 'el tablero busca a los que faltan'); for (const t of ['salome', 'milicia', 'dormido']) { await usa('aldea', e => e.talk === t); ok(dicho.length, t + ' habla'); } await usa('pradera', e => e.talk === 'viuda'); ok(dicho.length, 'hay alguien en el camino');
      for (const t of ['guardia', 'nina', 'viejo']) ok(W().load('aldea', 16, 17, 'up') || W().ents.find(e => e.talk === t).armas.length, t + ' va con arma');
      /* los dos ataques: aparecen cuando toca, se pelean una vez y se quedan dormidos */
      const real = W().battle; let gana = 'win', n = 0; W().battle = async o => { n++; return gana; };
      for (const [id, antes, despues] of [['asalto1', 'viento', 'natura'], ['asalto2', 'fuego', 'tierra']]) {
        W().load('aldea', 16, 17, 'up'); const esta = () => W().ents.find(e => e.t === id); ok(!esta(), id + ': no está antes de tiempo'); F['orbe_' + antes] = 1; for (const t of ['antes', 'despues']) { if (t === 'despues') { F['orbe_' + despues] = 1; W().load('aldea', 16, 17, 'up'); ok(!esta(), id + ': si sigues de largo no te espera'); delete F['orbe_' + despues]; } }
        n = 0; gana = 'lose'; await camina(16, 1, 'down'); ok(n === 1 && !F['t_' + id], id + ': te ataca al entrar y perder no lo borra'); ok(oido().includes('campana'), id + ': suena la campana'); gana = 'win'; const oro = JSON.stringify(G().bag); await camina(16, 1, 'down'); if (!F['t_' + id]) await usa('aldea', e => e.t === id); ok(F['t_' + id] && JSON.stringify(G().bag) !== oro, id + ': se vence y dan las gracias');
        F['orbe_' + despues] = 1; n = 0; await camina(16, 1, 'down'); const e = esta(); ok(n === 0 && e && e.duerme, id + ': queda dormido en la aldea'); await usa('aldea', q => q.t === id); ok(n === 0 && dicho.length, id + ': dormido se puede ver, no pelear');
      }
      W().battle = real; await usa('aldea', e => e.dib === 'tablon'); ok(oido().includes('Dormido. Está con nosotros') && oido().includes('De descanso'), 'el tablero tacha a los que volvieron'); await usa('aldea', e => e.talk === 'nina'); ok(dicho.length, 'Mila sabe que su papá duerme');
      /* la paz */
      const pasto = A.PAL.pradera.g.join(); F.fin = F.t_vhorr = F.parte1 = F.parte2 = F.parte3 = 1; W().load('aldea', 16, 17, 'up'); ok(!A.EN_GUERRA() && A.PAL.pradera.g.join() !== pasto, 'al terminar vuelve el color'); ok(!W().ents.some(e => ['asalto1', 'asalto2'].includes(e.t) || ['salome', 'milicia', 'dormido'].includes(e.talk)), 'ya no hay vigías ni dormidos'); await usa('aldea', e => e.talk === 'hilario'); ok(oido(), 'Hilario despertó'); await usa('aldea', e => e.dib === 'tablon'); ok(oido().includes('gato gris'), 'y el tablero quedó vacío');
      delete F.fin; W().load('aldea', 16, 17, 'up'); ok(A.PAL.pradera.g.join() === pasto, 'otra partida a medias vuelve a estar oscura');
      /* nada tapa los caminos ni se dibuja mal */
      for (const id in A.MAPS) { W().load(id, 2, 2, 'down'); for (const e of W().ents) if (e.k === 'sign') ok(typeof (typeof e.text === 'function' ? e.text() : e.text) !== 'undefined', id + ': letrero sin texto'); }
      A.OPTS.calm = 1; W().load('pradera', 22, 31, 'up'); W().draw(A.View.cx ?? A.View.cv.getContext('2d')); A.OPTS.calm = 0; ok(1, 'con menos movimiento también se dibuja');
    } catch (e) { ok(0, 'se detuvo: ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
    return res;
  });
  const mal = out.filter(r => !r[0]); console.log(`guerra: ${out.length - mal.length}/${out.length}`); for (const m of mal) console.log('  FALLA', m[1]); for (const e of new Set(err)) { console.log('  ERROR', e); } await b.close(); process.exit(mal.length || err.length ? 1 : 0);
})();
