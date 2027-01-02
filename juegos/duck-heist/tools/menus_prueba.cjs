// Recorre los menús como los usa una persona: solo teclado, solo control, solo ratón y solo dedos.
// También abre una partida guardada con la versión anterior.
//   npm run dev -- --port 5199          (en otra terminal; también sirve la versión ya construida)
//   NODE_PATH=$(npm root -g) node tools/menus_prueba.cjs http://127.0.0.1:5199 [partida_vieja.json]
// Cada recorrido es independiente y corren a la vez. Con la máquina cargada, pausar llega a fallar por tiempo: SOLO=teclado,control corre solo esos.
const { chromium } = require('playwright');
const fs = require('fs');
const [, , URL_ = 'http://127.0.0.1:5199', VIEJA] = process.argv;
const PANTALLA = { como: 'como', mejoras: 'mejoras', diario: 'diario', carrera: 'carrera', ajustes: 'ajustes', coleccion: 'coleccion', armario: 'armario', banda: 'banda' };

const CONTROL_FALSO = () => {
  const botones = Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false }));
  window.__boton = (i, si) => { botones[i].pressed = si; botones[i].value = si ? 1 : 0; };
  navigator.getGamepads = () => [{ connected: true, mapping: 'standard', buttons: botones, axes: [0, 0, 0, 0], id: 'prueba', index: 0 }];
};

async function abre(navegador, { movil = false, control = false, calma = false, guardado } = {}) {
  const c = await navegador.newContext({ reducedMotion: calma ? 'reduce' : 'no-preference', viewport: movil ? { width: 844, height: 390 } : { width: 1280, height: 720 }, hasTouch: movil, isMobile: movil });
  const p = await c.newPage(); p.fallas = [];
  p.on('pageerror', e => p.fallas.push('error: ' + e.message.slice(0, 200)));
  if (control) await p.addInitScript(CONTROL_FALSO);
  await p.addInitScript(g => { (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now()))); if (g && !sessionStorage.puesto) { sessionStorage.puesto = 1; for (const [k, v] of Object.entries(g)) localStorage.setItem(k, v); } }, guardado);
  await p.goto(URL_ + (movil ? '/duck-heist-movil' : '/duck-heist'));
  await p.waitForSelector('.mn-guarida', { timeout: 30000 });
  return p;
}
const capa = p => p.evaluate(() => { const c = [...document.querySelectorAll('[data-capa]')].pop(); return c ? c.className.replace(/mn-capa |mn-pantalla |mn-velo /g, '').trim() : 'jugando'; });
async function espera(p, cual, que) {
  try { await p.waitForFunction(x => { const c = [...document.querySelectorAll('[data-capa]')].pop(); return x === 'jugando' ? !c : !!c && c.classList.contains('mn-' + x); }, cual, { timeout: 9000 }); }
  catch { throw new Error(`${que}: esperaba ${cual} y se ve ${await capa(p)}`); }
  await p.waitForTimeout(cual === 'fin' ? 650 : 60);
}
const foco = p => p.evaluate(() => document.activeElement?.dataset?.id ?? '');

/** Lleva la selección a un botón solo con direcciones, igual que alguien que ve la pantalla. */
async function llega(p, dir, id) {
  const probadas = new Map();
  for (let n = 0; n < 24; n++) {
    const d = await p.evaluate(id => {
      const c = [...document.querySelectorAll('[data-capa]')].pop(), b = c.querySelector(`[data-id="${id}"]`), a = document.activeElement;
      if (!b) return null; if (a === b) return 'ya';
      const m = x => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [ax, ay] = m(a), [bx, by] = m(b), dx = bx - ax, dy = by - ay;
      const h = dx > 0 ? 'derecha' : 'izquierda', v = dy > 0 ? 'abajo' : 'arriba';
      const o = Math.abs(dx) > Math.abs(dy) ? [h, v] : [v, h];
      return [...o, ...['abajo', 'derecha', 'arriba', 'izquierda'].filter(q => !o.includes(q))];
    }, id);
    if (d === 'ya') return; if (!d) throw new Error(`no existe el botón ${id} en ${await capa(p)}`);
    const aqui = await foco(p), ya = probadas.get(aqui) ?? []; const v = d.find(x => !ya.includes(x)) ?? d[0];
    probadas.set(aqui, [...ya, v]); await dir(v);
  }
  throw new Error(`no llegué a ${id} con direcciones (me quedé en ${await foco(p)})`);
}

function teclado(p) {
  const T = { arriba: 'ArrowUp', abajo: 'ArrowDown', izquierda: 'ArrowLeft', derecha: 'ArrowRight' }, t = async k => { await p.keyboard.press(k); await p.waitForTimeout(25); };
  const dir = d => t(T[d]);
  return { elige: async id => { await llega(p, dir, id); await t('Enter'); }, atras: () => t('Escape'), pausa: () => t('Escape'), mapa: () => t('m'), salta: () => t('Enter'), recuerda: true };
}
function control(p) {
  const B = { arriba: 12, abajo: 13, izquierda: 14, derecha: 15 };
  // Se suelta en cuanto el juego ya leyó dos cuadros, para que no cuente como dejarlo apretado.
  const cuadros = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const b = async i => { await p.evaluate(i => window.__boton(i, true), i); await cuadros(); await p.evaluate(i => window.__boton(i, false), i); await cuadros(); await p.waitForTimeout(20); };
  const dir = d => b(B[d]);
  return { elige: async id => { await llega(p, dir, id); await b(0); }, atras: () => b(1), pausa: () => b(9), mapa: () => b(8), salta: () => b(0), recuerda: true };
}
/** Dónde está el botón cuando la pantalla ya terminó de entrar. */
async function quieto(l) {
  await l.page().waitForFunction(() => document.getAnimations().every(n => n.playState !== 'running' || n.effect?.getTiming().iterations === Infinity), null, { timeout: 3000 }).catch(() => {});
  return l.boundingBox();
}
const boton = (p, id) => p.locator('[data-capa]').last().locator(`[data-id="${id}"]`).first();
function raton(p) {
  const clic = async l => { const r = await quieto(l); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 3 }); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); };
  return { elige: id => clic(boton(p, id)), atras: async () => clic(p.locator('[data-capa]').last().locator('.mn-volver,[data-id=cancelar]').first()), pausa: () => p.keyboard.press('Escape'), mapa: null, salta: () => p.mouse.click(640, 360) };
}
function dedos(p) {
  const toca = async l => { const r = await quieto(l); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
  // En una presentación todavía no hay botón de pausa: se toca la pantalla para seguir.
  const pausa = async () => { const l = p.locator('.pt-pausa'); if (await l.count()) await toca(l); else await p.touchscreen.tap(420, 120); };
  return { elige: id => toca(boton(p, id)), atras: async () => toca(p.locator('[data-capa]').last().locator('.mn-volver,[data-id=cancelar]').first()), pausa, mapa: null, salta: () => p.touchscreen.tap(420, 120) };
}
async function aJugar(p, x) {
  // La entrada y el letrero del piso se pueden saltar; si no, pasan solos.
  await espera(p, 'jugando', 'entrar al banco'); await p.waitForTimeout(700); await x.salta(); await p.waitForTimeout(500);
  for (let n = 0; n < 14; n++) { await x.pausa(); await p.waitForTimeout(500); if (await capa(p) !== 'jugando') break; }
  await espera(p, 'pausa', 'pausar');
}

async function recorrido(p, x) {
  for (const [id, cual] of Object.entries(PANTALLA)) {
    await x.elige(id); await espera(p, cual, `abrir ${id}`); await x.atras(); await espera(p, 'guarida', `volver de ${id}`);
    if (x.recuerda && await foco(p) !== id) p.fallas.push(`al volver de ${id} la selección quedó en ${await foco(p)}`);
  }
  await x.elige('atraco'); await espera(p, 'plan', 'abrir el plan'); await x.elige('dificultad-easy');
  await x.elige('entrar'); await aJugar(p, x);
  await x.elige('seguir'); await espera(p, 'jugando', 'seguir'); await x.pausa(); await espera(p, 'pausa', 'pausar otra vez');
  await x.elige('mapa'); await espera(p, 'mapa', 'ver el mapa'); await x.atras(); await espera(p, 'pausa', 'volver del mapa');
  if (x.mapa) { await x.mapa(); await espera(p, 'mapa', 'atajo del mapa'); await x.mapa(); await espera(p, 'pausa', 'cerrar el mapa con su atajo'); }
  await x.elige('ajustes'); await espera(p, 'ajustes', 'ajustes en pausa'); await x.elige('pestana-comodidad'); await x.atras(); await espera(p, 'pausa', 'volver de ajustes a la pausa');
  await x.elige('salir'); await espera(p, 'encima', 'pedir confirmación'); await x.atras(); await espera(p, 'pausa', 'no abandonar');
  await x.elige('salir'); await espera(p, 'encima', 'pedir confirmación'); await x.elige('aceptar'); await espera(p, 'guarida', 'abandonar');
}
async function remapear(p) {
  // Cambiar una tecla, que quede guardada y regresar a las de siempre.
  const x = teclado(p); await x.elige('ajustes'); await espera(p, 'ajustes', 'ajustes'); await x.elige('pestana-controles');
  const id = await p.evaluate(() => [...document.querySelectorAll('.mn-cambia-tecla')][0].dataset.id), dice = () => p.evaluate(i => document.querySelector(`[data-id="${i}"] kbd`).textContent, id);
  const antes = await dice(); await x.elige(id); await p.keyboard.press('k'); await p.waitForTimeout(80);
  if (await dice() !== 'K') p.fallas.push(`la tecla quedó en "${await dice()}" y no en K`);
  await p.reload(); await p.waitForSelector('.mn-guarida'); await x.elige('ajustes'); await espera(p, 'ajustes', 'ajustes'); await x.elige('pestana-controles');
  if (await dice() !== 'K') p.fallas.push('el cambio de tecla no se guardó');
  const reset = await p.evaluate(() => [...document.querySelectorAll('[data-capa] button')].find(b => /de siempre/.test(b.textContent)).dataset.id);
  await x.elige(reset); await espera(p, 'encima', 'preguntar antes de borrar'); await x.elige('aceptar'); await p.waitForTimeout(80);
  if (await dice() !== antes) p.fallas.push('los controles no volvieron a los de siempre');
  // Escribir un código: las letras van al código, no mueven la selección.
  await x.atras(); await espera(p, 'guarida', 'volver'); await x.elige('atraco'); await espera(p, 'plan', 'plan'); await llega(p, async d => { await p.keyboard.press({ arriba: 'ArrowUp', abajo: 'ArrowDown', izquierda: 'ArrowLeft', derecha: 'ArrowRight' }[d]); }, 'codigo');
  await p.keyboard.type('pan wasd 7'); const v = await p.inputValue('[data-id=codigo]'); if (v !== 'PANWASD7') p.fallas.push(`el código quedó en "${v}"`);
}
/** Quien ya se sabe el menú toca Volver en cuanto se abre la pantalla: ese toque no se puede perder. */
async function conPrisa(p, movil) {
  for (let n = 0; n < 12; n++) {
    const id = Object.keys(PANTALLA)[n % 8], r = await quieto(boton(p, id)), da = (x, y) => movil ? p.touchscreen.tap(x, y) : p.mouse.click(x, y); await da(r.x + r.width / 2, r.y + r.height / 2);
    await p.waitForSelector(`.mn-${PANTALLA[id]} .mn-volver`); await p.waitForTimeout(n * 18); const v = await boton(p, 'volver').boundingBox(); await da(v.x + v.width / 2, v.y + v.height / 2);
    await p.waitForSelector('.mn-guarida', { timeout: 2500 }).catch(() => { throw new Error(`se perdió el toque en Volver al abrir ${id}`); });
  }
}
/** Cuántos dibujos distintos enseña cada entrada (la calle y el piso) desde que se toca Entrar. Una foto fija da 1. */
async function entradas(p, x, lugar) {
  await x.elige('atraco'); await p.waitForSelector('.mn-plan,.mn-guardado'); await p.waitForTimeout(250); if (await p.locator('.mn-guardado').count()) { await x.elige('otro'); await espera(p, 'encima', 'preguntar si empieza otro'); await x.elige('aceptar'); } await espera(p, 'plan', 'plan'); await p.locator('[data-capa] button', { hasText: lugar }).first().click(); await p.waitForTimeout(150);
  await p.evaluate(() => { const r = window.__entradas = {}; const f = () => { const d = document.querySelector('.pt-presenta'), l = d?.querySelector('.pt-corte canvas'); if (l?.width) { const q = d.querySelector('.pt-corte-calle') ? 'calle' : 'piso', D = l.getContext('2d').getImageData(0, 0, l.width, l.height).data; let h = 0; for (let i = 0; i < D.length; i += 401) h = (h * 31 + D[i]) | 0; (r[q] ??= new Set()).add(h); } window.__mira = requestAnimationFrame(f); }; f(); });
  await p.locator('[data-capa] [data-id=entrar]').click(); await p.waitForFunction(() => window.__entradas.piso && !document.querySelector('.pt-presenta'), null, { timeout: 12000 });
  const r = await p.evaluate(() => { cancelAnimationFrame(window.__mira); return Object.fromEntries(Object.entries(window.__entradas).map(([k, v]) => [k, v.size])); });
  for (let n = 0; n < 14; n++) { await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(250); if (await capa(p) !== 'jugando') break; }
  await espera(p, 'pausa', 'pausar'); await x.elige('salir'); await espera(p, 'encima', 'confirmar'); await x.elige('aceptar'); await espera(p, 'guarida', 'salir'); return r;
}
/** La compu o el celular piden menos movimiento (en Windows, "Efectos de animación" apagados). La entrada es parte del atraco y se mueve igual;
 *  los adornos se quedan quietos, Ajustes lo dice, y lo que escojas ahí manda sobre lo que pida el aparato. */
async function animacionesApagadas(p, x) {
  const sueltos = async () => p.evaluate(() => document.querySelector('.mn').dataset.quieto === undefined), boton_ = () => p.evaluate(() => document.querySelector('[data-id=reduceMotion]').getAttribute('aria-checked')), ve = async () => { await x.elige('ajustes'); await espera(p, 'ajustes', 'ajustes'); await x.elige('pestana-comodidad'); await p.waitForTimeout(60); }, sal = async () => { await x.atras(); await espera(p, 'guarida', 'volver de ajustes'); };
  const mueve = (r, que) => { for (const [k, n] of Object.entries(r)) if (n < 6) p.fallas.push(`${que}: la entrada (${k}) se ve fija, ${n} dibujo${n === 1 ? '' : 's'}`); };
  mueve(await entradas(p, x, 'Banco'), 'banco'); mueve(await entradas(p, x, 'Tren'), 'tren');
  if (await sueltos()) p.fallas.push('los adornos de los menús no hicieron caso al aparato');
  await ve(); if (await boton_() !== 'true') p.fallas.push('el aparato pide menos movimiento y Ajustes dice que no');
  await x.elige('reduceMotion'); await p.waitForTimeout(80); if (await boton_() !== 'false' || !await sueltos()) p.fallas.push('al apagar "Menos movimiento" los menús siguen quietos');
  await sal(); await p.reload(); await p.waitForSelector('.mn-guarida'); if (!await sueltos()) p.fallas.push('lo que escogiste en Ajustes no se guardó');
  await ve(); await x.elige('reduceMotion'); await p.waitForTimeout(80); if (await boton_() !== 'true') p.fallas.push('"Menos movimiento" no volvió a prender'); await sal();
  const r = await entradas(p, x, 'Banco'); for (const [k, n] of Object.entries(r)) if (n > 2) p.fallas.push(`con "Menos movimiento" prendido a mano la entrada (${k}) se sigue moviendo`);
}
async function partidaVieja(p) {
  const x = teclado(p), v = JSON.parse(fs.readFileSync(VIEJA, 'utf8')), s = JSON.parse(v.duckheist_save);
  const monedas = await p.evaluate(() => document.querySelector('.mn-monedas').getAttribute('aria-label')); if (!monedas.includes(s.totalGoldenCrumbs.toLocaleString('es-MX'))) p.fallas.push(`tenía ${s.totalGoldenCrumbs} monedas y dice "${monedas}"`);
  await x.elige('armario'); await espera(p, 'armario', 'armario'); const puesto = await p.evaluate(() => document.querySelector('.mn-armario').textContent); if (!/Puesto/.test(puesto)) p.fallas.push('ningún aspecto aparece puesto'); await x.atras();
  await espera(p, 'guarida', 'volver'); await x.elige('atraco'); await espera(p, 'guardado', 'atraco a medias'); const t = await p.evaluate(() => document.querySelector('.mn-guardado').textContent);
  if (!/a medias/.test(t)) p.fallas.push('no ofreció seguir el atraco guardado'); const piso = JSON.parse(v.duckheist_heist_checkpoint).floorIndex + 1; if (!t.includes(`${piso} de 6`)) p.fallas.push(`el atraco iba en el piso ${piso} y no lo dice`);
  await x.elige('seguir'); await aJugar(p, x); const pausa = await p.evaluate(() => document.querySelector('.mn-pausa').textContent); if (!pausa.includes(`Piso ${piso}`)) p.fallas.push('al seguir no regresó a su piso'); if (!/Guardar y salir/.test(pausa)) p.fallas.push('no ofrece guardar y salir');
  await x.elige('salir'); await espera(p, 'encima', 'confirmar'); await x.elige('aceptar'); await espera(p, 'guarida', 'guardar y salir'); await x.elige('atraco'); await espera(p, 'guardado', 'sigue guardado');
  if (!/a medias/.test(await p.evaluate(() => document.querySelector('.mn-guardado').textContent))) p.fallas.push('al salir se perdió el atraco guardado');
}

(async () => {
  const b = await chromium.launch(), t0 = Date.now();
  const pruebas = { teclado: [{}, p => recorrido(p, teclado(p))], control: [{ control: true }, p => recorrido(p, control(p))], ratón: [{}, p => recorrido(p, raton(p))], dedos: [{ movil: true }, p => recorrido(p, dedos(p))], 'cambiar teclas': [{}, remapear], 'ratón con prisa': [{}, p => conPrisa(p, false)], 'dedos con prisa': [{ movil: true }, p => conPrisa(p, true)], 'animaciones apagadas en PC': [{ calma: true }, p => animacionesApagadas(p, raton(p))], 'animaciones apagadas en celular': [{ calma: true, movil: true }, p => animacionesApagadas(p, dedos(p))] };
  if (VIEJA) pruebas['partida vieja'] = [{ guardado: JSON.parse(fs.readFileSync(VIEJA, 'utf8')) }, partidaVieja];
  let mal = 0;
  await Promise.all(Object.entries(pruebas).filter(([n]) => !process.env.SOLO || process.env.SOLO.split(',').includes(n)).map(async ([n, [op, fn]]) => {
    let p; try { p = await abre(b, op); await fn(p); } catch (e) { (p?.fallas ?? (p = { fallas: [] }).fallas).push(e.message.split('\n')[0]); if (p.screenshot) await p.screenshot({ path: `${process.env.CAPTURAS || require('os').tmpdir()}/falla-${n}.png` }).catch(() => {}); }
    mal += p.fallas.length; console.log(p.fallas.length ? `✗ ${n}: ${p.fallas.join(' · ')}` : `✓ ${n}`);
  }));
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`); await b.close(); process.exit(mal ? 1 : 0);
})();
