// Llevar las cartas y las fichas con el dedo y con el ratón, tu color y los juegos bajados del Rummy. Uso: node pruebas/arrastra.e2e.mjs [parte del nombre] (antes se compila)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { levantar } from './servidor.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), solo = process.argv[2] ?? ''; let malos = 0;
const CEL = { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, userAgent: devices['Pixel 7'].userAgent }, PC = { viewport: { width: 1280, height: 720 } };
const caso = async (t, id, o, f, antes = {}) => {
  if (!t.includes(solo)) return; const s = await levantar(), c = await b.newContext({ ...o, serviceWorkers: 'block' }), mal = [];
  try {
    await c.addInitScript(a => { for (const [k, v] of Object.entries(a)) localStorage[k] ??= v; }, { vg_ahora_no_chiripa: '4000000000000', ch_prisa: '1', ch_opciones: JSON.stringify({ [id]: { nivel: 'facil', sale: 'yo' } }), ...antes });
    const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => mal.push(e.message)); await p.goto(`${s.url}?juego=${id}`); await p.locator('.pie .boton').click(); await p.waitForTimeout(1500);
    const cdp = o.hasTouch ? await c.newCDPSession(p) : null, ev = (q, x, y) => cdp ? cdp.send('Input.dispatchTouchEvent', { type: q, touchPoints: q === 'touchEnd' ? [] : [{ x, y }] }) : q === 'touchStart' ? p.mouse.move(x, y).then(() => p.mouse.down()) : q === 'touchMove' ? p.mouse.move(x, y) : p.mouse.up();
    const centro = async l => { if (Array.isArray(l)) return l; const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    /** Lleva algo hasta un lugar y cuenta cuántas cartas iban en la mano. */
    const lleva = async (de, a) => { const [x, y] = await centro(de), [X, Y] = await centro(a); await ev('touchStart', x, y); for (let k = 1; k <= 10; k++) { await ev('touchMove', x + ((X - x) * k) / 10, y + ((Y - y) * k) / 10); await p.waitForTimeout(16); } await p.waitForTimeout(150); const n = await p.locator('.en-mano > div').count(); await ev('touchEnd', X, Y); await p.waitForTimeout(500); assert.equal(await p.locator('.en-mano, .se-fue, [data-suelta], .jalada').count(), 0, 'no queda nada en el aire'); return n; };
    const va = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('ch_va_'))));
    await f(p, lleva, va); assert.deepEqual(mal, []); console.log('ok ', t);
  } catch (e) { malos++; console.log('MAL', t, e.message.slice(0, 500)); }
  await c.close(); await s.cerrar();
};
const cambia = async (va, f, t) => { const a = await va(); await f(); assert.notEqual(await va(), a, t); }, igual = async (va, f, t) => { const a = await va(); await f(); assert.equal(await va(), a, t); };
const tuTurno = p => p.locator('.manita[data-turno], .mano-esp[data-tira], .mi-domino[data-turno]').waitFor();

const L = [
  ...[['cel', CEL], ['pc', PC]].flatMap(([d, o]) => [
    () => caso(`brisca ${d}: fuera de la mesa regresa, en la mesa se juega`, 'brisca', o, async (p, lleva, va) => { await tuTurno(p); const c = p.locator('.mano-esp button').first(); await igual(va, async () => assert.equal(await lleva(c, [180, 30]), 1), 'fuera no cuenta'); await cambia(va, () => lleva(c, p.locator('.br-mesa')), 'se juega'); }),
    () => caso(`presidente ${d}: se tira llevándola a la mesa`, 'presidente', o, async (p, lleva, va) => { await tuTurno(p); await cambia(va, () => lleva(p.locator('.manita [data-sirve]').first(), p.locator('.ro-mesa')), 'se tira'); }),
    () => caso(`domino ${d}: se ilumina dónde queda y ahí cae`, 'domino', o, async (p, lleva, va) => { for (let k = 0; k < 8; k++) { const f = p.locator('.mi-domino [data-sirve]'), r = p.getByText('Robar (quedan'); await f.or(r).first().waitFor(); if (await f.count()) break; await r.click(); await p.waitForTimeout(400); } const f = p.locator('.mi-domino [data-sirve]').first(); await f.click(); const a = await p.locator('.sombra-d').first().boundingBox(); await cambia(va, () => lleva(f, [a.x + a.width / 2, a.y + a.height / 2]), 'se pone'); }),
    () => caso(`damas ${d}: la ficha va en el dedo`, 'damas', o, async (p, lleva, va) => { const f = p.locator('.casilla[data-jala]').first(); await f.click(); const a = await p.locator('.seña[data-c=destino]').first().boundingBox(); await f.click(); await igual(va, () => lleva(f, [20, 20]), 'fuera no cuenta'); await cambia(va, () => lleva(f, [a.x + a.width / 2, a.y + a.height / 2]), 'se mueve'); }),
    () => caso(`rummy ${d}: del mazo a la mano, y de la mano al pozo`, 'rummy', o, async (p, lleva, va) => { await p.locator('.ru-mazo:not(:disabled)').waitFor(); const n = await p.locator('.manita button').count(); await lleva(p.locator('.ru-mazo'), p.locator('.manita')); assert.equal(await p.locator('.manita button').count(), n + 1); await cambia(va, () => lleva(p.locator('.manita button').nth(2), p.locator('.ru-pozo')), 'se tira'); }),
  ]),
  () => caso('burro: una mala no se juega y una buena sí', 'burro', CEL, async (p, lleva, va) => { await tuTurno(p); const m = p.locator('.manita button:not([data-sirve])'); if (await m.count()) await igual(va, () => lleva(m.first(), p.locator('.ro-mesa')), 'esa no va'); const b = p.locator('.manita [data-sirve]'); if (await b.count()) await cambia(va, () => lleva(b.first(), p.locator('.ro-mesa')), 'esa sí'); else await cambia(va, () => lleva(p.locator('.monton'), p.locator('.manita')), 'se toma'); }),
  () => caso('mentirosa: se van juntas las escogidas', 'mentirosa', CEL, async (p, lleva, va) => { await p.locator('.manita[data-escoge]').waitFor(); await p.locator('.manita button').nth(1).click(); await p.locator('.manita button').nth(4).click(); await cambia(va, async () => assert.equal(await lleva(p.locator('.manita button').nth(6), p.locator('.me-mesa')), 3), 'se ponen'); assert.match(await p.locator('.me-monton, .me-dijo').allInnerTexts().then(l => l.join(' ')), /3|tres/i); }),
  () => caso('conquian: las escogidas bajan a tus juegos', 'conquian', CEL, async (p, lleva, va) => {
    for (let k = 0; k < 24; k++) {
      const m = p.locator('.mazo-solo[data-llama]'), op = p.locator('.cq-ops button'), paso = p.getByRole('button', { name: 'Paso', exact: true }); await m.or(p.locator('.mano-esp[data-escoge], .mano-esp[data-tira], .solo-fin')).first().waitFor();
      if (await m.count()) { await m.click(); await p.waitForTimeout(300); }
      if (await op.count()) { await p.getByRole('button', { name: /Pista/ }).click(); await p.waitForTimeout(700); const s = p.locator('.mano-esp [data-sel]'), n = await s.count(); if (n) { const t = await p.locator('.mano-esp button').count(); assert.equal(await lleva(s.first(), p.locator('.bajadas[data-d="0"]')), n); assert.equal(await p.locator('.mano-esp button').count(), t - n); return cambia(va, () => lleva(p.locator('.mano-esp button').first(), p.locator('.cq-centro')), 'se tira'); } }
      if (await p.locator('.solo-fin').count()) break; await paso.click(); await p.waitForTimeout(400);
    }
    console.log('   (no salió ningún juego en esta partida)');
  }),
  () => caso('color: se escoge en la configuración y sales con ese', 'damas', CEL, async p => {
    const c = () => p.locator('.bando').evaluateAll(l => l.map(n => getComputedStyle(n).getPropertyValue('--c').trim())); const a = await c(); assert.ok(a.includes('#f2b632'));
    await p.locator('.solo-arriba button').last().click(); await p.getByRole('button', { name: 'Rojo', exact: true }).click(); const z = await c(); assert.ok(z.includes('#ff4a5c') && z.includes('#f2b632'), z.join()); assert.equal(JSON.parse(await p.evaluate(() => localStorage.ch_gustos)).fichas, 'rojo');
  }),
];
await Promise.all([0, 1, 2].map(async k => { for (let i = k; i < L.length; i += 3) await L[i](); })); await b.close(); process.exit(malos ? 1 : 0);
