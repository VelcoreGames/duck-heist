// El reto del día, los logros, los estilos, las guías, el buscador y la tabla. Uso: node pruebas/extras.e2e.mjs [parte del nombre] (antes se compila)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { levantar, sesion } from './servidor.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), solo = process.argv[2] ?? ''; let malos = 0;
const CHICO = { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, userAgent: devices['Pixel 7'].userAgent }, PC = { viewport: { width: 1280, height: 720 } };
const HOY = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());
const caso = async (t, f) => {
  if (!t.includes(solo)) return; const s = await levantar(), cs = [], mal = [];
  try {
    await f(s, async (o = CHICO, antes = {}, dia = null) => {
      const c = await b.newContext({ ...o, serviceWorkers: 'block' }); cs.push(c); await c.addInitScript(a => { if (localStorage.puesto) return; localStorage.puesto = 1; Object.assign(localStorage, { vg_ahora_no_chiripa: '4000000000000', ...a }); }, antes);
      const p = await c.newPage(); p.on('pageerror', e => mal.push(e.message)); if (dia) await p.clock.setSystemTime(new Date(`${dia}T12:00:00`)); await p.goto(s.url); return p;
    });
    assert.deepEqual(mal, []); console.log('ok ', t);
  } catch (e) { malos++; console.log('MAL', t, e.message.slice(0, 600)); }
  for (const c of cs) await c.close(); await s.cerrar();
};
const cabe = async (p, t) => { const [a, l, v, w] = await p.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth, innerHeight, innerWidth]); assert.ok(a <= v && l <= w, `${t} no cabe: ${l}x${a}`); };
const hanoi = p => p.evaluate(async () => { const q = t => document.querySelector(t), pausa = () => new Promise(si => setTimeout(si, 45)); for (let i = 0; i < 260 && !q('.solo-fin'); i++) { const b = [...document.querySelectorAll('.mandos-solo button')].at(-1); if (!b || b.disabled) { await pausa(); continue; } b.click(); await pausa(); q('.hanoi [data-pista=de]')?.click(); await pausa(); q('.hanoi [data-pista=a]')?.click(); await pausa(); } });
/** El primer día desde `de` en que toca ese juego. */
const diaDe = (id, de = '2027-03-01') => import('../src/reto.ts').then(({ retosDe }) => { for (let k = 0; k < 90; k++) { const d = new Date(Date.parse(de) + k * 864e5).toISOString().slice(0, 10), r = retosDe(d).find(x => x.id === id); if (r) return { d, r }; } });

/** Lo que mide la imagen para presumir y cuántos colores distintos trae: si salió en blanco, se nota. */
const imagen = async p => { const i = p.locator('.presume img'); await i.waitFor({ timeout: 15000 }); await p.waitForTimeout(300); return i.evaluate(async n => { await n.decode(); const c = document.createElement('canvas'); c.width = 60; c.height = 100; const x = c.getContext('2d'); x.drawImage(n, 0, 0, 60, 100); const d = x.getImageData(0, 0, 60, 100).data, l = new Set(); for (let k = 0; k < d.length; k += 4) l.add(`${d[k] >> 4} ${d[k + 1] >> 4} ${d[k + 2] >> 4}`); return { an: n.naturalWidth, al: n.naturalHeight, colores: l.size }; }); };

const L = [
() => caso('presumir: la marca de una partida y el reto del día', async (s, abre) => {
  const { d, r } = await diaDe('hanoi'), p = await abre(PC, { ch_gustos: JSON.stringify({ cara: 'gato' }) }, d);
  await p.goto(`${s.url}?reto`); await p.locator('.reto-juego').nth(r.n).click(); await hanoi(p); await p.locator('.solo-fin').waitFor(); await p.getByRole('button', { name: 'Presumir' }).click();
  const a = await imagen(p); assert.deepEqual([a.an, a.al], [1080, 1920]); assert.ok(a.colores > 60, `colores ${a.colores}`); if (process.env.FOTOS) { const [baja] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Guardar la imagen' }).click()]); await baja.saveAs(`${process.env.FOTOS}/presume-marca.png`); }
  await p.goto(`${s.url}?reto`); await p.getByRole('button', { name: 'Presumir' }).click(); assert.ok((await imagen(p)).colores > 60);
  const [baja] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Guardar la imagen' }).click()]); assert.equal(baja.suggestedFilename(), 'chiripa.png'); if (process.env.FOTOS) await baja.saveAs(`${process.env.FOTOS}/presume-reto.png`);
}),
() => caso('caras: se escoge sin cuenta, se ve en el menú y se queda', async (s, abre) => {
  const p = await abre(); await p.locator('.mi-ficha').click(); await p.getByRole('button', { name: 'Robot' }).click(); assert.equal(await p.getByRole('button', { name: 'Robot' }).getAttribute('aria-pressed'), 'true');
  if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/perfil.png` });
  await p.goto(s.url); assert.equal(await p.locator('.mi-ficha .cara-t').count(), 1); if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/menu.png` });
}),
() => caso('reto: a todos les toca lo mismo, y cada día cambia', async (s, abre) => {
  for (const id of ['solitario', 'sudoku', 'nono']) {
    const { d, r } = await diaDe(id), ve = async o => { const p = await abre(o, { ch_dibujos: JSON.stringify({ 10: [1, 2, 3] }) }, d); await p.goto(`${s.url}?reto`); await p.locator('.reto-juego').nth(r.n).click(); await p.locator('main.solo').waitFor(); await p.waitForTimeout(900); return p.evaluate(() => [...document.querySelectorAll('.soli-c, .su-celda, .sudoku button, .nono text, .nono span')].map(n => (n.querySelector('[data-v]')?.dataset.v ?? n.textContent)).join()); };
    const [a, z] = [await ve(CHICO), await ve(PC)]; assert.ok(a.length > 20, `${id}: ${a}`); assert.equal(a, z, id);
  }
}),
() => caso('reto: se cumple, suma a la racha, da logro y pasa al siguiente', async (s, abre) => {
  const { d, r } = await diaDe('hanoi'), ayer = new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10), p = await abre(CHICO, { ch_retos: JSON.stringify({ [ayer]: [30, null, null] }) }, d);
  assert.match(await p.locator('.reto-t').innerText(), /1/); await p.locator('.reto-t').click(); await p.locator('.reto-juego').nth(r.n).click(); await hanoi(p); await p.locator('.solo-fin').waitFor(); await p.waitForTimeout(900);
  assert.match(await p.locator('.solo-fin').innerText(), /Reto cumplido[\s\S]*Racha: 2 días/i); assert.match(await p.locator('.nuevos').innerText(), /La primera|Reto aceptado/); if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
  await p.getByRole('button', { name: 'Siguiente reto' }).click(); await p.waitForTimeout(500); assert.match(await p.locator('.solo-arriba').innerText(), /Reto del día/);
  await p.goto(`${s.url}?reto`); assert.equal(await p.locator('.reto-juego[data-ya]').count(), 1); assert.equal(await p.locator('.racha b').innerText(), '2'); assert.equal(await p.evaluate(() => localStorage.ch_va_hanoi ?? null), null);
}),
() => caso('reto: el tiempo no empieza de cero al intentar otra vez', async (s, abre) => {
  const { d, r } = await diaDe('quince'), p = await abre(CHICO, {}, d); await p.evaluate(([d, n]) => { localStorage.ch_retos = JSON.stringify({ [d]: [0, 1, 2].map(k => (k === n ? -95 : null)) }); }, [d, r.n]);
  await p.goto(`${s.url}?reto`); await p.locator('.reto-juego').nth(r.n).click(); assert.match(await p.locator('.solo-arriba').innerText(), /1:3\d/);
}),
() => caso('tabla: se escoge salir, se ven los demás y se puede quitar', async (s, abre) => {
  s.retos.set('sofia', { n: 3, s: 300 }); const p = await abre(CHICO, { vg_account_session_v2: sesion('ana'), ch_retos: JSON.stringify({ [HOY]: [50, null, null] }) });
  await p.goto(`${s.url}?reto`); await p.locator('.tabla li').waitFor(); assert.equal(s.retos.has('ana'), false, 'no sale sin permiso'); await p.getByRole('button', { name: 'Participar' }).click(); await p.locator('.tabla [data-yo]').waitFor(); assert.deepEqual(s.retos.get('ana'), { n: 1, s: 50 });
  await p.getByText('Dejar de salir').click(); await p.getByRole('button', { name: 'Participar' }).waitFor(); assert.equal(s.retos.has('ana'), false);
  s.sinNombre = true; await p.reload(); await p.getByText('Escoger mi nombre').waitFor(); s.sinTabla = true; await p.reload(); await p.locator('.racha').waitFor(); await p.waitForTimeout(500); assert.equal(await p.locator('.mejores').count(), 0, 'sin tabla no se enseña nada');
  const q = await abre(CHICO); await q.goto(`${s.url}?reto`); await q.locator('.mejores').getByRole('button', { name: /Google/ }).waitFor({ state: 'detached' }); s.sinTabla = false; await q.reload(); await q.locator('.mejores').getByRole('button', { name: /Google/ }).waitFor();
}),
() => caso('cuenta: retos, logros y gustos pasan de un aparato a otro', async (s, abre) => {
  const a = await abre(CHICO, { vg_account_session_v2: sesion('ana'), ch_retos: JSON.stringify({ [HOY]: [50, 60, 70] }), ch_logros: JSON.stringify({ guia: 5, sudoku: 6 }), ch_gustos: JSON.stringify({ c: 5, dorso: 'rayas', fav: ['poker'] }) });
  await a.goto(`${s.url}?perfil`); await a.getByText(/Guardado/).waitFor(); const z = await abre(PC, { vg_account_session_v2: sesion('ana') }); await z.getByText('Tus favoritos').waitFor(); await z.reload();
  assert.equal(await z.evaluate(() => document.documentElement.dataset.dorso), 'rayas'); assert.match(await z.locator('.reto-menu').innerText(), /3 de 3/); await z.goto(`${s.url}?logros`); assert.match(await z.locator('.logros-l [data-ya]').allInnerTexts().then(l => l.join()), /Alumno[\s\S]*|Pulso/);
  await z.evaluate(x => { localStorage.vg_account_session_v2 = x; }, sesion('luis')); await z.goto(`${s.url}?perfil`); await z.getByText(/Guardado|Entraste|cuenta/i).first().waitFor(); await z.waitForTimeout(500); assert.equal(await z.evaluate(() => document.documentElement.dataset.dorso ?? null), null, 'otra persona no hereda los gustos');
}),
() => caso('menú: buscar sin acentos, favoritos y estrella de ganado', async (s, abre) => {
  const p = await abre(CHICO, { ch_marcas: JSON.stringify({ 'damas.facil': { j: 1, g: 1, e: 0, r: 1, mr: 1 } }) }); assert.equal(await p.locator('.losa[data-gane]').count(), 1);
  await p.locator('.lupa').click(); await p.locator('.buscando input').fill('CONQUIAN'); await p.locator('.hallados [data-id=conquian]').click(); await p.getByRole('button', { name: 'Favorito' }).click(); await p.goto(s.url); await p.getByText('Tus favoritos').waitFor(); assert.equal(await p.locator('.siguen .sigue').count(), 1);
  await p.locator('.lupa').click(); await p.locator('.buscando input').fill('zzz'); await p.getByText(/No hay ningún juego/).waitFor(); await p.keyboard.press('Escape'); assert.equal(await p.locator('.losa').count(), 45);
  const q = await abre(PC); await q.waitForTimeout(400); await q.keyboard.press('/'); await q.keyboard.type('ajed'); await q.keyboard.press('Enter'); await q.locator('.portada h1').waitFor(); assert.match(q.url(), /ajedrez/);
}),
() => caso('menú: iconos, a la suerte, grupo en el que vas y nada se sale', async (s, abre) => {
  for (const ancho of [320, 360, 430, 768, 1024, 1366]) {
    const p = await abre({ viewport: { width: ancho, height: 760 } }); await p.waitForTimeout(1600);
    const d = await p.evaluate(() => ({ ancho: document.documentElement.scrollWidth - innerWidth, vacios: [...document.querySelectorAll('.losa svg')].filter(n => !n.childElementCount || n.getBoundingClientRect().width < 40).length,
      fuera: [...document.querySelectorAll('.losa, .losas h2, .reto-menu > div button, .atajos button')].filter(n => n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1).map(n => n.textContent),
      huecos: [...document.querySelectorAll('.losas')].filter(n => n.lastElementChild.getBoundingClientRect().right < n.getBoundingClientRect().right - 2).length }));
    assert.deepEqual(d, { ancho: 0, vacios: 0, fuera: [], huecos: 0 }, `${ancho}: ${JSON.stringify(d)}`);
    await p.locator('.grupos .g-palabras').click(); await p.locator('.grupos .g-palabras[aria-current]').waitFor(); await p.waitForTimeout(900); assert.equal(await p.locator('.grupos [aria-current]').innerText(), 'Palabras'); await p.mouse.move(200, 400); await p.mouse.wheel(0, -9000); await p.waitForTimeout(700); assert.equal(await p.locator('.grupos [aria-current]').count(), 0);
    await p.locator('.suerte').click(); await p.locator('.portada h1').waitFor();
  }
}),
() => caso('estilos: se abren con logros y se ven en la mesa', async (s, abre) => {
  const p = await abre(CHICO, { ch_logros: JSON.stringify({ guia: 1, sudoku: 1, hanoi: 1, senku: 1 }) }); await p.goto(`${s.url}?personaliza`); assert.equal(await p.locator('.estilos button:disabled').count(), 3 + 2 + 3 + 1);
  await p.getByRole('button', { name: 'Rayas' }).click(); await p.getByRole('button', { name: 'Cielo' }).click(); await p.getByRole('button', { name: 'Nogal' }).click(); await p.goto(`${s.url}?juego=damas`); await p.locator('.pie .boton').click(); await p.waitForTimeout(800);
  const [f, t, d] = await p.evaluate(() => [getComputedStyle(document.querySelector('.solo')).getPropertyValue('--j0').trim(), getComputedStyle(document.querySelector('.damas')).getPropertyValue('--cla').trim(), getComputedStyle(document.documentElement).getPropertyValue('--dorso')]); assert.equal(f, '#8fe3ff'); assert.equal(t, '#f0d8b0'); assert.match(d, /repeating-linear/);
}),
...['molino', 'mancala', 'backgammon', 'conquian', 'brisca', 'escoba', 'reversi', 'chinas', 'poker', 'nono', 'minas'].map(id => () => caso(`guía: ${id}`, async (s, abre) => {
  for (const o of [CHICO, { ...CHICO, viewport: { width: 390, height: 764 } }, PC]) {
    const p = await abre(o); await p.goto(`${s.url}?juego=${id}`); await p.locator('.aprende').click(); await p.locator('.guia').waitFor(); const dichos = new Set(), hasta = Date.now() + (['conquian', 'escoba'].includes(id) ? 18000 : 9000);
    // Hace lo que la guía señala, sin volver a tocar lo que ya escogió; si no señala nada, pide pista o toca lo que se pueda.
    while (Date.now() < hasta && !await p.locator('.solo-fin').count()) {
      dichos.add(await p.locator('.guia p').innerText().catch(() => '')); await cabe(p, [...dichos].at(-1));
      await p.evaluate(() => { const v = q => [...document.querySelectorAll(q)].filter(n => !n.disabled && n.offsetParent), h = document.querySelector('.guia-si'), m = v('[data-guia-aqui]').reverse(), f = m.filter(n => n.getAttribute('aria-pressed') !== 'true'), a = m.length && !f.length ? v('.mandos-solo .boton.amarillo, .boton.chico-solo.amarillo').slice(0, 1) : f, i = window.va = (window.va ?? -1) + 1, l = v('main.solo button').filter(n => !n.closest('.solo-arriba,.guia,.al-lado') && !/Me voy|Deshacer/.test(n.textContent)), n = a.length && Math.random() < .9 ? a[i % a.length] : l[Math.floor(Math.random() * l.length)]; if (h && Math.random() < .5) return h.click(); if (!n) return; const k = n.getBoundingClientRect(), x = { bubbles: true, clientX: k.x + k.width / 2, clientY: k.y + k.height / 2, pointerId: 1, button: 0 }; try { n.dispatchEvent(new PointerEvent('pointerdown', x)); n.dispatchEvent(new PointerEvent('pointerup', x)); } catch { /* nada */ } n.click(); });
      await p.waitForTimeout(160);
    }
    assert.ok(dichos.size > 2, `dijo ${dichos.size}: ${[...dichos]}`); assert.equal(await p.locator('.solo-falla').count(), 0);
  }
})),
];
await Promise.all([0, 1, 2, 3, 4].map(async () => { for (let x; (x = L.shift());) await x(); }));
await b.close(); console.log(malos ? `${malos} fallaron` : 'Todo bien'); process.exit(malos ? 1 : 0);
