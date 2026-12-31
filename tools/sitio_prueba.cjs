// La vara de la página (sitio/index.html): que diga y enseñe el juego de verdad, y que sirva para todos.
//   NODE_PATH=$(npm root -g) node tools/sitio_prueba.cjs datos            compara los datos y dibujos con juegos/duck-heist/src/ (necesita: npm run dev -- --port 5199)
//   NODE_PATH=$(npm root -g) node tools/sitio_prueba.cjs recorre [parte]  la abre y la usa: atraco, atracocel, atracoflechas, banda, tren, armas, alerta, edificio, textos, tamanospc, tamanoscel, contraste, teclado, quieta, sinred, video, retumbo, forjalma
//   NODE_PATH=$(npm root -g) node tools/sitio_prueba.cjs mide             cuadros por segundo de cada escena en un celular lento
//   NODE_PATH=$(npm root -g) node tools/sitio_prueba.cjs rutas            direcciones, botones e imágenes para compartir (necesita: npm run build)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.resolve(__dirname, '..'), JUEGO = 'http://127.0.0.1:5199', [, , QUE = 'datos', PARTE = ''] = process.argv;
let bien = 0; const fallas = [];
const ok = (si, que) => { if (si) bien++; else { fallas.push(que); console.log('  ✗ ' + que); } return si; };
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', mp4: 'video/mp4', json: 'application/json', webmanifest: 'application/manifest+json' };
/** Sirve una carpeta como lo hace el sitio: /algo abre algo/index.html, y el video por pedazos. */
const sirve = carpeta => new Promise(listo => { const s = http.createServer((q, r) => {
  let f = path.join(carpeta, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const d = fs.readFileSync(f), m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), h = { 'content-type': TIPOS[f.split('.').pop()] || 'application/octet-stream', 'accept-ranges': 'bytes' };
  if (m) { const a = +m[1], b = m[2] ? +m[2] : d.length - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${d.length}` }); return r.end(d.subarray(a, b + 1)); }
  r.writeHead(200, h); r.end(d);
}).listen(0, '127.0.0.1', () => listo({ url: `http://127.0.0.1:${s.address().port}`, cierra: () => s.close() })); });

const PAGINA = fs.readFileSync(path.join(process.env.SITIO || path.join(RAIZ, 'sitio'), 'index.html'), 'utf8');
/** Saca una constante de la página: `const NOMBRE = …;` entre sus dos marcas. */
const saca = n => { const m = PAGINA.match(new RegExp(`/\\* ${n}:inicio \\*/([\\s\\S]*?)/\\* ${n}:fin \\*/`)); return m ? vm.runInNewContext(`${m[1]};${n}`) : null; };
const SIN_ETIQUETAS = PAGINA.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');

/** Cada texto del juego que la página enseña, y por eso lleva traducción. */
const textosDelJuego = a => [...a.armas.flatMap(w => [w.nombre, w.dice, w.hace]), ...a.niveles.flatMap(n => [n.nombre, n.cambia]), ...a.looks.map(l => l.nombre), ...(a.tren?.tramos ?? []), ...a.banda.flatMap(c => [c.frase, c.arma, c.suyo.nombre, c.suyo.texto, ...c.pies.map(p => p[1])])];

async function datos(nav) {
  const { genera, VERSION } = require('./sitio_sprites.cjs'), { dibujos, arte, cuentas } = await genera(nav, JUEGO), suyo = saca('ARTE'), EN = saca('EN') || {};
  if (ok(suyo, 'la página trae sus datos entre las marcas ARTE:inicio y ARTE:fin')) for (const k of Object.keys(arte)) ok(JSON.stringify(suyo[k]) === JSON.stringify(arte[k]), `"${k}" dice lo mismo en la página y en el juego (corre tools/sitio_sprites.cjs)`);
  const p = await nav.newPage(), pixeles = (b, t) => p.evaluate(async ([d, t]) => { const i = new Image(); i.src = `data:image/${t};base64,${d}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const q = x.getImageData(0, 0, c.width, c.height).data; let h = 7; for (let k = 0; k < q.length; k += 4) h = Math.imul(h ^ (q[k + 3] ? q[k] << 16 | q[k + 1] << 8 | q[k + 2] : 0) ^ q[k + 3], 16777619) ^ h >>> 13; return `${c.width}x${c.height}:${h >>> 0}`; }, [b.toString('base64'), t]);
  for (const [n, b] of Object.entries(dibujos)) { const f = path.join(RAIZ, 'sitio/media', n), t = n.split('.').pop(); if (ok(fs.existsSync(f), `existe ${n}`)) ok(await pixeles(b, t) === await pixeles(fs.readFileSync(f), t), `${n} es igual a como lo dibuja el juego hoy (sube VERSION y corre tools/sitio_sprites.cjs)`); }
  await p.close();
  for (const f of ['index.html', '404.html']) for (const [, n] of fs.readFileSync(path.join(RAIZ, 'sitio', f), 'utf8').matchAll(/(?:pixel\/|carga\('|img\(['`])([\w${}-]+\.(?:webp|png|json))/g)) ok(n.includes(`-v${VERSION}.`), `${f} usa los dibujos de esta versión: ${n}`);
  for (const t of textosDelJuego(arte)) ok(EN[t], `tiene traducción: "${t}"`);
  for (const t of Object.keys(EN)) ok(textosDelJuego(arte).includes(t), `la traducción de "${t}" todavía se usa`);
  // Los números escritos con letra en la página.
  const dice = (cuanto, es, en, que) => ok(cuanto && SIN_ETIQUETAS.includes(es) && SIN_ETIQUETAS.includes(en), `${que}: el juego dice ${cuanto} y la página "${es}" / "${en}"`);
  dice(cuentas.niveles === 10 && cuentas.tope === 1e6, 'diez niveles', 'ten levels', 'Se busca'); dice(cuentas.tope === 1e6, 'un millón de panes', 'a million loaves', 'la recompensa');
  dice(cuentas.armas === 13, 'Trece armas', 'Thirteen', 'armas'); dice(cuentas.salas === 48, 'cuarenta y ocho salas', 'forty-eight', 'salas'); dice(cuentas.combinaciones === 17, '17 combinaciones', '17 combos', 'combinaciones');
  dice(JSON.stringify(arte.banda.map(c => c.piso)) === '[2,3,4,5]', 'cuatro de los tuyos, uno en cada piso del 2 al 5', 'four of your friends locked up, one on each floor from 2 to 5', 'la banda'); dice(cuentas.ropa === 13, 'Trece maneras', 'Thirteen ways', 'disfraces'); dice(cuentas.pisos === 6, 'Seis pisos', 'Six floors', 'pisos'); dice(cuentas.reloj === 90 && cuentas.salasFuga === 5 && cuentas.trozos === 5, '90 segundos para cruzar cinco pisos', '90 seconds to cross five floors', 'la fuga'); dice(cuentas.masMigajas === 10, '10 % más migajas', '10% more crumbs', 'lo que paga una sirena');
  const pisos = [...SIN_ETIQUETAS.matchAll(/class="hoja letrero"><b>(\d)<\/b><span><span lang="es">([^<]+)<\/span>/g)].map(m => m[2]); ok(JSON.stringify(pisos) === JSON.stringify(arte.pisos), `los pisos se llaman como en el juego: ${pisos.join(', ')}`);
  // El tren: sus tramos, sus jefes, cuántas salas tiene y cuánto dura la salida.
  const tramos = [...SIN_ETIQUETAS.matchAll(/data-tramo="(\d)"[\s\S]*?<b>(\d)<\/b><span lang="es">([^<]+)<\/span>[\s\S]*?<strong><span lang="es">([^<]+)<\/span>/g)].map(m => [+m[1] + 1 === +m[2], m[3], m[4]]);
  ok(JSON.stringify(tramos).toLowerCase() === JSON.stringify(arte.tren.tramos.map((n, i) => [true, n, arte.tren.jefes[i]])).toLowerCase(), `los tramos y los jefes se llaman como en el juego: ${tramos.join(' · ')}`);
  dice(cuentas.tren.salida === 90 && cuentas.tren.techos === 4, 'tienes 90 segundos', 'you have 90 seconds', 'la salida del tren'); dice(cuentas.tren.salas * 2 < cuentas.salasBanco, 'menos de la mitad de salas', 'less than half as many rooms', `el tren (${cuentas.tren.salas} de ${cuentas.salasBanco})`); dice(cuentas.tren.juntos === 4, 'con hasta tres amigos', 'with up to three friends', 'jugar con amigos');
  // Los guardias que nombra el letrero de cada piso viven ahí.
  const VIVEN = [['Policías', 'policia_pato', 'palomas', 'security_pigeon'], ['Escudos', 'policia_antidisturbios', 'drones', 'dron_policial', 'cámaras', 'camara_movil'], ['Gansos', 'guard_goose', 'rosquillas', 'rolling_bagel'], ['Cuernitos', 'evil_croissant', 'tostadoras', 'toaster_turret', 'granaderos', 'policia_granadero'], ['Cajas fuertes', 'caja_fuerte', 'gemelos', 'gemelo_laser'], ['guardia real', 'guardia_real', 'cisne', 'cisne_gala']];
  const letreros = [...SIN_ETIQUETAS.matchAll(/class="hoja letrero">[\s\S]*?<small><span lang="es">([^<]+)<\/span>/g)].map(m => m[1]);
  VIVEN.forEach((l, i) => { for (let k = 0; k < l.length; k += 2) ok(letreros[i]?.includes(l[k]) && arte.dePiso[i].includes(l[k + 1]), `el letrero del piso ${i + 1} dice "${l[k]}" y ahí vive ${l[k + 1]}`); });
  for (const vieja of [/9 mm/, /7\.62/, /5\.56/, /\.50/, /contratos/i, /sinergias/i, /synerg/i]) ok(!vieja.test(PAGINA), `ya no dice ${vieja}`);
}

/* ---------- recorre: la página abierta en un navegador, tocándola como cualquiera ---------- */
const SITIO = path.resolve(process.env.SITIO || path.join(RAIZ, 'sitio')), CEL = { width: 390, height: 844 }, PC = { width: 1440, height: 900 }, espera = ms => new Promise(r => setTimeout(r, ms));
let casa;
/** Abre la portada. Para poder mirar por dentro, saca a `window` el estado de las escenas al servir la página; el archivo publicado no se toca. */
async function abre(nav, { ve = PC, dedo, idioma = 'es', modo = 'dark', quieta, antes, sin, ahorra } = {}) {
  casa ??= await sirve(SITIO);
  const cx = await nav.newContext({ viewport: ve, colorScheme: modo, reducedMotion: quieta ? 'reduce' : 'no-preference', locale: idioma === 'en' ? 'en-US' : 'es-MX', ...(dedo ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }), p = await cx.newPage();
  p.errores = []; p.pidio = []; p.on('pageerror', e => p.errores.push(e.message)); p.on('request', r => p.pidio.push(r.url()));
  await p.route(u => u.href.startsWith(casa.url) && u.pathname === '/', async r => { const b = await (await r.fetch()).text(); await r.fulfill({ contentType: 'text/html; charset=utf-8', body: b.replace(/const (G|T|A|F|B|V) = \{/g, 'const $1 = window.$1 = {').replace('const ARMAS = ', 'const ARMAS = window.ARMAS = ') }); });
  if (sin) await p.route(sin, r => r.abort());
  await p.addInitScript(([i, a, m]) => { try { localStorage.setItem('velcore-lang', i); localStorage.setItem('velcore-mode', m); if (a) localStorage.setItem('vg-arma', a); } catch { } }, [idioma, antes?.arma, modo]);
  if (ahorra) await p.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  if (antes?.script) await p.addInitScript(antes.script);
  await p.goto(casa.url, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await espera(400); return p;
}
const cierra = async (p, que) => { ok(!p.errores.length, `${que}: sin errores (${p.errores.slice(0, 2).join(' | ')})`); await p.context().close(); };
const hasta = async (p, f, ms = 4000, a) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const ver = (p, s) => p.locator(s).first().evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })).then(() => espera(250));
/** Le pone migajas de oro en los pies al pollito hasta juntar n, y no deja que lo golpeen mientras tanto. */
const junta = (p, n) => p.evaluate(n => { G.p.inv = 1e6; G.quieto = 0; for (let i = G.n; i < n; i += 5) G.mig.push({ x: G.p.x, y: G.p.y, k: 'oro', t: 0, nace: 1 }); }, n).then(() => hasta(p, n => G.n >= n, 4000, n));

async function miniAtraco(nav, que, o) {
  const p = await abre(nav, o), sir = () => p.locator('.sir i.si').count(), letrero = () => p.locator('#logrado.ver-l').count();
  if (!ok(await hasta(p, () => window.G?.listo), `${que}: arranca el mini atraco`)) { await p.context().close(); return; }
  // Nadie toca: el pollito juega solo, se lleva el pan y vuelve a empezar, sin letrero.
  const a = await p.evaluate(() => [G.p.x, G.p.y]); await espera(900); const b = await p.evaluate(() => [G.p.x, G.p.y]); ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 15, `${que}: sin tocar nada, el pollito corre solo`);
  await junta(p, 50); ok(await hasta(p, () => G.pan), `${que}: solo, también le sale el Pan Dorado`); ok(await hasta(p, () => G.fin > 0, 9000), `${que}: solo, va por el pan`); ok(!await letrero(), `${que}: solo, no sale el letrero`);
  ok(await hasta(p, () => !G.fin && G.n < 50, 8000), `${que}: solo, vuelve a empezar`);
  // Alguien entra: empieza de cero.
  await ver(p, '#c-atraco'); await p.evaluate(() => { G.n = 7; }); const c = await p.locator('#c-atraco').boundingBox(), toca = (x, y) => o.dedo ? p.touchscreen.tap(c.x + x, c.y + y) : p.mouse.move(c.x + x, c.y + y);
  await toca(c.width / 2, c.height * .7); if (!o.dedo) await toca(c.width / 2 + 5, c.height * .7);
  ok(await p.evaluate(() => G.entrada && G.n === 0), `${que}: al entrar, empieza de cero`); ok(await sir() === 0, `${que}: al entrar, ninguna sirena`);
  const base = await p.evaluate(() => { G.p.inv = G.p.cd = 1e6; return innerWidth < 700 ? 1 : 3; });   // sin disparar, para contar guardias
  for (const n of [10, 20, 30, 40]) { await junta(p, n); await p.evaluate(() => { G.quieto = 0; }); ok(await sir() === n / 10, `${que}: con ${n} migajas hay ${n / 10} sirenas (hay ${await sir()})`); ok(await hasta(p, k => { G.quieto = 0; G.p.inv = 1e6; return G.pol.length === k; }, 4000, base + n / 10), `${que}: con ${n} migajas hay ${base + n / 10} guardias (hay ${await p.evaluate(() => G.pol.length)})`); }
  ok(!await p.evaluate(() => G.pan), `${que}: con 40 todavía no sale el pan`); await junta(p, 50); ok(await p.evaluate(() => !!G.pan) && await sir() === 5, `${que}: con 50 sale el Pan Dorado y arden las cinco`);
  ok(await p.locator('[data-pista="pan"]').isVisible(), `${que}: avisa que salió el pan`);
  // Lo suelta y se va: ni gana solo ni pierde nada.
  const n = await p.evaluate(() => { G.quieto = 6; G.pres = false; return G.n; }); await espera(3500); ok(await p.evaluate(n => G.n === n && !G.fin && !!G.pan, n) && !await letrero(), `${que}: si lo suelta, sigue donde estaba`);
  // Regresa y lo toma.
  const q = await p.evaluate(() => { G.p.inv = 1e6; return [G.pan.x, G.pan.y]; }); for (let i = 0; i < 12 && !await letrero(); i++) { await toca(q[0] + i % 2, q[1]); await espera(350); }
  ok(await letrero() === 1, `${que}: al tomarlo sale el letrero`); const t = await p.locator('#logrado').innerText(); ok(/Jugar Duck Heist/.test(t) && /Otra vez/.test(t), `${que}: el letrero lleva a jugar o a repetir`); await espera(700);
  const l = await p.locator('#logrado').boundingBox(); ok(l && l.x >= 0 && l.x + l.width <= o.ve?.width + .5 || !o.ve, `${que}: el letrero cabe`); ok(l && l.y + l.height <= c.y + c.height, `${que}: el letrero queda dentro del atraco`);
  await (o.dedo ? p.locator('#otra').tap() : p.locator('#otra').click()); ok(await p.evaluate(() => G.n === 0 && !G.pan && !G.fin) && await sir() === 0 && !await letrero(), `${que}: "Otra vez" empieza de cero y quita el letrero`);
  // Girar o cambiar el tamaño a media escena.
  await junta(p, 20); await p.setViewportSize(o.dedo ? { width: 844, height: 390 } : { width: 700, height: 900 }); await espera(500);
  const m = await p.evaluate(() => { const c = document.getElementById('c-atraco'); return { ancho: c.width === Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)), dentro: [G.p, ...G.mig].every(q => q.x >= 0 && q.x <= c.clientWidth && q.y <= c.clientHeight), n: G.n }; }); ok(m.ancho && m.dentro && m.n >= 20, `${que}: al cambiar de tamaño se vuelve a medir y todo queda adentro (${JSON.stringify(m)})`);
  await cierra(p, `atraco ${que}`);
}

/** En cada tamaño y en los dos idiomas: nada se sale, nada se corta y todo se puede tocar. */
async function mideTamanos(nav, cuales) {
  for (const [w, h, dedo] of cuales) for (const idioma of ['es', 'en']) {
    const p = await abre(nav, { ve: { width: w, height: h }, dedo, idioma }), que = `${w}×${h} ${idioma}`;
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } scrollTo({ top: 0, behavior: 'instant' }); }); await espera(300);
    const m = await p.evaluate(() => { const v = e => e.checkVisibility() && e.getClientRects().length, n = e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.className?.baseVal ?? e.className).split(' ')[0]} "${(e.textContent || '').trim().slice(0, 24)}"`; const z = document.querySelectorAll('.portada *,.dh *,.ret *,.forj *');
      return { ancho: document.documentElement.scrollWidth - innerWidth, salen: [...z].filter(e => v(e) && !e.closest('canvas,.corre canvas,.estante i,.ropero li i,svg,.logrado:not(.ver-l),.c-ret,.c-duck,.oye picture,.nombre') && !['I'].includes(e.tagName) && (e.getBoundingClientRect().right > innerWidth + 2 || e.getBoundingClientRect().left < -2)).map(n).slice(0, 4), cortados: [...z].filter(e => v(e) && /^(BUTTON|A|P|H2|H3|H4|SPAN|DD|DT|LI|KBD)$/.test(e.tagName) && !e.closest('.cartel,.estante,.focos') && !e.matches('.ropero li') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(n).slice(0, 4),
        fuera: [...document.querySelectorAll('.dh .hoja *,.dh .ficha *')].filter(e => { const h = e.closest('.ficha,.hoja'); if (!v(e) || e.closest('svg') || e.matches('.sello')) return false; const a = e.getBoundingClientRect(), b = h.getBoundingClientRect(), s = getComputedStyle(h); return a.width && (a.right > b.right - parseFloat(s.paddingRight) + 1 || a.left < b.left + parseFloat(s.paddingLeft) - 1) && getComputedStyle(h).rotate === 'none' && getComputedStyle(h).transform === 'none'; }).map(n).slice(0, 4),
        chicos: [...document.querySelectorAll('.portada button,.portada a,.dh button,.dh a,.ret button,.ret a,.forj button,.forj a')].filter(e => v(e) && !e.closest('.logrado:not(.ver-l)') && !(e.matches('.enlace') && getComputedStyle(e).display === 'inline')).filter(e => { const r = e.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).map(e => `${n(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`).slice(0, 4), rotas: [...document.images].filter(i => i.checkVisibility() && i.complete && !i.naturalWidth).map(i => i.src) }; });
    ok(m.ancho <= 0, `${que}: nada se sale de lado (${m.ancho} px)`); ok(!m.salen.length, `${que}: todo cabe (${m.salen.join(' | ')})`); ok(!m.fuera.length, `${que}: nada se sale de su papel (${m.fuera.join(' | ')})`); ok(!m.cortados.length, `${que}: ningún texto cortado (${m.cortados.join(' | ')})`); if (dedo) ok(!m.chicos.length, `${que}: botones de 44 px o más (${m.chicos.join(' | ')})`); ok(!m.rotas.length, `${que}: todas las imágenes cargan (${m.rotas.join(' ')})`);
    if (dedo) ok(await p.locator('#controles .con-teclas .teclas').isHidden() && await p.locator('.qr').isHidden() && await p.locator('.dh a[href$="?instalar"]').first().isVisible(), `${que}: en el celular ofrece instalar y no enseña teclas ni código`); else ok(await p.locator('.teclas').isVisible() && await p.locator('.qr').isVisible() && await p.locator('.solo-cel').first().isHidden(), `${que}: en la computadora enseña las teclas y el código`);
    ok(await p.evaluate(() => new Set([...document.querySelectorAll('.nav a')].map(a => a.offsetTop + ' ' + a.offsetHeight)).size === 1), `${que}: el menú cabe en un renglón`);
    ok(await p.locator('.ret .instalar').isVisible() === !!dedo, `${que}: RETUMBO ${dedo ? 'ofrece' : 'no ofrece'} instalar en el celular`);
    await cierra(p, que);
  }
}

/** Dónde quedó el Murgo en las fotos de la noche de RETUMBO, de 0 a 1. */
const MURGO = { ancho: [.585, .655], alto: [.555, .72] };

const PARTES = {
  atraco: nav => miniAtraco(nav, 'pc', {}),
  atracocel: nav => miniAtraco(nav, 'celular', { ve: CEL, dedo: true }),
  async atracoflechas(nav) {
    const p = await abre(nav); if (!ok(await p.evaluate(() => document.getElementById('c-atraco').tabIndex === 0), 'el atraco se alcanza con Tab')) return p.context().close();
    await p.locator('#c-atraco').focus(); await p.keyboard.down('ArrowRight'); const x0 = await p.evaluate(() => { G.p.inv = 1e6; return G.p.x; }); await espera(500); await p.keyboard.up('ArrowRight'); const x1 = await p.evaluate(() => G.p.x); ok(x1 - x0 > 50, `la flecha derecha lo mueve (${(x1 - x0).toFixed(0)} px)`); await espera(300); ok(Math.abs(await p.evaluate(() => G.p.x) - x1) < 25, 'al soltarla se detiene');
    ok(await hasta(p, () => { const q = G.pol[0]; if (q) { q.x = G.p.x + 190; q.y = G.p.y; G.quieto = 0; } return G.balas.length; }), 'con teclado dispara solo al guardia cercano');
    await p.locator('#pausa').click(); const d0 = await p.evaluate(() => JSON.stringify(G.pol.map(q => q.x))); await espera(400); ok(d0 === await p.evaluate(() => JSON.stringify(G.pol.map(q => q.x))), 'la pausa lo detiene'); ok(await p.locator('#pausa').getAttribute('aria-label') === 'Continuar' || /segu|reanud|continu/i.test(await p.locator('#pausa').getAttribute('aria-label')), 'el botón de pausa dice que ahora continúa');
    await cierra(p, 'atraco con teclado');
  },
  async banda(nav) {
    const { banda, muestra } = saca('ARTE'), pone = q => q.evaluate(() => ({ marcada: [...document.querySelectorAll('#celdas button')].map(b => b.getAttribute('aria-pressed')).join(), fuera: B.fuera.join() }));
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const p = await abre(nav, o), botones = p.locator('#celdas button'), pidio = id => p.pidio.filter(u => u.includes(`/truco-${id}-`)).length, foto = () => p.locator('#c-truco').evaluate(c => c.toDataURL()); if (!ok(await botones.count() === 4, `${que}: hay cuatro celdas`)) { await p.context().close(); continue; }
      ok(!banda.some(c => pidio(c.id)), `${que}: no descarga ninguna demostración hasta que llegas`); await ver(p, '#c-celdas'); ok(JSON.stringify(await pone(p)) === JSON.stringify({ marcada: 'true,false,false,false', fuera: 'true,false,false,false' }), `${que}: empieza con la primera celda abierta`);
      for (const [i, c] of banda.entries()) {
        if (i) { ok(!pidio(c.id), `${que}: ${c.nombre} todavía no se descarga`); await ver(p, '#celdas'); if (o.dedo) await botones.nth(i).tap(); else await botones.nth(i).click(); }
        const v = await pone(p); ok(v.fuera === banda.map((_, k) => k <= i).join() && v.marcada === banda.map((_, k) => k === i).join(), `${que}: ${c.nombre} sale de su celda y queda en la ficha (${v.fuera} / ${v.marcada})`);
        const lee = await p.evaluate(() => ({ n: document.getElementById('compa-n').innerText, f: document.getElementById('compa-f').innerText, h: document.getElementById('compa-h').innerText, s: document.getElementById('compa-s').innerText, a: document.getElementById('compa-a').innerText.trim(), p: document.getElementById('compa-p').innerText, c: document.querySelectorAll('#compa-c i').length, v: document.querySelectorAll('#compa-v i.si').length }));
        ok(JSON.stringify(lee) === JSON.stringify({ n: c.nombre, f: c.frase, h: c.suyo.nombre, s: c.suyo.texto, a: c.arma, p: `Piso ${c.piso}`, c: c.corazones, v: c.rapidez }), `${que}: la ficha de ${c.nombre} dice lo suyo (${JSON.stringify(lee)})`);
        await ver(p, '#c-truco'); ok(await hasta(p, id => B.lista === id, 6000, c.id) && pidio(c.id) === 1, `${que}: llega la demostración de ${c.nombre}`); const a = await foto(); ok(await hasta(p, a => document.getElementById('c-truco').toDataURL() !== a, 3000, a), `${que}: ${c.nombre} se mueve`);
        const dice = await p.locator('#truco-p').innerText(); ok(c.pies.some(q => q[1] === dice), `${que}: abajo dice lo que está pasando ("${dice}")`);
        await p.evaluate(d => { B.t = d - .3; }, c.dura); ok(await hasta(p, () => B.t < 2, 3000), `${que}: ${c.nombre} vuelve a empezar`);
      }
      ok(muestra.cada > 0 && !await p.evaluate(() => B.fuera.includes(false)), `${que}: los cuatro quedan libres`); await cierra(p, `banda ${que}`);
    }
    const q = await abre(nav); await q.locator('#celdas button').nth(3).focus(); await q.keyboard.press('Enter'); ok(await q.locator('#compa-n').innerText() === banda[3].nombre, 'una celda se abre con Enter'); ok((await q.locator('#celdas button').nth(3).getAttribute('aria-label')).includes(banda[3].nombre), 'cada celda dice de quién es'); await cierra(q, 'banda con teclado');
  },
  async tren(nav) {
    const { tren } = saca('ARTE') || {}; for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }]]) {
      const p = await abre(nav, o), botones = p.locator('#tramos button'), marcados = () => p.$$eval('#tramos button', l => l.map(b => b.getAttribute('aria-pressed')).join()), sola = i => [0, 1, 2, 3].map(k => k === i).join(); if (!ok(await botones.count() === 4, `${que}: hay cuatro tramos`)) { await p.context().close(); continue; }
      ok(!p.pidio.some(u => /\/(tren|paisaje)-/.test(u)), `${que}: el tren no se descarga hasta que te acercas`); await ver(p, '#c-tren'); ok(await hasta(p, () => V.listo), `${que}: llegan sus dibujos`);
      // Solo, el pollito avanza hacia la máquina.
      const a = await p.evaluate(() => V.x); await espera(900); ok(await p.evaluate(() => V.x) > a, `${que}: el pollito corre por el techo`); ok(await marcados() === sola(0), `${que}: empieza en el primer tramo (${await marcados()})`);
      // Tocas un tramo y va para allá, hacia adelante o hacia atrás, y ahí se queda.
      for (const i of [2, 0, 3, 1]) { if (o.dedo) await botones.nth(i).tap(); else await botones.nth(i).click(); ok(await marcados() === sola(i), `${que}: queda marcado el tramo ${i + 1}`); await ver(p, '#c-tren'); ok(await hasta(p, i => V.tramo === i && Math.abs(V.x - V.meta) < 2, 9000, i), `${que}: llega al tramo ${i + 1}`); ok((await p.locator('#t-dice').innerText()).includes(o.idioma === 'en' ? `Section ${i + 1}` : `Tramo ${i + 1}`), `${que}: el letrero dice dónde va ("${await p.locator('#t-dice').innerText()}")`); }
      // Por su cuenta: toma la Masa Madre, regresa a la cola, suelta el vagón y vuelve a empezar.
      await p.evaluate(() => { V.quieto = 0; }); for (const [f, dice] of [[() => V.masa, 'toma la Masa Madre'], [() => V.masa && V.x < 60, 'regresa a la cola'], [() => V.suelta > 1, 'suelta el último vagón'], [() => !V.masa && !V.suelta && V.tramo === 0, 'vuelve a empezar']]) ok(await hasta(p, f, 20000), `${que}: ${dice}`);
      await cierra(p, `tren ${que}`);
    }
    ok(tren?.tramos.length === 4, 'los datos traen los cuatro tramos'); const q = await abre(nav); await q.locator('#tramos button').nth(3).focus(); await q.keyboard.press('Enter'); ok(await q.locator('#tramos button').nth(3).getAttribute('aria-pressed') === 'true', 'un tramo se escoge con Enter'); await cierra(q, 'tren con teclado');
  },
  async armas(nav) {
    const ARTE = saca('ARTE'), p = await abre(nav), botones = p.locator('#estante button'); ok(await botones.count() === ARTE.armas?.length, `el estante tiene ${ARTE.armas?.length} armas (${await botones.count()})`); if (!await p.locator('#arma-s').count()) { ok(false, 'cada arma dice qué hace'); return p.context().close(); }
    for (const [i, a] of ARTE.armas.entries()) {
      await botones.nth(i).click(); await ver(p, '#c-tiro'); ok(await p.locator('#arma-n').innerText() === a.nombre && await p.locator('#arma-s').innerText() === a.hace, `${a.id}: la tarjeta dice lo suyo`);
      ok(await p.locator('#estante [aria-pressed="true"]').count() === 1 && await botones.nth(i).getAttribute('aria-pressed') === 'true', `${a.id}: queda marcada`); ok(JSON.stringify(await p.$$eval('[data-barra]', d => d.map(x => x.querySelectorAll('.si').length))) === JSON.stringify(a.barras), `${a.id}: sus barras`);
      await p.evaluate(() => { T.g = []; }); ok(await hasta(p, t => t === 'rayo' ? T.rayo : T.b.some(b => b.t === t), 4000, a.tipo), `${a.id}: dispara lo suyo (${a.tipo})`); ok(await hasta(p, () => T.g.some(g => g.hp < 8 || g.sale > 0), 6000), `${a.id}: le pega a alguien`);
      ok(await p.evaluate(() => localStorage.getItem('vg-arma')) === a.id || i === 0, `${a.id}: se recuerda`);
    }
    const efecto = async (id, f, que) => { await p.locator(`#estante [data-id="${id}"]`).click(); await p.evaluate(() => { T.g = []; }); ok(await hasta(p, f, 9000), que); };
    await efecto('quack_blaster', () => T.aro.length && T.g.some(g => g.vx > 40), 'la pistola grazna y empuja'); await efecto('breadcrumb_shotgun', () => T.g.some(g => g.vx > 50), 'la escopeta avienta'); await efecto('bread_boomerang', () => T.b.some(b => b.vuelve), 'el búmeran regresa');
    await efecto('rubber_duck_cannon', () => T.b.some(b => b.reb < 3), 'el patito rebota'); await efecto('quack_laser', () => T.g.some(g => g.lento > 0), 'el láser hace lento'); await efecto('egg_cannon', () => T.suelo.some(q => q.t === 'huevo') && T.g.some(g => g.cae > 0), 'el huevo hace resbalar'); await efecto('plasma_baker', () => T.suelo.some(q => q.t === 'fuego'), 'el horno deja fuego');
    await efecto('golden_egg_revolver', () => T.suelo.some(q => q.t === 'mig'), 'el revólver suelta migajas');
    // La escogida se va al mini atraco.
    await p.locator('#estante [data-id="baguette_sniper"]').click(); const tipo = ARTE.armas.find(a => a.id === 'baguette_sniper').tipo; await p.evaluate(() => scrollTo(0, 0)); await espera(300); const c = await p.locator('#c-atraco').boundingBox(); await p.mouse.move(c.x + 300, c.y + 250); await p.mouse.down(); ok(await hasta(p, t => G.balas.some(b => b.t === t), 3000, tipo), 'el arma escogida se usa en el mini atraco'); await p.mouse.up();
    await cierra(p, 'armas');
    for (const [que, antes] of [['un arma que ya no existe', { arma: 'arma_que_no_existe' }], ['el navegador no deja guardar', { script: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }) }]]) { const q = await abre(nav, { antes }); ok(await q.locator('#arma-n').innerText() === ARTE.armas[0].nombre, `${que}: usa la primera arma`); await q.locator('#estante button').nth(3).click(); ok(await q.locator('#arma-n').innerText() === ARTE.armas[3].nombre, `${que}: se puede cambiar`); await cierra(q, que); }
  },
  async alerta(nav) {
    const { niveles } = saca('ARTE'), p = await abre(nav), f = p.locator('#focos button'); if (!ok(await f.count() === 5, 'hay cinco sirenas')) return p.context().close();
    const LLEGAN = [2, 2, 3, 5, 5, 8], dice = async n => { ok(await p.locator('#al-n').innerText() === niveles[n].nombre && await p.locator('#al-c').innerText() === niveles[n].cambia, `con ${n}: dice "${niveles[n].nombre}"`); ok(await p.locator('#focos [aria-pressed="true"]').count() === n, `con ${n}: ${n} prendidas`); ok(await p.evaluate(() => A.g.length) === LLEGAN[n], `con ${n}: ${LLEGAN[n]} guardias`); };
    for (const n of [1, 2, 3, 4, 5]) { if (await p.locator('#focos [aria-pressed="true"]').count() !== n) await f.nth(n - 1).click(); await dice(n); }
    ok(await p.evaluate(() => ['policia_antidisturbios', 'policia_granadero', 'ganso_k9'].every(t => A.g.some(g => g.tipo === t))), 'con 5 están las unidades especiales'); await ver(p, '#c-alerta'); ok(await hasta(p, () => A.g.every(g => g.entra === 0), 5000), 'los guardias terminan de entrar');
    await f.nth(0).click(); await dice(1); await f.nth(0).click(); await dice(0); await cierra(p, 'alerta');
  },
  async edificio(nav) {
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const p = await abre(nav, o); ok(await p.locator('.edificio .piso').count() === 6, `${que}: seis pisos`);
      for (let i = 0; i < 6; i++) { await p.locator('.edificio .piso').nth(i).evaluate(e => { const r = e.getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - innerHeight * .58, behavior: 'instant' }); }); await espera(250); ok(JSON.stringify(await p.$$eval('.edificio .piso', l => l.map((e, i) => e.classList.contains('aqui') ? i : -1).filter(i => i >= 0))) === `[${i}]`, `${que}: al llegar al piso ${i + 1}, solo ese se enciende`); }
      if (ok(await p.locator('#c-salida').count(), `${que}: está la fuga`)) { await ver(p, '#c-salida'); const a = await p.evaluate(() => F.x); await espera(700); ok(await p.evaluate(() => F.x) > a, `${que}: el pollito corre`); ok(+await p.locator('#f-reloj').innerText() > 0, `${que}: corre el reloj`); await p.evaluate(() => { F.x = 330 * 2.7; }); ok(await hasta(p, () => document.querySelectorAll('.rebanadas .no').length === 1), `${que}: el golpe quita una rebanada`); await p.evaluate(() => { F.x = 330 * 5 + 100; }); await espera(200); ok(await p.locator('#f-falta').innerText() === '¡A la camioneta!', `${que}: llega a la camioneta`); ok(await hasta(p, () => F.x < 300 && F.trozos === 5, 9000), `${que}: y vuelve a empezar`); }
      await cierra(p, `edificio ${que}`);
    }
  },
  async textos(nav) {
    for (const idioma of ['es', 'en']) for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const p = await abre(nav, { ...o, idioma }), otro = idioma === 'es' ? 'en' : 'es';
      const malos = await p.evaluate(otro => { const m = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, e = n.parentElement, t = n.textContent.trim(); if (!/\p{L}{2}/u.test(t) || e.closest('script,style,noscript') || !e.checkVisibility()) continue; if (e.closest(`[lang="${otro}"]`) && e.closest('[lang]') !== document.documentElement) m.push(`en ${otro}: ${t.slice(0, 50)}`); else if (e.closest('.dh,.portada,.ret,.forj') && e.closest('[lang]') === document.documentElement && !e.closest('#arma-n,#arma-d,#arma-s,#arma-r,#compa-n,#compa-f,#compa-h,#compa-s,#compa-a,#compa-p,#truco-p,#celdas,#al-n,#al-c,#t-dice,#f-falta,#ropero,#forj-ficha,#etapas,#elementos') && !/^(Duck Heist|El Banco del Pan|Zafo|RETUMBO|Forjalma|Crónicas del Acero Vivo|Shift|Tab|Esc)$/.test(t)) m.push(`sin idioma: ${t.slice(0, 50)}`); } return m; }, otro);
      ok(!malos.length, `${idioma} ${que}: todo el texto está en su idioma (${malos.slice(0, 4).join(' | ')})`);
      const etiq = await p.$$eval('[data-di]', (l, i) => l.filter(e => e.getAttribute('aria-label') !== e.dataset.di.split('|')[i]).length, idioma === 'en' ? 1 : 0); ok(!etiq && await p.locator('[data-di]').count() > 5, `${idioma} ${que}: también lo que oye un lector de pantalla`); await cierra(p, `textos ${idioma} ${que}`);
    }
    const EN = saca('EN') || {}, { armas, niveles, looks, banda } = saca('ARTE'), p = await abre(nav); if (!await p.locator('#focos button').count()) { ok(false, 'cambia de idioma con algo escogido'); return p.context().close(); }
    await p.locator('#celdas button').nth(2).click(); await p.locator('#estante button').nth(5).click(); await p.locator('#focos button').nth(3).click(); await p.locator('[data-setlang="en"]').first().click();
    ok(await p.locator('#arma-n').innerText() === EN[armas[5].nombre] && await p.locator('#arma-s').innerText() === EN[armas[5].hace], 'la tarjeta del arma cambia de idioma'); ok(await p.locator('#compa-s').innerText() === EN[banda[2].suyo.texto] && await p.locator('#compa-p').innerText() === `Floor ${banda[2].piso}`, 'la ficha de la banda cambia de idioma'); ok(await p.locator('#al-n').innerText() === EN[niveles[4].nombre], 'el letrero de la alerta cambia de idioma'); ok(await p.locator('#ropero li').first().innerText() === EN[looks[0].nombre], 'los disfraces cambian de idioma'); ok(await p.locator('#estante button').nth(5).getAttribute('aria-label') === EN[armas[5].nombre], 'el nombre del botón cambia de idioma'); ok(await p.locator('#estante button').nth(5).getAttribute('aria-pressed') === 'true', 'sigue escogida la misma arma');
    await p.locator('[data-setlang="es"]').first().click(); ok(await p.locator('#arma-n').innerText() === armas[5].nombre, 'y de regreso'); await cierra(p, 'cambio de idioma');
  },
  tamanospc: nav => mideTamanos(nav, [[1920, 1080], [1440, 900], [1024, 768], [1180, 820, 1]]),
  tamanoscel: nav => mideTamanos(nav, [[820, 1180, 1], [844, 390, 1], [390, 844, 1], [360, 740, 1]]),
  async contraste(nav) {
    for (const modo of ['dark', 'light']) for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const p = await abre(nav, { ...o, modo }); ok(await p.evaluate(() => document.documentElement.dataset.mode) === modo, `${modo} ${que}: la página está en ese modo`); await p.evaluate(() => document.getElementById('logrado')?.classList.add('ver-l'));
      const m = await p.evaluate(() => { const lee = s => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = s; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; }, lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, malos = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.textContent.trim() || !e.closest('.dh,.portada .marcador,.portada .btn,.logrado,.ret,.forj') || e.closest('script,style') || !e.checkVisibility()) continue; const s = getComputedStyle(e), f = lee(s.color); let b = null; for (let q = e; q && !b; q = q.parentElement) { const g = getComputedStyle(q), c = lee(g.backgroundColor); if (c[3] > .95) b = c; if (q.matches('.ropero li')) b = lee('#6e3a24'); }
          b ??= lee(getComputedStyle(document.body).backgroundColor); const [x, y] = [lum(f.slice(0, 3)), lum(b.slice(0, 3))], r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < 4.5) malos.push(`${r.toFixed(1)} "${w.currentNode.textContent.trim().slice(0, 26)}"`); } return malos; });
      ok(!m.length, `${modo} ${que}: contraste de 4.5 o más (${[...new Set(m)].slice(0, 6).join(' | ')})`); await cierra(p, `contraste ${modo} ${que}`);
    }
  },
  async teclado(nav) {
    const p = await abre(nav), vistos = []; let sinMarca = []; await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    for (let i = 0; i < 160; i++) { await p.keyboard.press('Tab'); const e = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e), r = e.getBoundingClientRect(); return { n: e.id || e.dataset.id || (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 28), dh: !!e.closest('.dh,.portada,.ret,.forj'), marca: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, visible: r.width > 0 && r.bottom > 0 && r.top < innerHeight && e.contains(document.elementFromPoint(r.left + r.width / 2, Math.max(1, Math.min(innerHeight - 1, r.top + r.height / 2)))), pos: e.closest('.dh') ? 1 : 0 }; }); if (!e) break; vistos.push(e.n); if (e.dh && (!e.marca || !e.visible)) sinMarca.push(e.n); }
    ok(['c-atraco', 'pausa', 'video-btn', 'radio', 'ganzua', 'quack_blaster', 'baguette_sniper'].every(n => vistos.includes(n)), `con Tab se llega a todo (${vistos.length} paradas)`); ok(!vistos.some(n => /Otra vez/.test(n) || n === 'otra'), 'el letrero escondido no estorba'); ok(!sinMarca.length, `siempre se ve dónde va (${sinMarca.slice(0, 5).join(' | ')})`);
    if (await p.locator('#focos button').count()) { await p.locator('#focos button').nth(1).focus(); await p.keyboard.press('Enter'); ok(await p.locator('#focos [aria-pressed="true"]').count() === 2, 'una sirena se prende con Enter'); await p.locator('#estante button').nth(4).focus(); await p.keyboard.press('Space'); ok(await p.locator('#estante button').nth(4).getAttribute('aria-pressed') === 'true', 'un arma se escoge con Espacio'); } else ok(false, 'las sirenas se prenden con Enter');
    await ver(p, '#controles'); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.down('w'); ok(await p.locator('kbd[data-k="w"].baja').count() === 1, 'la tecla W se enciende al presionarla'); await p.keyboard.up('w'); ok(await p.locator('kbd.baja').count() === 0, 'y se apaga al soltarla'); await cierra(p, 'teclado');
  },
  async quieta(nav) {
    const p = await abre(nav, { quieta: true }), foto = s => p.locator(s).evaluate(c => c.toDataURL()), pintado = s => p.locator(s).evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, k = new Set(); for (let i = 0; i < d.length; i += 4 * 997) k.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return k.size; });
    for (const s of ['#c-atraco', '.piso:nth-child(1) canvas', '.piso:nth-child(6) canvas', '#c-salida', '#c-tren', '#c-celdas', '#c-truco', '#c-tiro', '#c-alerta', '#c-planos', '#c-fragua']) { if (!ok(await p.locator(s).count(), `existe ${s}`)) continue; await ver(p, s); await espera(300); const a = await foto(s); await espera(500); ok(a === await foto(s), `${s} se queda quieto`); ok(await pintado(s) > 5, `${s} enseña algo`); }
    ok(await p.evaluate(() => document.getElementById('video-dh').paused && document.getElementById('video-ret').paused && document.getElementById('video-forj').paused), 'los videos no arrancan solos'); if (await p.locator('#focos button').count()) { await ver(p, '#c-tiro'); const a = await foto('#c-tiro'); await p.locator('#estante button').nth(5).click(); await espera(300); ok(a !== await foto('#c-tiro'), 'al escoger un arma cambia la imagen'); const b = await foto('#c-alerta'); await p.locator('#focos button').nth(4).click(); await ver(p, '#c-alerta'); ok(b !== await foto('#c-alerta') && await p.evaluate(() => A.g.every(g => !g.entra)), 'al prender una sirena ya están todos'); }
    await cierra(p, 'con menos movimiento');
  },
  async sinred(nav) {
    const p = await abre(nav, { sin: /\/pixel\// }); ok(await p.locator('.dh h3').count() > 5 && await p.locator('.dh .bot').first().isVisible(), 'sin dibujos siguen los textos y los botones'); await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } });
    if (await p.locator('#focos button').count()) { await p.locator('#celdas button').nth(3).click(); await p.locator('#estante button').nth(2).click(); await p.locator('#focos button').nth(4).click(); ok(await p.locator('#al-n').innerText() === 'Banco cerrado', 'sin dibujos se puede tocar todo'); } await cierra(p, 'sin dibujos');
    for (const que of ['atlas', 'jefes-v', 'piso-3', 'camioneta', 'banda', 'truco', 'tren', 'paisaje-2', 'jefes-tren', '../forj-']) { const q = await abre(nav, { sin: new RegExp(`/pixel/${que}`) }); await q.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } }); await cierra(q, `sin ${que}`); }
  },
  async video(nav) {
    for (const [v, b, nombre] of [['video-dh', 'video-btn', 'dh-partida'], ['video-ret', 'ret-btn', 'retumbo-partida'], ['video-forj', 'forj-btn', 'forjalma-partida']]) {
      const m = PAGINA.match(new RegExp(`data-src="media/(${nombre}-[^"]+\\.mp4)"`))?.[1], f = path.join(SITIO, 'media', m || 'x'); if (ok(m && fs.existsSync(f), `existe el video ${m}`)) { ok(fs.statSync(f).size < 2e6, `${m} pesa menos de 2 MB (${(fs.statSync(f).size / 1e6).toFixed(2)})`); const i = JSON.parse(require('child_process').execFileSync('ffprobe', ['-v', 'quiet', '-print_format', 'json', '-show_streams', f])); ok(i.streams.length === 1 && i.streams[0].codec_type === 'video', `${m} no trae sonido`); ok(i.streams[0].width === 1280 && i.streams[0].height === 720, `${m} mide 1280 por 720`); }
      const p = await abre(nav), pedidos = () => p.pidio.filter(u => u.includes(nombre) && /\.mp4/.test(u)).length, corre = () => hasta(p, v => !document.getElementById(v).paused && document.getElementById(v).currentTime > .1, 8000, v), parado = () => hasta(p, v => document.getElementById(v).paused, 4000, v); ok(!pedidos(), `${nombre}: no se descarga al abrir la página`); await ver(p, '#' + v); ok(await corre(), `${nombre}: arranca al llegar`); ok(pedidos() > 0, `${nombre}: se descarga al llegar`);
      await p.locator('#' + b).click(); ok(await parado(), `${nombre}: el botón lo pausa`); ok(await hasta(p, b => /reproducir|reanudar/i.test(document.getElementById(b).getAttribute('aria-label')), 2000, b), `${nombre}: y dice que lo reanuda`); await p.locator('#' + b).click(); ok(await corre(), `${nombre}: el botón lo sigue`); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); ok(await parado(), `${nombre}: se detiene al irse`); await cierra(p, nombre);
      const q = await abre(nav, { ahorra: true }); await ver(q, '#' + v); await espera(900); ok(!q.pidio.some(u => /\.mp4/.test(u)), `${nombre}: con ahorro de datos no se descarga solo`); await q.locator('#' + b).click(); ok(await hasta(q, v => !document.getElementById(v).paused, 8000, v), `${nombre}: pero sí al pedirlo`); await cierra(q, `${nombre} con ahorro de datos`);
    }
  },
  async retumbo(nav) {
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }], ['quieta', { quieta: true }]]) {
      const p = await abre(nav, o), va = () => p.evaluate(() => +getComputedStyle(document.getElementById('oye')).getPropertyValue('--onda')), voz = p.locator('#oir-voz'), prende = () => hasta(p, () => +getComputedStyle(document.getElementById('oye')).getPropertyValue('--onda') === 1 && getComputedStyle(document.getElementById('oir-voz')).opacity === '1', 6000);
      ok(!p.pidio.some(u => /ret-(noche|oido)/.test(u)) , `${que}: la noche no se descarga hasta que te acercas`); ok(await va() === 0 && !await voz.isVisible(), `${que}: empieza en silencio`); await ver(p, '#oir'); ok(await hasta(p, () => [...document.querySelectorAll('.oye img')].every(i => i.complete && i.naturalWidth), 6000), `${que}: llegan las dos noches`); ok(p.pidio.filter(u => /ret-(noche|oido)/.test(u)).every(u => u.includes('-cel-') === (que === 'celular')), `${que}: solo baja las de su tamaño`);
      if (que === 'quieta') { await espera(1500); ok(await va() === 0, 'quieta: no suena sola'); await p.locator('#oir').click(); } else ok(await hasta(p, () => document.getElementById('oye').classList.contains('suena')), `${que}: al llegar suena una vez`);
      ok(await prende(), `${que}: el pulso enciende todo y sale el aviso`); ok((await voz.innerText()).includes('Murgo'), `${que}: dice lo que hay`);
      if (que === 'pc') { ok(await hasta(p, () => document.getElementById('oye').classList.contains('calla'), 11000) && await hasta(p, () => getComputedStyle(document.querySelector('.oido')).opacity === '0'), 'pc: después vuelve a la calma'); await p.locator('#oir').click(); ok(await prende() && await p.evaluate(() => getComputedStyle(document.querySelector('.oido')).opacity === '1'), 'pc: el botón vuelve a escuchar'); await p.locator('#oir').focus(); await p.keyboard.press('Enter'); ok(await va() < 1, 'pc: también con Enter'); }
      // El Murgo encendido queda a la vista: ni el botón ni el aviso lo tapan.
      const tapa = await p.evaluate(([x, y]) => { const c = document.getElementById('oye').getBoundingClientRect(), i = document.querySelector('.oye img'), k = Math.max(c.width / i.naturalWidth, c.height / i.naturalHeight), px = c.left + c.width / 2 + (x - .5) * i.naturalWidth * k, py = c.bottom - (1 - y) * i.naturalHeight * k; return px < c.left + 20 || px > c.right - 20 ? 'se sale' : [...document.querySelectorAll('.oir button,.oir p,.oye h2,.oye .largo,.oye .acciones a')].filter(e => e.checkVisibility()).find(e => { const r = e.getBoundingClientRect(); return px > r.left - 8 && px < r.right + 8 && py > r.top - 8 && py < r.bottom + 8; })?.className ?? ''; }, que === 'celular' ? MURGO.alto : MURGO.ancho); ok(!tapa, `${que}: nada tapa al Murgo (${tapa})`);
      await cierra(p, `retumbo ${que}`);
    }
  },
  async forjalma(nav) {
    // Los nombres, las etapas y los dibujos son los del juego de hoy.
    const { genera } = require('../juegos/forjalma/herramientas/portada.js'), D = saca('FORJA'), { d, datos: hoy } = await genera(nav); ok(JSON.stringify(D) === JSON.stringify(hoy), 'la fragua dice lo mismo que el juego (corre juegos/forjalma/herramientas/portada.js)');
    const iguales = 'import sys,io,base64;from PIL import Image;a=Image.open(sys.argv[1]).convert("RGBA");b=Image.open(io.BytesIO(base64.b64decode(sys.stdin.read()))).convert("RGBA");z=Image.new("RGBA",a.size);f=lambda i:Image.alpha_composite(z,i).tobytes();print(a.size==b.size and f(a)==f(b))';
    for (const [n, b] of Object.entries(d)) if (n !== 'cartel') { const f = path.join(SITIO, 'media', `forj-${n}-${D.v}.webp`); ok(fs.existsSync(f) && require('child_process').execFileSync('python3', ['-c', iguales, f], { input: b }).toString().trim() === 'True', `forj-${n} es igual a como lo dibuja el juego hoy (sube V y corre portada.js)`); }
    casa ??= await sirve(SITIO); await Promise.all([['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }], ['quieta', { quieta: true }]].map(async ([que, o]) => {
      const p = await abre(nav, o), pidio = id => p.pidio.filter(u => u.includes(`/forj-${id}-`)).length, foto = () => p.locator('#c-fragua').evaluate(c => c.toDataURL()), lee = () => p.evaluate(() => [document.getElementById('forj-n').innerText, document.getElementById('forj-q').innerText, ...['etapas', 'elementos', 'familias'].map(i => [...document.getElementById(i).children].findIndex(b => b.getAttribute('aria-pressed') === 'true'))].join('|')), toca = s => o.dedo ? p.locator(s).tap() : p.locator(s).click(), en = o.idioma === 'en', nombre = (e, f, t) => [D.familias[f].st[t], en ? `${D.elementos[e].en} ${D.familias[f].en}` : `${D.familias[f].es} de ${D.elementos[e].es}`, t, e, f].join('|');
      ok(!D.elementos.some(e => pidio(e.id)), `${que}: las armas no se descargan hasta que te acercas`); await ver(p, '#yunque'); ok(await hasta(p, () => document.getElementById('familias').style.getPropertyValue('--hoja')), `${que}: llega el arma`); ok(await lee() === nombre(1, 0, 0), `${que}: empieza con la espada de fuego (${await lee()})`);
      if (que === 'quieta') { await espera(3200); ok(await lee() === nombre(1, 0, 0), 'quieta: no cambia sola'); } else ok(await hasta(p, () => document.querySelector('#etapas button:nth-child(2)').getAttribute('aria-pressed') === 'true', 6000), `${que}: sola, evoluciona`);
      await toca('#elementos button:nth-child(6)'); await toca('#familias button:nth-child(10)'); await toca('#etapas button:nth-child(1)'); ok(await lee() === nombre(5, 9, 0), `${que}: se escogen elemento, familia y etapa (${await lee()})`); ok(await hasta(p, () => document.getElementById('familias').style.getPropertyValue('--hoja').includes('hielo')) && pidio('hielo') && !pidio('tierra'), `${que}: solo baja el elemento escogido (${D.elementos.map(e => e.id + ' ' + pidio(e.id))})`);
      await ver(p, '#yunque'); await espera(500); const a = await foto(); for (const t of [1, 2, 0]) { await toca('#yunque'); ok(await lee() === nombre(5, 9, t), `${que}: el yunque la lleva a la etapa ${t + 1}`); if (t === 1) { await espera(400); ok(a !== await foto(), `${que}: el dibujo cambia`); } }
      await espera(3200); ok(await lee() === nombre(5, 9, 0), `${que}: después de tocarla ya no cambia sola`); await cierra(p, `forjalma ${que}`);
    }));
  },
};
async function recorre(nav, parte) { for (const n of parte ? parte.split(',') : Object.keys(PARTES)) { const t = Date.now(); await PARTES[n](nav); console.log(`  ${n}: ${((Date.now() - t) / 1000).toFixed(0)} s`); } casa?.cierra(); }

/* ---------- mide: cuadros por segundo de cada escena, en un celular cuatro veces más lento ---------- */
async function mide(nav) {
  const p = await abre(nav, { ve: CEL, dedo: true }), c = await p.context().newCDPSession(p), vieja = !PAGINA.includes('c-salida'); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const s of vieja ? ['#c-atraco', '.piso:nth-child(3) canvas', '#c-tiro'] : ['#c-atraco', '.piso:nth-child(1) canvas', '.piso:nth-child(3) canvas', '.piso:nth-child(6) canvas', '#c-salida', '#c-tren', '#c-celdas', '#c-truco', '#c-tiro', '#c-alerta', '#c-fragua']) {
    await ver(p, s); await espera(800); const r = await p.evaluate(() => new Promise(listo => { const t = []; const f = ts => { t.push(ts); t[t.length - 1] - t[0] < 3000 ? requestAnimationFrame(f) : listo([(t.length - 1) * 1000 / (t[t.length - 1] - t[0]), Math.max(...t.slice(1).map((x, i) => x - t[i]))]); }; requestAnimationFrame(f); })); ok(r[0] >= 50, `${s}: 50 cuadros o más`); console.log(`  ${s}: ${r[0].toFixed(0)} cuadros por segundo; el más lento, ${r[1].toFixed(0)} ms`);
  }
  await cierra(p, 'medida'); casa.cierra();
}

/* ---------- rutas: lo que se publica (dist/), con sus direcciones, enlaces e imágenes para compartir ---------- */
async function rutas(nav) {
  const D = path.join(RAIZ, 'dist'), s = await sirve(D), lee = async r => { const q = await fetch(s.url + r); return [q.status, await q.text()]; }, meta = (h, n) => h.match(new RegExp(`<meta (?:property|name)="${n}" content="([^"]*)"`))?.[1], vistas = {}, mide = f => execFileSync('python3', ['-c', 'import sys;from PIL import Image;print(*Image.open(sys.argv[1]).size)', f]).toString().trim(), { execFileSync } = require('child_process');
  for (const r of ['/', '/duck-heist', '/duck-heist-movil', '/duck-heist-movil/?instalar', '/zafo/']) {
    const [st, h] = await lee(r); if (!ok(st === 200, `${r} responde (${st})`)) continue; if (r.includes('?')) continue;
    ok(/<title>[^<]{8,70}<\/title>/.test(h) && (meta(h, 'description') || '').length > 50, `${r}: tiene título y descripción`); ok(!/\bbuild\b|sticks/i.test(meta(h, 'description') || ''), `${r}: la descripción está en español`);
    const i = meta(h, 'og:image'), f = i && path.join(D, new URL(i).pathname); if (ok(f && fs.existsSync(f), `${r}: existe su imagen para compartir (${i})`)) { ok(mide(f) === '1200 630', `${r}: la imagen mide 1200 por 630`); ok(!vistas[i], `${r}: la imagen es suya y no la de ${vistas[i]}`); vistas[i] = r; }
  }
  const [, casa] = await lee('/'), M = path.join(D, 'media'), junto = casa + fs.readFileSync(path.join(D, '404.html'), 'utf8') + fs.readFileSync(path.join(RAIZ, 'scripts/build-routes.mjs'), 'utf8');
  const usa = [...new Set([...junto.matchAll(/media\/([\w./-]+\.\w{2,5})/g), ...[...junto.matchAll(/(?:img|carga)\('([\w-]+\.\w+)'/g)].map(m => [0, 'pixel/' + m[1]])].map(m => m[1]))]; for (const f of usa) ok(fs.existsSync(path.join(M, f)), `existe media/${f}`);
  // Nada guardado que ya nadie pide, salvo las imágenes que ya se compartieron.
  const hay = fs.readdirSync(path.join(RAIZ, 'sitio/media'), { recursive: true }).map(String).filter(f => fs.statSync(path.join(RAIZ, 'sitio/media', f)).isFile()), COMPARTIDAS = ['og-duck-heist-v3.jpg', 'og-velcoregames-v4.jpg', 'og-velcoregames-v5.jpg', 'og-velcoregames-v6.jpg', 'og-velcoregames-v7.jpg'], resto = [...fs.readdirSync(path.join(RAIZ, 'juegos/duck-heist/src'), { recursive: true }).map(f => path.join(RAIZ, 'juegos/duck-heist/src', String(f))), ...['juegos/duck-heist/index.html', 'juegos/duck-heist/movil/app.json', 'juegos/duck-heist/movil/herramientas/iconos.mjs'].map(f => path.join(RAIZ, f))].filter(f => /\.(tsx?|css|html|json|mjs)$/.test(f) && fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('');
  const sobran = hay.filter(f => !junto.includes(path.basename(f)) && !resto.includes(path.basename(f)) && !/^(pixel\/(piso-\d|paisaje-\d|truco-\w+|arte)-v|mdu-carta-|forj-(forja|fuego|agua|natura|rayo|hielo|tierra|viento|luz|sombra|yunque)-v)/.test(f) && !COMPARTIDAS.includes(f)); ok(!sobran.length, `no quedan archivos que nadie usa (${sobran.join(', ')})`);
  const ids = new Set([...casa.matchAll(/<\w[^>]*\sid="([^"]+)"/g)].map(m => m[1])); for (const a of ['duck-heist', 'controles', 'armas', 'banda', 'zafo', 'me-debes-una', 'retumbo', 'forjalma', ...[...casa.matchAll(/href="#([^"]+)"/g)].map(m => m[1])]) ok(ids.has(a), `existe el ancla #${a}`); ok(ids.size === [...casa.matchAll(/<\w[^>]*\sid="([^"]+)"/g)].length, 'ningún id repetido');
  for (const u of new Set([...casa.matchAll(/href="https:\/\/velcoregames\.com(\/[^"]*)"/g)].map(m => m[1]))) ok((await lee(u))[0] === 200, `el enlace ${u} responde`);
  const ld = JSON.parse(casa.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'], juego = ld.find(x => x.name?.startsWith('Duck Heist')); ok(fs.existsSync(path.join(D, new URL(juego.image).pathname)) && !/\bbuild\b/.test(juego.description), 'los datos para buscadores describen el juego de hoy');
  // Lo que no se rediseña queda igual que lo publicado.
  const antes = execFileSync('git', ['show', 'origin/main:sitio/index.html'], { cwd: RAIZ, maxBuffer: 1e8 }).toString(), parte = (h, id) => h.match(new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`))?.[0]; for (const id of ['zafo', 'estudio', 'contacto']) ok(parte(antes, id) && parte(antes, id) === parte(casa, id), `la sección ${id} quedó igual`);
  for (const [que, o, va] of [['pc', { viewport: PC }, '/duck-heist'], ['celular', { viewport: CEL, hasTouch: true, isMobile: true }, '/duck-heist-movil']]) { const c = await nav.newContext(o), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.goto(s.url); await espera(500); const l = await p.$$eval('[data-game]', a => a.map(x => new URL(x.href).pathname)); ok(l.length > 3 && l.every(x => x === va), `${que}: los ${l.length} botones de jugar llevan a ${va} (${[...new Set(l)]})`); await p.goto(s.url + '/404.html'); await espera(700); ok(await p.locator('#c').evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, k = new Set(); for (let i = 0; i < d.length; i += 4 * 499) k.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return k.size > 8; }), `${que}: la página de dirección equivocada dibuja su piso`); ok(!err.length, `${que}: sin errores (${err})`); await c.close(); }
  // ECA ya no existe en ningún lado, y las direcciones cortas llevan a donde deben.
  ok(!/\bECA\b|\/eca\b/.test(casa + fs.readFileSync(path.join(D, 'sitemap.xml'), 'utf8') + fs.readFileSync(path.join(D, 'routes.json'), 'utf8')) && !fs.existsSync(path.join(D, 'eca')), 'no queda nada de ECA');
  const reglas = [...fs.readFileSync(path.join(D, '.htaccess'), 'utf8').matchAll(/^RedirectMatch 30[12] (\S+) (\S+)$/gm)].map(m => [new RegExp(m[1]), m[2]]), va = r => { const [x, a] = reglas.find(([x]) => x.test(r)) ?? []; return x && r.replace(x, a); };
  for (const [r, a] of [['/retumbo', 'https://retumbo.velcoregames.com/'], ['/retumbo/', 'https://retumbo.velcoregames.com/'], ['/eca', 'https://velcoregames.com/'], ['/eca/', 'https://velcoregames.com/'], ['/', undefined], ['/duck-heist', undefined], ['/zafo/', undefined], ['/me-debes-una/', undefined], ['/me-debes-una/sw.js', undefined], ['/me-debes-una/descargas/me-debes-una-1.2.apk', 'https://velcoregames.com/zafo/?instalar'], ['/me-debes-una/enlace-v1.jpg', 'https://velcoregames.com/zafo/enlace-v2.jpg'], ['/me-debes-una/icono-v2-192.png', 'https://velcoregames.com/zafo/icono-v2-192.png'], ['/me-debes-una/aviso-v1.png', 'https://velcoregames.com/zafo/aviso-v1.png'], ['/me-debes-una/descargas/zafo-1.3.apk', 'https://velcoregames.com/zafo/descargas/zafo-1.3.apk'], ['/media/retumbo-partida-v1.mp4', undefined]]) ok(va(r) === a, `${r} ${a ? 'lleva a ' + a : 'se queda donde está'} (${va(r)})`);
  // Zafo se llamaba Me Debes Una: su dirección de antes abre la misma página, y para los buscadores y las redes ya es la nueva.
  const [ze, zafo] = await lee('/zafo/'), [ae, antes2] = await lee('/me-debes-una/'), man = async r => { const m = JSON.parse((await lee(r + 'manifest.webmanifest'))[1]); return [m.name, m.id, m.start_url, m.scope].join(' '); };
  ok(ze === 200 && ae === 200 && antes2.replace('href="/me-debes-una/manifest', 'href="/zafo/manifest') === zafo && antes2.includes('rel="canonical" href="https://velcoregames.com/zafo/"'), 'la dirección de antes de Zafo es la misma página');
  ok(await man('/zafo/') === 'Zafo /zafo/ /zafo/ /zafo/' && await man('/me-debes-una/') === 'Zafo /me-debes-una/ /me-debes-una/ /me-debes-una/', 'cada dirección de Zafo tiene su manifiesto'); for (const f of ['sw.js', 'version.json']) ok((await lee('/zafo/' + f))[1] === (await lee('/me-debes-una/' + f))[1], `las dos direcciones de Zafo tienen el mismo ${f}`);
  ok(!/Me Debes Una/i.test(casa.replace(/<!--[\s\S]*?-->/g, '') + zafo) && ld.some(x => x.name === 'Zafo' && x.url === 'https://velcoregames.com/zafo/' && fs.existsSync(path.join(D, new URL(x.image).pathname))), 'el nombre de antes ya no sale en la portada ni en la página del juego');
  const ret = ld.find(x => x.name === 'RETUMBO'), enlaces = [...casa.matchAll(/href="(https:\/\/retumbo\.velcoregames\.com\/[^"]*)"/g)].map(m => m[1]); ok(ret?.url === 'https://retumbo.velcoregames.com/' && enlaces.length >= 4 && enlaces.every(e => /\.com\/(\?instalar)?$/.test(e)) && enlaces.filter(e => e.endsWith('?instalar')).length === 1, `los enlaces de RETUMBO van a su dirección (${[...new Set(enlaces)]})`);
  const forj = ld.find(x => x.name?.startsWith('Forjalma')), alForj = [...casa.matchAll(/href="https:\/\/velcoregames\.com\/forjalma\/"/g)].length; ok(forj?.url === 'https://velcoregames.com/forjalma/' && fs.existsSync(path.join(D, new URL(forj.image).pathname)) && alForj === 3, `Forjalma está en los datos para buscadores y tiene sus tres enlaces (${alForj})`);
  s.cierra();
}

(async () => {
  const nav = await chromium.launch(), t0 = Date.now();
  try { await ({ datos, recorre, mide, rutas }[QUE])(nav, PARTE); } catch (e) { ok(false, `se detuvo: ${e.stack.slice(0, 900)}`); }
  await nav.close(); console.log(`${QUE}${PARTE ? ' ' + PARTE : ''}: ${bien} bien, ${fallas.length} mal (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exitCode = fallas.length ? 1 : 0;
})();
