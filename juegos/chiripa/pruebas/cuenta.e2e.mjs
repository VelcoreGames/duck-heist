// La app de principio a fin: menú, seguir, marcas, historial en la cuenta con dos aparatos, sin internet y aviso de versión nueva. Uso: node pruebas/cuenta.e2e.mjs (antes se compila)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { levantar, NOMBRE, sesion } from './servidor.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(); let malos = 0;
const CEL = { ...devices['Pixel 7'] }, PC = { viewport: { width: 1280, height: 720 } };
const caso = async (t, f) => { const s = await levantar(), cs = []; try { await f(s, async (o = CEL, antes = {}) => { const c = await b.newContext(o); cs.push(c); await c.addInitScript(a => { if (localStorage.puesto) return; localStorage.puesto = 1; Object.entries(a).forEach(([k, v]) => localStorage.setItem(k, v)); }, { 'vg_ahora_no_chiripa': String(Date.now()), ...antes }); const p = await c.newPage(); p.on('pageerror', e => { throw e; }); await p.goto(s.url); return p; }); console.log('ok ', t); } catch (e) { malos++; console.log('MAL', t, e.message.slice(0, 600)); } await Promise.all(cs.map(c => c.close())); await s.cerrar(); };
/** Hanói se gana siempre si se siguen las pistas. */
const ganaHanoi = async p => {
  await p.locator('[data-id=hanoi]').click(); await p.locator('.pie .boton').click();
  for (let i = 0; i < 40 && !await p.locator('.solo-fin').count(); i++) { const pista = p.getByRole('button', { name: 'Pista' }); if (await pista.isDisabled()) { await p.waitForTimeout(300); continue; } await pista.click(); await p.locator('.hanoi [data-pista=de]').click(); await p.waitForTimeout(40); const a = p.locator('.hanoi [data-pista=a]'); await a.click(); await p.waitForTimeout(40); }
};
const marcasYa = (p, h = [{ i: 'quince', o: { nivel: 'facil' }, g: 1, m: 40, c: Math.floor(Date.now() / 1000) }]) => p.evaluate(h => { localStorage.ch_historial = JSON.stringify(h); localStorage.ch_marcas = JSON.stringify({ 'quince.facil': { j: 1, g: 1, e: 0, r: 1, mr: 1, m: 40 } }); }, h);

await caso('menú: 39 juegos, nombre, atrás y al azar', async (s, abre) => {
  const p = await abre(); assert.equal(await p.locator('.piso .losa').count(), 39); assert.match(await p.title(), new RegExp(NOMBRE)); assert.equal(await p.getByRole('button', { name: 'Entrar' }).count(), 1);
  await p.locator('[data-id=memoria]').click(); await p.locator('.portada h1').waitFor(); await p.goBack(); await p.locator('.piso').waitFor(); assert.ok(await p.evaluate(() => scrollY) > 300, 'regresa a donde estaba');
  await p.locator('.suerte:not(.lupa)').click(); await p.locator('.portada h1').waitFor(); await p.goto(`${s.url}?juego=damas`); await p.locator('.cartel .redondo:not(.favorito)').click(); await p.locator('.piso').waitFor(); assert.equal(new URL(p.url()).search, '');
});
await caso('seguir donde ibas', async (s, abre) => {
  const p = await abre(); await p.locator('[data-id=gato]').click(); await p.locator('.pie .boton').click(); await p.locator('.tablero button, .tablero').first().waitFor(); await p.locator('.tablero').click({ position: { x: 30, y: 30 } }); await p.waitForTimeout(1500);
  await p.goto(s.url); await p.locator('.sigue').click(); await p.locator('.a-medias .boton').click(); await p.locator('main.solo').waitFor();
});
await caso('ganar: se anota la marca y sale en el historial', async (s, abre) => {
  const p = await abre(); await ganaHanoi(p); await p.locator('.solo-fin').waitFor({ timeout: 6000 }); await p.goto(`${s.url}?perfil`); await p.locator('.historial li').first().waitFor(); assert.match(await p.locator('.historial li').first().innerText(), /Hanói[\s\S]*Ganaste/); assert.equal(await p.locator('.totales dd').first().innerText(), '1');
});
await caso('cuenta: el historial pasa de un aparato a otro, sin repetirse', async (s, abre) => {
  const a = await abre(CEL, { vg_account_session_v2: sesion('ana') }); await marcasYa(a); await a.goto(`${s.url}?perfil`); await a.getByText(/Guardado/).waitFor(); assert.equal(s.nube.size, 1);
  const z = await abre(PC, { vg_account_session_v2: sesion('ana') }); await z.locator('.mi-ficha').click(); await z.locator('.historial li').waitFor(); assert.match(await z.locator('.historial').innerText(), /otro aparato/); assert.equal(await z.locator('.totales dd').first().innerText(), '1');
  await marcasYa(z); await z.reload(); await z.getByText(/Guardado/).waitFor(); assert.equal(await z.locator('.totales dd').first().innerText(), '2'); await a.reload(); await a.getByText(/Guardado/).waitFor(); assert.equal(await a.locator('.totales dd').first().innerText(), '2'); assert.equal(await a.locator('.historial li').count(), 2);
  const antes = s.guardadas; await a.reload(); await a.getByText(/Guardado/).waitFor(); assert.equal(s.guardadas, antes, 'no guarda si no hay nada nuevo');
});
await caso('cuenta: dos aparatos guardan a la vez y no se pierde nada', async (s, abre) => {
  const a = await abre(CEL, { vg_account_session_v2: sesion('ana') }); await marcasYa(a); s.antes = k => s.nube.set(k, { revision: 7, payload: { datos: { v: 1, aparatos: { otro: { c: 1, m: { gato: { j: 3, g: 1, e: 1, r: 0, mr: 1 } }, h: [] } } } } });
  await a.goto(`${s.url}?perfil`); await a.getByText(/Guardado/).waitFor(); assert.equal(Object.keys(s.nube.get('ana/chiripa').payload.datos.aparatos).length, 2); assert.equal(await a.locator('.totales dd').first().innerText(), '4');
});
await caso('cuenta: otra persona no ve lo de la anterior, y salir funciona', async (s, abre) => {
  const a = await abre(CEL, { vg_account_session_v2: sesion('ana') }); await marcasYa(a); await a.goto(`${s.url}?perfil`); await a.getByText(/Guardado/).waitFor(); await a.getByText('Salir de la cuenta').click(); await a.getByText('Sí, salir').click(); await a.getByText('Entrar con Google').waitFor();
  await a.evaluate(x => { localStorage.vg_account_session_v2 = x; }, sesion('luis')); await a.reload(); await a.getByText(/Guardado/).waitFor(); assert.equal(await a.locator('.totales dd').first().innerText(), '0');
});
await caso('entrar con Google: el botón lleva a la entrada y el letrero respeta "Ahora no"', async (s, abre) => {
  const a = await abre(CEL, { 'vg_ahora_no_chiripa': '0' }); await a.locator('dialog.invita').waitFor({ timeout: 8000 }); await a.getByText('Ahora no').click(); await a.locator('dialog.invita').waitFor({ state: 'detached' }); await a.reload(); await a.waitForTimeout(1200); assert.equal(await a.locator('dialog.invita').count(), 0);
  await a.goto(`${s.url}?perfil`); await a.getByRole('button', { name: 'Entrar con Google' }).click(); await a.waitForURL(u => !u.pathname.startsWith('/chiripa'), { timeout: 5000 });
});
await caso('sin internet: abre y se juega todo', async (s, abre) => {
  const p = await abre(); const completo = () => p.evaluate(async base => { const c = await caches.open('chiripa-1'), l = await (await fetch('archivos.json')).json(), hay = new Set((await c.keys()).map(q => new URL(q.url).pathname)); return hay.has(base) && hay.has('/cuenta.js') && l.every(f => hay.has(`${base}assets/${f}`)); }, new URL(s.url).pathname);
  for (let i = 0; i < 60 && !await completo(); i++) await p.waitForTimeout(300); assert.ok(await completo(), 'no se guardó todo');
  s.caido = true; for (const id of ['secreta', 'ajedrez', 'mahjong', 'poker']) { await p.goto(`${s.url}?juego=${id}`); await p.locator('.pie .boton').click(); await p.waitForTimeout(700); assert.equal(await p.locator('.solo-falla').count(), 0, id); assert.ok(await p.locator('main.solo button').count() > 3, id); }
});
await caso('versión nueva: avisa en la página y en la app', async (s, abre) => {
  s.version = { version: '9.9', web: 'otro.js', app: { codigo: 99, nombre: '9.9', archivo: 'x-9.9.apk' } };
  const p = await abre(); await p.getByText('Hay una versión nueva').waitFor({ timeout: 9000 }); const q = await abre(); await q.goto(`${s.url}?app=1`); await q.getByText('Actualiza la app').first().waitFor({ timeout: 9000 }); assert.match(await q.locator('a[href$="x-9.9.apk"]').first().innerText(), /9\.9/);
});
await caso('cada lugar enseña lo suyo: PC, celular y app', async (s, abre) => {
  const pc = await abre(PC); await pc.goto(`${s.url}?juego=dosmil`); await pc.getByText('Cómo se juega').click(); assert.match(await pc.locator('.hoja').innerText(), /flechas/); assert.doesNotMatch(await pc.locator('.hoja').innerText(), /dedo/);
  const cel = await abre(); await cel.goto(`${s.url}?juego=dosmil`); await cel.getByText('Cómo se juega').click(); assert.match(await cel.locator('.hoja').innerText(), /dedo/); await cel.goto(s.url); assert.equal(await cel.getByText('Instalar en mi celular').count(), 1);
  const app = await abre(); await app.goto(`${s.url}?app=1`); assert.equal(await app.getByText(/Instalar/).count(), 0);
});
await caso('teclado en la computadora', async (s, abre) => {
  const p = await abre(PC); await p.goto(`${s.url}?juego=secreta`); await p.locator('.pie .boton').click(); await p.waitForTimeout(800); await p.keyboard.type('perro'); assert.match((await p.locator('.secreta').innerText()).replace(/\s/g, '').toLowerCase(), /^perro/);
  await p.goto(`${s.url}?juego=dosmil`); await p.locator('.pie .boton').click(); await p.waitForTimeout(700); const ve = () => p.evaluate(() => localStorage.ch_va_dosmil); for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) { await p.keyboard.press(k); await p.waitForTimeout(250); } assert.ok(JSON.parse(await ve()).e.f.length > 2);
});
await b.close(); console.log(malos ? `${malos} fallaron` : 'Todo bien'); process.exit(malos ? 1 : 0);
