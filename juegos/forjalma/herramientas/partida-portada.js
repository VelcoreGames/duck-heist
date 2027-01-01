/* Graba el video de la portada de velcoregames.com (sitio/media/forjalma-partida-vN.mp4): partida real, cuadro por cuadro y sin saltos.
   node juegos/forjalma/construir.js && NODE_PATH=$(npm root -g) node juegos/forjalma/herramientas/partida-portada.js <carpeta de salida> [nombre]
   SOLO=escena,escena vuelve a grabar nada más esas y toma las demás de la carpeta.
   Sin nombre, deja los cuadros de cada escena completa para escoger; con nombre, además une los TRAMOS en un mp4 y su primera imagen. */
const { open } = require('../pruebas/navegador.js'), { setup, go } = require('../pruebas/partida.js'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [, , SALE, NOMBRE] = process.argv, FPS = 30;
/* Cada escena: cuántos segundos se graban y cómo empieza. Si falta un mensaje de los TRAMOS o el rival esquiva, se vuelve a grabar con otra suerte (semilla) */
const LK = { skin: 1, style: 6, hair: 3, tunic: 1, cape: 0 };
const ESCENAS = {
  camino: { dura: 5, pon: { look: LK, orbes: ['viento', 'natura'], flags: { vera1: 1 } }, mapa: ['pradera'], hace: 'camina' },
  salvaje: { dura: 27, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 16], ['dagas', 'natura', 15], ['lanza', 'rayo', 15]] }, mapa: ['bosque'], hace: 'salvaje' },
  una: { dura: 18, semilla: 10, manos: 1, pon: { look: { ...LK, style: 4 }, team: [['mandoble', 'fuego', 30], ['lanza', 'rayo', 25]] }, mapa: ['raices'], hace: 'una' },
  fusion: { dura: 9, pon: { look: LK, team: [['katana', 'fuego', 28, { st: 1 }], ['katana', 'hielo', 28, { st: 1 }], ['lanza', 'rayo', 25]] }, mapa: ['pradera'], hace: 'fusion' },
  almas: { dura: 18, semilla: 5, manos: 1, pon: { look: LK, team: [['katana', 'fuego', 28, { st: 1 }], ['katana', 'hielo', 28, { st: 1 }], ['lanza', 'rayo', 25]] }, mapa: ['templo'], hace: 'almas' },
  magia: { dura: 20, semilla: 5, pon: { look: LK, team: [['baston', 'hielo', 38], ['mazo', 'tierra', 38], ['lanza', 'rayo', 30]] }, mapa: ['vendaval'], hace: 'magia' },
  reaccion: { dura: 12, semilla: 5, pon: { look: LK, team: [['espada', 'fuego', 34], ['lanza', 'agua', 33], ['mazo', 'rayo', 30]] }, mapa: ['bosque'], hace: 'reaccion' },
  auto: { dura: 12, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 24], ['dagas', 'natura', 23], ['lanza', 'rayo', 23]] }, mapa: ['costa'], hace: 'auto' },
  cripta: { dura: 5, pon: { look: LK, orbes: ['viento', 'natura'] }, mapa: ['cripta', 18, 34], hace: 'camina', llama: 60 },
  ciudad: { dura: 5, pon: { look: LK, orbes: ['viento', 'natura'] }, mapa: ['ciudad', 23, 17], hace: 'camina' },
  vhorr: { dura: 24, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 92], ['mandoble', 'agua', 91], ['lanza', 'rayo', 90]] }, mapa: ['primera'], hace: 'vhorr', fase: 1 },
  rojo: { dura: 34, semilla: 5, pon: { look: LK, team: [['katana', 'luz', 94], ['dagas', 'fuego', 94], ['lanza', 'rayo', 90]] }, mapa: ['primera'], hace: 'vhorr', fase: 2 },
  evoluciona: { dura: 12, pon: { team: [['espada', 'fuego', 22, { st: 1 }]] }, mapa: ['pradera'], hace: 'evoluciona' }
};
/* Lo que queda en el video: [escena, desde, hasta] en segundos, o [escena, mensaje, desde, hasta] contados a partir de ese mensaje del combate */
const TRAMOS = [['camino', .4, 1.6], ['salvaje', /^¡Corte Veloz/, .35, 2.2], ['salvaje', /usó (Filo Maldito|Cosecha)/, .3, 2.2], ['salvaje', /aceptó tu voluntad/, -1.2, .6], ['evoluciona', 4.2, 6.1], ['una', /^¡Partemontañas/, .45, 2.9], ['reaccion', /^¡Infierno/, .55, 3.5], ['fusion', 3, 6.2], ['almas', /desata/, .5, 3.4], ['cripta', .7, 1.8], ['magia', /^¡Cero Absoluto/, .6, 3], ['auto', 7.2, 8.8], ['ciudad', .7, 1.8], ['vhorr', 2.3, 3.5], ['vhorr', /^¡Mil Cortes/, .4, 2.6], ['vhorr', /^«Ah/, .8, 2.9], ['vhorr', /desata/, .5, 4.1], ['rojo', /^«Tenía un hijo/, .8, 2.9], ['rojo', /desata/, .5, 4.3]];
const dijo = {}, cuando = (n, m) => dijo[n].findIndex((t, i) => m.test(t) && !m.test(dijo[n][i - 1] || ''));
const rango = ([n, m, a, z]) => m instanceof RegExp ? [n, cuando(n, m) / FPS + a, cuando(n, m) / FPS + z] : [n, m, a];
const graba = async ([n, e]) => {
    const { b, p, err } = await open('pc', { viewport: { width: 1280, height: 720 } }), dir = path.join(SALE, n); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.addStyleTag({ content: 'body{display:block!important;padding:0!important}#marca,#mute,#teclas{display:none!important}#stage{width:1280px;height:720px}' }); await p.waitForFunction(() => AF.View.W === 320 && AF.View.H === 180);
    await p.evaluate(s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, e.semilla || 5); await setup(p, e.pon); await p.evaluate(s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, e.semilla || 5);
    await p.evaluate(([m, hace, manos, mx, my, llama, fase]) => {
      const A = window.AF, W = A.world, a = A.MAPS[m].ents.find(q => q.k === 'anvil') || { x: 18, y: 16 }; A.Clock.speed = 0; A.G.manos = manos; A.G.name = 'Aldebaran'; window.requestAnimationFrame = () => 0; W.load(m, mx || a.x, my || a.y + 1, 'down'); W.llama = llama; W.banner = null; W.busy = false; W.sinceBattle = -1e9; A.Fade.a = 0; A.G.flags.sabe_tino = 1;
      if (hace === 'reaccion') { const t = A.TR.silvana; W.battle({ n: 1, tr: t, foe: t.party.map(([f, ty, l, o]) => A.mkWeapon(f, ty, l + 14, { iv: 20, ...o })) }); } if (hace === 'auto') { A.G.dex.arco_agua = 1; A.OPTS.fast = 1; W.battle({ n: 1, foe: [A.mkWeapon('arco', 'agua', 22)] }); } else A.OPTS.fast = 0;
      if (hace === 'camina') { W.spotted = () => false; let mejor = null; for (let y = 0; y < W.map.h; y++) for (let x = 0; x < W.map.w; x++) { const c = W.find(x, y, false); if (c && c.length > 24 && c.length < 40 && (!mejor || c.length > mejor.length)) mejor = c; } W.path = mejor; A.Input.held.run = 'key'; }
      if (hace === 'salvaje') W.battle({ n: 1, foe: [A.mkWeapon('guadana', 'sombra', 14)] });
      if (hace === 'almas') A.G.arsenal.splice(0, 2, A.fusiona(A.G.arsenal[0], A.G.arsenal[1])); if (hace === 'fusion') { const s = new A.FusionScene(A.G.arsenal[0], A.G.arsenal[1]); A.run(s); s.play(); }
      if (hace === 'una' || hace === 'almas' || hace === 'magia' || hace === 'vhorr') { const t = A.TR[{ magia: 'vera', una: 'bruno', almas: 'teo', vhorr: 'vhorr' }[hace]], mas = { magia: 24, una: 10 }[hace] || 0; W.battle({ n: t.n_ || 1, tr: t, foe: t.party.map(([f, ty, l, o]) => A.mkWeapon(f, ty, l + mas, { iv: 20, ...o })) }); }
      if (hace === 'evoluciona') A.run(new A.EvolveScene(A.G.arsenal[0]));
      let espera = 0, turno = 0; const nap = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
      const elige = () => { const s = A.top; if (s?.ar) { if (s.ar.t >= s.ar.d - 16) s.key('a'); espera = 12; return; } if (++espera < 20) return; const k = s?.constructor.name;
        if (k === 'BattleScene') { const B = s.b, pon = (k, h) => s.list.choose(s.list.items.findIndex(i => i.k === k && (h == null || i.h == null || i.h === h))); if (s.mode === 'cmd' && s.list) { espera = 0; turno++; if (fase && B.g[1].fase < fase) { const g = B.g[1]; g.fase = fase - 1; g.hp = s.F[1].hp = Math.ceil(g.mx * (1 - fase / g.fases)) + 40; B.g[0].mx = B.g[0].hp = 9999; }
            if (hace === 'auto') { if (turno === 1) s.key('auto'); return; }
            if (hace === 'reaccion') { B.g[1].sta = 'toxina'; const mv = B.g[0].d[0].mv, l = mv.map((q, i) => [A.MOVES[q.id], i]).filter(([m]) => m.t === 'fuego' && m.p).sort((a, b) => b[0].p - a[0].p); s.plan = { mi: l[0][1] }; pon('mano', 0); return; }
            if (hace === 'salvaje' && turno > 2) { pon('bolsa'); return; }
            /* el tercer turno enseña el ataque combinado o el golpe maestro */
            if (hace !== 'salvaje' && hace !== 'magia' && turno === (hace === 'almas' ? 1 : 2)) { B.g[0].imp = s.F[0].imp = 3; s.list.items = s.ordenes(); pon('duo'); return; }
            if (hace === 'magia') { const h = turno - 1 & 1; s.plan = { mi: Math.max(0, B.g[0].d[h].mv.findIndex(q => { const m = A.MOVES[q.id]; return m.c === 'mag' && m.p > 99; })) }; pon('mano', h); return; }
            const g = B.g[0], fis = h => g.d[h] ? g.d[h].mv.findIndex(q => { const m = A.MOVES[q.id]; return m.c === 'fis' && !m.fx.far && (hace !== 'salvaje' || m.p < 60); }) : -1, h = turno & 1 || fis(1) < 0 ? 0 : 1; s.plan = { mi: Math.max(0, fis(h)) }; pon('mano', h); }
          else if (s.mode === 'moves' && s.list) { espera = 0; s.list.choose(s.plan?.mi ?? 0); } else if (s.mode === 'target' && s.tgt) { espera = 0; s.tgt.res(s.tgt.c[0]); } else if (hace !== 'auto' && s.msgP && espera > 26) { espera = 12; s.key('a'); } }
        else if (k === 'BagScene') { espera = 0; s.done('sello_m'); } else if (k === 'DialogScene' && espera > 40) { espera = 0; s.key('a'); } };
      window.cuadro = async () => { A.tick(1000 / 30); await nap(); elige(); await nap(); A.render(1000 / 30); return [A.View.cv.toDataURL('image/png').split(',')[1], A.top?.msg || '']; };
    }, [e.mapa[0], e.hace, e.manos || 2, e.mapa[1], e.mapa[2], e.llama || 0, e.fase || 0]);
    dijo[n] = []; for (let i = 0; i < e.dura * FPS; i++) { const [foto, msg] = await p.evaluate(() => window.cuadro()); dijo[n].push(msg); fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(foto, 'base64')); }
    console.log(n, e.semilla, err.slice(0, 3)); await b.close();
    const fin = dijo[n].findIndex(t => /esquivó el ataque/.test(t)), mal = TRAMOS.some(t => t[0] === n && t[1] instanceof RegExp && cuando(n, t[1]) < 0 || t[0] === n && rango(t)[2] > e.dura) || fin >= 0;
    if (mal) { if (e.semilla > 14) throw Error(n + ': ninguna suerte sirvió'); return graba([n, { ...e, semilla: (e.semilla || 5) + 1 }]); }
};
(async () => {
  const solo = process.env.SOLO?.split(','), cola = Object.entries(ESCENAS).filter(([n]) => !solo || solo.includes(n)), notas = n => path.join(SALE, n + '.json');
  for (const n in ESCENAS) if (solo && !solo.includes(n) && fs.existsSync(notas(n))) dijo[n] = JSON.parse(fs.readFileSync(notas(n)));
  await Promise.all([0, 1, 2].map(async () => { for (let q; q = cola.shift();) { await graba(q); fs.writeFileSync(notas(q[0]), JSON.stringify(dijo[q[0]])); } }));
  if (!NOMBRE) return;
  const lista = path.join(SALE, 'lista.txt'); fs.writeFileSync(lista, TRAMOS.map(rango).flatMap(([n, a, z]) => Array.from({ length: Math.round((z - a) * FPS) }, (_, i) => `file '${path.resolve(SALE, n, String(Math.round(a * FPS) + i).padStart(4, '0'))}.png'\nduration ${1 / FPS}`)).join('\n'));
  const mp4 = path.join(SALE, NOMBRE + '.mp4'); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `fps=${FPS},scale=1280:720:flags=neighbor,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '40', '-movflags', '+faststart', '-an', mp4]); const cartel = path.resolve(SALE, 'vhorr', String(cuando('vhorr', /desata/) + 38).padStart(4, '0') + '.png'); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((1280,720),0).save(sys.argv[2],lossless=True,quality=100,method=6)', cartel, path.join(SALE, NOMBRE + '.webp')]); 
  /* tres fotos de la galería salen de aquí: la llama por la cripta, la ciudad y el aro que se cierra sobre Vhorr */
  for (const [n, i, nombre] of [['cripta', 45, 'cripta-v6'], ['ciudad', 40, 'ciudad-v6'], ['vhorr', cuando('vhorr', /^¡Mil Cortes/) + 24, 'aro-v1']]) execFileSync('python3', ['-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGB");[i.resize(t,0).save(sys.argv[2]+x+".webp",lossless=True,quality=100,method=6) for t,x in (((1280,720),""),((640,360),"-chica"))]', path.join(SALE, n, String(i).padStart(4, '0') + '.png'), path.join(SALE, nombre)]);
  console.log(mp4, (fs.statSync(mp4).size / 1e6).toFixed(2) + ' MB');
})();
