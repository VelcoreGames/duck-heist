// Una foto de una pelea con la pantalla completa, para la galería de la página.
//   NODE_PATH=$(npm root -g) node tools/jefes/foto.cjs <carpeta> <jefe> <ataque> <cuadros,separados,por,comas> [fase] [semilla]
// Deja un PNG de 1600×900 por cada cuadro: el pollito se mueve y dispara solo.
const { chromium } = require('playwright'), [, , CARPETA, ID, QUE, CUADROS, FASE = '0', SEMILLA = '7'] = process.argv;
(async () => {
  const b = await chromium.launch();
  await Promise.all(CUADROS.split(',').map(async n => {
    const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => console.log('FALLA', String(e).slice(0, 400))); await p.route('**/*supabase*/**', r => r.abort()); await p.goto('http://127.0.0.1:5199/duck-heist?auditoria=1'); await p.waitForTimeout(900);
    await p.evaluate(async ({ id, que, n, fase, semilla }) => {
      const de = m => import(/* @vite-ignore */ `/src/${m}`), G = await de('game/engine.ts'), D = await de('game/data.ts'), C = await de('game/constants.ts'), M = await de('game/mapgen.ts'), X = await de('game/bossExpansion.ts'), R = await de('partida/revision.tsx'), { TREN } = await de('tren/tren.ts'), AN = C.CANVAS_WIDTH, AL = C.CANVAS_HEIGHT, S = C.GameState;
      await document.fonts.ready; let r0 = semilla; Math.random = () => { r0 = (r0 + 0x6d2b79f5) | 0; let t = Math.imul(r0 ^ (r0 >>> 15), 1 | r0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      R.muestra({ nombre: id, pelea: true, pon: e => {
        const def = X.bossDef(id), tier = X.MINIBOSSES[id] ? 'mini' : X.SUBBOSSES[id] ? 'sub' : 'boss', piso = def.tren !== undefined ? TREN + def.tren : Math.min(5, def.floorBand);
        e.map = M.generateMap(piso, e.run.seed); if (def.tren !== undefined) e.run.lugar = 'tren'; e.contents = new Map(); const k = [...e.map.rooms].find(([, r]) => r.type === { mini: 'MINIBOSS', sub: 'SUBBOSS', boss: 'BOSS' }[tier])?.[0] ?? e.map.bossKey; G.enterRoom(e, k, null);
        const c = G.getContentOf(e), s = e.map.rooms.get(k), P = e.player; s.cleared = false; c.enemies.length = 0; c.seDanCuenta = 0; const q = G.makeBossEnemy(def, id, tier, G.floorScale(piso, s.distance)); c.enemies.push(q); P.weapons = [{ ...D.WEAPONS.quack_blaster }, null];
        const a0 = .9, va = f => { const a = a0 + f * .011; P.x = AN / 2 - 7 + Math.cos(a) * AN * .3; P.y = AL * .6 + Math.sin(a) * AL * .25; e.mouseX = q.x + q.size / 2; e.mouseY = q.y + q.size * .2; e.mouseDown = f % 30 < 18; P.hp = 5; P.invulnTimer = 0; e.state = S.PLAYING; e.transition.active = false; e.bossIntroTimer = 0; q.spawnAnim = 0; G.updateEngine(e); q.hp = Math.max(q.hp, q.maxHp * (fase ? .4 : .72)); };
        let f = 0; for (let i = 0; i < fase; i++) { q.hp = q.maxHp * (tier === 'boss' && !i ? .6 : .3); va(f++); } for (; f < 90; f++) va(f);
        if (que !== 'pelea') { q.hace = que; q.turno = 0; q.abierto = 0; q.alto = 0; } for (let i = 0; i < n; i++) va(f++); e.toastTimer = 0; e.tutorialHint = undefined;
      } }, false);
    }, { id: ID, que: QUE, n: +n, fase: +FASE, semilla: +SEMILLA });
    await p.waitForTimeout(600); await p.screenshot({ path: `${CARPETA}/${ID}-${QUE}-${n}.png` }); await p.close();
  })); await b.close();
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
