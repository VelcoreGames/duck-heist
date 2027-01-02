// Saca del juego los dibujos y los datos que enseña la página de Velcore Games (sitio/), para que nunca digan otra cosa.
//   npm run dev -- --port 5199                                       (en otra terminal)
//   NODE_PATH=$(npm root -g) node tools/sitio_sprites.cjs      escribe sitio/media/ y la constante ARTE de sitio/codigo/pixel.js
// Si cambia el pollito, un guardia, un arma, un piso o un texto en juegos/duck-heist/src/, vuelve a correrlo. Si cambió un dibujo, sube VERSION:
// el CDN guarda los archivos por nombre. No edites a mano los archivos de sitio/media/pixel/.
// Los textos en inglés se escriben a mano en la constante EN de la página; tools/sitio_prueba.cjs avisa si falta alguno.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const VERSION = 6, V = `-v${VERSION}`, RAIZ = path.resolve(__dirname, '..'), JUEGO = 'http://127.0.0.1:5199';

const DIBUJA = async v => {
  const M = p => import(`/src/${p}.ts`), [duck, en, boss, bossDefs, wp, wpd, art, props, suelo, pared, K, mu, fuga, reglas, planos, data, guard, alerta, balas, texto, i18n, ropa, premios] = await Promise.all(['game/kawaiiDuck', 'game/kawaiiEnemies', 'jefes/pinta/retrato', 'game/bossExpansion', 'game/heldWeapons', 'game/heldWeaponData', 'game/itemArt', 'game/kawaiiProps', 'game/sala/suelo', 'game/sala/pared', 'game/constants', 'game/sala/muebles', 'atraco/pintaFuga', 'atraco/fuga', 'salas/planos', 'game/data', 'atraco/guardias', 'atraco/alerta', 'game/balas', 'menus/nombres', 'game/i18n', 'game/ropaData', 'logros/logros'].map(M));
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const foto = async u => { const i = new Image(); i.src = u; await i.decode(); return i; }, webp = c => c.toDataURL('image/webp', 1), png = c => c.toDataURL('image/png');
  const out = {}, a = { duck: {}, looks: [], weapons: {}, balas: {}, items: {}, props: {}, muebles: [] };
  // ---- El atlas: celdas de 40 con los pies en el renglón 36.
  const CELDA = 40, COLS = 16, celdas = [], add = d => celdas.push(d) - 1, paso = s => s ? (s - .5) * (Math.PI / 2) / .38 : 0;
  for (const pose of ['right', 'down', 'up', 'down-right', 'up-right']) { const pinta = (f, o) => add(x => duck.drawKawaiiDuck(x, 5, 7, f, pose, o)); a.duck[pose] = { walk: [0, 1, 2, 3, 4].map(s => pinta(paso(s), { moving: s > 0 })), blink: pinta(0, { face: 'blink' }), dizzy: pinta(0, { face: 'dizzy' }), hurt: pinta(0, { face: 'hurt' }) }; }
  for (const s of data.SKINS.filter(q => !q.temporada)) a.looks.push({ nombre: texto.nombre(s.name), cell: add(x => duck.drawKawaiiDuck(x, 5, 9, 0, 'down', { aspecto: s.id })) });
  for (const [id, w] of Object.entries(wpd.HELD_WEAPONS)) a.weapons[id] = { cell: add(x => { x.translate(8, 20); wp.drawHeldWeapon(x, id); }), muzzle: [w.muzzle[0] - w.grip[0], w.muzzle[1] - w.grip[1]] };
  for (const w of Object.values(data.WEAPONS)) a.balas[w.projectileType] = add(x => { x.translate(20, 20); balas.pintaBala(x, w.projectileType, 0); });
  a.balas.palomita = add(x => { x.translate(20, 20); balas.pintaBala(x, 'palomita', 0); });
  for (const id of ['crumb', 'golden_crumb']) a.items[id] = add(x => art.drawItemIcon(x, 8, 8, id, 24));
  a.items.pan = add(x => fuga.pintaPan(x, 20, 26, 1));
  for (const id of ['gold_bars', 'stairs', 'pedestal']) a.props[id] = add(x => props.drawKawaiiExtra(x, id, 4, 4));
  a.muebles = [[0, 1, 10, 14, 16, 17], [0, 8, 12, 14, 16, 18], [0, 2, 4, 8, 12, 16], [0, 2, 14, 17, 18, 15], [2, 3, 4, 8], [2, 3, 4, 8]].map((l, p) => l.map(f => { const i = mu.mueble(p, f, 0); if (!i) throw Error(`el piso ${p + 1} ya no tiene el mueble ${f}`); return add(x => x.drawImage(i, 4, 4)); }));
  // ---- El tren del pan: su gente y la Masa Madre van en el atlas; el tren de lado, sus paisajes, la vía y sus jefes, cada uno en su hoja.
  const [vag, { GENTE: suya }, { DEL_TREN }, lado, pai, est, sal, salTren, { CABEN }, { generateMap }] = await Promise.all(['tren/tren', 'tren/gente', 'tren/fichasJefes', 'tren/pinta/lado', 'tren/pinta/paisaje', 'jefes/estilos', 'tren/pinta/salida', 'tren/salida', 'juntos/cable', 'game/mapgen'].map(M));
  // ---- Los guardias miden hasta 75: van en su propia hoja, de a cuatro pasos, cada quien con el estilo del lugar donde sale en la página.
  const [quien, chico] = await Promise.all(['guardias/quien', 'guardias/chico'].map(M)), G = { w: 84, h: 84, x: 42, pie: 80, cols: 16, de: {}, casa: {} }, salen = [];
  const pide = (t, s) => { const k = `${t}|${quien.visteDe(t, s)}`; G.casa[t] ??= k.split('|')[1]; if (!G.de[k]) { G.de[k] = [salen.length * 4, 0]; salen.push([k, t, k.split('|')[1]]); } };
  guard.DE_PISO.forEach((l, p) => l.forEach(t => pide(t, quien.estiloDePiso(p)))); suya.forEach((l, k) => l.forEach(t => pide(t, quien.estiloDePiso(10 + k))));
  for (const t of ['policia_antidisturbios', 'policia_granadero', 'ganso_k9']) pide(t, quien.estiloDePiso(0)); for (const t of ['policia_pato', 'policia_antidisturbios', 'policia_porra', 'ganso_k9']) pide(t, quien.estiloDePiso(2));
  for (const s of quien.ESTILOS) for (const t of ['policia_pato', 'evil_croissant']) pide(t, s);
  { const [c, x] = lienzo(G.w * G.cols, G.h * Math.ceil(salen.length * 4 / G.cols)); salen.forEach(([k, t, estilo], i) => [0, 1, 2, 3].forEach(n => { const q = i * 4 + n, X = q % G.cols * G.w, Y = (q / G.cols | 0) * G.h; x.save(); x.beginPath(); x.rect(X, Y, G.w, G.h); x.clip(); chico.pintaChico(x, t, X + G.x, Y + G.pie, { t: .4 + n * .168, camina: true, mira: 1, estilo, sinSombra: true }); x.restore();
      if (!n) { const d = x.getImageData(X, Y, G.w, G.h).data, arriba = d.findIndex((v, j) => j % 4 === 3 && v) >> 2; G.de[k][1] = G.pie - (arriba / G.w | 0); } })); out[`pixel/guardias${v}.webp`] = webp(c); }
  a.guardias = G; a.estilos = quien.ESTILOS.map(e => ({ id: e, nombre: quien.NOMBRE_GUARDIA[e] }));
  a.items.masa = add(x => sal.pintaMasa(x, 20, 34, 1));
  const VAGON = { izq: lado.GANCHO, w: lado.GANCHO + lado.TOTAL + 116, h: lado.ALTO + 14, pies: lado.ALTO + 12, cuadros: 6 }, PAISAJE = { w: 640, h: 160 }, POSTE = 80;
  // Los jefes van punto por punto, a 170 de alto: dos cuadros de pie y, si hace falta, uno ya vencido.
  const DE_PIE = [{ t: .4 }, { t: 1.5 }], VENCIDO = { t: 1, gesto: 'tirado', k: .5 }, JEFE = { w: 300, h: 270, cx: 150, pies: 212, alto: 170 }, DEL_VAGON = { w: 252, h: 212, cx: 140, pies: 204, alto: 170 };
  const deJefes = (l, m, poses) => { const [c, x] = lienzo(m.w * poses.length, m.h * l.length); l.forEach((id, i) => poses.forEach((con, s) => { x.save(); x.beginPath(); x.rect(s * m.w, i * m.h, m.w, m.h); x.clip(); boss.pintaEntero(x, id, s * m.w + m.cx, i * m.h + m.pies, m.alto, con); x.restore(); })); return webp(c); };
  { const [c, x] = lienzo(VAGON.w, VAGON.h * VAGON.cuadros); for (let k = 0; k < VAGON.cuadros; k++) { x.save(); x.beginPath(); x.rect(0, k * VAGON.h, VAGON.w, VAGON.h); x.clip(); lado.trenEntero(x, VAGON.izq, k * VAGON.h + VAGON.pies, k * 5, VAGON.w); x.restore(); }
    const luz = VAGON.w - 114, g = x.createLinearGradient(luz, 0, VAGON.w, 0); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(luz, 0, 114, c.height);   // el faro se apaga poco a poco
    out[`pixel/tren${v}.webp`] = webp(c); }
  // `desde`: en qué renglón empieza a haber algo en lo lejano y en lo cercano; la página no copia lo que está vacío.
  const desde = []; vag.TRAMOS.forEach((_, k) => { const { w, h } = PAISAJE, [c, x] = lienzo(w, h * 3), [lejos, cerca] = pai.tira(k, h); x.drawImage(pai.cielo(k, w, h), 0, 0); x.drawImage(lejos, 0, h); x.drawImage(cerca, 0, h * 2); desde.push([h, h * 2].map(y => Math.floor(x.getImageData(0, y, w, h).data.findIndex((v, i) => i % 4 === 3 && v) / 4 / w))); out[`pixel/paisaje-${k + 1}${v}.webp`] = webp(c); });
  { const [c, x] = lienzo(644, 48 + POSTE); x.save(); x.beginPath(); x.rect(0, 0, 644, 48); x.clip(); pai.rieles(x, 644, 0, 0); x.restore(); x.save(); x.beginPath(); x.rect(0, 48, 190, POSTE); x.clip(); pai.postes(x, 190, 48 + POSTE, 0, 74); x.restore(); out[`pixel/via${v}.webp`] = webp(c); }
  out[`pixel/jefes-tren${v}.webp`] = deJefes(DEL_TREN.map(d => d.id), DEL_VAGON, DE_PIE);
  a.tren = { tramos: vag.TRAMOS.map(n => texto.nombre(n)), jefes: DEL_TREN.map(d => texto.nombre(d.name)), gente: suya, ponen: lado.PONEN, largo: lado.LARGO, alto: lado.ALTO, hoja: VAGON, paisaje: { ...PAISAJE, desde }, via: { w: 644, h: 48, cada: 190, poste: POSTE }, cielo: pai.CIELOS.map(q => q[1]),
    techo: [...Array(lado.TOTAL + 1).keys()].map(q => [q, lado.alturaTecho(q)]).filter(([q, h], k, l) => !k || h !== l[k - 1][1]) };
  const [atlas, ax] = lienzo(CELDA * COLS, CELDA * Math.ceil(celdas.length / COLS));
  celdas.forEach((d, i) => { ax.save(); ax.beginPath(); ax.rect(i % COLS * CELDA, (i / COLS | 0) * CELDA, CELDA, CELDA); ax.clip(); ax.translate(i % COLS * CELDA, (i / COLS | 0) * CELDA); d(ax); ax.restore(); }); out[`pixel/atlas${v}.webp`] = webp(atlas);
  // ---- Un jefe por piso, cada uno de un estilo distinto, y al fondo el Gran Jefe.
  const usados = new Set(), elige = bossDefs.FLOOR_BOSS_POOL.map(p => { const q = p.find(id => !usados.has(est.fichaDe(id).estilo)) ?? p[0]; usados.add(est.fichaDe(q).estilo); return q; });
  out[`pixel/jefes${v}.webp`] = deJefes(elige, JEFE, [...DE_PIE, VENCIDO]);
  // ---- Franja de cada piso, sin orillas, para repetirla a lo ancho.
  const ANCHO = 48, layout = [...Array(K.ROOM_HEIGHT)].map((_, y) => Array(ANCHO).fill(y ? 0 : 1));
  for (let i = 0; i < 6; i++) { const [c, x] = lienzo(ANCHO * 32, K.ROOM_HEIGHT * 32), alto = 352, [s, sx] = lienzo(512, alto), sala = { layout, piso: i, semilla: 7, tipo: K.RoomType.COMBAT }; suelo.pintaFondo(x, sala); pared.pintaPared(x, sala, 0, false); sx.drawImage(c, -512, 0); out[`pixel/piso-${i + 1}${v}.webp`] = webp(s); }
  // ---- La camioneta y la patrulla del final, recortadas de la calle del juego sin su luz ni su sombra.
  await document.fonts.load('11px "Jersey 15"', 'PANADERÍA');
  const calle = (w, h, dx, dy, x) => { const [c, p] = lienzo(w, h); p.createRadialGradient = () => ({ addColorStop() {}, toString: () => '#0000' }); p.translate(dx, dy); fuga.pintaCalle(p, { frame: 4, equippedSkin: 'robber', fuga: { trozos: 5 } }, 300, 60, x, false, () => {}); const d = p.getImageData(0, 0, w, h); for (let k = 3; k < d.data.length; k += 4) if (d.data[k] < 200) d.data[k] = 0; p.putImageData(d, 0, 0); return c; };
  out[`pixel/camioneta${v}.webp`] = webp(calle(104, 56, -198, 46, 130)); out[`pixel/patrulla${v}.webp`] = webp(calle(44, 32, -84, 26, 270));
  // ---- De los menús: corcho, chinche, sirenas (prendida | apagada) y logotipo.
  const menu = n => foto(`/src/menus/arte/${n}.png`), entera = (i, x = 1) => { const [c, p] = lienzo(i.width * x, i.height * x); p.drawImage(i, 0, 0, c.width, c.height); return c; };
  out[`pixel/corcho${v}.webp`] = webp(entera(await menu('corcho'))); out[`pixel/chinche${v}.png`] = png(entera(await menu('chinche')));
  const s1 = await menu('sirena'), s0 = await menu('sirena-apagada'), [sc, sx] = lienzo(s1.width * 2, s1.height); sx.drawImage(s1, 0, 0); sx.drawImage(s0, s1.width, 0); out[`pixel/sirenas${v}.png`] = png(sc);
  out[`dh-logo${v}.png`] = png(entera(await menu('logo')));
  { const [c, x] = lienzo(44, 58); x.save(); duck.drawKawaiiDuck(x, 7, 18, 0, 'down', {}); x.restore(); const d = x.getImageData(0, 0, 44, 58).data; let x0 = 99, x1 = 0, y0 = 99, y1 = 0; for (let k = 3; k < d.length; k += 4) if (d[k]) { const i = (k >> 2) % 44, j = (k >> 2) / 44 | 0; x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); } const w = x1 - x0 + 1, h = y1 - y0 + 1, [g, gx] = lienzo(w * 8, h * 8); gx.drawImage(c, x0, y0, w, h, 0, 0, w * 8, h * 8); out['pato-frente' + v.replace(/\d+/, n => +n + 1) + '.png'] = png(g); }
  // ---- La banda: cada quien en su jaula (cerrada, con un brinquito, y abriéndose), de pie (cinco pasos y un parpadeo), y su demostración completa.
  const [{ BANDA, rapidez }, mue, jau] = await Promise.all(['banda/banda', 'banda/muestra', 'banda/pintaBanda'].map(M)), presos = BANDA.filter(c => c.piso !== null), [JW, JH] = [56, 64], MU = { w: mue.MUESTRA_W, h: mue.MUESTRA_H, cols: 8, cada: 8, celda: [JW, JH] };
  await document.fonts.load('22px "Jersey 15"', '0');
  { const [c, x] = lienzo(JW * 11, JH * presos.length), en = (k, i, d) => { x.save(); x.beginPath(); x.rect(k * JW, i * JH, JW, JH); x.clip(); x.translate(k * JW, i * JH); d(); x.restore(); };
    presos.forEach(({ id }, i) => { const pie = (f, o) => () => duck.drawKawaiiDuck(x, 13, 28, f, 'down', { ...o, aspecto: id }), jaula = (abierta, f) => () => jau.pintaJaula(x, { x: 28, y: 60, quien: id, abierta }, f, false); [jaula(0, 0), jaula(0, 242), jaula(5, 0), jaula(10, 0), jaula(16, 0), ...[0, 1, 2, 3, 4].map(s => pie(paso(s), { moving: s > 0 })), pie(0, { face: 'blink' })].forEach((d, k) => en(k, i, d)); }); out[`pixel/banda${v}.webp`] = webp(c); }
  a.muestra = MU; a.banda = presos.map(c => {
    const n = Math.floor(mue.DURA[c.id] * MU.cada), [h, hx] = lienzo(MU.w * MU.cols, MU.h * Math.ceil(n / MU.cols)), [l, lx] = lienzo(MU.w, MU.h), pies = [];
    for (let i = 0; i < n; i++) { const dice = mue.pintaMuestra(lx, c.id, i / MU.cada, false); if (pies.at(-1)?.[1] !== dice) pies.push([i / MU.cada, dice]); hx.drawImage(l, i % MU.cols * MU.w, (i / MU.cols | 0) * MU.h); } out[`pixel/truco-${c.id}${v}.webp`] = webp(h);
    return { id: c.id, nombre: c.nombre, frase: c.frase, corazones: c.corazones, rapidez: rapidez(c), arma: texto.nombre(data.WEAPONS[c.arma].name), armaId: c.arma, suyo: c.suyo, piso: c.piso + 1, dura: n / MU.cada, quieta: mue.QUIETA[c.id], pies };
  });
  // ---- Se busca: los diez carteles chicos en fila, cada uno con la cara de alguien distinto.
  const [cart, bus] = await Promise.all(['sebusca/cartel', 'sebusca/sebusca'].map(M)), CARAS = ['robber', 'radio', 'baker', 'bolillo', 'pirate', 'tupper', 'king', 'ganzua', 'ninja', 'golden'], [cc, cx] = lienzo(cart.CARTELITO_W * bus.TOPE, cart.CARTELITO_H);
  CARAS.forEach((q, i) => { if (![...data.SKINS.map(s => s.id), ...BANDA.map(b => b.id)].includes(q)) throw Error(`ya no existe ${q}`); cx.save(); cx.translate(i * cart.CARTELITO_W, 0); cart.pintaCartelito(cx, i + 1, q, 'abierto'); cx.restore(); }); out[`pixel/buscan${v}.webp`] = webp(cc);
  // ---- Los datos.
  a.dePiso = guard.DE_PISO; a.pisos = i18n.FLOOR_NAMES_ES.map(n => texto.nombre(n));
  const { CAMBIOS } = await M('taller/taller');
  a.armas = Object.values(data.WEAPONS).map(w => ({ id: w.id, nombre: texto.nombre(w.name), dice: texto.frase(w.description), hace: texto.frase(w.special), barras: [w.bars.dmg, w.bars.rate, w.bars.range, w.bars.speed], ruido: w.ruido, tipo: w.projectileType, cad: w.fireRate, vel: w.projectileSpeed, tiros: w.projectileCount, disp: w.spread, carga: w.carga ? 1 : 0, ...(w.cerca ? { cerca: w.cerca } : null), taller: CAMBIOS[w.id].map(c => [c.nombre, c.dice]) }));
  a.niveles = alerta.NIVELES; a.planos = planos.PLANOS.map(p => Object.values(p).map(f => f.map(l => l.replace(/[^.]/g, 'x')).join('/')));
  a.cell = CELDA; a.cols = COLS; a.boss = JEFE;
  const cuantas = (de, n) => [...Array(n).keys()].reduce((s, k) => s + generateMap(de + k, 'PAGINA').rooms.size, 0);
  const f = reglas.nuevaFuga('normal'), migajas = n => alerta.suerteDeMigajas({ gameMode: 'heist', alert: n * 20, map: { floorIndex: 0 } });
  return { out, arte: a, cuentas: { armas: a.armas.length, salas: a.planos.flat().length, combinaciones: data.SYNERGIES.length, ropa: a.looks.length, logros: premios.LOGROS.length, ropaDeLogros: premios.LOGROS.filter(l => l.ropa).length, pisos: a.pisos.length, niveles: bus.TOPE, tope: bus.CARTELES[bus.TOPE - 1].recompensa, reloj: f.total / 60, salasFuga: reglas.SALAS, trozos: reglas.TROZOS, masMigajas: Math.round((migajas(3) - migajas(2)) * 100), salasBanco: cuantas(0, 6), tren: { salas: cuantas(vag.TREN, 4), salida: reglas.nuevaFuga('normal').total / 60, techos: salTren.TECHOS_DE_SALIDA, juntos: CABEN } } };
};

/** Abre el juego en desarrollo y devuelve los dibujos (como archivos), los datos de la página y las cuentas que presume. */
async function genera(nav, juego) {
  const p = await nav.newPage(); await p.goto(juego + '/robots.txt').catch(() => {}); await p.goto(juego + '/', { waitUntil: 'domcontentloaded' });
  const r = await p.evaluate(DIBUJA, V); await p.close();
  return { dibujos: Object.fromEntries(Object.entries(r.out).map(([n, u]) => [n, Buffer.from(u.split(',')[1], 'base64')])), arte: r.arte, cuentas: r.cuentas };
}
/** Chromium comprime poco los WebP sin pérdida: con Pillow pesan la cuarta parte. Sin Pillow se quedan como salieron. */
function aprieta(b, tipo) {
  const r = spawnSync('python3', ['-I', '-c', `import sys,io
from PIL import Image
o=io.BytesIO();i=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGBA');i=i.convert('RGB') if i.getextrema()[3][0]==255 else i
i.save(o,'webp',lossless=True,method=6) if sys.argv[1]=='webp' else i.save(o,'png',optimize=True)
sys.stdout.buffer.write(o.getvalue())`, tipo], { input: b, maxBuffer: 1 << 26 });
  return r.status === 0 && r.stdout.length && r.stdout.length < b.length ? r.stdout : b;
}
module.exports = { genera, VERSION };

if (require.main === module) (async () => {
  const nav = await require('playwright').chromium.launch(), { dibujos, arte, cuentas } = await genera(nav, JUEGO), media = path.join(RAIZ, 'sitio/media'); await nav.close(); let total = 0;
  for (const [n, entero] of Object.entries(dibujos)) { const b = aprieta(entero, n.split('.').pop()); fs.writeFileSync(path.join(media, n), b); total += b.length; console.log(String(b.length).padStart(7), n); }
  const json = JSON.stringify(arte); fs.writeFileSync(path.join(media, `pixel/arte${V}.json`), JSON.stringify({ duck: arte.duck, guardias: arte.guardias, items: arte.items, props: arte.props, muebles: arte.muebles, cell: arte.cell, cols: arte.cols }));
  for (const f of ['404.html', ...['codigo', 'estilo', 'paginas'].flatMap(d => fs.readdirSync(path.join(RAIZ, 'sitio', d)).map(a => `${d}/${a}`))]) { const r = path.join(RAIZ, 'sitio', f), t = fs.readFileSync(r, 'utf8').replace(/((?:pixel\/|carga\('|img\(['`])[\w${}-]+?)(?:-v\d+)?(\.(?:webp|png|json))/g, `$1${V}$2`).replace(/\/\* ARTE:inicio \*\/[\s\S]*?\/\* ARTE:fin \*\//, () => `/* ARTE:inicio */ const ARTE = ${json}; /* ARTE:fin */`); fs.writeFileSync(r, t); }
  console.log(`${(total / 1024).toFixed(0)} KB en dibujos, ${(json.length / 1024).toFixed(0)} KB en datos`, JSON.stringify(cuentas));
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
