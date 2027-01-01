// La vara de velcoregames.com (sitio/): que cada página diga y enseñe el juego de verdad, y que sirva para todos.
//   NODE_PATH=$(npm root -g) node tools/sitio_prueba.cjs datos            compara los datos y dibujos con juegos/duck-heist/src/ (necesita: npm run dev -- --port 5199)
//   NODE_PATH=$(npm root -g) node tools/sitio_prueba.cjs recorre [parte]  la abre y la usa: aparatos, cuenta, cuentajuegos, inicio, catalogo, muchos, fotos, zafo, chiripa, migajas, actualizaciones, atraco, atracocel, atracoflechas, banda, tren, armas, alerta, edificio, textos, tam1920, tam1440, tam1024, tam1180, tam820, tam844, tam390, tam360, contraste, teclado, quieta, sinred, video, retumbo, isla, forjalma, zaah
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

/** Las páginas armadas en una carpeta aparte, con el código sin apretar para poder mirarlo por dentro. Con SITIO se prueba una carpeta ya hecha. */
const arma = async (cuantos = 0) => { const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'sitio-')), { armaSitio } = await import(path.join(RAIZ, 'scripts/sitio.mjs')); await armaSitio(d, { simular: cuantos, entero: true }); basura.push(d); return d; };
const basura = [], lee = r => fs.readFileSync(path.join(SITIO, r, 'index.html'), 'utf8'), DUCK = '/juegos/duck-heist/', RET = '/juegos/retumbo/', FORJ = '/juegos/forjalma/', ZAFO = '/juegos/zafo/', CHI = '/juegos/chiripa/', MIG = '/juegos/migajas/', TODAS = ['/', '/juegos/', DUCK, ZAFO, RET, FORJ, CHI, MIG, '/privacidad/'];
let SITIO = process.env.SITIO && path.resolve(process.env.SITIO), PAGINA, SIN_ETIQUETAS;
const CODIGO = fs.readdirSync(path.join(RAIZ, 'sitio/codigo')).map(f => fs.readFileSync(path.join(RAIZ, 'sitio/codigo', f), 'utf8')).join('\n');
/** Saca una constante del código de la página: `const NOMBRE = …;` entre sus dos marcas. */
const saca = n => { const m = CODIGO.match(new RegExp(`/\\* ${n}:inicio \\*/([\\s\\S]*?)/\\* ${n}:fin \\*/`)); return m ? vm.runInNewContext(`${m[1]};${n}`) : null; };

/** Cada texto del juego que la página enseña, y por eso lleva traducción. */
const textosDelJuego = a => [...a.armas.flatMap(w => [w.nombre, w.dice, w.hace, ...w.taller.flat()]), ...a.niveles.flatMap(n => [n.nombre, n.cambia]), ...a.looks.map(l => l.nombre), ...(a.tren?.tramos ?? []), ...a.banda.flatMap(c => [c.frase, c.arma, c.suyo.nombre, c.suyo.texto, ...c.pies.map(p => p[1])])];

async function datos(nav) {
  const { genera, VERSION } = require('./sitio_sprites.cjs'), { dibujos, arte, cuentas } = await genera(nav, JUEGO), suyo = saca('ARTE'), EN = saca('EN') || {};
  if (ok(suyo, 'la página trae sus datos entre las marcas ARTE:inicio y ARTE:fin')) for (const k of Object.keys(arte)) ok(JSON.stringify(suyo[k]) === JSON.stringify(arte[k]), `"${k}" dice lo mismo en la página y en el juego (corre tools/sitio_sprites.cjs)`);
  const p = await nav.newPage(), pixeles = (b, t) => p.evaluate(async ([d, t]) => { const i = new Image(); i.src = `data:image/${t};base64,${d}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const q = x.getImageData(0, 0, c.width, c.height).data; let h = 7; for (let k = 0; k < q.length; k += 4) h = Math.imul(h ^ (q[k + 3] ? q[k] << 16 | q[k + 1] << 8 | q[k + 2] : 0) ^ q[k + 3], 16777619) ^ h >>> 13; return `${c.width}x${c.height}:${h >>> 0}`; }, [b.toString('base64'), t]);
  for (const [n, b] of Object.entries(dibujos)) { const f = path.join(RAIZ, 'sitio/media', n), t = n.split('.').pop(); if (ok(fs.existsSync(f), `existe ${n}`)) ok(await pixeles(b, t) === await pixeles(fs.readFileSync(f), t), `${n} es igual a como lo dibuja el juego hoy (sube VERSION y corre tools/sitio_sprites.cjs)`); }
  await p.close();
  for (const f of ['404.html', ...['codigo', 'estilo', 'paginas'].flatMap(d => fs.readdirSync(path.join(RAIZ, 'sitio', d)).map(a => `${d}/${a}`))]) for (const [, n] of fs.readFileSync(path.join(RAIZ, 'sitio', f), 'utf8').matchAll(/(?:pixel\/|carga\('|img\(['`])([\w${}-]+\.(?:webp|png|json))/g)) ok(n.includes(`-v${VERSION}.`), `${f} usa los dibujos de esta versión: ${n}`);
  for (const t of textosDelJuego(arte)) ok(EN[t], `tiene traducción: "${t}"`);
  for (const t of Object.keys(EN)) ok(textosDelJuego(arte).includes(t), `la traducción de "${t}" todavía se usa`);
  // Los números escritos con letra en la página.
  const dice = (cuanto, es, en, que) => ok(cuanto && SIN_ETIQUETAS.includes(es) && SIN_ETIQUETAS.includes(en), `${que}: el juego dice ${cuanto} y la página "${es}" / "${en}"`);
  dice(cuentas.niveles === 10 && cuentas.tope === 1e6, 'diez niveles', 'ten levels', 'Se busca'); dice(cuentas.tope === 1e6, 'un millón de panes', 'a million loaves', 'la recompensa');
  dice(cuentas.armas === 24, 'Veinticuatro armas', 'Twenty-four', 'armas'); dice(arte.armas.filter(a => a.cerca).length === 7, 'diecisiete disparan y siete son para pelear de cerca', 'seventeen shoot and seven are for fighting up close', 'armas de cerca'); dice(cuentas.salas === 48, 'cuarenta y ocho salas', 'forty-eight', 'salas'); dice(cuentas.combinaciones === 21, '21 combinaciones', '21 combos', 'combinaciones');
  dice(JSON.stringify(arte.banda.map(c => c.piso)) === '[2,3,4,5]', 'cuatro de los tuyos, uno en cada piso del 2 al 5', 'four of your friends locked up, one on each floor from 2 to 5', 'la banda'); dice(cuentas.ropa === 13, 'Trece maneras', 'Thirteen ways', 'disfraces'); dice(cuentas.pisos === 6, 'Seis pisos', 'Six floors', 'pisos'); dice(cuentas.reloj === 90 && cuentas.salasFuga === 5 && cuentas.trozos === 5, '90 segundos para cruzar cinco pisos', '90 seconds to cross five floors', 'la fuga'); dice(cuentas.masMigajas === 10, '10 % más migajas', '10% more crumbs', 'lo que paga una sirena');
  const pisos = [...SIN_ETIQUETAS.matchAll(/class="hoja letrero"><b>(\d)<\/b><span><span lang="es">([^<]+)<\/span>/g)].map(m => m[2]); ok(JSON.stringify(pisos) === JSON.stringify(arte.pisos), `los pisos se llaman como en el juego: ${pisos.join(', ')}`);
  // El tren: sus tramos, sus jefes, cuántas salas tiene y cuánto dura la salida.
  const tramos = [...SIN_ETIQUETAS.matchAll(/data-tramo="(\d)"[\s\S]*?<b>(\d)<\/b><span lang="es">([^<]+)<\/span>[\s\S]*?<strong><span lang="es">([^<]+)<\/span>/g)].map(m => [+m[1] + 1 === +m[2], m[3], m[4]]);
  ok(JSON.stringify(tramos).toLowerCase() === JSON.stringify(arte.tren.tramos.map((n, i) => [true, n, arte.tren.jefes[i]])).toLowerCase(), `los tramos y los jefes se llaman como en el juego: ${tramos.join(' · ')}`);
  dice(cuentas.tren.salida === 90 && cuentas.tren.techos === 4, 'tienes 90 segundos', 'you have 90 seconds', 'la salida del tren'); dice(cuentas.tren.salas * 2 < cuentas.salasBanco, 'menos de la mitad de salas', 'less than half as many rooms', `el tren (${cuentas.tren.salas} de ${cuentas.salasBanco})`); dice(cuentas.tren.juntos === 4, 'con hasta tres amigos', 'with up to three friends', 'jugar con amigos');
  // Los guardias que nombra el letrero de cada piso viven ahí.
  const VIVEN = [['policías', 'policia_pato', 'palomas', 'security_pigeon'], ['escudos', 'policia_antidisturbios', 'drones', 'dron_policial', 'cámaras', 'camara_movil'], ['avestruces', 'guard_goose', 'lobos', 'ganso_k9', 'erizos', 'rolling_bagel'], ['cuernitos', 'evil_croissant', 'donas', 'policia_granadero', 'tostadoras', 'toaster_turret'], ['cajas fuertes', 'caja_fuerte', 'gemelos', 'gemelo_laser'], ['guardia real', 'guardia_real', 'cisne', 'cisne_gala']];
  const letreros = [...SIN_ETIQUETAS.matchAll(/class="hoja letrero">[\s\S]*?<small><span lang="es">([^<]+)<\/span>/g)].map(m => m[1]);
  VIVEN.forEach((l, i) => { for (let k = 0; k < l.length; k += 2) ok(letreros[i]?.includes(l[k]) && arte.dePiso[i].includes(l[k + 1]), `el letrero del piso ${i + 1} dice "${l[k]}" y ahí vive ${l[k + 1]}`); });
  letreros.slice(0, 5).forEach((l, i) => { const e = arte.estilos.find(q => q.id === arte.guardias.casa[arte.dePiso[i][0]]); ok(l.startsWith(e.nombre + ':'), `el letrero del piso ${i + 1} dice de qué clase son sus guardias: ${e.nombre}`); });
  for (const vieja of [/9 mm/, /7\.62/, /5\.56/, /\.50/, /contratos/i, /sinergias/i, /synerg/i]) ok(!vieja.test(lee(DUCK)), `ya no dice ${vieja}`);
}

/* ---------- recorre: la página abierta en un navegador, tocándola como cualquiera ---------- */
const CEL = { width: 390, height: 844 }, PC = { width: 1440, height: 900 }, espera = ms => new Promise(r => setTimeout(r, ms));
let casa;
/** Abre una página (si no se dice cuál, la de Duck Heist). Para poder mirar por dentro, saca a `window` el estado de las escenas al servir la página; el archivo publicado no se toca. */
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36', IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
async function abre(nav, { pagina = DUCK, ve = PC, dedo, idioma = 'es', modo = 'dark', quieta, antes, sin, ahorra } = {}) {
  casa ??= await sirve(SITIO);
  const cx = await nav.newContext({ viewport: ve, colorScheme: modo, reducedMotion: quieta ? 'reduce' : 'no-preference', locale: idioma === 'en' ? 'en-US' : 'es-MX', ...(dedo ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: dedo === 'iphone' ? IPHONE : ANDROID } : {}) }), p = await cx.newPage();
  p.errores = []; p.pidio = []; p.on('pageerror', e => p.errores.push(e.message)); p.on('request', r => p.pidio.push(r.url()));
  await p.route(u => u.href.startsWith(casa.url) && u.pathname.endsWith('.js'), async r => { const b = await (await r.fetch()).text(); await r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: b.replace(/const (G|T|A|F|B|V) = \{/g, 'const $1 = window.$1 = {').replace('const ARMAS = ', 'const ARMAS = window.ARMAS = ') }); });
  if (sin) await p.route(sin, r => r.abort());
  await p.addInitScript(([i, a, m]) => { try { localStorage.setItem('velcore-lang', i); localStorage.setItem('velcore-mode', m); if (a) localStorage.setItem('vg-arma', a); } catch { } }, [idioma, antes?.arma, modo]);
  if (ahorra) await p.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  if (antes?.script) await p.addInitScript(antes.script);
  await p.goto(casa.url + pagina, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await espera(400); return p;
}
const cierra = async (p, que) => { ok(!p.errores.length, `${que}: sin errores (${p.errores.slice(0, 2).join(' | ')})`); await p.context().close(); };
const hasta = async (p, f, ms = 4000, a) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const ver = (p, s) => p.locator(s).first().evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })).then(() => espera(250));
/** Le pone migajas de oro en los pies al pollito hasta juntar n, y no deja que lo golpeen mientras tanto. */
const junta = (p, n) => p.evaluate(n => { G.p.inv = 1e6; G.quieto = 0; for (let i = G.n; i < n; i += 5) G.mig.push({ x: G.p.x, y: G.p.y, k: 'oro', t: 0, nace: 1 }); }, n).then(() => hasta(p, n => G.n >= n, 4000, n));

async function miniAtraco(nav, que, o) {
  const p = await abre(nav, o); await ver(p, '#c-atraco'); const sir = () => p.locator('.sir i.si').count(), letrero = () => p.locator('#logrado.ver-l').count();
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
  ok(await letrero() === 1, `${que}: al tomarlo sale el letrero`); const t = await p.locator('#logrado').innerText(); ok(/Jugar el atraco completo/.test(t) && /Otra vez/.test(t), `${que}: el letrero lleva a jugar o a repetir`); await espera(700);
  const l = await p.locator('#logrado').boundingBox(); ok(l && l.x >= 0 && l.x + l.width <= o.ve?.width + .5 || !o.ve, `${que}: el letrero cabe`); ok(l && l.y + l.height <= c.y + c.height, `${que}: el letrero queda dentro del atraco`);
  await (o.dedo ? p.locator('#otra').tap() : p.locator('#otra').click()); ok(await p.evaluate(() => G.n === 0 && !G.pan && !G.fin) && await sir() === 0 && !await letrero(), `${que}: "Otra vez" empieza de cero y quita el letrero`);
  // Girar o cambiar el tamaño a media escena.
  await junta(p, 20); await p.setViewportSize(o.dedo ? { width: 844, height: 390 } : { width: 700, height: 900 }); await espera(500);
  const m = await p.evaluate(() => { const c = document.getElementById('c-atraco'); return { ancho: c.width === Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)), dentro: [G.p, ...G.mig].every(q => q.x >= 0 && q.x <= c.clientWidth && q.y <= c.clientHeight), n: G.n }; }); ok(m.ancho && m.dentro && m.n >= 20, `${que}: al cambiar de tamaño se vuelve a medir y todo queda adentro (${JSON.stringify(m)})`);
  await cierra(p, `atraco ${que}`);
}

/** En cada tamaño y en los dos idiomas: nada se sale, nada se corta y todo se puede tocar. */
async function mideTamanos(nav, cuales, paginas = TODAS) {
  casa ??= await sirve(SITIO);
  const faltan = cuales.flatMap(([w, h, dedo]) => paginas.flatMap(pagina => ['es', 'en'].map(idioma => [w, h, !!dedo, pagina, idioma])));
  await Promise.all([1, 2].map(async () => { for (let c; (c = faltan.shift());) await unTamano(nav, ...c); }));
}
async function unTamano(nav, w, h, dedo, pagina, idioma) {
  const p = await abre(nav, { pagina, ve: { width: w, height: h }, dedo, idioma }), que = `${pagina} ${w}×${h} ${idioma}`;
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } scrollTo({ top: 0, behavior: 'instant' }); }); await espera(300);
  const m = await p.evaluate(() => {
    // Lo que se desliza de lado a propósito (repisas, galería, filtros en el celular) no cuenta como salirse.
    const v = e => e.checkVisibility() && e.getClientRects().length, desliza = e => { for (let q = e; q && q !== document.body; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX) && q.scrollWidth > q.clientWidth) return true; }, n = e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.className?.baseVal ?? e.className).split(' ')[0]} "${(e.textContent || '').trim().slice(0, 24)}"`;
    const z = [...document.querySelectorAll('header *,main *,footer *')].filter(e => v(e) && !e.closest('svg,.sr,.arte,dialog:not([open]),.logrado:not(.ver-l)')), toca = e => e.matches('button,a,input,select,label.cual');
    return { ancho: document.documentElement.scrollWidth - innerWidth,
      salen: z.filter(e => !e.closest('canvas,.corre canvas,.estante i,.ropero li i,.oye picture,.naipe,.mesa') && !['I', 'IMG', 'VIDEO', 'CANVAS'].includes(e.tagName) && !desliza(e) && (e.getBoundingClientRect().right > innerWidth + 2 || e.getBoundingClientRect().left < -2)).map(n).slice(0, 4),
      cortados: z.filter(e => e.textContent.trim() && /^(BUTTON|A|P|H1|H2|H3|H4|B|SMALL|SPAN|DD|DT|LI|KBD)$/.test(e.tagName) && !e.closest('.estante,.focos') && !e.matches('.ropero li,.ir') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(n).slice(0, 4),
      fuera: z.filter(e => e.closest('.hoja,.ficha')).filter(e => { const h = e.closest('.ficha,.hoja'); if (h === e || e.matches('.sello')) return false; const a = e.getBoundingClientRect(), b = h.getBoundingClientRect(), s = getComputedStyle(h); return a.width && (a.right > b.right - parseFloat(s.paddingRight) + 1 || a.left < b.left + parseFloat(s.paddingLeft) - 1) && s.rotate === 'none' && s.transform === 'none'; }).map(n).slice(0, 4),
      chicos: z.filter(e => toca(e) && !e.matches('.cual input') && !(e.matches('a') && getComputedStyle(e).display === 'inline')).filter(e => { const r = e.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).map(e => `${n(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`).slice(0, 5),
      encima: z.filter(e => toca(e) && !desliza(e) && !e.closest('.cartel')).filter((e, i, l) => l.some((o, k) => { if (k <= i || o.contains(e) || e.contains(o) || e.closest('header') || o.closest('header')) return false; const a = e.getBoundingClientRect(), b = o.getBoundingClientRect(); return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2; })).map(n).slice(0, 4),
      rotas: [...document.images].filter(i => i.checkVisibility() && i.complete && !i.naturalWidth).map(i => i.src), juego: !!document.querySelector('.datos') }; });
  ok(m.ancho <= 0, `${que}: nada se sale de lado (${m.ancho} px)`); ok(!m.salen.length, `${que}: todo cabe (${m.salen.join(' | ')})`); ok(!m.fuera.length, `${que}: nada se sale de su papel (${m.fuera.join(' | ')})`); ok(!m.cortados.length, `${que}: ningún texto cortado (${m.cortados.join(' | ')})`); if (dedo) ok(!m.chicos.length, `${que}: botones de 44 px o más (${m.chicos.join(' | ')})`); ok(!m.encima.length, `${que}: ningún botón encima de otro (${m.encima.join(' | ')})`); ok(!m.rotas.length, `${que}: todas las imágenes cargan (${m.rotas.join(' ')})`);
  ok(await p.evaluate(() => new Set([...document.querySelectorAll('.nav a')].map(a => a.offsetTop + ' ' + a.offsetHeight)).size <= 1), `${que}: el menú cabe en un renglón`);
  if (m.juego) { const alguno = s => p.locator(s).evaluateAll(l => l.some(e => e.checkVisibility() && e.getClientRects().length > 0)); ok(await alguno('main a[href*="?instalar"],main a[href*="descargas"]') === !!dedo, `${que}: ${dedo ? 'ofrece' : 'no ofrece'} instalar`); await p.evaluate(() => document.querySelectorAll('.llevar').forEach(d => { d.open = true; })); ok(await alguno('.qr') === !dedo, `${que}: ${dedo ? 'no enseña' : 'enseña'} el código para abrirlo en el celular`); await p.evaluate(() => document.querySelectorAll('.llevar').forEach(d => { d.open = false; })); }
  await cierra(p, que);
}

/** Dónde quedó el jaguar en las fotos de la noche de RETUMBO, de 0 a 1. */
const JAGUAR = { ancho: [.565, .7], alto: [.51, .68] };

const PARTES = {
  /** En cada aparato, solo lo suyo: jugar en la PC, la app en Android y el inicio en iPhone. */
  aparatos: async nav => {
    for (const [que, dedo, dice, va] of [['PC', undefined, 'computadora', ['Jugar en esta computadora']], ['Android', true, 'Android', ['Descargar la app', 'Jugar sin descargar']], ['iPhone', 'iphone', 'iPhone', ['Jugar ahora', 'Agregar a mi inicio']]]) for (const pagina of [DUCK, FORJ, RET, ZAFO]) {
      const p = await abre(nav, { pagina, ve: dedo ? CEL : PC, dedo }), q = `${pagina} en ${que}`, ve = s => p.locator(s).evaluateAll(l => l.filter(e => e.checkVisibility()).map(e => e.innerText.trim().split('\n')[0]));
      if (pagina === ZAFO && !dedo) { ok(!(await ve('.aqui .btn')).length && (await ve('.aqui .qr p')).length === 1, `${q}: solo el código`); await cierra(p, q); continue; }
      const donde = await ve('.aqui-donde'); ok(donde.length === 1 && donde[0].includes(dice), `${q}: dice en qué estás (${donde})`);
      const b = await ve('.aqui .btn'); ok(JSON.stringify(b) === JSON.stringify(va), `${q}: los botones son ${va} (${b})`);
      ok((await ve('.con-teclas')).length === (dedo || pagina === ZAFO ? 0 : 1) && (await ve('.en-cel')).length === (dedo && pagina !== ZAFO ? 1 : 0), `${q}: los controles son los suyos`);
      const a = await p.locator('.aqui .baja-app').getAttribute('href'); if (pagina !== RET) { const f = path.join(RAIZ, 'juegos', a.replace(/^\/duck-heist-movil\//, 'duck-heist/movil/publico/').replace(/^\/(zafo|forjalma)\//, '$1/publico/')); ok(fs.existsSync(f), `${q}: la app existe (${a})`); } else ok(a.endsWith('/?instalar'), `${q}: la app de RETUMBO se baja desde el juego`);
      await cierra(p, q);
    }
    for (const dedo of [undefined, true, 'iphone']) { const p = await abre(nav, { pagina: '/juegos/', ve: dedo ? CEL : PC, dedo }); const n = await p.locator('.cartel .bajar').evaluateAll(l => l.filter(e => e.checkVisibility()).length); ok(n === (dedo === true ? 6 : 0), `catálogo en ${dedo || 'PC'}: ${n} botones de app`); await cierra(p, 'catálogo'); }
  },
  // La cuenta: el botón, la invitación, entrar con Google, el nombre, volver al juego y salir. Google y la nube son de mentira.
  async cuenta(nav) { await PARTES.cuentaDe(nav, 0); },
  async cuentajuegos(nav) { await PARTES.cuentaDe(nav, 1); },
  async cuentaDe(nav, juegos) {
    const { nubeFalsa } = require('../juegos/duck-heist/tools/nube_falsa.cjs'), ses = p => p.evaluate(() => JSON.parse(localStorage.getItem('vg_account_session_v2') || 'null')), estado = (p, e) => hasta(p, e => document.querySelector('.entrar')?.dataset.estado === e && [...document.querySelectorAll('.entrar [data-para]')].every(x => (getComputedStyle(x).display !== 'none') === x.dataset.para.split(' ').includes(e)), 6000, e);
    casa ??= await sirve(SITIO);
    const con = async (o = {}) => { const { google = true, ve = PC, dedo, idioma = 'es', modo = 'dark', ua, rato } = o, c = await nav.newContext({ viewport: ve, locale: idioma === 'en' ? 'en-US' : 'es-MX', ...(ua && { userAgent: ua }), ...(dedo && { hasTouch: true, isMobile: true }) }), nube = await nubeFalsa(c, { usuarios: [{ correo: 'pato@ejemplo.com', clave: 'x', usuario: 'Bolillo_7' }] }); nube.google = google;
      await c.route('**/velcore-cloud.json', r => r.fulfill({ json: { supabaseUrl: 'https://prueba.supabase.co', anonKey: 'llave' } })); await c.route(u => u.pathname.startsWith('/forjalma'), r => r.fulfill({ contentType: 'text/html', body: '<h1>el juego</h1>' }));
      await c.addInitScript(([i, m, r]) => { try { localStorage.setItem('velcore-lang', i); localStorage.setItem('velcore-mode', m); if (r && !sessionStorage.getItem('vg_rato')) sessionStorage.setItem('vg_rato', r); } catch { } }, [idioma, modo, rato]);
      const p = await c.newPage(); p.errores = []; p.on('pageerror', e => /ViewTransition opt-in|Transition was/.test(e.message) || p.errores.push(e.message)); /* Chrome lo dice al ir a una página sin transición */ p.ve = async r => { await p.goto(casa.url + r); await espera(500); return p; }; p.nube = nube; return p; };
    const desborda = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), foto = (p, n) => process.env.FOTOS && p.screenshot({ path: path.join(process.env.FOTOS, `cuenta-${n}.png`) });
    if (!juegos) { const p = await con({ google: false, rato: 39 }); await p.ve('/'); ok(!await p.locator('.barra [data-cuenta]').isVisible(), 'con Google apagado no sale el botón'); await espera(5500); ok(!await p.locator('dialog.invita').count(), 'ni la invitación'); await p.ve('/entrar/'); ok(await estado(p, 'apagado'), '/entrar/ dice que todavía no abre'); await foto(p, 'apagado'); await cierra(p, 'apagado'); }
    if (!juegos) await Promise.all([['pc', {}], ['celular', { ve: CEL, dedo: true }], ['claro', { ve: CEL, dedo: true, modo: 'light' }], ['inglés', { idioma: 'en' }]].map(async ([que, o]) => {
      const p = await con({ ...o, rato: 38 }), toca = l => (o.dedo ? l.tap() : l.click()); await p.ve(ZAFO + '?x=1');
      if (o.dedo) { await p.locator('#menu-btn').tap(); ok(await p.locator('#menu [data-cuenta]').isVisible(), `${que}: el menú tiene Entrar`); await espera(5000); ok(!await p.locator('dialog.invita').count(), `${que}: la invitación espera a que se cierre el menú`); await p.locator('#menu-btn').tap(); } else ok(await p.locator('.barra [data-cuenta]').isVisible(), `${que}: la barra tiene Entrar`);
      ok(await p.waitForSelector('dialog.invita[open]', { timeout: 9000 }).then(() => true, () => false), `${que}: después de un rato sale la invitación`); await espera(300); await foto(p, `invita-${que}`); ok(await desborda(p) <= 0, `${que}: la invitación no desborda`); ok((await p.locator('.invita button').innerText()).trim() === (o.idioma ? 'Not now' : 'Ahora no'), `${que}: trae Ahora no`);
      await toca(p.locator('.invita button')); ok(await hasta(p, () => !document.querySelector('dialog.invita')), `${que}: Ahora no la quita`); await p.reload(); await espera(6500); ok(!await p.locator('dialog.invita').count(), `${que}: y no vuelve a salir`);
      await p.evaluate(() => localStorage.setItem('vg_ahora_no_sitio', Date.now() - 4 * 864e5)); await p.reload(); await p.waitForSelector('dialog.invita[open]', { timeout: 9000 }); ok(true, `${que}: a los días sí`);
      await toca(p.locator('.invita .google')); await p.waitForURL(/authorize/); await p.getByRole('link', { name: 'nueva@gmail.com' }).click(); ok(await estado(p, 'nombre'), `${que}: la primera vez pide nombre de usuario`); ok(await p.locator('#e-usuario').inputValue() === 'Jose', `${que}: propone el suyo (${await p.locator('#e-usuario').inputValue()})`); await foto(p, `nombre-${que}`);
      await p.fill('#e-usuario', 'José Á'); await p.keyboard.press('Enter'); ok(/3 a 20|3 to 20/.test(await p.locator('#e-dice').innerText()), `${que}: explica un nombre que no se puede`); await p.fill('#e-usuario', 'PatoLadron'); await toca(p.locator('#e-forma .btn')); await p.waitForSelector('.libres button'); await foto(p, `ocupado-${que}`); ok(await desborda(p) <= 0, `${que}: el nombre no desborda`); await toca(p.locator('.libres button').first()); await toca(p.locator('#e-forma .btn'));
      await p.waitForURL(u => u.pathname === ZAFO); ok(p.url() === casa.url + ZAFO + '?x=1', `${que}: vuelve a donde estaba`); const s = await ses(p); ok(s?.username === 'PatoLadron2' && s.email === 'nueva@gmail.com' && s.expiresAt > Date.now() && s.accessToken, `${que}: la sesión queda como la leen los juegos`);
      await espera(600); ok((await p.locator('.barra [data-cuenta] .di').textContent()) === 'PatoLadron2', `${que}: la barra dice quién eres`); await foto(p, `dentro-${que}`);
      await p.ve('/entrar/'); ok(await estado(p, 'dentro'), `${que}: /entrar/ enseña tu cuenta`); await foto(p, `cuenta-${que}`); await toca(p.locator('#e-salir')); ok(await estado(p, 'pide') && !await ses(p) && p.nube.pedidos.includes('logout'), `${que}: cerrar sesión la quita`); await cierra(p, `cuenta ${que}`);
    }));
    if (!juegos) return;
    { // Desde un juego: entra de un toque, cancelar regresa, y quien ya tiene nombre no lo vuelve a escoger.
      const p = await con(); await p.goto(casa.url + '/entrar/?ir=1&volver=%2Fforjalma%2F'); await p.waitForURL(/authorize/); await p.getByRole('link', { name: 'Cancelar' }).click(); ok(await estado(p, 'pide') && /Todo sigue como estaba/.test(await p.locator('#e-dice').innerText()), 'cancelar en Google: lo dice'); await foto(p, 'cancelado'); await p.click('#e-no'); await p.waitForURL('**/forjalma/'); ok(!await ses(p), 'Ahora no regresa al juego, sin cuenta');
      await p.goto(casa.url + '/entrar/?ir=1&volver=%2Fforjalma%2F'); await p.waitForURL(/authorize/); await p.getByRole('link', { name: 'pato@ejemplo.com' }).click(); await p.waitForURL('**/forjalma/'); ok((await ses(p))?.username === 'Bolillo_7', 'con nombre, regresa directo al juego'); ok(!await p.evaluate(() => localStorage.getItem('vg_google_ida')), 'no quedan restos');
      await p.goto(casa.url + '/entrar/?ir=1&volver=%2Fforjalma%2F'); await p.waitForURL('**/forjalma/'); ok(true, 'con la sesión puesta no vuelve a pasar por Google');
      for (const malo of ['https://ejemplo.com/', '//ejemplo.com', '/\\ejemplo.com', 'javascript:alert(1)', '/entrar/']) { await p.goto(`${casa.url}/entrar/?volver=${encodeURIComponent(malo)}`); ok(await estado(p, 'dentro') && p.url().startsWith(casa.url), `no manda a ${malo}`); }
      await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('vg_account_session_v2')); localStorage.setItem('vg_account_session_v2', JSON.stringify({ ...s, username: '', accessToken: 'x', refreshToken: 'vencida', expiresAt: 1 })); }); await p.goto(casa.url + '/entrar/?volver=%2Fforjalma%2F'); ok(await estado(p, 'pide'), 'una sesión vencida vuelve a pedir entrar');
      await p.goto(casa.url + '/entrar/?code=de-otra-persona'); ok(await estado(p, 'pide') && !await ses(p), 'un código que nadie pidió aquí se ignora'); p.nube.caida = true; await p.evaluate(() => sessionStorage.clear()); await p.goto(casa.url + '/entrar/?ir=1'); ok(await estado(p, 'apagado'), 'sin nube no se queda esperando'); await cierra(p, 'desde un juego'); }
    { const p = await con({ ve: CEL, ua: 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 Instagram 300' }); await p.ve('/entrar/?ir=1'); ok(await estado(p, 'otra'), 'desde Instagram explica dónde abrirlo'); await foto(p, 'instagram'); await cierra(p, 'instagram'); }
    { // Un juego nuevo: con /cuenta.js y dos llamadas ya invita, guarda, carga y avisa si otro aparato guardó antes.
      const p = await con(); await p.context().route('**/nuevo/', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="es"><title>x</title><script src="/cuenta.js"></script><canvas></canvas>' })); await p.ve('/nuevo/'); p.evaluate(() => { VelcoreCuenta.invita('nuevo'); }); await p.waitForSelector('dialog[open]'); await foto(p, 'juego-nuevo'); await p.getByRole('button', { name: 'Ahora no' }).click(); await hasta(p, () => !document.querySelector('dialog')); ok(!await p.evaluate(() => VelcoreCuenta.toca('nuevo')), 'juego nuevo: respeta Ahora no');
      await p.evaluate(() => VelcoreCuenta.entrar()); await p.waitForURL(/authorize/); await p.getByRole('link', { name: 'pato@ejemplo.com' }).click(); await p.waitForURL('**/nuevo/'); await p.waitForFunction(() => window.VelcoreCuenta);
      ok(await p.evaluate(async () => { const C = VelcoreCuenta, a = await C.cargar('nuevo'), b = await C.guardar('nuevo', { oro: 5 }, 0), c = await C.cargar('nuevo'); return a === null && b.revision === 1 && c.datos.oro === 5 && c.revision === 1 && C.sesion().username === 'Bolillo_7'; }), 'juego nuevo: entra, guarda y carga'); await p.evaluate(() => VelcoreCuenta.salir()); ok(!await ses(p), 'juego nuevo: sale'); await cierra(p, 'juego nuevo'); }
  },
  async inicio(nav) {
    const ids = [...lee('/').matchAll(/<article class="cartel c-([\w-]+)"/g)].map(m => m[1]);
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }]]) {
      const p = await abre(nav, { ...o, pagina: '/' }), carteles = p.locator('.pared .cartel'); ok(await carteles.count() === ids.length && ids.length > 0, `${que}: cada juego tiene su cartel (${await carteles.count()})`);
      for (const id of ids) { const c = p.locator(`.pared .c-${id}`); ok(await c.locator('.ir').getAttribute('href') === `/juegos/${id}/`, `${que}: el cartel de ${id} lleva a su página`); const j = await c.locator('.jugar').getAttribute('href'); ok(id !== 'duck-heist' || j === (o.dedo ? '/duck-heist-movil' : '/duck-heist'), `${que}: ${id} se juega en ${j}`); ok((await c.locator('.jugar').innerText()).trim() === (id === 'zafo' && !o.dedo ? ['Jugar en el celular', 'Play on your phone'] : ['Jugar', 'Play'])[+(que === 'inglés')], `${que}: el botón de ${id} dice "${(await c.locator('.jugar').innerText()).trim()}"`); ok(/^(Jugar|Play) /.test(await c.locator('.jugar').getAttribute('aria-label')), `${que}: el botón de ${id} dice qué abre`); }
      if (o.dedo) { await p.locator('#menu-btn').tap(); ok(await p.locator('#menu a').first().isVisible(), 'celular: el menú abre'); await p.locator('#menu a[href="#contacto"]').first().tap(); ok(await hasta(p, () => { const r = document.getElementById('contacto').getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > 0; }, 4000) && await p.locator('#menu').isHidden(), 'celular: el menú lleva y se cierra'); }
      else { await carteles.nth(1).hover(); ok(await hasta(p, () => { const c = document.querySelectorAll('.pared .cartel')[1]; return c.matches(':hover'); }, 1000), `${que}: el cartel se puede señalar`); }
      const wa = await p.locator('#contacto .temas a').first().getAttribute('href'); ok(/^https:\/\/wa\.me\/5213347216023\?text=/.test(wa) && decodeURIComponent(wa).includes(o.idioma === 'en' ? 'Hi,' : 'Hola'), `${que}: WhatsApp abre con el mensaje escrito`); await cierra(p, `inicio ${que}`);
    }
    // El aviso de privacidad: por su botón y por su dirección, que se da fuera de la página.
    const p = await abre(nav, { pagina: '/#aviso' }), abierto = () => p.evaluate(() => document.getElementById('aviso').open); ok(await abierto(), '/#aviso abre el aviso de privacidad'); await p.keyboard.press('Escape'); await espera(150); ok(!await abierto() && !await p.evaluate(() => location.hash), 'se cierra con Escape y limpia la dirección'); await p.goto(casa.url + '/#aviso'); await p.reload(); await p.locator('[data-close-aviso]').first().click(); await espera(150); ok(!await abierto(), 'y con su botón'); await p.locator('.pie-links a[href="/privacidad/"]').click(); ok(await hasta(p, () => location.pathname === '/privacidad/' && /Google nos comparte tu correo/.test(document.querySelector('main').innerText)), 'el pie lleva al aviso en su propia página'); await cierra(p, 'aviso');
    // Las direcciones de antes, que ya se compartieron, siguen llegando.
    for (const [de, a] of [['duck-heist', DUCK], ['zafo', ZAFO], ['me-debes-una', ZAFO], ['retumbo', RET], ['forjalma', FORJ], ['chiripa', CHI], ['migajas', MIG], ['armas', DUCK + '#armas'], ['controles', DUCK + '#controles'], ['banda', DUCK + '#banda']]) { const q = await abre(nav, { pagina: '/#' + de }), va = await hasta(q, a => location.pathname + location.hash === a, 4000, a); ok(va && await q.evaluate(() => !location.hash || !!document.querySelector(location.hash)), `/#${de} llega a ${a} (${await q.evaluate(() => location.pathname + location.hash)})`); await q.context().close(); }
    for (const de of ['juegos', 'nuevo', 'estudio', 'contacto']) { const q = await abre(nav, { pagina: '/#' + de }); ok(await q.evaluate(() => location.pathname === '/' && !!document.querySelector(location.hash)), `/#${de} sigue en el inicio`); await q.context().close(); }
  },
  async catalogo(nav) {
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const p = await abre(nav, { ...o, pagina: '/juegos/' }), salen = () => p.$$eval('#lista .cartel', l => l.filter(e => e.checkVisibility()).map(e => e.className.match(/c-([\w-]+)/)[1]).join()), q = p.locator('#q'), toca = l => o.dedo ? l.tap() : l.click(), f = v => p.locator(`.ficha-f[data-v="${v}"]`), dice = () => p.locator('#cuantos').innerText();
      const todos = await salen(); ok(todos.split(',').length === 6 && await dice() === '6 juegos' && await p.locator('#limpia').isHidden(), `${que}: salen todos (${todos})`);
      for (const [t, va] of [['zafo', 'zafo'], ['PATO', 'duck-heist'], ['atraco', 'duck-heist'], ['cartás', 'zafo'], ['forj', 'forjalma'], ['selva', 'retumbo'], ['swords', 'forjalma'], ['buscaminas', 'chiripa'], ['panadero', 'migajas'], ['boat', 'migajas']]) { await q.fill(t); ok((await salen()).split(',').includes(va), `${que}: "${t}" encuentra ${va} (${await salen()})`); }
      await q.fill('xyzw'); ok(!await salen() && await p.locator('#nada').isVisible() && await dice() === '0 juegos de 6', `${que}: si no hay, lo dice`); await toca(p.locator('#limpia')); ok(await salen() === todos && await q.inputValue() === '' && await p.locator('#nada').isHidden(), `${que}: "Quitar filtros" regresa todo`);
      await toca(f('amigos')); const con = await salen(); ok(con === 'duck-heist,zafo,migajas' && await f('amigos').getAttribute('aria-pressed') === 'true' && await dice() === '3 juegos de 6', `${que}: con amigos salen ${con}`); ok((await p.url()).endsWith('?con=amigos'), `${que}: queda en la dirección`);
      await toca(f('control')); const dos = await salen(); ok(dos.split(',').every(x => con.includes(x)), `${que}: dos filtros se suman (${dos})`); await p.reload(); await espera(300); ok(await salen() === dos && await f('control').getAttribute('aria-pressed') === 'true', `${que}: al volver sigue lo escogido`);
      // Cada número dice cuántos quedarían, y es cierto.
      await toca(p.locator('#limpia')); for (const b of await p.locator('.ficha-f').all()) { const n = +await b.locator('.n').innerText(); await toca(b); ok((await salen()).split(',').filter(Boolean).length === n, `${que}: "${(await b.innerText()).replace(/\s+/g, ' ')}" dice cuántos son`); await toca(b); } ok(await salen() === todos, `${que}: al soltar cada filtro regresan todos`); await cierra(p, `catálogo ${que}`);
    }
    const e = await abre(nav, { pagina: '/juegos/?q=cards', idioma: 'en' }); ok(await e.locator('#cuantos').innerText() === '2 games out of 6', 'en inglés también busca y cuenta'); await cierra(e, 'catálogo en inglés');
    const x = await nav.newContext({ javaScriptEnabled: false, viewport: PC }), y = await x.newPage(); for (const r of TODAS) { await y.goto(casa.url + r); ok(await y.locator('h1').first().isVisible() && await y.locator(r === ZAFO ? '.barra .btn:not([data-cuenta])' : 'main a[href]').first().isVisible(), `${r} se lee y se juega sin JavaScript`); } await x.close();
  },
  /** Con cuarenta juegos inventados: el inicio no crece sin fin y todo se sigue encontrando. */
  async muchos(nav) {
    const suya = casa, d = await arma(40); casa = await sirve(d);
    try { for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const p = await abre(nav, { ...o, pagina: '/' }), n = await p.locator('main .cartel').count(), alto = await p.evaluate(() => document.documentElement.scrollHeight / innerHeight); ok(n < 40 && alto < 8, `${que}: el inicio enseña unos (${n}) y mide ${alto.toFixed(1)} pantallas`); ok(/40/.test(await p.locator('main a[href="/juegos/"]').last().innerText()), `${que}: y manda a ver los 40`); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${que}: nada se sale de lado`); await cierra(p, `inicio con cuarenta, ${que}`);
      const c = await abre(nav, { ...o, pagina: '/juegos/' }), t0 = Date.now(); ok(await c.locator('#lista .cartel').count() === 40, `${que}: el catálogo tiene los cuarenta`); await c.locator('#q').fill('forjalma'); ok(await c.locator('#lista .cartel:visible').count() === 1 && Date.now() - t0 < 1500, `${que}: y encuentra uno al momento`); await cierra(c, `catálogo con cuarenta, ${que}`); } }
    finally { casa.cierra(); casa = suya; }
  },
  async fotos(nav) {
    casa ??= await sirve(SITIO);
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) await Promise.all([DUCK, RET, FORJ].map(async pagina => {
      const p = await abre(nav, { ...o, pagina }), b = p.locator('.galeria button'), n = await b.count(), v = p.locator('dialog.visor'), donde = `${pagina} ${que}`; if (!ok(n > 2, `${donde}: tiene galería (${n})`)) return p.context().close();
      await ver(p, '.galeria'); await (o.dedo ? b.first().tap() : b.first().click()); ok(await v.isVisible(), `${donde}: la foto abre grande`); const src = () => v.locator('img').getAttribute('src'), a = await src();
      for (let i = 0; i < n; i++) { await v.locator('.sigue').click(); ok(await hasta(p, () => { const i = document.querySelector('.visor img'); return i.complete && i.naturalWidth > 600; }, 5000), `${donde}: la foto ${i + 1} carga`); ok((await v.locator('p').innerText()).length > 8, `${donde}: y dice qué es`); } ok(await src() === a, `${donde}: después de la última sigue la primera`);
      await p.keyboard.press('ArrowLeft'); ok(await src() !== a, `${donde}: también con las flechas`); await p.keyboard.press('Escape'); ok(await v.isHidden(), `${donde}: Escape la cierra`); await cierra(p, `fotos ${donde}`);
    }));
  },
  async migajas(nav) {
    // Lo que promete la página es lo que dice el juego: recetas, tratos y duración del día.
    const { RECETAS, ISLENO, PIEZAS, DIA } = await import(path.join(RAIZ, 'juegos/migajas/src/motor/datos.ts')), cosas = { trigo: 'trigos', madera: 'madera', platano: 'plátanos', baya: 'bayas', pescado: 'pescado' };
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const p = await abre(nav, { ...o, pagina: MIG }), h = p.locator('#hora-r'), dice = () => p.locator('#hora-di').innerText(), toca = l => o.dedo ? l.tap() : l.click();
      ok(await hasta(p, () => +document.getElementById('hora-r').value > 3, 5000), `${que}: la hora corre sola`); await h.fill('100'); ok(/noche/.test(await dice()), `${que}: de noche avisa de los jabalíes (${await dice()})`); await h.fill('5'); await espera(900); ok(await h.inputValue() === '5' && /De día/.test(await dice()), `${que}: al moverla se queda donde la dejas`);
      const pinta = () => p.evaluate(() => { const c = document.getElementById('c-campo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let k = 0; k < d.length; k += 400) s += d[k] + d[k + 1] + d[k + 2]; return s / (d.length / 400); }), dia = await pinta(); await h.fill('100'); await espera(300); const noche = await pinta(); ok(dia > noche * 1.15 && noche > 20, `${que}: la imagen se oscurece (${dia.toFixed()} → ${noche.toFixed()})`);
      await ver(p, '#por-dentro'); const b = p.locator('#entra'); await toca(b); ok(await b.getAttribute('aria-pressed') === 'true' && await b.innerText() === 'Salir' && await hasta(p, () => getComputedStyle(document.querySelector('.por-dentro .dentro')).opacity === '1', 2000), `${que}: se entra a la casa`); await toca(b); ok(await b.innerText() === 'Entrar a la casa', `${que}: y se sale`);
      const hoja = await p.$$eval('.recetas>li', l => l.map(e => [...e.querySelectorAll('ul li')].map(x => x.innerText.trim().replace(/\s+/g, ' ')).join())); ok(hoja.join('|') === ['pan', 'pan_platano', 'pan_bayas', 'empanada'].map(r => Object.entries(RECETAS[r].pide).map(([c, n]) => `${n} ${cosas[c]}`).join()).join('|'), `${que}: las recetas son las del juego (${hoja.join('|')})`);
      await cierra(p, `migajas ${que}`);
    }
    const t = lee(MIG); ok(DIA === 150 && /dos minutos y medio/.test(t), 'el día dura lo que dice'); ok(PIEZAS.length === 15 && /quince cosas para construir/.test(t), 'las cosas para construir son las que dice'); ok(ISLENO.marea.tratos.some(x => x.plano === 'trampa') && ISLENO.herrero.tratos.every(x => Object.keys(x.da).every(c => /^(pan|pan_bayas|empanada)$/.test(c))), 'los tratos son los que dice');
  },
  async chiripa(nav) {
    const { GRUPOS } = await import(path.join(RAIZ, 'juegos/chiripa/herramientas/lista.mjs')), ids = GRUPOS.flatMap(g => g.l);
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['quieta', { quieta: true }]]) {
      const p = await abre(nav, { ...o, pagina: CHI }), m = p.locator('.ch-piso .losa'), tira = p.locator('#tira'), va = p.locator('#toco-va');
      ok((await m.evaluateAll(l => l.map(e => e.dataset.id))).join() === ids.join() && ids.length === 39, `${que}: el piso tiene los 39 juegos del juego`); ok(await m.evaluateAll(l => l.every(e => e.getAttribute('href') === `/chiripa/?juego=${e.dataset.id}`)), `${que}: cada mosaico abre el suyo`);
      for (let i = 0, antes = ''; i < 3; i++) { await (o.dedo ? tira.tap() : tira.click()); ok(await hasta(p, a => { const v = document.getElementById('toco-va'); return !v.hidden && v.getAttribute('href') !== a && v.href !== a && document.querySelectorAll('#sale .losa').length === 1; }, 4000, antes), `${que}: a la suerte sale otro juego`); await espera(700); antes = await va.evaluate(e => e.href); const id = new URL(antes).searchParams.get('juego'); ok((await p.locator('#toco').innerText()).trim() === (await p.locator(`.ch-piso [data-id="${id}"] b`).innerText()).trim(), `${que}: y dice cuál es (${id})`); }
      await cierra(p, `chiripa ${que}`);
    }
  },
  async zafo(nav) {
    { const p = await abre(nav, { pagina: ZAFO }); ok(await p.getByRole('heading', { level: 1, name: 'Zafo' }).count() === 1 && await p.locator('h1 svg').evaluate(e => e.getBoundingClientRect().width > 250), 'el nombre del juego son las cuatro cartas y se lee «Zafo»'); ok((await p.locator('link[rel="icon"]').getAttribute('href')).endsWith('icono-v3.svg'), 'la pestaña trae el icono de Zafo'); await cierra(p, 'zafo logo'); }
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['quieta', { quieta: true }]]) {
      const p = await abre(nav, { ...o, pagina: ZAFO }), toca = s => o.dedo ? p.locator(s).tap() : p.locator(s).click(), voz = () => p.locator('#carta-voz').textContent(); await ver(p, '#mesa'); ok(await hasta(p, () => document.querySelector('.naipe.salida img')?.naturalWidth > 0, 6000), `${que}: hay una carta en la mesa`);
      const vistas = []; for (const s of ['#sacar', '#mazo', '#sacar']) { await toca(s); await espera(700); vistas.push(await voz()); } ok(new Set(vistas).size === 3 && vistas.every(v => v.includes(':')), `${que}: cada vez sale otra carta (${vistas.map(v => v.split(':')[0])})`);
      { const ve = s => p.locator(s).first().isVisible(), cel = !!o.dedo, t = await p.locator('main').innerText(); // es solo para celular: en la computadora sale el QR en lugar de los botones
        ok(await ve('.mdu .qr-dibujo') !== cel && await ve('.mdu .principal') === cel && await ve('.instala .qr-dibujo') !== cel && await ve('.instala .acciones') === cel, `${que}: ${cel ? 'salen los botones de jugar e instalar' : 'sale el QR y no los botones'}`);
        ok(!/\bPC\b/.test(t) && /Se juega en\s+Celular/i.test(t) && /igual en el navegador y en la app/.test(t), `${que}: dice que es para celular`); ok(!(await p.locator('script[type="application/ld+json"]').textContent()).includes('en PC'), `${que}: a los buscadores también`); }
      const m = p.locator('.modos button'), n = await m.count(); ok(n === 44, `${que}: están los 44 juegos (${n})`); await ver(p, '#modo-ve'); for (const i of [0, 9, 25, 43]) { await (o.dedo ? m.nth(i).tap() : m.nth(i).click()); const id = await m.nth(i).getAttribute('data-id'); ok(await hasta(p, id => document.getElementById('modo-foto').src.includes(`modo-${id}-`) && document.getElementById('modo-foto').naturalWidth > 0, 5000, id) && await p.locator('#modo-n').innerText() === (await m.nth(i).innerText()), `${que}: "${id}" enseña su captura y su nombre`); }
      for (const [v, si] of [['2', ([a]) => a <= 2], ['3', ([, z]) => z >= 3]]) { await p.locator(`input[name="gente"][value="${v}"]`).evaluate(e => e.click()); ok((await m.evaluateAll(l => l.map(b => [b.dataset.gente.split('-').map(Number), b.disabled]))).every(([g, d]) => d === !si(g)), `${que}: para ${v} se apagan los que no se pueden`); } await cierra(p, `zafo ${que}`);
    }
  },
  /** RETUMBO: la canción, el día y la semilla. */
  async isla(nav) {
    casa ??= await sirve(SITIO); await Promise.all([['pc', {}], ['celular', { ve: CEL, dedo: true }], ['quieta', { quieta: true }]].map(async ([que, o]) => {
      const p = await abre(nav, { ...o, pagina: RET }), toca = l => o.dedo ? l.tap() : l.click(), nota = n => toca(p.locator('#notas button').nth(n)), voz = () => p.locator('#canta-voz').innerText(); await ver(p, '#ocarina'); await toca(p.locator('#canta')); ok(await hasta(p, () => document.getElementById('canta-voz').textContent === 'Ahora tú.', 6000), `${que}: el coatí canta y te toca`);
      await nota(0); ok(await voz() === 'Esa no era. Escúchala otra vez.', `${que}: si te equivocas te lo repite`); for (const largo of [2, 3, 4]) { ok(await hasta(p, () => document.getElementById('canta-voz').textContent === 'Ahora tú.', 9000), `${que}: canta ${largo} notas`); for (const n of [2, 4, 3, 1].slice(0, largo)) { await nota(n); await espera(60); } }
      ok(await hasta(p, () => document.getElementById('cancion').classList.contains('amigo'), 3000), `${que}: con toda la canción se va contigo`); await ver(p, '#hora'); await p.locator('#hora').fill('4'); await p.locator('#hora').dispatchEvent('input'); ok(await p.locator('#hora-n').innerText() === 'Noche' && await p.evaluate(() => [...document.getElementById('dia-cielo').children].every(f => +getComputedStyle(f).opacity > .9 || f.style.opacity !== '')), `${que}: el sol se mueve hasta la noche`);
      await ver(p, '#semilla'); await p.locator('#semilla').fill('Mi Isla 7'); await p.route('https://retumbo.velcoregames.com/**', r => r.fulfill({ body: 'ok', contentType: 'text/html' })); await p.locator('#semilla').press('Enter'); ok(await hasta(p, () => location.host === 'retumbo.velcoregames.com' && new URLSearchParams(location.search).get('semilla') === 'Mi Isla 7', 5000), `${que}: la semilla abre ese mundo (${p.url()})`); await p.context().close();
    }));
  },
  /** Forjalma: la rueda de los elementos y las zonas dicen lo del juego. */
  async zaah(nav) {
    const src = fs.readdirSync(path.join(RAIZ, 'juegos/forjalma/src')).map(f => fs.readFileSync(path.join(RAIZ, 'juegos/forjalma/src', f), 'utf8')).join('\n'), D = saca('FORJA');
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }]]) {
      const p = await abre(nav, { ...o, pagina: FORJ }), toca = l => o.dedo ? l.tap() : l.click(), b = p.locator('#rueda button'); await ver(p, '#rueda'); ok(await b.count() === 10, `${que}: están los diez elementos`); const gana = {};
      for (let i = 0; i < 10; i++) { await toca(b.nth(i)); const n = await b.nth(i).innerText(); ok(await p.locator('#gana-n').innerText() === n && await b.nth(i).getAttribute('aria-pressed') === 'true', `${que}: escoge ${n}`); gana[n] = await p.$$eval('#gana-si i', l => l.map(x => x.textContent)); }
      ok(Object.values(gana).flat().every(n => D.elementos.some(e => [e.es, e.en].includes(n))), `${que}: cada ventaja es un elemento del juego`); const z = p.locator('#zonas button'); await ver(p, '#zonas'); ok(await z.count() === 21, `${que}: están las veintiuna zonas`);
      for (let i = 0; i < 21; i++) { await toca(z.nth(i)); ok(await hasta(p, id => { const f = document.getElementById('zona-foto'); return f.src.includes(`mapa-${id}-`) && f.complete && f.naturalWidth > 0; }, 5000, await z.nth(i).getAttribute('data-zona')) && (await p.locator('#zona-dice').innerText()).length > 12, `${que}: ${await z.nth(i).innerText()} enseña su lugar`); } await cierra(p, `zaah ${que}`);
    }
    // La tabla de ventajas es la del juego.
    const mia = CODIGO.match(/FUERTE = (\{[^\n]*?\});/), suya = Object.fromEntries([...src.matchAll(/^  (\w+):\s+\{ n: '[^']+',\s+c: '#[^\n]*strong: (\[[^\]]*\])/gm)].map(m => [m[1], vm.runInNewContext(m[2])])); ok(mia && Object.keys(suya).length === 10 && JSON.stringify(vm.runInNewContext(`(${mia[1]})`)) === JSON.stringify(suya), 'quién le gana a quién es lo mismo que en el juego');
  },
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
    const { tren } = saca('ARTE') || {}; casa ??= await sirve(SITIO); await Promise.all([['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }]].map(async ([que, o]) => {
      const p = await abre(nav, o), botones = p.locator('#tramos button'), marcados = () => p.$$eval('#tramos button', l => l.map(b => b.getAttribute('aria-pressed')).join()), sola = i => [0, 1, 2, 3].map(k => k === i).join(); if (!ok(await botones.count() === 4, `${que}: hay cuatro tramos`)) { await p.context().close(); return; }
      ok(!p.pidio.some(u => /\/(tren|paisaje)-/.test(u)), `${que}: el tren no se descarga hasta que te acercas`); await ver(p, '#c-tren'); ok(await hasta(p, () => V.listo), `${que}: llegan sus dibujos`);
      // Solo, el pollito avanza hacia la máquina.
      const a = await p.evaluate(() => V.x); await espera(900); ok(await p.evaluate(() => V.x) > a, `${que}: el pollito corre por el techo`); ok(await marcados() === sola(0), `${que}: empieza en el primer tramo (${await marcados()})`);
      // Tocas un tramo y va para allá, hacia adelante o hacia atrás, y ahí se queda.
      for (const i of [2, 0, 3, 1]) { if (o.dedo) await botones.nth(i).tap(); else await botones.nth(i).click(); ok(await marcados() === sola(i), `${que}: queda marcado el tramo ${i + 1}`); await ver(p, '#c-tren'); ok(await hasta(p, i => V.tramo === i && Math.abs(V.x - V.meta) < 2, 9000, i), `${que}: llega al tramo ${i + 1}`); ok((await p.locator('#t-dice').innerText()).includes(o.idioma === 'en' ? `Section ${i + 1}` : `Tramo ${i + 1}`), `${que}: el letrero dice dónde va ("${await p.locator('#t-dice').innerText()}")`); }
      // Por su cuenta: toma la Masa Madre, regresa a la cola, suelta el vagón y vuelve a empezar.
      await p.evaluate(() => { V.quieto = 0; }); for (const [f, dice] of [[() => V.masa, 'toma la Masa Madre'], [() => V.masa && V.x < 60, 'regresa a la cola'], [() => V.suelta > 1, 'suelta el último vagón'], [() => !V.masa && !V.suelta && V.tramo === 0, 'vuelve a empezar']]) ok(await hasta(p, f, 20000), `${que}: ${dice}`);
      await cierra(p, `tren ${que}`);
    }));
    ok(tren?.tramos.length === 4, 'los datos traen los cuatro tramos'); const q = await abre(nav); await q.locator('#tramos button').nth(3).focus(); await q.keyboard.press('Enter'); ok(await q.locator('#tramos button').nth(3).getAttribute('aria-pressed') === 'true', 'un tramo se escoge con Enter'); await cierra(q, 'tren con teclado');
  },
  async armas(nav) {
    const ARTE = saca('ARTE'), p = await abre(nav), botones = p.locator('#estante button'); ok(await botones.count() === ARTE.armas?.length, `el estante tiene ${ARTE.armas?.length} armas (${await botones.count()})`); if (!await p.locator('#arma-s').count()) { ok(false, 'cada arma dice qué hace'); return p.context().close(); }
    for (const [i, a] of ARTE.armas.entries()) {
      await botones.nth(i).click(); await ver(p, '#c-tiro'); ok(await p.locator('#arma-n').innerText() === a.nombre && await p.locator('#arma-s').innerText() === a.hace, `${a.id}: la tarjeta dice lo suyo`); ok(JSON.stringify(await p.$$eval('#arma-t li', l => l.map(x => [x.querySelector('b').textContent, x.querySelector('span').textContent]))) === JSON.stringify(a.taller), `${a.id}: dice sus dos cambios del taller`);
      ok(await p.locator('#estante [aria-pressed="true"]').count() === 1 && await botones.nth(i).getAttribute('aria-pressed') === 'true', `${a.id}: queda marcada`); ok(JSON.stringify(await p.$$eval('[data-barra]', d => d.map(x => x.querySelectorAll('.si').length))) === JSON.stringify(a.barras), `${a.id}: sus barras`);
      await p.evaluate(() => { T.g = []; }); ok(await hasta(p, t => t === 'tajo' ? T.golpe : t === 'rayo' ? T.rayo : T.b.some(b => b.t === t), 4000, a.tipo), `${a.id}: dispara lo suyo (${a.tipo})`); ok(await hasta(p, () => T.g.some(g => g.hp < 8 || g.sale > 0), 6000), `${a.id}: le pega a alguien`);
      ok(await p.evaluate(() => localStorage.getItem('vg-arma')) === a.id || i === 0, `${a.id}: se recuerda`);
    }
    const efecto = async (id, f, que) => { await p.locator(`#estante [data-id="${id}"]`).click(); await p.evaluate(() => { T.g = []; }); ok(await hasta(p, f, 9000), que); };
    await efecto('quack_blaster', () => T.aro.length && T.g.some(g => g.vx > 40), 'la pistola grazna y empuja'); await efecto('breadcrumb_shotgun', () => T.g.some(g => g.vx > 50), 'la escopeta avienta'); await efecto('bread_boomerang', () => T.b.some(b => b.vuelve), 'el búmeran regresa');
    await efecto('rubber_duck_cannon', () => T.b.some(b => b.reb < 3), 'el patito rebota'); await efecto('quack_laser', () => T.g.some(g => g.lento > 0), 'el láser hace lento'); await efecto('egg_cannon', () => T.suelo.some(q => q.t === 'huevo') && T.g.some(g => g.cae > 0), 'el huevo hace resbalar'); await efecto('plasma_baker', () => T.suelo.some(q => q.t === 'fuego'), 'el horno deja fuego');
    await efecto('bread_sword', () => T.golpe?.arco > 6, 'la espada da la vuelta entera'); await efecto('dough_hammer', () => T.g.some(g => g.mareo > 0), 'el martillo marea'); await efecto('rolling_bat', () => T.g.some(g => g.vx > 90), 'el bate manda a volar'); await efecto('butter_knives', () => T.g.some(g => g.seguidos > 1), 'los cuchillos pegan más cada vez');
    await efecto('toothpick_crossbow', () => T.n3 > 0, 'el palillo pega el triple al distraído'); await efecto('brulee_torch', () => T.g.some(g => g.arde > 0), 'el soplete quema'); await efecto('popcorn_pot', () => T.b.some(b => b.t === 'palomita'), 'la olla avienta palomitas'); await efecto('zap_microwave', () => T.rayos.length > 0, 'el chispazo brinca');
    { await p.locator('#estante [data-id="quack_katana"]').click(); const d = await p.evaluate(() => T.p.x); ok(await hasta(p, d => Math.abs(T.p.x - d) > 30, 6000, d), 'con un arma de cerca, el pollito se acerca'); await p.locator('#estante [data-id="quack_blaster"]').click(); ok(await hasta(p, () => Math.abs(T.p.x - T.p.casa) < 3, 6000), 'y con una que dispara, regresa a su lugar'); }
    await efecto('golden_egg_revolver', () => T.suelo.some(q => q.t === 'mig'), 'el revólver suelta migajas');
    // La escogida se va al mini atraco.
    await p.locator('#estante [data-id="baguette_sniper"]').click(); const tipo = ARTE.armas.find(a => a.id === 'baguette_sniper').tipo; await ver(p, '#c-atraco'); const c = await p.locator('#c-atraco').boundingBox(); await p.mouse.move(c.x + 300, c.y + 250); await p.mouse.down(); ok(await hasta(p, t => G.balas.some(b => b.t === t), 3000, tipo), 'el arma escogida se usa en el mini atraco'); await p.mouse.up();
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
      const malos = await p.evaluate(otro => { const m = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, e = n.parentElement, t = n.textContent.trim(); if (!/\p{L}{2}/u.test(t) || e.closest('script,style,noscript') || !e.checkVisibility()) continue; if (e.closest(`[lang="${otro}"]`) && e.closest('[lang]') !== document.documentElement) m.push(`en ${otro}: ${t.slice(0, 50)}`); else if (e.closest('.dh,.portada,.ret,.forj') && e.closest('[lang]') === document.documentElement && !e.closest('#arma-n,#arma-d,#arma-s,#arma-r,#arma-t,.buscan-dice,#compa-n,#compa-f,#compa-h,#compa-s,#compa-a,#compa-p,#truco-p,#celdas,#al-n,#al-c,#t-dice,#f-falta,#ropero,#forj-ficha,#etapas,#elementos') && !/^(Duck Heist|El Banco del Pan|Zafo|RETUMBO|Forjalma|Crónicas del Acero Vivo|Shift|Tab|Esc)$/.test(t)) m.push(`sin idioma: ${t.slice(0, 50)}`); } return m; }, otro);
      ok(!malos.length, `${idioma} ${que}: todo el texto está en su idioma (${malos.slice(0, 4).join(' | ')})`);
      const etiq = await p.$$eval('[data-di]', (l, i) => l.filter(e => e.getAttribute('aria-label') !== e.dataset.di.split('|')[i]).length, idioma === 'en' ? 1 : 0); ok(!etiq && await p.locator('[data-di]').count() > 5, `${idioma} ${que}: también lo que oye un lector de pantalla`); await cierra(p, `textos ${idioma} ${que}`);
    }
    const EN = saca('EN') || {}, { armas, niveles, looks, banda } = saca('ARTE'), p = await abre(nav); if (!await p.locator('#focos button').count()) { ok(false, 'cambia de idioma con algo escogido'); return p.context().close(); }
    await p.locator('#celdas button').nth(2).click(); await p.locator('#estante button').nth(5).click(); await p.locator('#focos button').nth(3).click(); await p.locator('[data-setlang="en"]').first().click();
    ok(await p.locator('#arma-n').innerText() === EN[armas[5].nombre] && await p.locator('#arma-s').innerText() === EN[armas[5].hace], 'la tarjeta del arma cambia de idioma'); ok(await p.locator('#compa-s').innerText() === EN[banda[2].suyo.texto] && await p.locator('#compa-p').innerText() === `Floor ${banda[2].piso}`, 'la ficha de la banda cambia de idioma'); ok(await p.locator('#al-n').innerText() === EN[niveles[4].nombre], 'el letrero de la alerta cambia de idioma'); ok(await p.locator('#ropero li').first().innerText() === EN[looks[0].nombre], 'los disfraces cambian de idioma'); ok(await p.locator('#estante button').nth(5).getAttribute('aria-label') === EN[armas[5].nombre], 'el nombre del botón cambia de idioma'); ok(await p.locator('#estante button').nth(5).getAttribute('aria-pressed') === 'true', 'sigue escogida la misma arma');
    await p.locator('[data-setlang="es"]').first().click(); ok(await p.locator('#arma-n').innerText() === armas[5].nombre, 'y de regreso'); await cierra(p, 'cambio de idioma');
  },
  // Una parte por tamaño, para poder correrlas a la vez
  ...Object.fromEntries([[1920, 1080], [1440, 900], [1024, 768], [1180, 820, 1], [820, 1180, 1], [844, 390, 1], [390, 844, 1], [360, 740, 1]].map(t => [`tam${t[0]}`, nav => mideTamanos(nav, [t])])),
  async contraste(nav) {
    for (const pagina of TODAS) for (const modo of ['dark', 'light']) for (const [cual, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }]]) {
      const que = `${pagina} ${cual}`, p = await abre(nav, { ...o, pagina, modo }); ok(await p.evaluate(() => document.documentElement.dataset.mode) === modo, `${modo} ${que}: la página está en ese modo`); await p.evaluate(() => document.getElementById('logrado')?.classList.add('ver-l'));
      const m = await p.evaluate(() => { const lee = s => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = s; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; }, lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, malos = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.textContent.trim() || e.closest('script,style,noscript,.arte,.games,:disabled') || !e.checkVisibility()) continue; const s = getComputedStyle(e), f = lee(s.color); let b = null; for (let q = e; q && !b; q = q.parentElement) { const g = getComputedStyle(q), c = lee(g.backgroundColor); if (c[3] > .95) b = c; if (q.matches('.ropero li')) b = lee('#6e3a24'); }
          b ??= lee(getComputedStyle(document.body).backgroundColor); const [x, y] = [lum(f.slice(0, 3)), lum(b.slice(0, 3))], r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < (parseFloat(s.fontSize) >= 24 ? 3 : 4.5)) malos.push(`${r.toFixed(1)} "${w.currentNode.textContent.trim().slice(0, 26)}"`); } return malos; });
      ok(!m.length, `${modo} ${que}: contraste de 4.5 o más (${[...new Set(m)].slice(0, 6).join(' | ')})`); await cierra(p, `contraste ${modo} ${que}`);
    }
  },
  async teclado(nav) {
    const p = await abre(nav), vistos = []; let sinMarca = []; await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    for (let i = 0; i < 160; i++) { await p.keyboard.press('Tab'); const e = await p.evaluate(() => { let e = document.activeElement; if (!e || e === document.body) return null; if (e.type === 'radio') e = e.nextElementSibling; const s = getComputedStyle(e), r = e.getBoundingClientRect(); return { n: e.id || e.dataset.id || (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 28), dh: !!e.closest('main'), marca: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, visible: r.width > 0 && r.bottom > 0 && r.top < innerHeight && e.contains(document.elementFromPoint(r.left + r.width / 2, Math.max(1, Math.min(innerHeight - 1, r.top + r.height / 2)))), }; }); if (!e) break; vistos.push(e.n); if (e.dh && (!e.marca || !e.visible)) sinMarca.push(e.n); }
    ok(['c-atraco', 'pausa', 'quack_blaster', 'baguette_sniper'].every(n => vistos.includes(n)), `con Tab se llega a todo (${vistos.length} paradas)`); ok(!vistos.some(n => /Otra vez/.test(n) || n === 'otra'), 'el letrero escondido no estorba'); ok(!sinMarca.length, `siempre se ve dónde va (${sinMarca.slice(0, 5).join(' | ')})`);
    if (await p.locator('#focos button').count()) { await p.locator('#focos button').nth(1).focus(); await p.keyboard.press('Enter'); ok(await p.locator('#focos [aria-pressed="true"]').count() === 2, 'una sirena se prende con Enter'); await p.locator('#estante button').nth(4).focus(); await p.keyboard.press('Space'); ok(await p.locator('#estante button').nth(4).getAttribute('aria-pressed') === 'true', 'un arma se escoge con Espacio'); } else ok(false, 'las sirenas se prenden con Enter');
    await ver(p, '#controles'); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.down('w'); ok(await p.locator('kbd[data-k="w"].baja').count() === 1, 'la tecla W se enciende al presionarla'); await p.keyboard.up('w'); ok(await p.locator('kbd.baja').count() === 0, 'y se apaga al soltarla'); await cierra(p, 'teclado');
  },
  async quieta(nav) {
    const p = await abre(nav, { quieta: true }), foto = s => p.locator(s).evaluate(c => c.toDataURL()), pintado = s => p.locator(s).evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, k = new Set(); for (let i = 0; i < d.length; i += 4 * 997) k.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return k.size; });
    for (const s of ['#c-atraco', '.piso:nth-child(1) canvas', '.piso:nth-child(6) canvas', '#c-salida', '#c-tren', '#c-celdas', '#c-truco', '#c-tiro', '#c-alerta', '#c-planos']) { if (!ok(await p.locator(s).count(), `existe ${s}`)) continue; await ver(p, s); await espera(300); const a = await foto(s); await espera(500); ok(a === await foto(s), `${s} se queda quieto`); ok(await pintado(s) > 5, `${s} enseña algo`); }
    ok(await p.evaluate(() => [...document.querySelectorAll('video')].every(v => v.paused)), 'los videos no arrancan solos'); if (await p.locator('#focos button').count()) { await ver(p, '#c-tiro'); const a = await foto('#c-tiro'); await p.locator('#estante button').nth(5).click(); await espera(300); ok(a !== await foto('#c-tiro'), 'al escoger un arma cambia la imagen'); const b = await foto('#c-alerta'); await p.locator('#focos button').nth(4).click(); await ver(p, '#c-alerta'); ok(b !== await foto('#c-alerta') && await p.evaluate(() => A.g.every(g => !g.entra)), 'al prender una sirena ya están todos'); }
    await cierra(p, 'con menos movimiento');
  },
  async sinred(nav) {
    const p = await abre(nav, { sin: /\/pixel\// }); ok(await p.locator('main h2').count() > 5 && await p.locator('main .btn').first().isVisible(), 'sin dibujos siguen los textos y los botones'); await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } });
    if (await p.locator('#focos button').count()) { await p.locator('#celdas button').nth(3).click(); await p.locator('#estante button').nth(2).click(); await p.locator('#focos button').nth(4).click(); ok(await p.locator('#al-n').innerText() === 'Banco cerrado', 'sin dibujos se puede tocar todo'); } await cierra(p, 'sin dibujos');
    for (const que of ['atlas', 'jefes-v', 'piso-3', 'camioneta', 'banda', 'truco', 'tren', 'paisaje-2', 'jefes-tren']) { const q = await abre(nav, { sin: new RegExp(`/pixel/${que}`) }); await q.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } }); await cierra(q, `sin ${que}`); }
  },
  async video(nav) {
    for (const [pagina, nombre] of [[DUCK, 'dh-partida'], [RET, 'retumbo-partida'], [FORJ, 'forjalma-partida']]) {
      const v = '.peli video', b = '.peli .ver', abre2 = o => abre(nav, { ...o, pagina });
      const m = PAGINA.match(new RegExp(`data-src="/media/(${nombre}-[^"]+\\.mp4)"`))?.[1], f = path.join(SITIO, 'media', m || 'x'); if (ok(m && fs.existsSync(f), `existe el video ${m}`)) { ok(fs.statSync(f).size < 2e6, `${m} pesa menos de 2 MB (${(fs.statSync(f).size / 1e6).toFixed(2)})`); const i = JSON.parse(require('child_process').execFileSync('ffprobe', ['-v', 'quiet', '-print_format', 'json', '-show_streams', f])); ok(i.streams.length === 1 && i.streams[0].codec_type === 'video', `${m} no trae sonido`); ok(i.streams[0].width === 1280 && i.streams[0].height === 720, `${m} mide 1280 por 720`); }
      const p = await abre2(), pedidos = () => p.pidio.filter(u => u.includes(nombre) && /\.mp4/.test(u)).length, corre = () => hasta(p, v => !document.querySelector(v).paused && document.querySelector(v).currentTime > .1, 8000, v), parado = () => hasta(p, v => document.querySelector(v).paused, 4000, v); if (pagina !== DUCK) ok(!pedidos(), `${nombre}: no se descarga al abrir la página`); await ver(p, v); ok(await corre(), `${nombre}: arranca al llegar`); ok(pedidos() > 0, `${nombre}: se descarga al llegar`);
      await p.locator(b).click(); ok(await parado(), `${nombre}: el botón lo pausa`); ok(await hasta(p, b => /reproducir|reanudar/i.test(document.querySelector(b).getAttribute('aria-label')), 2000, b), `${nombre}: y dice que lo reanuda`); await p.locator(b).click(); ok(await corre(), `${nombre}: el botón lo sigue`); await p.evaluate(() => { const v = document.querySelector('.peli video').getBoundingClientRect(); scrollBy({ top: v.top > 1500 ? -1e6 : 2500, behavior: 'instant' }); }); await espera(100); ok(await parado(), `${nombre}: se detiene al irse`); await cierra(p, nombre);
      const q = await abre2({ ahorra: true }); await ver(q, v); await espera(900); ok(!q.pidio.some(u => /\.mp4/.test(u)), `${nombre}: con ahorro de datos no se descarga solo`); await q.locator(b).click(); ok(await hasta(q, v => !document.querySelector(v).paused, 8000, v), `${nombre}: pero sí al pedirlo`); await cierra(q, `${nombre} con ahorro de datos`);
    }
  },
  /** Cada juego tiene su lugar de actualizaciones: se llega desde el menú y desde su versión, y dice qué trae la de ahora. */
  async actualizaciones(nav) {
    const { JUEGOS } = await import(path.join(RAIZ, 'sitio/juegos.mjs'));
    await Promise.all(JUEGOS.map(async j => {
      const pagina = `/juegos/${j.id}/`, n = j.novedades?.length ?? 0; if (!ok(n > 0, `${j.nombre}: tiene actualizaciones`)) return;
      if (j.unaVersion) ok(j.novedades.some(([, [t], [d]]) => `${t} ${d}`.includes(j.app.replace(/^(\d+\.\d+)\.0$/, '$1'))), `${j.nombre}: cuenta qué trae la ${j.app}`);
      ok(j.novedades.every(([f], i, l) => !i || f <= l[i - 1][0]), `${j.nombre}: la más nueva va primero`);
      for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }]]) {
        const p = await abre(nav, { ...o, pagina }), donde = `${j.nombre} ${que}`, llega = () => hasta(p, () => { const r = document.querySelector('#novedades h2').getBoundingClientRect(); return r.top >= document.getElementById('barra').getBoundingClientRect().bottom && r.bottom < innerHeight * .6; }, 5000);
        if (await p.locator('#menu-btn').isVisible()) { const pica = o.dedo ? 'tap' : 'click'; await p.locator('#menu-btn')[pica](); await p.locator('#menu a[href="#novedades"]')[pica](); } else await p.locator('.nav a[href="#novedades"]').click(); ok(await llega(), `${donde}: el menú lleva a sus actualizaciones`);
        if (j.unaVersion) { await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.locator('.datos a[href="#novedades"]').first().click(); ok(await llega(), `${donde}: su versión también`); ok((await p.locator('.va-en').innerText()).includes(j.app), `${donde}: y dice en cuál va`); }
        const ven = () => p.locator('#novedades li').evaluateAll(l => l.filter(e => e.checkVisibility() && e.getClientRects().length).length); ok(await ven() === Math.min(n, 4), `${donde}: se ven las últimas (${await ven()} de ${n})`);
        if (n > 4) { await p.locator('.antes > summary').click(); ok(await ven() === n, `${donde}: y las anteriores se despliegan (${await ven()} de ${n})`); } await cierra(p, `actualizaciones ${donde}`);
      }
    }));
    // La barra de un juego, con todos sus enlaces, cabe en las pantallas donde se enseña.
    await mideTamanos(nav, [[1280, 720], [1366, 768], [1200, 800]], JUEGOS.map(j => `/juegos/${j.id}/`));
  },
  async retumbo(nav) {
    for (const [que, o] of [['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }], ['quieta', { quieta: true }]]) {
      const p = await abre(nav, { ...o, pagina: RET }), va = () => p.evaluate(() => +getComputedStyle(document.getElementById('oye')).getPropertyValue('--onda')), voz = p.locator('#oir-voz'), prende = () => hasta(p, () => +getComputedStyle(document.getElementById('oye')).getPropertyValue('--onda') === 1 && getComputedStyle(document.getElementById('oir-voz')).opacity === '1', 6000);
      if (que === 'quieta') ok(await va() === 0 && !await voz.isVisible(), 'quieta: empieza en silencio'); await ver(p, '#oir'); ok(await hasta(p, () => [...document.querySelectorAll('.oye img')].every(i => i.complete && i.naturalWidth), 6000), `${que}: llegan las dos noches`); ok(p.pidio.filter(u => /ret-(noche|oido)-(cel-)?v/.test(u)).every(u => u.includes('-cel-') === (que === 'celular')), `${que}: solo baja las de su tamaño`);
      if (que === 'quieta') { await espera(1500); ok(await va() === 0, 'quieta: no suena sola'); await p.locator('#oir').click(); } else ok(await hasta(p, () => document.getElementById('oye').classList.contains('suena')), `${que}: al llegar suena una vez`);
      ok(await prende(), `${que}: el pulso enciende todo y sale el aviso`); ok(await hasta(p, () => document.getElementById('oir-voz').innerText.toLowerCase().includes('jaguar'), 1000), `${que}: dice lo que hay`);;
      if (que === 'pc') { ok(await hasta(p, () => document.getElementById('oye').classList.contains('calla'), 11000) && await hasta(p, () => getComputedStyle(document.querySelector('.oido')).opacity === '0'), 'pc: después vuelve a la calma'); await p.locator('#oir').click(); ok(await prende() && await p.evaluate(() => getComputedStyle(document.querySelector('.oido')).opacity === '1'), 'pc: el botón vuelve a escuchar'); await p.locator('#oir').focus(); await p.keyboard.press('Enter'); ok(await va() < 1, 'pc: también con Enter'); }
      // El jaguar encendido queda a la vista: ni el botón ni el aviso lo tapan.
      const tapa = await p.evaluate(([x, y]) => { const c = document.getElementById('oye').getBoundingClientRect(), i = document.querySelector('.oye img'), k = Math.max(c.width / i.naturalWidth, c.height / i.naturalHeight), px = c.left + c.width / 2 + (x - .5) * i.naturalWidth * k, py = c.bottom - (1 - y) * i.naturalHeight * k; return px < c.left + 20 || px > c.right - 20 ? 'se sale' : [...document.querySelectorAll('.oir button,.oir p,.oye h2,.oye .largo,.oye .acciones a')].filter(e => e.checkVisibility()).find(e => { const r = e.getBoundingClientRect(); return px > r.left - 8 && px < r.right + 8 && py > r.top - 8 && py < r.bottom + 8; })?.className ?? ''; }, que === 'celular' ? JAGUAR.alto : JAGUAR.ancho); ok(!tapa, `${que}: nada tapa al jaguar (${tapa})`);
      await cierra(p, `retumbo ${que}`);
    }
  },
  async forjalma(nav) {
    // Los nombres, las etapas y los dibujos son los del juego de hoy.
    const { genera } = require('../juegos/forjalma/herramientas/portada.js'), D = saca('FORJA'), { d, datos: hoy } = await genera(nav); ok(JSON.stringify(D) === JSON.stringify(hoy), 'la fragua dice lo mismo que el juego (corre juegos/forjalma/herramientas/portada.js)');
    const iguales = 'import sys,io,base64;from PIL import Image;a=Image.open(sys.argv[1]).convert("RGBA");b=Image.open(io.BytesIO(base64.b64decode(sys.stdin.read()))).convert("RGBA");z=Image.new("RGBA",a.size);f=lambda i:Image.alpha_composite(z,i).tobytes();print(a.size==b.size and f(a)==f(b))';
    for (const [n, b] of Object.entries(d)) if (n !== 'cartel') { const f = path.join(SITIO, 'media', `forj-${n}-${D.v}.webp`); ok(fs.existsSync(f) && require('child_process').execFileSync('python3', ['-c', iguales, f], { input: b }).toString().trim() === 'True', `forj-${n} es igual a como lo dibuja el juego hoy (sube V y corre portada.js)`); }
    casa ??= await sirve(SITIO); await Promise.all([['pc', {}], ['celular', { ve: CEL, dedo: true }], ['inglés', { idioma: 'en' }], ['quieta', { quieta: true }]].map(async ([que, o]) => {
      const p = await abre(nav, { ...o, pagina: FORJ }), pidio = id => p.pidio.filter(u => u.includes(`/forj-${id}-`)).length, foto = () => p.locator('#c-fragua').evaluate(c => c.toDataURL()), lee = () => p.evaluate(() => [document.getElementById('forj-n').innerText, document.getElementById('forj-q').innerText, ...['f-etapas', 'f-elementos', 'f-familias'].map(i => [...document.getElementById(i).children].findIndex(b => b.getAttribute('aria-pressed') === 'true'))].join('|')), toca = s => o.dedo ? p.locator(s).tap() : p.locator(s).click(), en = o.idioma === 'en', nombre = (e, f, t) => [D.familias[f].st[t], en ? `${D.elementos[e].en} ${D.familias[f].en}` : `${D.familias[f].es} de ${D.elementos[e].es}`, t, e, f].join('|');
      await ver(p, '#yunque'); ok(await hasta(p, () => document.getElementById('f-familias').style.getPropertyValue('--hoja')), `${que}: llega el arma`); ok(await lee() === nombre(1, 0, 0), `${que}: empieza con la espada de fuego (${await lee()})`);
      if (que === 'quieta') { await espera(3200); ok(await lee() === nombre(1, 0, 0), 'quieta: no cambia sola'); } else ok(await hasta(p, () => document.querySelector('#f-etapas button:nth-child(2)').getAttribute('aria-pressed') === 'true', 6000), `${que}: sola, evoluciona`);
      await toca('#f-elementos button:nth-child(6)'); await toca('#f-familias button:nth-child(10)'); await toca('#f-etapas button:nth-child(1)'); ok(await lee() === nombre(5, 9, 0), `${que}: se escogen elemento, familia y etapa (${await lee()})`); ok(await hasta(p, () => document.getElementById('f-familias').style.getPropertyValue('--hoja').includes('hielo')) && pidio('hielo') && !pidio('tierra'), `${que}: solo baja el elemento escogido (${D.elementos.map(e => e.id + ' ' + pidio(e.id))})`);
      await ver(p, '#yunque'); await espera(500); const a = await foto(); for (const t of [1, 2, 0]) { await toca('#yunque'); ok(await lee() === nombre(5, 9, t), `${que}: el yunque la lleva a la etapa ${t + 1}`); if (t === 1) { await espera(400); ok(a !== await foto(), `${que}: el dibujo cambia`); } }
      await espera(3200); ok(await lee() === nombre(5, 9, 0), `${que}: después de tocarla ya no cambia sola`); await cierra(p, `forjalma ${que}`);
    }));
  },
};
async function recorre(nav, parte) { for (const n of parte ? parte.split(',') : Object.keys(PARTES)) { const t = Date.now(); await PARTES[n](nav); console.log(`  ${n}: ${((Date.now() - t) / 1000).toFixed(0)} s`); } casa?.cierra(); }

/* ---------- mide: cuadros por segundo de cada escena, en un celular cuatro veces más lento ---------- */
async function mide(nav) {
  for (const [pagina, escenas] of [['/', ['#c-fuga']], [DUCK, ['#c-atraco', '.piso:nth-child(1) canvas', '.piso:nth-child(3) canvas', '.piso:nth-child(6) canvas', '#c-salida', '#c-tren', '#c-celdas', '#c-truco', '#c-tiro', '#c-alerta']], [FORJ, ['#c-fragua']]]) {
    const p = await abre(nav, { pagina, ve: CEL, dedo: true }), c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const s of escenas) {
      await ver(p, s); await espera(800); const r = await p.evaluate(() => new Promise(listo => { const t = []; const f = ts => { t.push(ts); t[t.length - 1] - t[0] < 3000 ? requestAnimationFrame(f) : listo([(t.length - 1) * 1000 / (t[t.length - 1] - t[0]), Math.max(...t.slice(1).map((x, i) => x - t[i]))]); }; requestAnimationFrame(f); })); ok(r[0] >= 50, `${pagina} ${s}: 50 cuadros o más`); console.log(`  ${pagina} ${s}: ${r[0].toFixed(0)} cuadros por segundo; el más lento, ${r[1].toFixed(0)} ms`);
    }
    await cierra(p, 'medida');
  }
  casa.cierra();
}

/* ---------- rutas: lo que se publica (dist/), con sus direcciones, enlaces e imágenes para compartir ---------- */
async function rutas(nav) {
  const { execFileSync } = require('child_process'), D = path.join(RAIZ, 'dist'), s = await sirve(D), pide = async r => { const q = await fetch(s.url + r); return [q.status, await q.text()]; }, meta = (h, n) => h.match(new RegExp(`<meta (?:property|name)="${n}" content="([^"]*)"`))?.[1], medida = f => execFileSync('python3', ['-c', 'import sys;from PIL import Image;print(*Image.open(sys.argv[1]).size)', f]).toString().trim();
  const { JUEGOS } = await import(path.join(RAIZ, 'sitio/juegos.mjs')), ld = h => JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'], hay = u => fs.existsSync(path.join(D, new URL(u, 'https://velcoregames.com').pathname)), P = Object.fromEntries(await Promise.all(TODAS.map(async r => [r, (await pide(r))[1]])));
  ok(JSON.stringify(TODAS.filter(r => /^\/juegos\/./.test(r))) === JSON.stringify(JUEGOS.map(j => `/juegos/${j.id}/`)), 'cada juego tiene su página y su prueba (si agregaste uno, ponlo en TODAS)');
  const titulos = {}; for (const r of [...TODAS, '/duck-heist', '/duck-heist-movil', '/duck-heist-movil/?instalar', '/zafo/', '/forjalma/']) {
    const [st, h] = await pide(r); if (!ok(st === 200, `${r} responde (${st})`)) continue; if (r.includes('?')) continue; const t = h.match(/<title[^>]*>([^<]+)<\/title>/)?.[1] || '', d = meta(h, 'description') || '', i = meta(h, 'og:image');
    ok(t.length > 7 && t.length < 71 && d.length > 50 && d.length < 260, `${r}: tiene título y descripción (${t.length}, ${d.length})`); ok(!/\bbuild\b|sticks/i.test(d), `${r}: la descripción está en español`); ok(!titulos[t], `${r}: su título es solo suyo`); titulos[t] = r;
    if (new URL(i).host === 'velcoregames.com') ok(hay(i) && medida(path.join(D, new URL(i).pathname)) === '1200 630', `${r}: su imagen para compartir existe y mide 1200 por 630 (${i})`);
  }
  // Todo lo que pide cada página existe, y nada quedó guardado sin que alguien lo pida.
  const fuentes = ['sitio', 'scripts'].flatMap(c => fs.readdirSync(path.join(RAIZ, c), { recursive: true }).map(f => path.join(RAIZ, c, String(f)))).filter(f => /\.(m?js|css|html)$/.test(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n'), junto = Object.values(P).join('\n') + fuentes;
  for (const f of new Set([...Object.values(P).join('\n').matchAll(/\/media\/([\w./-]+\.\w{2,5})/g)].map(m => m[1]))) ok(fs.existsSync(path.join(D, 'media', f)), `existe media/${f}`);
  const guardado = fs.readdirSync(path.join(RAIZ, 'sitio/media'), { recursive: true }).map(String).filter(f => fs.statSync(path.join(RAIZ, 'sitio/media', f)).isFile()), COMPARTIDAS = /^(og-duck-heist-v3|og-velcoregames-v([4-8]|1[0-2]))\.jpg$/, juegos = [...fs.readdirSync(path.join(RAIZ, 'juegos/duck-heist/src'), { recursive: true }).map(f => 'juegos/duck-heist/src/' + f), 'juegos/duck-heist/index.html', 'juegos/duck-heist/movil/app.json', 'juegos/duck-heist/movil/herramientas/iconos.mjs'].map(f => path.join(RAIZ, f)).filter(f => /\.(tsx?|css|html|json|mjs)$/.test(f) && fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('');
  const sobran = guardado.filter(f => !junto.includes(path.basename(f)) && !juegos.includes(path.basename(f)) && !junto.includes(path.basename(f).replace(/-chica\.webp$|\.webp$/, '')) && !/^(pixel\/(piso-\d|paisaje-\d|truco-\w+|arte)-v|mdu-carta-|zafo\/modo-|forjalma\/mapa-|forj-(forja|fuego|agua|natura|rayo|hielo|tierra|viento|luz|sombra|yunque)-v)/.test(f) && !COMPARTIDAS.test(f)); ok(!sobran.length, `no quedan archivos que nadie usa (${sobran.join(', ')})`);
  ok(!['index.html.bak', 'juegos.mjs', 'piezas.mjs', 'codigo', 'estilo', 'paginas'].some(f => fs.existsSync(path.join(D, f))), 'no se publica nada de lo que arma la página');
  // Anclas, enlaces y datos para buscadores de cada página.
  for (const r of TODAS) { const h = P[r], ids = [...h.matchAll(/<\w[^>]*\sid="([^"]+)"/g)].map(m => m[1]); ok(new Set(ids).size === ids.length, `${r}: ningún id repetido (${ids.filter((x, i) => ids.indexOf(x) !== i)})`);
    for (const a of new Set([...h.matchAll(/href="#([^"]+)"/g)].map(m => m[1]))) ok(ids.includes(a) || h.includes(`<symbol id="${a}"`), `${r}: existe #${a}`);
    for (const u of new Set([...h.matchAll(/(?:href|data-cel)="(?:https:\/\/velcoregames\.com)?(\/[^"#]*)(?:#([^"]*))?"/g)].filter(m => !m[1].startsWith('//')).map(m => m[1] + (m[2] ? '#' + m[2] : '')))) { const [ruta, ancla] = u.split('#'), [st, t] = await pide(ruta); ok(st === 200 && (!ancla || t.includes(`id="${ancla}"`)), `${r}: el enlace ${u} responde`); }
    ok(h.includes(`<link rel="canonical" href="https://velcoregames.com${r}">`) && ld(h).length > 1, `${r}: dice cuál es su dirección y trae datos para buscadores`); }
  for (const j of JUEGOS) { const x = ld(P[`/juegos/${j.id}/`]).find(x => [x['@type']].flat().includes('VideoGame')); ok(x && x.name === j.completo && String(x.offers?.price) === '0' && !x.aggregateRating && (!x.image?.startsWith?.('https://velcoregames.com') || hay(x.image)), `${j.nombre}: sus datos para buscadores dicen lo cierto`); ok(P['/'].includes(`href="/juegos/${j.id}/"`) && P['/juegos/'].includes(`href="/juegos/${j.id}/"`), `${j.nombre}: está en el inicio y en el catálogo`); }
  const mapa = [...(await pide('/sitemap.xml'))[1].matchAll(/<loc>https:\/\/velcoregames\.com([^<]*)<\/loc>/g)].map(m => m[1]); for (const r of [...TODAS, '/duck-heist', '/duck-heist-movil', '/zafo/', '/forjalma/']) ok(mapa.includes(r), `el mapa del sitio trae ${r}`); for (const r of mapa) ok((await pide(r))[0] === 200, `y ${r} del mapa responde`);
  // El botón de jugar lleva a la versión de cada aparato, y de verdad abre el juego.
  for (const [que, o, va] of [['pc', { viewport: PC }, '/duck-heist'], ['celular', { viewport: CEL, hasTouch: true, isMobile: true }, '/duck-heist-movil']]) { const c = await nav.newContext(o), p = await c.newPage(), err = []; p.on('pageerror', e => /ViewTransition opt-in/.test(e.message) || err.push(e.message)); /* Chrome lo dice al pasar a una página sin transición: no afecta nada */ for (const r of ['/', DUCK]) { await p.goto(s.url + r); await espera(400); const l = await p.$$eval('[data-cel]', a => a.map(x => new URL(x.href).pathname)); ok(l.length > 0 && l.every(x => x === va), `${que}: en ${r} los ${l.length} botones de jugar llevan a ${va} (${[...new Set(l)]})`); }
    await p.locator('main [data-cel]:visible').first().click(); ok(await hasta(p, () => document.querySelector('canvas,#root *'), 8000) && new URL(p.url()).pathname.replace(/\/$/, '') === va, `${que}: y abre el juego (${p.url()})`);
    await p.goto(s.url + '/404.html'); await espera(700); ok(await p.locator('#c').evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, k = new Set(); for (let i = 0; i < d.length; i += 4 * 499) k.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return k.size > 8; }), `${que}: la página de dirección equivocada dibuja su piso`); ok(!err.length, `${que}: sin errores (${err})`); await c.close(); }
  // ECA ya no existe en ningún lado, y las direcciones cortas llevan a donde deben.
  ok(!/\bECA\b|\/eca\b/.test(Object.values(P).join('') + fs.readFileSync(path.join(D, 'sitemap.xml'), 'utf8') + fs.readFileSync(path.join(D, 'routes.json'), 'utf8')) && !fs.existsSync(path.join(D, 'eca')), 'no queda nada de ECA');
  const appZafo = JSON.parse(fs.readFileSync(path.join(RAIZ, 'juegos/zafo/app.json'), 'utf8'));
  const reglas = [...fs.readFileSync(path.join(D, '.htaccess'), 'utf8').matchAll(/^RedirectMatch 30[12] (\S+) (\S+)$/gm)].map(m => [new RegExp(m[1]), m[2]]), va = r => { const [x, a] = reglas.find(([x]) => x.test(r)) ?? []; return x && r.replace(x, a); };
  for (const [r, a] of [['/retumbo', 'https://retumbo.velcoregames.com/'], ['/retumbo/', 'https://retumbo.velcoregames.com/'], ['/eca', 'https://velcoregames.com/'], ['/eca/', 'https://velcoregames.com/'], ['/', undefined], ['/duck-heist', undefined], ['/zafo/', undefined], ['/me-debes-una/', undefined], ['/me-debes-una/sw.js', undefined], ['/me-debes-una/descargas/me-debes-una-1.2.apk', 'https://velcoregames.com/zafo/?instalar'], ['/me-debes-una/enlace-v1.jpg', 'https://velcoregames.com/zafo/enlace-v3.jpg'], ['/zafo/enlace-v2.jpg', 'https://velcoregames.com/zafo/enlace-v3.jpg'], ['/zafo/enlace-v3.jpg', undefined], ['/me-debes-una/icono-v2-192.png', 'https://velcoregames.com/zafo/icono-v3-192.png'], ['/zafo/icono-v2-completo-512.png', 'https://velcoregames.com/zafo/icono-v3-completo-512.png'], ['/me-debes-una/icono-v3-192.png', 'https://velcoregames.com/zafo/icono-v3-192.png'], ['/zafo/icono-v3-192.png', undefined], ['/zafo/descargas/zafo-1.4.apk', `https://velcoregames.com/zafo/descargas/${appZafo.archivo}`], [`/zafo/descargas/${appZafo.archivo}`, undefined], ['/me-debes-una/aviso-v1.png', 'https://velcoregames.com/zafo/aviso-v2.png'], ['/zafo/aviso-v2.png', undefined], ['/me-debes-una/descargas/zafo-1.3.apk', 'https://velcoregames.com/zafo/descargas/zafo-1.3.apk'], ['/media/retumbo-partida-v1.mp4', undefined]]) ok(va(r) === a, `${r} ${a ? 'lleva a ' + a : 'se queda donde está'} (${va(r)})`);
  // Una sola versión: la ficha de cada juego con app, sus datos para buscadores, lo publicado y el archivo de la app dicen el mismo número.
  for (const [n, pag, casa, carpeta] of [['Zafo', ZAFO, '/zafo/', 'zafo'], ['Duck Heist', DUCK, '/duck-heist-movil/', 'duck-heist/movil']]) {
    const a = JSON.parse(fs.readFileSync(path.join(RAIZ, 'juegos', carpeta, 'app.json'), 'utf8')), pub = JSON.parse((await pide(casa + 'version.json'))[1]), f = ld(P[pag]).find(x => [x['@type']].flat().includes('VideoGame'));
    ok(pub.version === a.nombre && pub.app?.nombre === a.nombre && f.softwareVersion === a.nombre && P[pag].includes(`${a.nombre} en ${n === 'Zafo' ? 'navegador y app' : 'PC y Android'}`) && P[pag].includes(`Versión ${a.nombre}`) && (await pide(`${casa}descargas/${pub.app?.archivo}`))[0] === 200, `${n}: todo dice la ${a.nombre} (${pub.version}, ${pub.app?.nombre}, ${f.softwareVersion})`);
    const vieja = `${casa}descargas/${n === 'Zafo' ? 'zafo-1.3' : 'duck-heist-1.1'}.apk`; ok(va(vieja) === `https://velcoregames.com${casa}descargas/${a.archivo}` && va(`${casa}descargas/${a.archivo}`) === undefined, `${n}: un enlace a una app anterior baja la de ahora (${va(vieja)})`);
  }
  { // Forjalma, igual: la ficha, lo publicado y la app dicen el mismo número, y un enlace a un APK anterior baja el de ahora.
    const app = JSON.parse(fs.readFileSync(path.join(RAIZ, 'juegos/forjalma/app.json'), 'utf8')), v = JSON.parse((await pide('/forjalma/version.json'))[1]), h = P['/juegos/forjalma/'], f = ld(h).find(x => [x['@type']].flat().includes('VideoGame')); ok(v.version === app.nombre && v.app?.nombre === app.nombre && f.softwareVersion === app.nombre && h.includes(`${app.nombre} en PC y Android`) && h.includes(`Versión ${app.nombre}`) && (await pide(`/forjalma/descargas/${v.app?.archivo}`))[0] === 200, `Forjalma: todo dice la ${app.nombre} (${v.version}, ${v.app?.nombre}, ${f.softwareVersion})`);
    ok(va('/forjalma/descargas/forjalma-0.9.apk') === `https://velcoregames.com/forjalma/descargas/${app.archivo}` && va(`/forjalma/descargas/${app.archivo}`) === undefined, 'Forjalma: un APK anterior baja el de ahora');
  }
  { // Chiripa, igual, y su app es la que el sitio reconoce.
    const app = JSON.parse(fs.readFileSync(path.join(RAIZ, 'juegos/chiripa/app.json'), 'utf8')), v = JSON.parse((await pide('/chiripa/version.json'))[1]), h = P[CHI], f = ld(h).find(x => [x['@type']].flat().includes('VideoGame')); ok(v.version === app.nombre && v.app?.nombre === app.nombre && f.softwareVersion === app.nombre && h.includes(`${app.nombre} en PC y Android`) && h.includes(`Versión ${app.nombre}`) && (await pide(`/chiripa/descargas/${v.app?.archivo}`))[0] === 200, `Chiripa: todo dice la ${app.nombre} (${v.version}, ${v.app?.nombre}, ${f.softwareVersion})`);
    ok(va('/chiripa/descargas/chiripa-0.9.apk') === `https://velcoregames.com/chiripa/descargas/${app.archivo}` && va(`/chiripa/descargas/${app.archivo}`) === undefined, 'Chiripa: un APK anterior baja el de ahora'); ok(JSON.parse((await pide('/.well-known/assetlinks.json'))[1]).some(x => x.target.package_name === 'com.velcoregames.chiripa'), 'Chiripa: el sitio reconoce su app'); ok((await pide('/chiripa/'))[0] === 200, 'Chiripa: abre en su dirección');
  }
  { // Migajas, igual.
    const app = JSON.parse(fs.readFileSync(path.join(RAIZ, 'juegos/migajas/app.json'), 'utf8')), v = JSON.parse((await pide('/migajas/version.json'))[1]), h = P[MIG], f = ld(h).find(x => [x['@type']].flat().includes('VideoGame')); ok(v.version === app.nombre && v.app?.nombre === app.nombre && f.softwareVersion === app.nombre && h.includes(`${app.nombre} en PC y Android`) && h.includes(`Versión ${app.nombre}`) && (await pide(`/migajas/descargas/${v.app?.archivo}`))[0] === 200, `Migajas: todo dice la ${app.nombre} (${v.version}, ${v.app?.nombre}, ${f.softwareVersion})`);
    ok(va('/migajas/descargas/migajas-0.9.apk') === `https://velcoregames.com/migajas/descargas/${app.archivo}` && va(`/migajas/descargas/${app.archivo}`) === undefined, 'Migajas: un APK anterior baja el de ahora'); ok(JSON.parse((await pide('/.well-known/assetlinks.json'))[1]).some(x => x.target.package_name === 'com.velcoregames.migajas'), 'Migajas: el sitio reconoce su app'); ok((await pide('/migajas/'))[0] === 200, 'Migajas: abre en su dirección');
  }
  // Zafo se llamaba Me Debes Una: su dirección de antes abre la misma página, y para los buscadores y las redes ya es la nueva.
  const [ze, zafo] = await pide('/zafo/'), [ae, antes2] = await pide('/me-debes-una/'), man = async r => { const m = JSON.parse((await pide(r + 'manifest.webmanifest'))[1]); return [m.name, m.id, m.start_url, m.scope].join(' '); };
  ok(ze === 200 && ae === 200 && antes2.replace('href="/me-debes-una/manifest', 'href="/zafo/manifest') === zafo && antes2.includes('rel="canonical" href="https://velcoregames.com/zafo/"'), 'la dirección de antes de Zafo es la misma página');
  ok(await man('/zafo/') === 'Zafo /zafo/ /zafo/ /zafo/' && await man('/me-debes-una/') === 'Zafo /me-debes-una/ /me-debes-una/ /me-debes-una/', 'cada dirección de Zafo tiene su manifiesto'); for (const f of ['sw.js', 'version.json']) ok((await pide('/zafo/' + f))[1] === (await pide('/me-debes-una/' + f))[1], `las dos direcciones de Zafo tienen el mismo ${f}`);
  // El nombre de antes de Zafo solo sale donde se cuenta el cambio (y en el buscador, para quien lo busque así).
  ok(!/Me Debes Una/i.test(P['/'].replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '') + zafo), 'el nombre de antes ya no sale en el inicio ni en la página del juego');
  const enlaces = Object.values(P).flatMap(h => [...h.matchAll(/href="(https:\/\/retumbo\.velcoregames\.com\/[^"]*)"/g)].map(m => m[1])); ok(enlaces.length > 4 && enlaces.every(e => /\.com\/(\?instalar)?$/.test(e)) && P[RET].includes('?instalar'), `los enlaces de RETUMBO van a su dirección (${[...new Set(enlaces)]})`);
  s.cierra();
}

(async () => {
  const nav = await chromium.launch(), t0 = Date.now();
  try {
    SITIO ??= await arma(); PAGINA = TODAS.map(lee).join('\n'); SIN_ETIQUETAS = lee(DUCK).replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    await ({ datos, recorre, mide, rutas }[QUE])(nav, PARTE); } catch (e) { ok(false, `se detuvo: ${e.stack.slice(0, 900)}`); }
  await nav.close(); for (const d of basura) fs.rmSync(d, { recursive: true, force: true }); console.log(`${QUE}${PARTE ? ' ' + PARTE : ''}: ${bien} bien, ${fallas.length} mal (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fallas.length ? 1 : 0);
})();
