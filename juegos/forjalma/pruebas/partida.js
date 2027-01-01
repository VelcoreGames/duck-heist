/* Partida de prueba con arsenal variado para capturas y comprobaciones */
exports.setup = (p, o = {}) => p.evaluate(async o => {
  const A = window.AF, S = A.newState(); A.G = S; S.name = 'Luna'; S.look = o.look || { skin: 1, style: 3, hair: 3, tunic: 1, cape: 0 }; S.flags = { hola: 1, brasa: 1, salida: 1, anvil_aldea: 1, ...o.flags }; for (const t of o.orbes || []) { S.orbes[t] = 1; S.flags['orbe_' + t] = 1; } S.gold = o.gold ?? 3000;
  for (const [f, t, lv, x] of o.team || [['katana', 'hielo', 12], ['hacha', 'fuego', 11], ['baston', 'natura', 12, { br: 'solar' }], ['lanza', 'rayo', 23], ['escudo', 'luz', 9]]) A.giveWeapon(A.mkWeapon(f, t, lv, { iv: 14, ...x })); for (const w of o.box || []) S.box.push(A.mkWeapon(...w)); for (const w of S.arsenal.concat(S.box)) S.dex[w.f + '_' + w.t[0]] = 2; Object.assign(S.bag, o.bag || { kit2: 3, sello_t: 4, sello_m: 1, hierro: 6, acero: 4, nucleo_fuego: 2, nucleo_sombra: 1, piedra_astral: 1, drusa: 2, pano: 1, chispa: 1, aceite: 2, humo: 1 });
  Object.assign(S, { map: 'aldea', x: 16, y: 18, dir: 'down' }, o.at); A.Scenes.length = 0; A.Clock.timers.length = 0; A.playWorld(); await new Promise(r => setTimeout(r, 60)); A.Fade.a = 0; }, o);
exports.go = (p, m, x, y, d = 'down') => p.evaluate(([m, x, y, d]) => { AF.world.load(m, x, y, d); AF.world.busy = false; AF.Fade.a = 0; }, [m, x, y, d]);
/* Peleas controladas paso a paso desde la página: T.nuevo, T.pelea, T.paso, T.cmd, T.orden, T.ataca */
exports.motor = p => p.evaluate(() => {
    const A = AF, ch = new MessageChannel(), nap = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); }), T = window.T = { A, vio: [] };
    T.nuevo = (o = {}) => { A.G = A.newState(); Object.assign(A.G, o); A.OPTS.tino = 1; A.OPTS.fast = 0; A.BattleScene.auto = false; A.G.arsenal.push(A.mkWeapon('espada', 'fuego', 30, { iv: 14 }), A.mkWeapon('lanza', 'agua', 30, { iv: 14 })); A.G.flags.hola = A.G.flags.sabe_tino = 1; A.G.haz = A.G.haz || {}; A.Scenes.length = 0; A.Clock.timers.length = 0; A.playWorld(); A.Fade.a = 0; T.fin = null; };
    T.pelea = o => { T.fin = null; A.world.event(async () => { T.fin = await A.world.battle(o); }); };
    T.paso = async (f, n = 4000, haz) => { A.Clock.speed = 0; try { for (let i = 0; i < n; i++) { if (f()) return true; A.tick(16); haz?.(A.top); if (i % 8 === 0) await nap(); } return false; } finally { A.Clock.speed = 1; } };
    T.cmd = () => A.top?.mode === 'cmd' && !!A.top.list; T.orden = k => A.top.list.choose(A.top.list.items.findIndex(i => i.k === k));
    T.ataca = async i => { T.orden('mano'); await T.paso(() => A.top.mode === 'moves' && A.top.list); if (i >= 0) A.top.list.choose(i); };
  });
