// Comprueba la app de celular de Duck Heist: lo que se publica para instalarla, la pantalla de instalar, jugar sin internet y el botón Atrás.
//   npm run build && NODE_PATH=$(npm root -g) node tools/movil_prueba.cjs
// Con ANDROID_HOME revisa también el APK: firma, dirección, orientación y permisos.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), http = require('http'), path = require('path');

const DIST = path.join(__dirname, '../../../dist'), JUEGO = '/duck-heist-movil/';
/** La app al día: con un número menor, el juego pide actualizarla. */
const APP = `app=${JSON.parse(fs.readFileSync(path.join(__dirname, '../movil/app.json'))).codigo}`;
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.apk': 'application/vnd.android.package-archive' };
const UA = {
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
};
const lee = r => fs.readFileSync(path.join(DIST, r));
const json = r => JSON.parse(lee(r).toString());

/** El sitio ya compilado, servido como el hosting. `cambia` reemplaza archivos para imitar otra versión publicada. */
async function sitio() {
  const cambia = {}, s = http.createServer((q, r) => {
    const ruta = decodeURIComponent(q.url.split('?')[0]), archivo = path.join(DIST, ruta);
    if (cambia[ruta] !== undefined) { r.writeHead(200, { 'content-type': TIPO[path.extname(ruta)] ?? TIPO['.html'], 'cache-control': 'no-cache' }); return r.end(cambia[ruta]); }
    if (!ruta.endsWith('/') && fs.existsSync(archivo) && fs.statSync(archivo).isDirectory()) { r.writeHead(301, { location: ruta + '/' }); return r.end(); }
    const f = ruta.endsWith('/') ? path.join(archivo, 'index.html') : archivo;
    if (!fs.existsSync(f)) { r.writeHead(404, { 'content-type': TIPO['.html'] }); return r.end('no existe'); }
    r.writeHead(200, { 'content-type': TIPO[path.extname(f)] ?? 'application/octet-stream', 'cache-control': /-[\w-]{8}\.\w+$/.test(f) ? 'max-age=31536000' : 'no-cache' }); r.end(fs.readFileSync(f));
  });
  await new Promise(l => s.listen(0, '127.0.0.1', l));
  return { url: `http://localhost:${s.address().port}`, cambia, cierra: () => s.close() };
}

const igual = (a, b, que) => { if (a !== b) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y es ${JSON.stringify(a)}`); };
const cierto = (v, que) => { if (!v) throw new Error(que); };

async function celular(nav, { ua = 'android', compu = false, sesion, invitado = true, parado = false } = {}) {
  const c = await nav.newContext(compu ? { viewport: { width: 1280, height: 720 } } : { viewport: parado ? { width: 390, height: 844 } : { width: 844, height: 390 }, hasTouch: true, isMobile: true, userAgent: UA[ua] });
  await c.addInitScript(({ sesion, invitado }) => {
    if (sesion) { localStorage.setItem('vg_account_session_v2', JSON.stringify(sesion)); localStorage.setItem('vg_local_owner_duck-heist', sesion.userId); }
    else if (invitado) (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now())));
  }, { sesion, invitado });
  c.setDefaultTimeout(8000); const p = await c.newPage(); p.errores = []; p.on('pageerror', e => p.errores.push(e.message));
  return p;
}
const guarida = p => p.waitForSelector('.mn-guarida', { timeout: 12000 });
const id = (p, x) => p.locator('[data-capa]').last().locator(`[data-id="${x}"]`).first();
/** Atrás, como lo aprieta una persona: cuando la app ya guardó su paso (lo hace en el siguiente cuadro) o, en la guarida, cuando ya lo quitó. */
const atras = async (p, enGuarida = false) => { await p.waitForFunction(g => !!history.state?.dh !== g, enGuarida, { timeout: 12000 }); await p.goBack(); };
const instalar = p => p.locator('.mv-app');
const ventana = p => p.locator('.mn-ventana');
const AJENAS = require('../src/menus/ajenas.json');
/** Regresar al juego desde otra app o pestaña: ahí revisa si hay versión nueva. */
const vuelve = async p => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(500); };
/** El guardado para jugar sin internet ya terminó. */
const guardado = p => p.evaluate(() => navigator.serviceWorker.ready.then(async r => { while (r.installing || r.waiting) await new Promise(l => setTimeout(l, 50)); while (!navigator.serviceWorker.controller) await new Promise(l => setTimeout(l, 50)); }));
async function entrar(p) {
  await id(p, 'atraco').tap(); await id(p, 'entrar').tap();
  await p.waitForFunction(() => !document.querySelector('[data-capa]'), null, { timeout: 10000 });
  for (let n = 0; n < 12 && !(await p.locator('.pt-dedos').count()); n++) { await p.touchscreen.tap(420, 120); await p.waitForTimeout(400); }
  cierto(await p.locator('.pt-dedos').count(), 'no empezó la partida');
}

const PRUEBAS = {
  'solo Duck Heist Móvil lleva manifiesto': async () => {
    cierto(lee('duck-heist-movil/index.html').includes('<link rel="manifest" href="/duck-heist-movil/manifest.webmanifest"'), 'falta el manifiesto');
    for (const r of ['duck-heist/index.html', 'index.html']) cierto(!/rel="manifest"|web-app-capable/.test(lee(r).toString()), `${r} no debería ser instalable`);
  },
  'el manifiesto y sus iconos': async () => {
    const m = json('duck-heist-movil/manifest.webmanifest');
    for (const k of ['id', 'start_url', 'scope']) igual(m[k], JUEGO, k);
    igual(m.name, 'Duck Heist', 'nombre'); igual(m.display, 'fullscreen', 'pantalla'); igual(m.orientation, 'landscape', 'orientación');
    cierto(m.icons.some(i => i.purpose === 'maskable'), 'falta el icono que se puede recortar');
    for (const i of m.icons) { const b = lee(i.src); igual(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes, i.src); }
  },
  'el APK publicado es el de app.json': async () => {
    const a = JSON.parse(fs.readFileSync(path.join(__dirname, '../movil/app.json')));
    igual(JSON.stringify(json('duck-heist-movil/version.json').app), JSON.stringify(a), 'version.json');
    cierto(lee(`duck-heist-movil/descargas/${a.archivo}`).length > 1e5, 'el APK está vacío');
    igual(fs.readdirSync(path.join(DIST, 'duck-heist-movil/descargas')).length, 1, 'APK publicados');
  },
  'el APK por dentro': async () => {
    const sdk = process.env.ANDROID_HOME; if (!sdk) return 'sin ANDROID_HOME, no se revisó';
    const bt = path.join(sdk, 'build-tools', fs.readdirSync(path.join(sdk, 'build-tools')).sort().pop()), a = JSON.parse(fs.readFileSync(path.join(__dirname, '../movil/app.json')));
    const apk = path.join(DIST, 'duck-heist-movil/descargas', a.archivo), corre = (q, ...x) => execFileSync(path.join(bt, q), x, { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    const huella = /SHA-256 digest: ([0-9a-f]{64})/.exec(corre('apksigner', 'verify', '--print-certs', apk))[1].toUpperCase().match(/../g).join(':');
    const enlaces = json('.well-known/assetlinks.json'), mio = enlaces.find(x => x.target.package_name === 'com.velcoregames.duckheist');
    igual(mio?.target.sha256_cert_fingerprints.join(), huella, 'huella de la firma');
    cierto(enlaces.some(x => x.target.package_name === 'com.velcoregames.medebesuna'), 'se perdió la huella de Zafo');
    const q = corre('aapt2', 'dump', 'badging', apk);
    cierto(q.includes(`package: name='com.velcoregames.duckheist' versionCode='${a.codigo}' versionName='${a.nombre}'`), 'paquete o versión');
    cierto(/minSdkVersion:'24'/.test(q) && /application-label:'Duck Heist'/.test(q) && !/debuggable/.test(q), 'versión mínima, nombre o modo de prueba');
    igual([...q.matchAll(/uses-permission: name='([^']+)'/g)].map(x => x[1]).filter(x => !x.startsWith('com.velcoregames.duckheist.')).join(), '', 'permisos');
    const m = corre('aapt2', 'dump', 'xmltree', '--file', 'AndroidManifest.xml', apk);
    cierto(/SCREEN_ORIENTATION[\s\S]{0,160}"landscape"/.test(m), 'no abre acostada'); cierto(/pathPrefix[^\n]*"\/duck-heist-movil"/.test(m), 'los enlaces del juego no abren la app');
  },
  'Android con oferta del navegador': async (nav, s) => {
    const p = await celular(nav); await p.goto(s.url + JUEGO + '?instalar'); await instalar(p).waitFor();
    igual(new URL(p.url()).search, '', 'dirección limpia');
    igual(await p.getByRole('button', { name: 'Instalar', exact: true }).count(), 0, 'botón de instalar sin oferta');
    await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.pedida = 1; }; window.dispatchEvent(e); });
    await p.getByRole('button', { name: 'Instalar', exact: true }).tap(); igual(await p.evaluate(() => window.pedida), 1, 'pidió instalar');
  },
  'Android sin oferta: APK y menú del navegador': async (nav, s) => {
    const p = await celular(nav); await p.goto(s.url + JUEGO + '?instalar'); const apk = p.getByRole('link', { name: /Descargar el APK/ }); await apk.waitFor();
    const r = await p.request.get(s.url + await apk.getAttribute('href')); igual(r.status(), 200, 'descarga'); igual(r.headers()['content-type'], TIPO['.apk'], 'tipo de archivo');
    cierto((await instalar(p).textContent()).includes('Agregar a pantalla de inicio'), 'no dice cómo hacerlo desde el menú');
    await p.getByRole('button', { name: 'Jugar en el navegador' }).tap(); await guarida(p); igual(await instalar(p).count(), 0, 'pantalla de instalar');
  },
  'iPhone: tres pasos y nada de APK': async (nav, s) => {
    const p = await celular(nav, { ua: 'iphone', parado: true }); await p.goto(s.url + JUEGO + '?instalar'); await instalar(p).waitFor();
    igual(await p.locator('.mv-pasos li').count(), 3, 'pasos'); igual(await p.getByText('APK').count(), 0, 'menciones del APK');
  },
  'todo cabe y se puede tocar': async (nav, s) => {
    for (const parado of [false, true]) for (const ua of ['android', 'iphone']) {
      const p = await celular(nav, { ua, parado }); await p.goto(s.url + JUEGO + '?instalar'); await instalar(p).waitFor(); if (ua === 'android') await p.getByRole('link', { name: /APK/ }).waitFor();
      const mal = await p.evaluate(() => { const f = document.querySelector('.mv-app'), r = []; if (document.querySelector('.vg-account-page').scrollWidth > innerWidth) r.push('se sale de lado');
        for (const b of f.querySelectorAll('button,a')) { const q = b.getBoundingClientRect(); if (q.height < 44) r.push(`${b.textContent} mide ${q.height}`); if (q.bottom > innerHeight || q.top < 0) r.push(`${b.textContent} queda fuera`); } return r; });
      igual(mal.join(), '', `${ua} ${parado ? 'de pie' : 'acostado'}`); await p.context().close();
    }
  },
  'en computadora y ya instalada no se ofrece': async (nav, s) => {
    let p = await celular(nav, { compu: true }); await p.goto(s.url + JUEGO + '?instalar'); await guarida(p); igual(await instalar(p).count(), 0, 'pantalla en computadora');
    p = await celular(nav); await p.goto(s.url + JUEGO + `?instalar&${APP}`); await guarida(p); igual(await instalar(p).count(), 0, 'pantalla en la app'); igual(new URL(p.url()).search, '', 'dirección limpia');
    await p.reload(); await guarida(p); await id(p, 'ajustes').tap(); await id(p, 'pestana-pantalla').tap();
    igual(await id(p, 'instalar').count(), 0, 'renglón de instalar'); igual(await id(p, 'fullscreen').count(), 0, 'interruptor de pantalla completa');
  },
  'desde Ajustes se llega a instalar y se regresa': async (nav, s) => {
    const p = await celular(nav); await p.goto(s.url + JUEGO); await guarida(p); await id(p, 'ajustes').tap(); await id(p, 'pestana-pantalla').tap(); await id(p, 'instalar').tap(); await instalar(p).waitFor();
    await p.getByRole('button', { name: 'Jugar en el navegador' }).tap(); await guarida(p);
    const c = await celular(nav, { compu: true }); await c.goto(s.url + '/duck-heist/'); await guarida(c); await id(c, 'ajustes').click(); await id(c, 'pestana-pantalla').click(); igual(await id(c, 'instalar').count(), 0, 'renglón en la versión de computadora');
  },
  'una sola versión en PC, celular y app': async (nav, s) => {
    const { revisa } = await import('../movil/herramientas/version.mjs'), v = json('duck-heist-movil/version.json'), a = JSON.parse(fs.readFileSync(path.join(__dirname, '../movil/app.json')));
    igual(revisa().join('\n'), '', 'version.mjs'); cierto(/^\d+\.\d+\.\d+$/.test(a.nombre), `la versión lleva tres números y es ${a.nombre}`); igual(v.version, a.nombre, 'número del juego publicado'); igual(v.app.nombre, a.nombre, 'número de la app publicada');
    for (const r of ['duck-heist', 'duck-heist-movil']) { const h = lee(`${r}/index.html`).toString(); cierto(v.web && v.web.split(' ').every(f => h.includes(`/assets/${f}"`)), `${r} no carga lo que dice version.json (${v.web})`); }
    for (const compu of [true, false]) {
      const p = await celular(nav, { compu }); await p.goto(s.url + (compu ? '/duck-heist/' : JUEGO)); await guarida(p); await id(p, 'cuenta')[compu ? 'click' : 'tap']();
      igual(await p.locator('.mn-version').innerText(), `Versión ${a.nombre}`, compu ? 'Ajustes en PC' : 'Ajustes en celular'); await p.waitForTimeout(400); igual(await ventana(p).count(), 0, 'aviso con todo al día');
      const q = await celular(nav, { compu, invitado: false }); await q.goto(s.url + (compu ? '/duck-heist/' : JUEGO)); igual(await q.locator('.vg-account-version').innerText(), `Versión ${a.nombre}`, 'pantalla de entrar');
    }
  },
  'la app vieja pide actualizarse cada vez que se abre': async (nav, s) => {
    const v = json('duck-heist-movil/version.json'), vieja = `?app=${v.app.codigo}`, apk = JUEGO + 'descargas/duck-heist-0.9.9.apk';
    s.cambia[JUEGO + 'version.json'] = JSON.stringify({ ...v, version: '0.9.9', web: 'otra', app: { codigo: v.app.codigo + 1, nombre: '0.9.9', archivo: 'duck-heist-0.9.9.apk' } }); s.cambia[apk] = 'app nueva';
    const p = await celular(nav), pide = () => p.getByRole('heading', { name: 'Actualiza la app' }).waitFor();
    await p.goto(s.url + JUEGO + vieja); await pide(); cierto((await ventana(p).textContent()).includes('Ya salió la 0.9.9.'), 'no dice cuál salió');
    igual(await p.getByText('Hay una versión nueva').count(), 0, 'primero la app');
    // Más tarde: ese rato ya no insiste con la app. Sigue el juego, que sí puede ponerse al día.
    await p.waitForTimeout(150); await id(p, 'cancelar').tap(); await p.getByRole('heading', { name: 'Hay una versión nueva' }).waitFor(); await id(p, 'cancelar').tap(); await guarida(p); await vuelve(p); igual(await ventana(p).count(), 0, 'aviso repetido');
    await id(p, 'cuenta').tap(); await id(p, 'actualizar-app').waitFor(); igual(await id(p, 'actualizar-app').innerText(), 'Actualiza la app a la 0.9.9', 'Ajustes');
    let baja = p.waitForEvent('download'); await id(p, 'actualizar-app').tap(); igual(new URL((await baja).url()).pathname, apk, 'descarga desde Ajustes');
    await p.goto(s.url + JUEGO + vieja); await pide(); baja = p.waitForEvent('download'); await id(p, 'aceptar').tap(); igual(new URL((await baja).url()).pathname, apk, 'descarga'); igual(p.errores.join(), '', 'errores');
    s.cambia[JUEGO + 'version.json'] = JSON.stringify({ ...v, app: { codigo: v.app.codigo + 1, nombre: '0.9.9', archivo: 'duck-heist-0.9.9.apk' } });
    for (const [q, que] of [[`?app=${v.app.codigo + 1}`, 'la app al día'], ['', 'el navegador']]) { const o = await celular(nav); await o.goto(s.url + JUEGO + q); await guarida(o); await vuelve(o); igual(await ventana(o).count(), 0, `aviso en ${que}`); }
  },
  'quien tiene el juego abierto se entera de la versión nueva': async (nav, s) => {
    const v = json('duck-heist-movil/version.json'), sale = h => { s.cambia[JUEGO + 'version.json'] = JSON.stringify({ ...v, version: '0.9.9', web: h }); };
    for (const compu of [true, false]) {
      delete s.cambia[JUEGO + 'version.json']; const p = await celular(nav, { compu }), aviso = () => p.getByRole('heading', { name: 'Hay una versión nueva' }).waitFor({ timeout: 5000 }), que = compu ? 'PC' : 'celular';
      await p.goto(s.url + (compu ? '/duck-heist/' : JUEGO)); await guarida(p); await vuelve(p); igual(await ventana(p).count(), 0, `${que}: aviso con todo al día`);
      sale('una'); await vuelve(p); await aviso(); cierto((await ventana(p).textContent()).includes('Es la 0.9.9.'), `${que}: no dice cuál es`);
      // Más tarde: no insiste con esa; con otra más nueva, sí.
      await p.waitForTimeout(150); if (compu) await p.keyboard.press('Escape'); else await id(p, 'cancelar').tap(); await guarida(p); await vuelve(p); igual(await ventana(p).count(), 0, `${que}: insiste después de "Más tarde"`);
      // A media partida se espera: sale hasta regresar a la guarida.
      if (compu) { await p.keyboard.press('Enter'); await id(p, 'entrar').waitFor(); await id(p, 'entrar').click(); } else { await id(p, 'atraco').tap(); await id(p, 'entrar').tap(); }
      await p.waitForFunction(() => !document.querySelector('[data-capa]'), null, { timeout: 10000 }); sale('dos'); await vuelve(p); await p.waitForTimeout(1500); igual(await p.getByText('Hay una versión nueva').count(), 0, `${que}: aviso a media partida`);
      await p.waitForFunction(() => { window.dispatchEvent(new Event('blur')); return document.querySelector('.mn-pausa'); }, null, { polling: 300, timeout: 15000 }); await p.waitForTimeout(500); await id(p, 'salir')[compu ? 'click' : 'tap'](); await p.waitForTimeout(150); await id(p, 'aceptar')[compu ? 'click' : 'tap'](); await aviso();
      await p.waitForTimeout(150); const carga = p.waitForEvent('load'); if (compu) await p.keyboard.press('Enter'); else await id(p, 'aceptar').tap(); await carga; await guarida(p); await vuelve(p); igual(await ventana(p).count(), 0, `${que}: aviso después de actualizar`); igual(p.errores.join(), '', `${que}: errores`); await p.context().close();
    }
  },
  'cada cosa en su lugar: la PC habla de la PC, el celular del celular y la app de la app': async (nav, s) => {
    const mal = [], lee_ = async (p, lado, donde) => { const t = await p.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('[aria-label],[title],[placeholder]')].filter(x => x.checkVisibility()).flatMap(x => ['aria-label', 'title', 'placeholder'].map(k => x.getAttribute(k) ?? ''))].join(' | ')), x = t.match(RegExp(AJENAS[lado])); if (x) mal.push(`${lado}, ${donde}: «${t.slice(Math.max(0, x.index - 40), x.index + 40).replace(/\s+/g, ' ')}»`); };
    await Promise.all(['pc', 'celular', 'app'].map(async lado => {
      const compu = lado === 'pc', casa = s.url + (compu ? '/duck-heist/' : JUEGO), con = lado === 'app' ? `?${APP}` : '', toca = async (p, x) => { await p.waitForTimeout(200); await id(p, x)[compu ? 'click' : 'tap'](); }; // al cambiar de pantalla, el juego ignora un instante los toques dobles
      const q = await celular(nav, { compu, invitado: false }); await q.goto(casa + con); await q.locator('.vg-acceso-invitado').waitFor(); await lee_(q, lado, 'entrada'); await q.context().close();
      const p = await celular(nav, { compu }); await p.goto(casa + con); await guarida(p); await lee_(p, lado, 'guarida');
      for (const x of ['pantalla', 'comodidad', 'cuenta']) { await toca(p, 'ajustes'); await toca(p, `pestana-${x}`); await p.waitForTimeout(200); await lee_(p, lado, `Ajustes, ${x}`); }
      await toca(p, 'volver'); await guarida(p); await toca(p, 'como'); await p.waitForTimeout(300); await lee_(p, lado, 'Cómo jugar'); await toca(p, 'volver'); await guarida(p);
      await toca(p, 'amigos'); await id(p, 'abrir').waitFor(); await lee_(p, lado, 'Con amigos'); await p.goto(casa + '?juntos'); await p.locator('.jt-codigo').waitFor(); await lee_(p, lado, 'entrar a una sala');
      await p.goto(casa); await guarida(p); await toca(p, 'amigos'); await toca(p, 'abrir'); await p.waitForSelector('.jt-sala', { timeout: 20000 }); await p.waitForTimeout(400); await lee_(p, lado, 'la sala'); await p.goto(casa); await guarida(p);
      await toca(p, 'atraco'); await toca(p, 'entrar'); await p.waitForFunction(() => !document.querySelector('[data-capa]'), null, { timeout: 10000 }); for (let n = 0; n < 6; n++) { await p.waitForTimeout(500); await lee_(p, lado, 'la partida'); if (compu) await p.keyboard.press('Enter'); else await p.touchscreen.tap(420, 120); } igual(p.errores.join(), '', `${lado}: errores`); await p.context().close();
    }));
    igual([...new Set(mal)].join('\n'), '', 'textos fuera de lugar');
  },
  'sin internet, como invitado': async (nav, s) => {
    const p = await celular(nav); await p.goto(s.url + JUEGO); await guarida(p); await guardado(p);
    await p.context().setOffline(true); await p.reload(); await guarida(p); const letra = await p.evaluate(() => document.fonts.load("20px 'Jersey 15'").then(x => x.length)); cierto(letra, 'no cargó la letra'); await entrar(p); igual(p.errores.join(), '', 'errores');
  },
  'sin internet, con cuenta': async (nav, s) => {
    const sesion = { userId: 'prueba', email: 'pato@prueba.mx', username: 'PatoPrueba', accessToken: 'a', refreshToken: 'b', expiresAt: Date.now() + 36e5 };
    const p = await celular(nav); await p.goto(s.url + JUEGO); await guarida(p); await guardado(p); await p.evaluate(x => { localStorage.setItem('duckheist_marca', 'mia'); localStorage.removeItem('vg_guest_duck-heist'); localStorage.setItem('vg_account_session_v2', x); localStorage.setItem('vg_local_owner_duck-heist', 'prueba'); }, JSON.stringify(sesion));
    const q = await p.context().newPage(); await q.addInitScript(() => localStorage.removeItem('vg_guest_duck-heist')); await p.context().setOffline(true); await q.goto(s.url + JUEGO); await guarida(q);
    cierto((await q.locator('[data-id=cuenta]').textContent()).includes('PatoPrueba'), 'no entró con su cuenta'); igual(await q.evaluate(() => localStorage.getItem('duckheist_marca')), 'mia', 'partida de este celular');
    cierto(await q.evaluate(() => !!localStorage.getItem('vg_account_session_v2')), 'se cerró la sesión');
  },
  'una sesión que ya no vale sí pide entrar': async (nav, s) => {
    const p = await celular(nav, { sesion: { userId: 'prueba', email: 'pato@prueba.mx', username: 'PatoPrueba', accessToken: 'a', refreshToken: 'b', expiresAt: Date.now() + 36e5 } });
    await p.route(/supabase\.co/, r => r.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"msg":"invalid"}' }));
    await p.goto(s.url + JUEGO); await p.getByRole('heading', { name: 'Entra a la guarida' }).waitFor();
  },
  'la versión nueva llega a la siguiente visita': async (nav, s) => {
    const p = await celular(nav); await p.goto(s.url + JUEGO); await guarida(p); await guardado(p);
    const nueva = '<!doctype html><title>nueva</title><script type="module" src="/assets/nueva.js"></script>', sw = lee('duck-heist-movil/sw.js').toString();
    s.cambia[JUEGO] = nueva; s.cambia['/assets/nueva.js'] = 'document.body.dataset.version="nueva"'; s.cambia[JUEGO + 'sw.js'] = sw.replace(/const VERSION = '[^']+'/, "const VERSION = 'nueva'").replace(/const ARCHIVOS = \[[^\]]*\]/, 'const ARCHIVOS = ["/assets/nueva.js"]');
    await p.reload(); igual(await p.title(), 'nueva', 'página después de publicar');
    await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); }); // waitForFunction no espera a una función async: da por buena la promesa. Por eso la espera va adentro.
    igual(await p.evaluate(async () => { for (let n = 0; n < 160; n++) { const k = await caches.keys(), r = await navigator.serviceWorker.getRegistration(); if (k.length === 1 && k[0].endsWith('nueva') && !r.installing && !r.waiting && r.active?.state === 'activated') return true; await new Promise(l => setTimeout(l, 50)); } return false; }), true, 'la versión nueva quedó guardada');
    await p.context().setOffline(true); await p.reload(); await p.waitForFunction(() => document.body.dataset.version === 'nueva', null, { timeout: 5000 });
  },
  'el resto del sitio no lo toca': async (nav, s) => {
    const p = await celular(nav); await p.goto(s.url + JUEGO); await guarida(p); await guardado(p);
    await p.goto(s.url + '/duck-heist/'); igual(await p.evaluate(() => !!navigator.serviceWorker.controller), false, 'manda en /duck-heist');
    await p.goto(s.url + '/zafo/'); cierto(await p.evaluate(() => !navigator.serviceWorker.controller || navigator.serviceWorker.controller.scriptURL.endsWith('/zafo/sw.js')), 'manda en Zafo');
    cierto((await p.evaluate(() => caches.keys())).some(k => k.startsWith('duck-heist-')), 'se borró lo guardado');
  },
  'Atrás en la app pausa, regresa y cierra': async (nav, s) => {
    const p = await celular(nav); await p.goto('about:blank'); await p.goto(s.url + JUEGO + `?${APP}`); await guarida(p);
    await id(p, 'ajustes').tap(); await id(p, 'pestana-pantalla').waitFor(); await atras(p); await guarida(p); igual(await id(p, 'pestana-pantalla').count(), 0, 'Ajustes abierto');
    await entrar(p); await p.touchscreen.tap(420, 200); await atras(p); await p.waitForSelector('.mn-pausa', { timeout: 4000 });
    await id(p, 'seguir').tap(); await p.waitForSelector('.mn-pausa', { state: 'detached' }); await atras(p); await p.waitForSelector('.mn-pausa', { timeout: 4000 });
    const otra = await celular(nav); await otra.goto('about:blank'); await otra.goto(s.url + JUEGO + `?${APP}`); await guarida(otra); await id(otra, 'ajustes').tap(); await otra.locator('.mn-volver').tap(); await guarida(otra); await atras(otra, true); igual(otra.url(), 'about:blank', 'Atrás en la guarida');
  },
  'Con amigos abre en la app y Atrás regresa': async (nav, s) => {
    const p = await celular(nav); await p.goto('about:blank'); await p.goto(s.url + JUEGO + `?${APP}`); await guarida(p); await id(p, 'amigos').tap(); await id(p, 'abrir').waitFor(); await atras(p); await guarida(p); await id(p, 'amigos').tap(); await id(p, 'abrir').waitFor(); await id(p, 'volver').tap(); await guarida(p);
    // La sala también: Atrás la cierra y regresa al juego, sin salirse de la app.
    await id(p, 'amigos').tap(); await id(p, 'abrir').tap(); await p.waitForSelector('.jt-sala', { timeout: 20000 }); await id(p, 'nombre').tap(); await atras(p); await id(p, 'abrir').waitFor({ timeout: 12000 });
    await id(p, 'usuario').or(id(p, 'crear')).first().waitFor(); await p.touchscreen.tap(420, 380); await atras(p); await guarida(p); await atras(p, true); igual(p.url(), 'about:blank', 'Atrás en la guarida, después de una sala');
  },
  'Atrás en el navegador se comporta como siempre': async (nav, s) => {
    const p = await celular(nav); await p.goto('about:blank'); await p.goto(s.url + JUEGO); await guarida(p); await id(p, 'ajustes').tap(); await id(p, 'pestana-pantalla').waitFor(); await p.goBack(); igual(p.url(), 'about:blank', 'dirección');
  },
  'la página de cada juego ofrece instalarlo': async (nav, s) => { // Desde diciembre de 2026 cada juego tiene la suya: ahí está el botón, y en computadora no sale.
    const p = await celular(nav), c = await celular(nav, { compu: true });
    for (const [juego, lleva] of [['duck-heist', /^\/duck-heist-movil\/descargas\/duck-heist-[\d.]+\.apk$/], ['zafo', /^\/zafo\/descargas\/zafo-[\d.]+\.apk$/], ['retumbo', /^https:\/\/retumbo\.velcoregames\.com\/\?instalar$/]]) {
      const botones = async q => { await q.goto(s.url + `/juegos/${juego}/`); return q.locator('a:is([href$="?instalar"], [href$=".apk"]):not(.bajar)').evaluateAll(l => l.filter(x => x.offsetHeight).map(x => x.getAttribute('href') + (x.offsetHeight >= 44 ? '' : ' chico'))); };
      const l = await botones(p); igual(l.length > 0, true, `${juego}: botón de instalar`); cierto(l.every(x => lleva.test(x) || x === `/${juego}/?instalar` || x === `/${juego}-movil/?instalar`) && l.some(x => lleva.test(x)), `${juego}: a dónde lleva: ${l}`); igual((await botones(c)).length, 0, `${juego}: botones en computadora`);
    }
  },
};

(async () => {
  const nav = await chromium.launch(), filtro = process.argv[2], lista = Object.entries(PRUEBAS).filter(([n]) => !filtro || n.includes(filtro)); let mal = 0;
  const corre = async () => { for (let x; (x = lista.shift());) { const [n, f] = x, s = await sitio(); try { const nota = await Promise.race([f(nav, s), new Promise((_, no) => setTimeout(() => no(new Error('tardó más de 40 s')), 40000).unref())]); console.log(`✓ ${n}${nota ? ` (${nota})` : ''}`); } catch (e) { mal++; console.log(`✗ ${n}: ${e.message.split('\n')[0]}`); } s.cierra(); } };
  await Promise.all(Array.from({ length: 2 }, corre)); await nav.close(); console.log(mal ? `${mal} fallas` : 'Todo bien'); process.exit(mal ? 1 : 0);
})();
