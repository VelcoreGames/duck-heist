/* Graba el video de la portada de velcoregames.com (sitio/media/forjalma-partida-vN.mp4): partida real, cuadro por cuadro y sin saltos.
   node juegos/forjalma/construir.js && NODE_PATH=$(npm root -g) node juegos/forjalma/herramientas/partida-portada.js <carpeta de salida> [nombre]
   Sin nombre, deja los cuadros de cada escena completa para escoger; con nombre, además une los TRAMOS en un mp4 y su primera imagen. */
const { open } = require('../pruebas/navegador.js'), { setup, go } = require('../pruebas/partida.js'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [, , SALE, NOMBRE] = process.argv, FPS = 30;
/* Cada escena: cuántos segundos se graban y cómo empieza. Si falta un mensaje de los TRAMOS o el rival esquiva, se vuelve a grabar con otra suerte (semilla) */
const LK = { skin: 1, style: 6, hair: 3, tunic: 1, cape: 0 };
const ESCENAS = {
  camino: { dura: 5, pon: { look: LK, orbes: ['viento', 'natura'], flags: { vera1: 1 } }, mapa: ['pradera'], hace: 'camina' },
  salvaje: { dura: 27, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 16], ['dagas', 'natura', 15], ['lanza', 'rayo', 15]] }, mapa: ['bosque'], hace: 'salvaje' },
  maestro: { dura: 19, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 26], ['mazo', 'agua', 26], ['lanza', 'rayo', 25]] }, mapa: ['templo'], hace: 'maestro' },
  una: { dura: 18, semilla: 10, manos: 1, pon: { look: { ...LK, style: 4 }, team: [['mandoble', 'fuego', 30], ['lanza', 'rayo', 25]] }, mapa: ['raices'], hace: 'una' },
  fusion: { dura: 9, pon: { look: LK, team: [['katana', 'fuego', 28, { st: 1 }], ['katana', 'hielo', 28, { st: 1 }], ['lanza', 'rayo', 25]] }, mapa: ['pradera'], hace: 'fusion' },
  almas: { dura: 18, semilla: 5, manos: 1, pon: { look: LK, team: [['katana', 'fuego', 28, { st: 1 }], ['katana', 'hielo', 28, { st: 1 }], ['lanza', 'rayo', 25]] }, mapa: ['templo'], hace: 'almas' },
  magia: { dura: 20, semilla: 5, pon: { look: LK, team: [['baston', 'hielo', 38], ['mazo', 'tierra', 38], ['lanza', 'rayo', 30]] }, mapa: ['vendaval'], hace: 'magia' },
  evoluciona: { dura: 12, pon: { team: [['espada', 'fuego', 22, { st: 1 }]] }, mapa: ['pradera'], hace: 'evoluciona' }
};
/* Lo que queda en el video: [escena, desde, hasta] en segundos, o [escena, mensaje, desde, hasta] contados a partir de ese mensaje del combate */
const TRAMOS = [['camino', .2, 1.8], ['salvaje', /se levanta/, -.6, .7], ['salvaje', /^¡Corte Veloz/, .3, 2], ['salvaje', /usó (Filo Maldito|Cosecha)/, .2, 1.9], ['salvaje', /aceptó tu voluntad/, -1.3, .7], ['evoluciona', 4.2, 6.1], ['una', /^¡Partemontañas/, .3, 2.6], ['fusion', 1.1, 7], ['almas', /desata/, 0, 3.5], ['magia', /^¡Cero Absoluto/, .3, 2.9], ['magia', /^¡Colapso/, .3, 2.9], ['maestro', 1.6, 2.7], ['maestro', /^¡Luna Creciente/, .3, 1.9], ['maestro', /desata/, 0, 4.4]];
const dijo = {}, cuando = (n, m) => dijo[n].findIndex((t, i) => m.test(t) && !m.test(dijo[n][i - 1] || ''));
const rango = ([n, m, a, z]) => m instanceof RegExp ? [n, cuando(n, m) / FPS + a, cuando(n, m) / FPS + z] : [n, m, a];
const graba = async ([n, e]) => {
    const { b, p, err } = await open('pc', { viewport: { width: 1280, height: 720 } }), dir = path.join(SALE, n); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.addStyleTag({ content: 'body{display:block!important;padding:0!important}#marca,#mute,#teclas{display:none!important}#stage{width:1280px;height:720px}' }); await p.waitForFunction(() => AF.View.W === 320 && AF.View.H === 180);
    await p.evaluate(s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, e.semilla || 5); await setup(p, e.pon); await p.evaluate(s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, e.semilla || 5);
    await p.evaluate(([m, hace, manos]) => {
      const A = window.AF, W = A.world, a = A.MAPS[m].ents.find(q => q.k === 'anvil') || { x: 18, y: 16 }; A.Clock.speed = 0; A.G.manos = manos; A.G.name = 'Aldebaran'; window.requestAnimationFrame = () => 0; W.load(m, a.x, a.y + 1, 'down'); W.busy = false; W.sinceBattle = -1e9; A.Fade.a = 0;
      if (hace === 'camina') { let mejor = null; for (let y = 0; y < W.map.h; y++) for (let x = 0; x < W.map.w; x++) { const c = W.find(x, y, false); if (c && c.length > 24 && c.length < 40 && (!mejor || c.length > mejor.length)) mejor = c; } W.path = mejor; A.Input.held.run = 'key'; }
      if (hace === 'salvaje') W.battle({ n: 1, foe: [A.mkWeapon('guadana', 'sombra', 14)] });
      if (hace === 'almas') A.G.arsenal.splice(0, 2, A.fusiona(A.G.arsenal[0], A.G.arsenal[1])); if (hace === 'fusion') { const s = new A.FusionScene(A.G.arsenal[0], A.G.arsenal[1]); A.run(s); s.play(); }
      if (hace === 'maestro' || hace === 'una' || hace === 'almas' || hace === 'magia') { const t = A.TR[{ maestro: 'nerea', magia: 'vera', una: 'bruno', almas: 'teo' }[hace]], mas = { magia: 24, una: 10 }[hace] || 0; W.battle({ n: t.n_ || 1, tr: t, foe: t.party.map(([f, ty, l, o]) => A.mkWeapon(f, ty, l + mas, { iv: 20, ...o })) }); }
      if (hace === 'evoluciona') A.run(new A.EvolveScene(A.G.arsenal[0]));
      let espera = 0, turno = 0; const nap = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
      const elige = () => { const s = A.top; if (++espera < 20) return; const k = s?.constructor.name;
        if (k === 'BattleScene') { const B = s.b, pon = (k, h) => s.list.choose(s.list.items.findIndex(i => i.k === k && (h == null || i.h == null || i.h === h))); if (s.mode === 'cmd' && s.list) { espera = 0; turno++;
            if (hace === 'salvaje' && turno > 2) { pon('bolsa'); return; }
            /* el tercer turno enseña el ataque combinado o el golpe maestro */
            if (hace !== 'salvaje' && hace !== 'magia' && turno === (hace === 'almas' ? 1 : 2)) { B.g[0].imp = s.F[0].imp = 3; s.list.items = s.ordenes(); pon('duo'); return; }
            if (hace === 'magia') { const h = turno - 1 & 1; s.plan = { mi: Math.max(0, B.g[0].d[h].mv.findIndex(q => { const m = A.MOVES[q.id]; return m.c === 'mag' && m.p > 99; })) }; pon('mano', h); return; }
            const g = B.g[0], fis = h => g.d[h] ? g.d[h].mv.findIndex(q => { const m = A.MOVES[q.id]; return m.c === 'fis' && !m.fx.far && (hace !== 'salvaje' || m.p < 60); }) : -1, h = turno & 1 || fis(1) < 0 ? 0 : 1; s.plan = { mi: Math.max(0, fis(h)) }; pon('mano', h); }
          else if (s.mode === 'moves' && s.list) { espera = 0; s.list.choose(s.plan?.mi ?? 0); } else if (s.mode === 'target' && s.tgt) { espera = 0; s.tgt.res(s.tgt.c[0]); } else if (s.msgP && espera > 26) { espera = 12; s.key('a'); } }
        else if (k === 'BagScene') { espera = 0; s.done('sello_m'); } else if (k === 'DialogScene' && espera > 40) { espera = 0; s.key('a'); } };
      window.cuadro = async () => { A.tick(1000 / 30); await nap(); elige(); await nap(); A.render(1000 / 30); return [A.View.cv.toDataURL('image/png').split(',')[1], A.top?.msg || '']; };
    }, [e.mapa[0], e.hace, e.manos || 2]);
    dijo[n] = []; for (let i = 0; i < e.dura * FPS; i++) { const [foto, msg] = await p.evaluate(() => window.cuadro()); dijo[n].push(msg); fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(foto, 'base64')); }
    console.log(n, e.semilla, err.slice(0, 3)); await b.close();
    const fin = dijo[n].findIndex(t => /esquivó el ataque/.test(t)), mal = TRAMOS.some(t => t[0] === n && t[1] instanceof RegExp && cuando(n, t[1]) < 0 || t[0] === n && rango(t)[2] > e.dura) || fin >= 0;
    if (mal) { if (e.semilla > 14) throw Error(n + ': ninguna suerte sirvió'); return graba([n, { ...e, semilla: (e.semilla || 5) + 1 }]); }
};
(async () => {
  await Promise.all(Object.entries(ESCENAS).map(graba));
  if (!NOMBRE) return;
  const lista = path.join(SALE, 'lista.txt'); fs.writeFileSync(lista, TRAMOS.map(rango).flatMap(([n, a, z]) => Array.from({ length: Math.round((z - a) * FPS) }, (_, i) => `file '${path.resolve(SALE, n, String(Math.round(a * FPS) + i).padStart(4, '0'))}.png'\nduration ${1 / FPS}`)).join('\n'));
  const mp4 = path.join(SALE, NOMBRE + '.mp4'); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `fps=${FPS},scale=1280:720:flags=neighbor,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '36', '-movflags', '+faststart', '-an', mp4]); const cartel = path.resolve(SALE, 'maestro', String(cuando('maestro', /desata/) + 76).padStart(4, '0') + '.png'); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((1280,720),0).save(sys.argv[2],lossless=True,quality=100,method=6)', cartel, path.join(SALE, NOMBRE + '.webp')]); console.log(mp4, (fs.statSync(mp4).size / 1e6).toFixed(2) + ' MB');
})();
