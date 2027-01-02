// La cuenta, sin internet, versión nueva, instalar y el botón Atrás. uso: node pruebas/aparato.mjs [cuenta|internet|version|instalar|atras]
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
import { CEL, IPHONE, PC, abre, sirve } from './ayuda.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), nav = await chromium.launch(), s = await sirve(), mal = [], ok = (x, t) => { if (!x) { mal.push(t); console.log('MAL', t); } };
const nuevo = (op, mas = {}) => abre(s.url, op, { nav, ...mas }), titulo = (p) => p.locator('#panel:not([hidden]) h2').textContent({ timeout: 8000 }).catch(() => ''), toca = (p, i) => p.click(`#panel [data-i="${i}"]`), sin = (p) => p.evaluate("document.getElementById('panel').hidden");
const gana = (x, oro, mas = '') => x.J(`{const q=__juego.perfil;q.oro=${oro};q.viajes=1;${mas}__juego.guarda();__juego.campamento()}`), guardado = async (n) => { for (let i = 0; i < 80 && s.nube.guardados < n; i++) await new Promise((r) => setTimeout(r, 100)); return s.nube.guardados; };
const PARTES = {
  async cuenta() {
    // Sin entrar: se ofrece después del primer viaje, y «Ahora no» se respeta.
    const a = await nuevo(CEL); await a.p.waitForTimeout(600); ok(await sin(a.p), 'no ofrece la cuenta antes de jugar'); await gana(a, 50); ok(await titulo(a.p) === 'Guarda tu avance', 'ofrece guardar el avance'); await toca(a.p, 1); await a.p.reload(); await a.listo(); await a.p.waitForTimeout(700); ok(await sin(a.p), 'no insiste');
    await a.p.click('#b-ajustes'); await a.p.click('#b-cuenta'); await a.p.waitForURL(/\/entrar\/\?ir=1&volver=%2Ftrono-vacio%2F/); await a.c.close();
    // Dos aparatos con la misma cuenta.
    const b = await nuevo(CEL, { sesion: 'ana' }); await b.p.waitForTimeout(500); await gana(b, 500); await b.p.click('#m-filo'); await b.p.click('#m-vigor'); ok(await guardado(1) >= 1, 'sube lo ganado'); await b.p.waitForTimeout(300);
    const c = await nuevo(PC, { sesion: 'ana' }); await c.esp('__juego.perfil.mejoras.filo===1'); ok(await c.J('__juego.perfil.oro') === await b.J('__juego.perfil.oro'), 'el otro aparato trae lo mismo'); ok(await sin(c.p), 'sin preguntar');
    await c.p.click('#b-partir'); const n = s.nube.guardados; await guardado(n + 1); const d = await nuevo(CEL, { sesion: 'ana' }); await d.esp('__juego.viaje?.mundo===0'); ok((await d.p.textContent('#b-partir')).includes('Seguir el camino'), 'el viaje también viaja');
    // Los dos avanzan sin verse: pregunta y respeta lo que se elige.
    await gana(b, 900); ok(await titulo(b.p) === 'Tienes dos partidas', 'pregunta con cuál seguir'); ok(/900 de oro/.test(await b.p.textContent('.partidas')), 'dice qué trae cada una'); await toca(b.p, 1); await b.p.waitForTimeout(500);
    ok(JSON.parse(JSON.stringify(s.nube.partidas.get('Bearer ana').payload.datos)).perfil.oro === 900, 'sube la elegida'); await d.p.reload(); await d.listo(); await d.esp('__juego.perfil.oro===900');
    // Otra persona entra en el mismo aparato.
    await b.J("localStorage.setItem('vg_account_session_v2', localStorage.getItem('vg_account_session_v2').replaceAll('ana','beto'))"); await b.p.reload(); await b.listo(); ok(await titulo(b.p) === 'Esta partida es de otra cuenta', 'avisa que la partida es de otra cuenta'); await toca(b.p, 1); await b.p.waitForTimeout(500); ok(await b.J('__juego.perfil.oro') === 0 && s.nube.partidas.get('Bearer beto')?.payload.datos.perfil.oro === 0 && s.nube.partidas.get('Bearer ana').payload.datos.perfil.oro === 900, 'empieza de cero y no toca la de la otra persona');
    // Sin nube se juega igual y sube después.
    s.nube.caida = true; await gana(b, 70); await b.p.waitForTimeout(4600); ok(await b.J('__juego.perfil.oro') === 70, 'sigue sin nube'); s.nube.caida = false; await b.p.click('#b-ajustes'); await b.p.click('#b-cuenta'); ok(/guardado/.test(await b.p.locator('#panel p').textContent()), 'dice que ya está guardado'); ok(s.nube.partidas.get('Bearer beto').payload.datos.perfil.oro === 70, 'sube cuando vuelve'); await toca(b.p, 1); await b.p.waitForTimeout(400); ok(await b.J("localStorage.getItem('vg_account_session_v2')") === null, 'cierra la sesión'); ok(await b.J('__juego.perfil.oro') === 70, 'y deja la partida aquí');
    for (const x of [b, c, d]) ok(!x.p.errores.length, x.p.errores.join());
  },
  async internet() {
    const a = await nuevo(CEL); await a.esp('navigator.serviceWorker.controller', 20000); await a.p.waitForTimeout(300); await a.c.setOffline(true); await a.p.reload(); await a.listo(); await a.p.click('#b-partir'); await a.esp("__juego.modo=='pelea'", 30000); ok(await a.J("document.fonts.check('16px Forja')"), 'la letra también queda guardada'); ok(!a.p.errores.length, a.p.errores.join());
  },
  async version() {
    const v = JSON.parse(readFileSync(new URL('../../../dist/trono-vacio/version.json', import.meta.url), 'utf8')), a = await nuevo(PC); ok(await a.p.locator('#b-nueva').isHidden(), 'al día no avisa');
    s.cambia.set('/trono-vacio/version.json', JSON.stringify({ version: '9.9.9', web: 'otra', app: { codigo: 99, nombre: '9.9.9', archivo: 'trono-vacio-9.9.9.apk' } })); const b = await nuevo(PC); await b.p.waitForSelector('#b-nueva:not([hidden])'); ok((await b.p.textContent('#b-nueva')) === 'Actualizar' && (await b.p.getAttribute('#b-nueva', 'title')).includes('9.9.9'), 'ofrece actualizar'); ok(await sin(b.p), 'en la PC no habla de la app'); await Promise.all([b.p.waitForNavigation(), b.p.click('#b-nueva')]); await b.listo(); await b.p.waitForTimeout(500); ok(await b.p.locator('#b-nueva').isHidden(), 'no se queda dando vueltas');
    const c = await nuevo(CEL, { ruta: '?app=1' }); ok(await titulo(c.p) === 'Actualiza la app', 'la app pide actualizarse'); ok(!(await c.p.url()).includes('app='), 'limpia la dirección'); const [d] = await Promise.all([c.p.waitForEvent('download'), toca(c.p, 0)]); ok(d.suggestedFilename() === 'trono-vacio-9.9.9.apk', 'descarga la nueva'); ok(/Actualizar/.test(await c.p.textContent('.pasos')), 'dice qué tocar'); await toca(c.p, 0);
    await c.p.click('#b-ajustes'); ok(await c.p.locator('#b-instala').count() === 0, 'la app no ofrece instalarse'); s.cambia.clear(); const e = await nuevo(CEL, { ruta: '?app=1' }); await e.p.waitForTimeout(600); ok(await sin(e.p), 'la app al día no pide nada'); ok(v.version === await e.J('document.documentElement.dataset.numero'), 'version.json trae el mismo número');
  },
  async instalar() {
    s.cambia.set('/trono-vacio/version.json', JSON.stringify({ version: '9.9.9', web: readFileSync(new URL('../../../dist/trono-vacio/index.html', import.meta.url), 'utf8').match(/data-huella="(\w+)"/)[1], app: { codigo: 9, nombre: '9.9.9', archivo: 'trono-vacio-9.9.9.apk' } }));
    const a = await nuevo(CEL, { ruta: '?instalar' }); ok(await titulo(a.p) === 'Ponlo en tu celular', '?instalar abre la instalación'); const [d] = await Promise.all([a.p.waitForEvent('download'), toca(a.p, 0)]); ok(d.suggestedFilename() === 'trono-vacio-9.9.9.apk', 'descarga la app');
    const i = await nuevo(IPHONE, { ruta: '?instalar' }); ok(await titulo(i.p) === 'Ponlo en tu inicio' && /Safari/.test(await i.p.textContent('.pasos')), 'en iPhone explica cómo'); await toca(i.p, 0); await i.p.click('#b-ajustes'); ok(await i.p.locator('#b-instala').count() === 1, 'también está en Ajustes');
    const c = await nuevo(PC, { ruta: '?instalar' }); await c.p.waitForTimeout(600); ok(await sin(c.p), 'en la PC no se instala'); await c.p.click('#b-ajustes'); const t = await c.p.locator('#panel').innerText(); ok(/Espacio/.test(t) && !/Vibración|Instalar/.test(t), 'la PC solo enseña lo suyo'); await i.p.waitForTimeout(100); ok(!/Espacio/.test(await i.p.locator('#panel').innerText()), 'el celular solo enseña lo suyo'); s.cambia.clear();
  },
  async atras() {
    const a = await nuevo(CEL), atras = async () => { await a.J('history.back()'); await a.p.waitForTimeout(300); }; await a.p.evaluate('__juego.perfil.visto=true'); await a.p.tap('#b-partir'); await a.esp("__juego.modo=='pelea'", 30000); await a.p.touchscreen.tap(180, 300); await a.p.waitForTimeout(200); await atras(); ok(await titulo(a.p) === 'Pausa', 'Atrás pone pausa'); await a.p.touchscreen.tap(5, 5); await a.p.waitForTimeout(150); await atras(); ok(await sin(a.p), 'Atrás otra vez sigue'); ok(await a.p.url() === s.url, 'sigue en el juego');
    await a.p.touchscreen.tap(180, 300); await a.p.tap('#b-pausa'); await a.p.tap('#b-deja'); await a.p.waitForTimeout(400); ok(await a.J('__juego.modo') === 'campamento' && await a.J('history.state?.tv!==1'), 'en la hoguera Atrás sale'); ok(!a.p.errores.length, a.p.errores.join());
  },
};
const que = process.argv[2] ? [process.argv[2]] : Object.keys(PARTES); for (const k of que) { try { await PARTES[k](); } catch (e) { ok(false, `${k} se detuvo: ${e.stack.slice(0, 500)}`); } }
console.log(`${que}: ${mal.length ? mal.length + ' mal' : 'bien'}`); await nav.close(); s.cierra(); process.exitCode = mal.length ? 1 : 0;
