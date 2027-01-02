/* El golpe único de cada jefe, en una pelea de verdad: avisa, pega, se dibuja y se puede evitar.
   node pruebas/jefes.js pc|movil [calma] [parte/partes]      (IDIOMA=en lo corre en inglés)  */
const { open } = require('./navegador.js'), assert = require('assert'), [kind = 'pc', ...mas] = process.argv.slice(2), calma = mas.includes('calma'), [parte, partes] = (mas.find(q => q.includes('/')) || '1/1').split('/').map(Number);
(async () => {
  const { b, p, err } = await open(kind); await p.waitForFunction(() => window.AF?.top, null, { timeout: 20000 });
  const r = await p.evaluate(async ([calma, parte, partes]) => {
    AF.newGame(); await new Promise(r => setTimeout(r, 900)); AF.G.name = 'Aldebaran'; AF.G.opts.fast = 2; AF.G.vida = 1; if (calma) { AF.OPTS.calm = 1; AF.G.opts.calm = 1; }
    const sale = []; let cual = 0; const jefes = Object.keys(AF.TR).filter(k => AF.TR[k].jefe), vistos = new Set();
    for (const id of jefes) for (const J of [].concat(AF.TR[id].jefe)) {
      if (J.fase && vistos.has(J.dib) && id !== 'vhorr2') continue; vistos.add(J.dib); if (cual++ % partes !== parte - 1) continue; AF.Scenes.length = 0; const tr = AF.TR[id], lv = Math.max(...tr.party.map(q => q[2])), h = { id, n: J.n, dib: J.dib, avisos: 0, pega: 0, evita: 0, dano: 0, cabe: 1, duerme: 0, sal: !!J.sal };
      AF.G.arsenal = ['fuego', 'agua', 'natura'].map((t, i) => AF.mkWeapon(['espada', 'hacha', 'lanza'][i], t, lv)); AF.G.manos = 2;
      const sc = new AF.BattleScene({ tr: { ...tr, evol: null }, foe: tr.party.map(([f, y, l, o]) => AF.mkWeapon(f, y, l, { iv: 20, ...o })), bg: 'volcan' }), [g, f] = sc.b.g; f.fase = J.fase || 0; let fin = 0, paso = 0; g.mx *= 3; const S = J.sal || [], play = sc.play.bind(sc);
      sc.play = async ev => { for (const e of ev) { if (e.k === 'carga' && e.J) h.avisos++; if (e.k === 'falla') h.evita++; if (e.k === 'move' && e.jefe) { h.pega++; const i = ev.indexOf(e), d = ev.slice(i).find(q => ['hp', 'hit'].includes(q.k) && q.u === g); h.dano += d ? 1 : 0; } } return play(ev); };
      sc.aro = () => Promise.resolve(0);
      const ataca = () => { for (const [k, w] of g.d.entries()) for (const [mi, m] of (w?.mv || []).entries()) if (AF.MOVES[m.id].p && AF.MOVES[m.id].c === 'fis') { m.pp = 9; return { type: 'move', h: k, mi }; } };
      sc.ask = async () => {
        const c = f.carga; g.hp = Math.round(g.mx * (S.includes('sano') ? .6 : 1)); g.sta = f.sta = null; g.imp = 1; if (!c) { f.hp = f.mx; if (h.pega && (h.evita || !h.sal)) { fin = 1; return new Promise(() => 0); } if (++paso > 24) { fin = 2; return new Promise(() => 0); } return { type: 'cubre' }; }
        if (sc.aviso !== J) h.cabe = 0; if (f.hp > f.mx * .9) f.hp = c.hp = f.mx;
        if (!h.pega) { const t = S.some(s => ['cubre', 'quieto', 'sinacero', 'vacio'].includes(s)) ? ataca() : { type: 'cubre' }; if (S.includes('golpe') || S.includes('golpazo')) c.hp = f.hp = f.mx; return t; }
        if (S.includes('sano')) { g.hp = g.mx; return { type: 'cubre' }; } if (S.includes('armas')) return { type: 'armas', d: [2, -1] }; if (S.includes('cura')) c.cura = 1; if (S.includes('estado')) f.sta = 'quemadura'; if (S.includes('golpe') || S.includes('golpazo')) f.hp = Math.round(f.mx * .6); return { type: 'cubre' };
      };
      AF.run(sc); let roto; sc.main().catch(e => roto = h.error = String(e.stack).slice(0, 300)); let n = 0; while (!fin && !roto && n++ < 4000) { AF.tick(34); if (n % 2) AF.render(); await 0; await 0; await 0; if (n % 40 === 0) await new Promise(r => setTimeout(r)); if (g.sueno) h.duerme = 1; }
      h.cabe = h.cabe && AF.wrap(J.pista, 153).length < 3; h.fin = fin; h.mancha = [sc.fx.some(f => f.k === 'jefe'), !!sc.titulo, sc.L[1].haloJ !== undefined].filter(Boolean).length; h.pasos = n; sale.push(h);
    } return sale;
  }, [calma, parte, partes]).catch(e => { console.log('ERR', e.message.slice(0, 600), err.slice(0, 3)); process.exit(1); });
  for (const h of r) { const ok = h.fin === 1 && h.avisos && h.pega && h.dano && (h.evita || !h.sal) && h.cabe && !h.mancha && (h.dib !== 'invierno' || h.duerme); if (!ok) console.log('MAL', JSON.stringify(h)); h.ok = !!ok; }
  assert.deepEqual(err, [], 'sin errores'); assert(r.length >= Math.floor(30 / partes), 'son ' + r.length); assert(r.every(h => h.ok)); const dib = new Set(r.map(h => h.dib)); console.log(`OK jefes ${kind}${calma ? ' en calma' : ''}: ${r.length} golpes, ${dib.size} dibujos distintos, todos avisan, pegan y se pueden evitar`); await b.close();
})().catch(e => { console.log('FALLO', e.message); process.exit(1); });
