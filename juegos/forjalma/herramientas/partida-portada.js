/* Graba el video de la portada de velcoregames.com (sitio/media/forjalma-partida-vN.mp4): partida real, cuadro por cuadro y sin saltos.
   node juegos/forjalma/construir.js && NODE_PATH=$(npm root -g) node juegos/forjalma/herramientas/partida-portada.js <carpeta de salida> [nombre]
   Sin nombre, deja los cuadros de cada escena completa para escoger; con nombre, además une los TRAMOS en un mp4 y su primera imagen. */
const { open } = require('../pruebas/navegador.js'), { setup, go } = require('../pruebas/partida.js'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [, , SALE, NOMBRE] = process.argv, FPS = 30;
/* Cada escena: cuántos segundos se graban y cómo empieza */
const ESCENAS = {
  camino: { dura: 5, pon: { emb: [1, 1, 0], flags: { t_m1: 1, t_m2: 1 } }, mapa: ['pradera'], hace: 'camina' },
  salvaje: { dura: 17, pon: { team: [['katana', 'hielo', 12], ['hacha', 'fuego', 11], ['lanza', 'rayo', 10]] }, mapa: ['bosque'], hace: 'salvaje' },
  maestro: { dura: 14, pon: { team: [['katana', 'hielo', 24], ['mandoble', 'agua', 24], ['lanza', 'rayo', 23]] }, mapa: ['volcan'], hace: 'maestro' },
  evoluciona: { dura: 12, pon: { team: [['espada', 'fuego', 22, { st: 1 }]] }, mapa: ['pradera'], hace: 'evoluciona' },
  ruinas: { dura: 5, pon: {}, mapa: ['ruinas'], hace: 'camina' }
};
/* Lo que queda en el video: [escena, desde, hasta] en segundos */
const TRAMOS = [['camino', .2, 2.3], ['salvaje', .1, 1], ['salvaje', 3.4, 6.2], ['salvaje', 8.6, 14], ['evoluciona', 2.4, 6.6], ['ruinas', .6, 2.8], ['maestro', 3.4, 11]];
(async () => {
  await Promise.all(Object.entries(ESCENAS).map(async ([n, e]) => {
    const { b, p, err } = await open('pc', { viewport: { width: 1280, height: 720 } }), dir = path.join(SALE, n); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.addStyleTag({ content: 'body{display:block!important;padding:0!important}#marca,#mute,#teclas{display:none!important}#stage{width:1280px;height:720px}' }); await p.waitForFunction(() => AF.View.W === 320 && AF.View.H === 180);
    await setup(p, e.pon); await p.evaluate(() => { let s = 5; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
    await p.evaluate(([m, hace]) => {
      const A = window.AF, W = A.world, a = A.MAPS[m].ents.find(q => q.k === 'anvil'); A.Clock.speed = 0; window.requestAnimationFrame = () => 0; W.load(m, a.x, a.y + 1, 'down'); W.busy = false; W.sinceBattle = -1e9; A.Fade.a = 0;
      if (hace === 'camina') { let mejor = null; for (let y = 0; y < W.map.h; y++) for (let x = 0; x < W.map.w; x++) { const c = W.find(x, y, false); if (c && c.length > 24 && c.length < 40 && (!mejor || c.length > mejor.length)) mejor = c; } W.path = mejor; A.Input.held.run = 'key'; }
      if (hace === 'salvaje') W.battle({ n: 2, foe: [A.mkWeapon("guadana", "sombra", 9), A.mkWeapon("espada", "fuego", 9)] });
      if (hace === 'maestro') { const t = A.TR.m2; W.battle({ n: 2, tr: t, foe: t.party.map(([f, ty, l, o]) => A.mkWeapon(f, ty, l, { iv: 20, ...o })) }); }
      if (hace === 'evoluciona') A.run(new A.EvolveScene(A.G.arsenal[0]));
      let espera = 0, turno = 0; const nap = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
      const elige = () => { const s = A.top; if (++espera < 20) return; const k = s?.constructor.name;
        if (k === 'BattleScene') { const B = s.b; if (s.mode === 'cmd' && s.list) { espera = 0; if (hace === 'salvaje' && B.field(1)[0].w.hp < A.maxHp(B.field(1)[0].w) * .6) { s.list.choose(2); return; } s.plan = B.think(s.actor); s.list.choose(0); } else if (s.mode === 'moves' && s.list) { espera = 0; s.list.choose(s.plan?.mi ?? 0); } else if (s.mode === 'target' && s.tgt) { espera = 0; const c = s.tgt.c, w = s.plan?.al ?? s.plan?.tg; s.tgt.res(c.includes(w) ? w : c[0]); } else if (s.msgP && espera > 26) { espera = 12; s.key('a'); } }
        else if (k === 'BagScene') { espera = 0; s.done('sello_m'); } else if (k === 'DialogScene' && espera > 40) { espera = 0; s.key('a'); } };
      window.cuadro = async () => { A.tick(1000 / 30); await nap(); elige(); await nap(); A.render(1000 / 30); return A.View.cv.toDataURL('image/png').split(',')[1]; };
    }, [e.mapa[0], e.hace]);
    for (let i = 0; i < e.dura * FPS; i++) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(await p.evaluate(() => window.cuadro()), 'base64'));
    console.log(n, await p.evaluate(() => [AF.View.W, AF.View.H, AF.top?.constructor.name].join(' ')), err.slice(0, 3)); await b.close();
  }));
  if (!NOMBRE) return;
  const lista = path.join(SALE, 'lista.txt'); fs.writeFileSync(lista, TRAMOS.flatMap(([n, a, z]) => Array.from({ length: Math.round((z - a) * FPS) }, (_, i) => `file '${path.resolve(SALE, n, String(Math.round(a * FPS) + i).padStart(4, '0'))}.png'\nduration ${1 / FPS}`)).join('\n'));
  const mp4 = path.join(SALE, NOMBRE + '.mp4'); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `fps=${FPS},scale=1280:720:flags=neighbor,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '24', '-movflags', '+faststart', '-an', mp4]); const cartel = path.resolve(SALE, 'maestro/0282.png'); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((1280,720),0).save(sys.argv[2],lossless=True,quality=100,method=6)', cartel, path.join(SALE, NOMBRE + '.webp')]); console.log(mp4, (fs.statSync(mp4).size / 1e6).toFixed(2) + ' MB');
})();
