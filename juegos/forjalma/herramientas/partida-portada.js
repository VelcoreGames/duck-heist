/* Graba el video de la portada de velcoregames.com (sitio/media/forjalma-partida-vN.mp4): partida real, cuadro por cuadro y sin saltos.
   node juegos/forjalma/construir.js && NODE_PATH=$(npm root -g) node juegos/forjalma/herramientas/partida-portada.js <carpeta de salida> [nombre]
   SOLO=escena,escena vuelve a grabar nada más esas y toma las demás de la carpeta.
   Sin nombre, deja los cuadros de cada escena completa para escoger; con nombre, además une los TRAMOS en un mp4 y su primera imagen. */
const { open } = require('../pruebas/navegador.js'), { setup, go } = require('../pruebas/partida.js'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [, , SALE, NOMBRE] = process.argv, FPS = 30;
/* Cada escena: cuántos segundos se graban y cómo empieza. Si falta un mensaje de los TRAMOS o el rival esquiva, se vuelve a grabar con otra suerte (semilla) */
const LK = { skin: 1, style: 6, hair: 3, tunic: 1, cape: 0 };
const ESCENAS = {
  /* la de la 0.4.3: una partida recién empezada. El leñador tira la puerta de la herrería y es tu primera pelea */
  inicio: { dura: 32, semilla: 5, manos: 1, pon: { look: LK, flags: {}, team: [['espada', 'fuego', 5]] }, mapa: ['herreria', 6, 6], hace: 'inicio' },
  aldea: { dura: 5, pon: { look: LK, orbes: ['viento', 'natura'] }, mapa: ['aldea', 16, 19], ruta: [16, 4], hace: 'camina' },
  asalto: { dura: 16, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 15], ['hacha', 'fuego', 14]] }, mapa: ['aldea'], hace: 'asalto' },
  salvaje: { dura: 27, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 16], ['dagas', 'natura', 15], ['lanza', 'rayo', 15]] }, mapa: ['bosque'], hace: 'salvaje' },
  una: { dura: 18, semilla: 10, manos: 1, pon: { look: { ...LK, style: 4 }, team: [['mandoble', 'fuego', 30], ['lanza', 'rayo', 25]] }, mapa: ['raices'], hace: 'una' },
  fusion: { dura: 9, pon: { look: LK, team: [['katana', 'fuego', 28, { st: 1 }], ['katana', 'hielo', 28, { st: 1 }], ['lanza', 'rayo', 25]] }, mapa: ['pradera'], hace: 'fusion' },
  cripta: { dura: 5, pon: { look: LK, orbes: ['viento', 'natura'] }, mapa: ['cripta', 18, 34], hace: 'camina', llama: 60 },
  ciudad: { dura: 5, pon: { look: LK, orbes: ['viento', 'natura'] }, mapa: ['ciudad', 23, 17], hace: 'camina' },
  vhorr: { dura: 24, semilla: 5, pon: { look: LK, team: [['katana', 'hielo', 92], ['escudo', 'agua', 91], ['lanza', 'rayo', 90]] }, mapa: ['primera'], hace: 'vhorr', fase: 1 },
  leyenda: { dura: 24, semilla: 5, manos: 1, pon: { look: LK, team: [['baston', 'fuego', 70, { ley: 'reymono' }], ['lanza', 'rayo', 60]] }, mapa: ['umbria'], hace: 'leyenda' },
  doble: { dura: 9, pon: { look: LK, team: [['mandoble', 'fuego', 120], ['mandoble', 'hielo', 120], ['mandoble', 'rayo', 120], ['mandoble', 'sombra', 120]] }, mapa: ['aldea'], hace: 'doble' },
  cuatro: { dura: 18, semilla: 5, manos: 1, pon: { look: LK, team: [['mandoble', 'fuego', 120], ['mandoble', 'hielo', 120], ['mandoble', 'rayo', 120], ['mandoble', 'sombra', 120]] }, mapa: ['ciudad'], hace: 'cuatro' },
  mjolnir: { dura: 34, semilla: 5, manos: 1, pon: { look: LK, team: [['espada', 'luz', 95, { ley: 'excalibur' }], ['lanza', 'rayo', 90]] }, mapa: ['primera'], hace: 'mjolnir', fase: 1 },
  entrada: { dura: 5, pon: { look: LK, team: [['katana', 'luz', 80], ['hacha', 'fuego', 78]] }, mapa: ['horno'], hace: 'lamina', lamina: ['AF.frente(AF.world, AF.TR.ignar)', 0] },
  caida: { dura: 6, pon: { look: LK, team: [['katana', 'luz', 80], ['hacha', 'fuego', 78]] }, mapa: ['archivo'], hace: 'lamina', lamina: ['AF.caida(AF.world, AF.TR.eira)', 1] },
  presencia: { dura: 6, pon: { look: LK, orbes: ['viento', 'natura', 'agua', 'fuego', 'tierra', 'hielo', 'rayo', 'luz', 'sombra'], team: [['katana', 'luz', 80], ['hacha', 'fuego', 78]] }, mapa: ['primera'], hace: 'lamina', lamina: ["AF.sombraVhorr('sombra')", 1] },
  encuentro: { dura: 16, pon: { look: LK, flags: { ronda: 1 }, team: [['katana', 'hielo', 42], ['hacha', 'fuego', 41]] }, mapa: ['bastion', 17, 35], hace: 'encuentro' },
  reto: { dura: 26, semilla: 5, pon: { look: LK, flags: { brasa: 1 }, team: [['katana', 'hielo', 42], ['hacha', 'fuego', 41], ['baston', 'natura', 42]] }, mapa: ['puerto'], hace: 'reto' },
  /* las de la 4.0: una decisión grande, matar o perdonar, las páginas de Clanes y la última pregunta */
  decide: { dura: 24, pon: { look: LK, flags: { orbe_viento: 1, clan_hola: 1, ronda: 1 }, orbes: ['viento', 'natura', 'agua'], team: [['katana', 'hielo', 34], ['hacha', 'fuego', 33]] }, mapa: ['volcan', 14, 18], hace: 'decide' },
  perdona: { dura: 22, pon: { look: LK, flags: { orbe_viento: 1, clan_hola: 1, r_co3: 1 }, orbes: ['viento', 'natura'], team: [['katana', 'hielo', 24], ['hacha', 'fuego', 23]] }, mapa: ['costa', 37, 12], hace: 'perdona' },
  clanes: { dura: 7, pon: { look: LK, flags: { orbe_viento: 1, clan_hola: 1, con_katana: 1, con_hacha: 1 }, team: [['katana', 'hielo', 42], ['hacha', 'fuego', 41]] }, mapa: ['aldea'], hace: 'clanes' },
  pregunta: { dura: 30, pon: { look: LK, flags: { orbe_viento: 1, clan_hola: 1, kael_primera: 1 }, orbes: ['viento', 'natura', 'agua', 'fuego', 'tierra', 'hielo', 'rayo', 'luz', 'sombra', 'forja'], team: [['katana', 'luz', 90], ['hacha', 'fuego', 88]] }, mapa: ['primera', 14, 12], hace: 'pregunta' },
  /* las de la 0.5.0: dos jefes sueltan su golpe único y Aldebaran sube la Torre de los Corrompidos */
  carcajada: { dura: 26, semilla: 5, pon: { look: LK, flags: { sabe_jefe: 1 }, team: [['espada', 'fuego', 42], ['hacha', 'agua', 42]] }, mapa: ['horno'], hace: 'golpe', jefe: 'ignar' },
  catorce: { dura: 26, semilla: 5, pon: { look: LK, flags: { sabe_jefe: 1 }, team: [['espada', 'fuego', 50], ['hacha', 'agua', 50]] }, mapa: ['mina'], hace: 'golpe', jefe: 'tarek' },
  brota: { dura: 8, pon: { look: LK, flags: { fin: 1, torre_brota: 1, torre_entra: 1, nicanor: 1 }, team: [['espada', 'fuego', 90], ['hacha', 'agua', 91]] }, mapa: ['pradera', 24, 17], hace: 'brota' },
  sube: { dura: 42, semilla: 5, pon: { look: LK, flags: { fin: 1, torre_brota: 1, torre_entra: 1, nicanor: 1, sabe_jefe: 1 }, team: [['espada', 'fuego', 90], ['hacha', 'agua', 91]] }, mapa: ['torre'], hace: 'sube' },
  evoluciona: { dura: 12, pon: { team: [['espada', 'fuego', 22, { st: 1 }]] }, mapa: ['pradera'], hace: 'evoluciona' }
};
/* Lo que queda en el video: [escena, desde, hasta] en segundos, o [escena, mensaje, desde, hasta] contados a partir de ese mensaje del combate */
const TRAMOS = [['inicio', /^Ya no es él/, -1, 2], ['inicio', /^¡Aldebaran desata/, .5, 3.4], ['aldea', .5, 2.7], ['asalto', 2.3, 3.3], ['asalto', /^¡Aldebaran desata/, .5, 3.4], ['salvaje', /^¡Corte Veloz/, .35, 2.2], ['salvaje', /aceptó tu voluntad/, -1.2, .6], ['encuentro', 2.9, 5.4], ['evoluciona', 4.2, 6.1], ['una', /^¡Partemontañas/, .45, 2.9], ['fusion', 3.7, 6], ['entrada', .5, 2.5], ['caida', .5, 2.9], ['carcajada', /desata Carcajada/, .9, 3.4], ['catorce', /desata Los Catorce/, .9, 3.8], ['cripta', .7, 1.8], ['leyenda', /^¡Setenta y Dos/, .4, 2.9], ['leyenda', /^¡Aldebaran desata/, .8, 3.4], ['reto', .2, 1.95], ['reto', /^¡Aldebaran desata/, .5, 3.9], ['clanes', .3, 3.6], ['decide', /Son veinte/, .3, 1.7], ['decide', /junto a tus pies/, .7, 3.5], ['perdona', /baja las manos/, .9, 3.7], ['presencia', 1.1, 3.6], ['vhorr', 2.3, 3.5], ['vhorr', /^¡Mil Cortes/, .4, 2.6], ['vhorr', /^¡Aldebaran desata/, .5, 4.1], ['pregunta', /lo decides tú/, 1.7, 5], ['mjolnir', 2.3, 3.7], ['mjolnir', /^¡Juramento/, .4, 2.9], ['mjolnir', /^«¡SUÉLTAME/, .5, 2.3], ['mjolnir', /^¡Aldebaran desata/, .5, 4.3], ['brota', .5, 2.2], ['brota', 2.5, 3.4], ['sube', .5, 2.1], ['sube', 2.9, 4.8], ['sube', /^¡Aldebaran desata/, .5, 3.4], ['sube', /desata La Última Campanada/, .9, 3.4], ['doble', 3.7, 6], ['cuatro', /^¡Aldebaran desata/, .6, 3.9]];
/* Los 18 segundos que enseña el inicio de velcoregames.com (sitio/media/inicio/forjalma-vN): se hacen con INICIO=forjalma-vN */
const INICIO = [['inicio', /^¡Aldebaran desata/, .7, 2.5], ['aldea', .9, 2.7], ['entrada', .6, 2], ['asalto', /^¡Aldebaran desata/, .7, 2.5], ['una', /^¡Partemontañas/, .6, 2.4], ['decide', /junto a tus pies/, 1.3, 3.1], ['carcajada', /desata Carcajada/, .9, 3.2], ['vhorr', /^¡Aldebaran desata/, .6, 3], ['mjolnir', /^¡Aldebaran desata/, .6, 2.9], ['brota', .7, 2.2]];
const dijo = {}, cuando = (n, m) => dijo[n].findIndex((t, i) => m.test(t) && !m.test(dijo[n][i - 1] || ''));
const rango = ([n, m, a, z]) => m instanceof RegExp ? [n, cuando(n, m) / FPS + a, cuando(n, m) / FPS + z] : [n, m, a];
const graba = async ([n, e]) => {
    const { b, p, err } = await open('pc', { viewport: { width: 1280, height: 720 } }), dir = path.join(SALE, n); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.addStyleTag({ content: 'body{display:block!important;padding:0!important}#marca,#mute,#teclas{display:none!important}#stage{width:1280px;height:720px}' }); await p.waitForFunction(() => AF.View.W === 320 && AF.View.H === 180);
    await p.evaluate(s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, e.semilla || 5); await setup(p, e.pon); await p.evaluate(s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, e.semilla || 5);
    await p.evaluate(async m => { AF.Fondos.pide(AF.MAPS[m].bg); while (!AF.Fondos.im[AF.MAPS[m].bg].ok) await new Promise(r => setTimeout(r, 30)); }, e.mapa[0]);
    await p.evaluate(([m, hace, manos, mx, my, llama, fase, ruta, lamina]) => {
      const A = window.AF, W = A.world, a = A.MAPS[m].ents.find(q => q.k === 'anvil') || { x: 18, y: 16 }; A.Clock.speed = 0; A.G.manos = manos; A.G.name = 'Aldebaran'; window.requestAnimationFrame = () => 0; W.load(m, mx || a.x, my || a.y + 1, 'down'); W.llama = llama; W.banner = null; W.busy = false; W.sinceBattle = -1e9; A.Fade.a = 0; A.G.flags.sabe_tino = 1;
      A.OPTS.fast = 0;
      if (hace === 'camina') { W.spotted = () => false; let mejor = null; for (let y = 0; y < W.map.h; y++) for (let x = 0; x < W.map.w; x++) { const c = W.find(x, y, false); if (c && c.length > 24 && c.length < 40 && (!mejor || c.length > mejor.length)) mejor = c; } W.path = ruta ? W.find(ruta[0], ruta[1], false) : mejor; A.Input.held.run = 'key'; }
      if (hace === 'salvaje') W.battle({ n: 1, foe: [A.mkWeapon('guadana', 'sombra', 14)] });
      if (hace === 'doble' || hace === 'cuatro') { const a = A.G.arsenal; A.G.plus = 1; A.G.base = 92; A.G.arsenal = [A.fusiona(a[0], a[1]), A.fusiona(a[2], a[3])]; } if (hace === 'cuatro') A.G.arsenal = [A.fusiona(...A.G.arsenal)]; if (hace === 'fusion' || hace === 'doble') { const s = new A.FusionScene(A.G.arsenal[0], A.G.arsenal[1]); A.run(s); s.play(); }
      if (['una', 'asalto', 'vhorr', 'leyenda', 'cuatro', 'mjolnir'].includes(hace)) { const t = A.TR[{ una: 'bruno', asalto: 'asalto1', vhorr: 'vhorr', leyenda: 'ley_medusa', cuatro: 'aurelio', mjolnir: 'vhorr2' }[hace]], mas = { una: 10, cuatro: 54 }[hace] || 0; W.battle({ n: t.n_ || 1, tr: t, foe: t.party.map(([f, ty, l, o]) => A.mkWeapon(f, ty, l + mas, { iv: 20, ...o })) }); }
      if (hace === 'lamina') { const T = new A.CineScene(new Function('AF', 'return ' + lamina[0])(A)); A.run(T); if (lamina[1]) { const u = T.update.bind(T); T.update = dt => { if (T.t < 700 && T.t + dt >= 700) T.go(lamina[1]); u(dt); }; } }
      if (hace === 'encuentro') W.arrive();
      if (hace === 'golpe') { const t = A.TR[lamina]; W.battle({ n: 1, tr: t, foe: t.party.map(([f, ty, l, o]) => A.mkWeapon(f, ty, l, { iv: 20, ...o })) }); }
      if (hace === 'brota') { W.ents = W.ents.filter(e => e.k !== 'trainer' && e.k !== 'escena'); W.wild = async () => { }; W.path = W.find(30, 12, false); const u = W.update.bind(W); W.update = dt => { u(dt); if (W.map.id === 'pradera' && W.p.x === 30 && W.p.y === 12 && !W.path?.length) W.path = W.find(30, 10, false); W.banner = null; }; }
      if (hace === 'sube') { const va = { p: 35, f: { filo: 1 }, obj: 3 }; A.G.torre.max = 34; A.G.torre.aura = 2; A.G.vida = .8; A.Fondos.pide(A.pisoDe(35).bg); W.event(async () => { await A.run(new A.FavorScene(['brasa', 'clavo', 'bolsillo'], va)); va.f.brasa = 1; await A.run(new A.TorreScene(A.pisoDe(35), va)); await A.peleaPiso(W, A.pisoDe(35), va); }); }
      if (hace === 'inicio') { delete A.G.flags.hola; delete A.G.flags.brasa; Object.assign(A.G, { map: m, x: mx, y: my, dir: 'up' }); A.Scenes.length = 0; A.Clock.timers.length = 0; A.playWorld(); A.world.banner = null; }
      const AMIGOS = { katana: 72, arco: 44, guadana: 31, espada: 26, hacha: -46, mandoble: -24, lanza: -13, baston: 9, dagas: -5 };
      if (hace === 'decide') { A.Eventos.on = false; W.load(m, 14, 17, 'up'); W.banner = null; W.busy = false; A.Fade.a = 0; W.arrive(); }
      if (hace === 'perdona') { A.Eventos.on = false; W.banner = null; W.battle = async () => 'win'; const e = W.ents.find(e => e.t === 'co3'); W.event(() => W.duel(e)); }
      if (hace === 'clanes') { Object.assign(A.G.clanes.p, AMIGOS); A.G.clanes.r.katana = [[26, 'Le quitaste el puente al Hacha'], [12, 'Le ganaste a Hana y le diste la mano'], [6, 'Dejaste ir a Vesna con sus armas']]; A.G.clanes.g = { kael: 66, brasa: -32, abuela: 34, tomas: -14, mila: 9 }; A.G.clanes.q = { kael: [[26, 'Acompañaste a Kael a la torre'], [10, 'Entraste primero'], [10, 'Perdonaste a Vesna']] }; const s = new A.ClanesScene(); s.list.cur = Object.keys(A.CLAN).indexOf('katana'); if (s.list.cur < 0) s.list.cur = 1; A.run(s); }
      if (hace === 'pregunta') { Object.assign(A.G.clanes.p, AMIGOS); W.ents = W.ents.filter(e => e.k !== 'escena'); W.event(() => A.ending(W)); }
      if (hace === 'reto') { A.run(new A.RetoScene()).then(() => A.peleaReto(A.retoDelDia('2027-01-16'))); const s = A.top; s.d = A.retoDelDia('2027-01-16'); s.L = new A.Luchador(s.d.look, 1); s.W = A.empunadas(s.d.party.slice(0, 2).map(([f, t]) => ({ ...A.mkWeapon(f, t, 60, { iv: 1 }), st: 2 })), 2); A.Fondos.pide(s.d.bg); }
      if (hace === 'evoluciona') A.run(new A.EvolveScene(A.G.arsenal[0]));
      let espera = 0, turno = 0; const nap = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
      const elige = () => { const s = A.top; if (s?.ar) { if (s.ar.t >= s.ar.d - 16) s.key('a'); espera = 12; return; } if (++espera < 20) return; const k = s?.constructor.name;
        if (k === 'BattleScene') { const B = s.b, pon = (k, h) => s.list.choose(s.list.items.findIndex(i => i.k === k && (h == null || i.h == null || i.h === h))); if (s.mode === 'cmd' && s.list) { espera = 0; turno++; if (fase && B.g[1].fase < fase) { const g = B.g[1]; g.fase = fase - 1; g.hp = s.F[1].hp = Math.ceil(g.mx * (1 - fase / g.fases)) + 40; B.g[0].hp = s.F[0].hp = B.g[0].mx; }
            if (hace === 'golpe') { const g = B.g; if (turno === 1) g[1].jt = 0; g[0].hp = s.F[0].hp = g[0].mx; pon('cubre'); return; }
            if (hace === 'salvaje' && turno > 2) { pon('bolsa'); return; }
            /* el tercer turno enseña el ataque combinado o el golpe maestro */
            if (hace !== 'salvaje' && turno === (hace === 'cuatro' ? 1 : 2)) { B.g[0].imp = s.F[0].imp = 3; s.list.items = s.ordenes(); pon('duo'); return; }
            if (hace === 'leyenda' || hace === 'mjolnir') { s.plan = { mi: B.g[0].d[0].mv.findIndex(q => q.id.startsWith('ley_')) }; pon('mano', 0); return; }
            const g = B.g[0], fis = h => g.d[h] ? g.d[h].mv.findIndex(q => { const m = A.MOVES[q.id]; return m.c === 'fis' && !m.fx.far && (hace !== 'salvaje' || m.p < 60); }) : -1, h = turno & 1 || fis(1) < 0 ? 0 : 1; s.plan = { mi: Math.max(0, fis(h)) }; pon('mano', h); }
          else if (s.mode === 'moves' && s.list) { espera = 0; s.list.choose(s.plan?.mi ?? 0); } else if (s.mode === 'target' && s.tgt) { espera = 0; s.tgt.res(s.tgt.c[0]); } else if (s.msgP && espera > 26) { espera = 12; s.key('a'); } }
        else if (k === 'FavorScene' && espera > 66) { espera = 0; s.list.choose(0); } else if (k === 'TorreScene' && espera > 80) { espera = 0; s.list.choose(0); }
        else if (k === 'RetoScene' && espera > 60) { espera = 0; s.list.choose(0); } else if (k === 'ClanesScene' && espera > 60) { espera = 0; if (!s.pag) s.sigue(); } else if (k === 'DialogScene' && s.list) { if (espera > 34) { espera = 14; if (s.list.cur < s.list.items.length - 1) s.key('down'); } } else if (k === 'BagScene') { espera = 0; s.done('sello_m'); } else if (k === 'DialogScene' && espera > 40) { espera = 0; s.key('a'); } };
      window.cuadro = async () => { A.tick(1000 / 30); await nap(); elige(); await nap(); A.render(1000 / 30); return [A.View.cv.toDataURL('image/png').split(',')[1], A.top?.msg || A.top?.src || '']; };
    }, [e.mapa[0], e.hace, e.manos || 2, e.mapa[1], e.mapa[2], e.llama || 0, e.fase || 0, e.ruta, e.lamina || e.jefe]);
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
  const une = (tramos, nombre, crf) => { const lista = path.join(SALE, 'lista.txt'), mp4 = path.join(SALE, nombre + '.mp4'); fs.writeFileSync(lista, tramos.map(rango).flatMap(([n, a, z]) => Array.from({ length: Math.round((z - a) * FPS) }, (_, i) => `file '${path.resolve(SALE, n, String(Math.round(a * FPS) + i).padStart(4, '0'))}.png'\nduration ${1 / FPS}`)).join('\n'));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `fps=${FPS},scale=1280:720:flags=neighbor,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', crf, '-movflags', '+faststart', '-an', mp4]); return mp4; };
  if (process.env.INICIO) { const m = une(INICIO, process.env.INICIO, '36'); execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', m, '-frames:v', '1', '-quality', '80', m.replace('.mp4', '.webp')]); console.log(m, fs.statSync(m).size); }
  const mp4 = une(TRAMOS, NOMBRE, '42'); const cartel = path.resolve(SALE, 'mjolnir', String(cuando('mjolnir', /^¡Aldebaran desata/) + 38).padStart(4, '0') + '.png'); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((1280,720),0).save(sys.argv[2],lossless=True,quality=100,method=6)', cartel, path.join(SALE, NOMBRE + '.webp')]); 
  /* estas fotos de la galería salen de aquí: la llama por la cripta, la ciudad, el aro que se cierra sobre Vhorr y las decisiones de la 4.0 */
  for (const [n, i, nombre] of [['cripta', 45, 'cripta-v14'], ['ciudad', 40, 'ciudad-v14'], ['vhorr', cuando('vhorr', /^¡Mil Cortes/) + 24, 'aro-v14'], ['decide', cuando('decide', /junto a tus pies/) + 48, 'decide-v14'], ['perdona', cuando('perdona', /baja las manos/) + 50, 'perdona-v14'], ['clanes', 30, 'clanes-v14'], ['clanes', 75, 'gente-v14'], ['pregunta', cuando('pregunta', /lo decides tú/) + 72, 'pregunta-v14']]) execFileSync('python3', ['-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGB");[i.resize(t,0).save(sys.argv[2]+x+".webp",quality=86,method=6) for t,x in (((1280,720),""),((640,360),"-chica"))]', path.join(SALE, n, String(i).padStart(4, '0') + '.png'), path.join(SALE, nombre)]);
  console.log(mp4, (fs.statSync(mp4).size / 1e6).toFixed(2) + ' MB');
})();
