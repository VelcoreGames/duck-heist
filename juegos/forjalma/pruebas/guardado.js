/* Una partida guardada con el nombre anterior del juego debe seguir apareciendo en «Continuar». */
const { open, shot, kind } = require('./navegador.js'), { setup } = require('./partida.js');
(async () => {
  let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok    ' : 'FALLA ') + m); };
  await Promise.all(['pc', 'movil', 'apaisado'].map(async K => {
    const { b, p, err } = await open(K); await setup(p);
    await p.evaluate(() => { AF.G.gold = 4321; AF.saveGame(true); const s = localStorage.getItem('forjalma.save.v1'); localStorage.clear(); localStorage.setItem('animaforge.save.v1', s); localStorage.setItem('animaforge.opts.v1', '{"on":false}'); });
    await p.reload(); await p.waitForFunction(() => window.AF && AF.top?.constructor.name === 'TitleScene'); await p.waitForTimeout(900); await shot(p, K + '_titulo');
    const r = await p.evaluate(() => { const s = AF.readSave(); return [s?.gold, s?.arsenal.length, AF.AudioSys.on, document.title, AF.top.list.items[0].n].join('|'); });
    ok(r === '4321|5|false|Forjalma: Crónicas del Acero Vivo · Velcore Games|Continuar', K + ' · partida y opciones anteriores: ' + r);
    await p.keyboard.press('z'); await p.waitForFunction(() => AF.top?.constructor.name === 'WorldScene', null, { timeout: 6000 }).catch(() => { }); ok(await kind(p) === 'WorldScene' && await p.evaluate(() => AF.G.gold) === 4321, K + ' · Continuar abre esa partida');
    await p.evaluate(() => { AF.G.gold = 5000; AF.saveGame(true); }); ok(await p.evaluate(() => AF.readSave().gold) === 5000 && await p.evaluate(() => JSON.parse(localStorage.getItem('animaforge.save.v1')).gold) === 4321, K + ' · guarda con el nombre nuevo sin tocar la copia vieja');
    ok(!err.length, K + ' · sin errores ' + err.slice(0, 2).join('\n')); await b.close();
  })); process.exit(bad ? 1 : 0);
})();
