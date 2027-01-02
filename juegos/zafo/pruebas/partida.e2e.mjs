// Juega partidas completas con celulares simulados contra la base temporal.
// Uso: npm run partida, o por partes a la vez: node partida.e2e.mjs 1/3, o solo unos: MDU_SOLO='turbo|final' npm run partida
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levantarBase } from './base.mjs';
import { levantarServidor } from './servidor.mjs';
import { letras, palabraLarga } from '../src/utiles.ts';
import { MODOS } from '../src/textos.ts';
import { repartir } from '../../../supabase/functions/mdu-avisos/repartir.ts';
import { suscribir } from './navegador-falso.mjs';
import qrcode from 'qrcode-generator';

const { chromium } = createRequire(import.meta.url)('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url));
const CAPTURAS = process.env.MDU_CAPTURAS || join(AQUI, 'capturas');
const compilado = mkdtempSync(join(process.env.MDU_TMP || tmpdir(), 'mdu-web-'));
const [parte, partes] = (process.argv[2] ?? '1/1').split('/').map(Number);
let turno = 0;
mkdirSync(CAPTURAS, { recursive: true });
execFileSync('npx', ['vite', 'build', '--config', join(AQUI, '../vite.config.ts'), '--outDir', join(compilado, 'zafo'), '--emptyOutDir', '--logLevel', 'warn'], { cwd: join(AQUI, '../../..'), stdio: 'inherit' });

await (await import('../../../scripts/sitio.mjs')).armaSitio(compilado); // trae /entrar/

const SONIDOS = JSON.parse(readFileSync(join(AQUI, '../src/sonidos/mapa.json'), 'utf8')).sonidos;
const db = await levantarBase();
const web = await levantarServidor(db, compilado);
const navegador = await chromium.launch();
const DIR = `${web.origen}/zafo/`, ANTES = `${web.origen}/me-debes-una/`;
const fallas = [];
const { clave } = (await db.sql('select clave from private.mdu_buzon'))[0];
const suscritos = new Map();  // dirección → celular simulado, sus llaves y en cuál de las dos direcciones del juego está
/** Hace de cartero y de servicio de avisos: manda lo pendiente y lo entrega al navegador de cada quien. */
const cartero = () => repartir(clave, (f, d) => db.llamarComo('service_role', null, 'cartero_mdu_' + f, d), async (url, o) => {
  const { p, s, casa } = suscritos.get(url) ?? {};
  if (!p) return new Response(null, { status: 410 });
  await p.cdp.send('ServiceWorker.deliverPushMessage', { origin: web.origen, registrationId: await p.registro(casa), data: JSON.stringify(s.abrir(o.body)) });
  return new Response(null, { status: 201 });
});
await cartero(); // la primera vez crea las llaves
let abiertos = [];

const TAM = { grande: { width: 390, height: 844 }, chico: { width: 360, height: 640 }, tablet: { width: 820, height: 1180 }, compu: { width: 1280, height: 800 } };
async function celular(nombre, { tam = 'grande', quieto = false, primeraVez = false, ua, en = navegador } = {}) {
  const ctx = await en.newContext({ viewport: TAM[tam], deviceScaleFactor: 2, isMobile: tam !== 'compu', hasTouch: tam !== 'compu', ...(ua && { userAgent: ua }), locale: 'es-MX', reducedMotion: quieto ? 'reduce' : 'no-preference', permissions: ['clipboard-read', 'clipboard-write'] });
  // Casi todas las partidas son de alguien que ya vio las explicaciones.
  if (!primeraVez) await ctx.addInitScript(l => { try { localStorage.setItem('mdu_guias_v2', l); } catch { /* página en blanco */ } }, JSON.stringify(MODOS.map(m => m.id)));
  // Con MDU_LETRA=grande se juega todo con la letra grande, para ver que nada se corte.
  if (process.env.MDU_LETRA) await ctx.addInitScript(() => { try { if (!localStorage.getItem('mdu_letra')) localStorage.setItem('mdu_letra', 'true'); } catch { /* página en blanco */ } });
  // Anota todo lo que suena y para cuándo.
  await ctx.addInitScript(() => { window.oido = []; const toca = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t, desde, dura) { window.oido.push([desde, t - this.context.currentTime]); return toca.call(this, t, desde, dura); }; });
  const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.oye = async () => (await p.evaluate(() => window.oido.splice(0))).map(([desde]) => Object.entries(SONIDOS).flatMap(([n, c]) => c.map(([t]) => [Math.abs(t - desde), n])).sort((x, y) => x[0] - y[0])[0][1]);
  p.on('pageerror', e => /ViewTransition opt-in|Transition was/.test(e.message) || fallas.push(`${nombre}: ${e.message}`)); // Chrome lo dice al ir de /entrar/ al juego
  // ERR_EMPTY_RESPONSE solo sale cuando la prueba finge que el sitio se cayó (`ajustes.caido`).
  p.on('console', m => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|status of 4|ERR_FAILED|ERR_EMPTY_RESPONSE/.test(m.text())) fallas.push(`${nombre}: ${m.text()}`); });
  p.quien = nombre;
  p.boton = (t, o = {}) => p.getByRole('button', { name: t, ...o });
  p.ver = t => p.getByText(t).first().waitFor();
  p.foto = async (n, espera = 900) => {
    await p.waitForTimeout(espera);
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (sobra > 0) fallas.push(`${n}: se desborda ${sobra}px a lo ancho`);
    const cortados = await p.evaluate(() => [...(document.querySelector('dialog[open]') ?? document).querySelectorAll('button:not(.rivales *, .abanico *, .grupos *, .tira-gente *), input, h1, h2, a')].filter(e => { const c = e.getBoundingClientRect(); return c.width && (c.left < -1 || c.right > innerWidth + 1); }).map(e => e.textContent || e.className));
    if (cortados.length) fallas.push(`${n}: se corta a los lados: ${cortados.join(' | ')}`);
    await p.screenshot({ path: join(CAPTURAS, `${n}.png`) });
  };
  abiertos.push(ctx);
  return p;
}
/** Con Google prendido, al abrir se ofrece la cuenta: dice "Ahora no" si salió. */
const sinOferta = async p => { if (!web.ajustes.google) return; await p.waitForTimeout(600); if (await p.locator('dialog[open]').count()) await p.boton('Ahora no').click(); };
/** El juego en la lista completa: los que ya jugó y los favoritos salen también arriba, en corto. */
const juegoDe = (p, juego) => p.locator('.modo-juego').filter({ has: p.getByText(juego, { exact: true }) });
async function crearSala(p, { juego = 'Clásico', modo = 'Pareja', dura = 'Una semana' } = {}) {
  await p.goto(DIR);
  await sinOferta(p);
  await p.boton('Crear una sala').click();
  await juegoDe(p, juego).click();
  // Los que solo son para dos, o para tres o más, no preguntan con quién.
  await p.getByLabel('¿Cómo te dicen?').waitFor(); const con = p.boton(new RegExp('^' + modo)); if (await con.count()) await con.click();
  if (/Clásico|^Calientes/.test(juego)) await p.boton(dura).click();
  await p.getByLabel('¿Cómo te dicen?').fill(p.quien);
  await p.boton('Crear sala').click();
  await p.ver('Pasa el código');
  return (await p.locator('.codigo-grande').textContent()).trim();
}
/** Lo que cae sobre la carta (el sello, la moneda, la verde) queda encima de ella y no le empuja el texto. */
async function encima(p, que) {
  const caja = q => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, alto: r.height }; }, q);
  const c = await caja('.escena .tapete'), e = await caja(`.escena ${que}`), lejos = Math.hypot(c.x - e.x, c.y - e.y);
  assert.ok(lejos < c.alto * 0.15, `${que} cae encima de la carta (quedó a ${Math.round(lejos)} px del centro)`);
}

async function entrar(p, codigo, { enlace = false, deprisa = false } = {}) {
  await p.goto(enlace ? `${DIR}?sala=${codigo}` : DIR);
  // Quien ya tiene salas entra con el botón de abajo; quien no, tiene el formulario a la vista.
  if (!enlace) {
    const boton = p.boton('Tengo un código');
    await p.getByRole('textbox', { name: 'Código' }).or(boton).first().waitFor();
    // Mientras llega la lista de salas, el botón está aunque al final no haya ninguna.
    if (!deprisa) await p.waitForFunction(() => !document.querySelector('.mis-salas > [role=status]'));
    if (await boton.count()) await boton.click();
    await p.getByRole('textbox', { name: 'Código' }).fill(codigo.toLowerCase());
  }
  await p.getByLabel('Tu nombre').fill(p.quien);
  await p.boton('Entrar a la sala').click();
  await p.ver('Pasa el código');
}
/** Deja a alguien con estas cartas y ninguna otra. */
async function mano(codigo, nombre, cartas) {
  const [j] = await db.sql('select j.id,j.sala_id from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id where s.codigo=$1 and j.nombre=$2', [codigo, nombre]);
  await db.sql('delete from public.mdu_manos where jugador_id=$1', [j.id]);
  for (const [i, c] of cartas.entries()) await db.sql(`insert into public.mdu_manos(sala_id,jugador_id,carta,recibida_en) values($1,$2,$3,now()+$4*interval '1 ms')`, [j.sala_id, j.id, c, i]);
  await db.sql('update public.mdu_salas set rev=rev+1 where id=$1', [j.sala_id]);
}
let completo = null;
/** Un celular que sí puede recibir avisos. El navegador de pruebas no se puede suscribir de verdad: eso se finge, lo demás es real. */
async function conAvisos(nombre, { contesta = 'granted', app = false, ...o } = {}) {
  // El navegador recortado que se usa en los demás casos niega los avisos siempre.
  completo ??= await chromium.launch({ channel: 'chromium' });
  const p = await celular(nombre, { ...o, en: completo }), ctx = p.context();
  await ctx.grantPermissions(['notifications', 'clipboard-read', 'clipboard-write'], { origin: web.origen });
  p.suscripcion = suscribir(); suscritos.set(p.suscripcion.direccion, { p, s: p.suscripcion, casa: DIR });
  p.deAntes = suscribir(); suscritos.set(p.deAntes.direccion, { p, s: p.deAntes, casa: ANTES });
  const datos = ({ direccion, p256dh, auth }) => ({ direccion, p256dh, auth });
  await ctx.addInitScript(({ nueva, deAntes, contesta, app }) => {
    const leer = k => localStorage.getItem('prueba_' + k), bytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    if (app) navigator.standalone = true;
    Object.defineProperty(Notification, 'permission', { get: () => leer('permiso') ?? 'default' });
    Notification.requestPermission = async () => { if (!leer('permiso')) localStorage.setItem('prueba_permiso', contesta); return Notification.permission; };
    if (!window.ServiceWorkerRegistration) return; // la página en blanco
    // Como en un navegador de verdad, cada dirección del juego tiene su propia suscripción.
    Object.defineProperty(ServiceWorkerRegistration.prototype, 'pushManager', { get() {
      const [s, cual] = this.scope.endsWith('/me-debes-una/') ? [deAntes, 'llave_de_antes'] : [nueva, 'llave'];
      const suscripcion = llave => ({ endpoint: s.direccion, options: { applicationServerKey: bytes(llave).buffer }, getKey: k => bytes(s[k]).buffer, unsubscribe: async () => { localStorage.removeItem('prueba_' + cual); return true; } });
      return {
        getSubscription: async () => (leer(cual) ? suscripcion(leer(cual)) : null),
        subscribe: async ({ applicationServerKey: k }) => { const t = btoa(String.fromCharCode(...k)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); localStorage.setItem('prueba_' + cual, t); return suscripcion(t); },
      };
    } });
  }, { nueva: datos(p.suscripcion), deAntes: datos(p.deAntes), contesta, app });
  p.cdp = await ctx.newCDPSession(p);
  const registros = {};
  p.cdp.on('ServiceWorker.workerRegistrationUpdated', e => { for (const x of e.registrations) if (!x.isDeleted) registros[x.scopeURL] = x.registrationId; });
  p.registro = async casa => { while (!registros[casa]) await new Promise(r => setTimeout(r, 50)); return registros[casa]; };
  await p.cdp.send('ServiceWorker.enable');
  p.trabajador = async (casa = DIR) => ctx.serviceWorkers().find(w => w.url() === `${casa}sw.js`) ?? ctx.waitForEvent('serviceworker', w => w.url() === `${casa}sw.js`);
  p.enBarra = async casa => (await p.trabajador(casa)).evaluate(async () => (await self.registration.getNotifications()).map(n => ({ titulo: n.title, cuerpo: n.body, sala: n.data.sala, marca: n.badge, icono: n.icon })));
  /** Lo que hay en la barra, ya que llegó algo: el navegador lo entrega un instante después. */
  p.llega = async casa => { for (let i = 0; i < 40; i++) { const b = await p.enBarra(casa); if (b.length) return b; await new Promise(r => setTimeout(r, 100)); } return []; };
  p.tocarAviso = async (titulo, casa) => (await p.trabajador(casa)).evaluate(async t => { const [n] = (await self.registration.getNotifications()).filter(x => x.title === t); self.dispatchEvent(new NotificationEvent('notificationclick', { notification: n })); }, titulo);
  return p;
}
const abrirMenu = p => p.boton('Opciones de la sala').click();
/** Abre el menú de la sala y toca un renglón. */
const enMenu = async (p, t) => { await abrirMenu(p); await p.getByRole('dialog').getByRole('button', { name: t }).click(); };
const puntos = async codigo => Object.fromEntries((await db.sql('select nombre,puntos from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id where codigo=$1', [codigo])).map(x => [x.nombre, x.puntos]));
const lanzarElegida = async (p, carta, boton) => { await p.locator('.abanico').getByRole('button', { name: carta, exact: true }).click(); await p.boton(boton).click(); };

/** Escoge hasta dónde llegar con las cartas calientes, diciendo antes que es mayor si se lo preguntan. */
async function nivel(p, t, boton = 'Escoger mi nivel') {
  await p.boton(boton).click(); const mayor = p.boton('Sí, tengo 18 o más'), uno = p.getByRole('dialog').getByRole('button', { name: new RegExp('^' + t) });
  await mayor.or(uno).first().waitFor(); if (await mayor.count()) { assert.equal(await uno.count(), 0, 'antes de decir su edad no se ve nada'); await p.foto(`O2-mayor-${p.quien}`, 500); await mayor.click(); } await p.foto(`O2-nivel-${p.quien}`, 300); await uno.click(); await p.getByRole('dialog').waitFor({ state: 'detached' });
}
async function caso(nombre, f) {
  if (process.env.MDU_SOLO && !new RegExp(process.env.MDU_SOLO).test(nombre)) return;
  if (turno++ % partes !== parte - 1) return;
  const t = Date.now();
  try { await f(); console.log(`ok   ${nombre} (${((Date.now() - t) / 1000).toFixed(1)} s)`); }
  catch (e) {
    fallas.push(`${nombre}: ${e.message}`);
    console.log(`MAL  ${nombre}\n     ${e.message.split('\n').slice(0, 6).join('\n     ')}`);
    for (const [i, c] of abiertos.entries()) for (const p of c.pages()) await p.screenshot({ path: join(CAPTURAS, `error-${nombre.slice(0, 20).replace(/\W+/g, '-')}-${i}.png`) }).catch(() => {});
  }
  await Promise.all(abiertos.map(c => c.close()));
  // Si un caso falló con Google prendido, que no se atoren los que siguen.
  abiertos = []; web.ajustes.google = false;
}

await caso('pareja: crear, entrar con código, repartir, lanzar, responder, cumplir y confirmar', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' });
  await lupe.goto(DIR); await lupe.foto('01-entrada', 1300);
  await ana.goto(DIR); await ana.foto('01-entrada-chico', 1300);
  await lupe.boton('Crear una sala').click(); await lupe.foto('02-modos'); await lupe.boton(/^Clásico/).click(); await lupe.foto('02-crear');
  const codigo = await crearSala(lupe);
  await lupe.foto('03-espera-sola');
  await lupe.boton('Mostrar QR').click(); await lupe.foto('03-qr'); await lupe.boton('Cerrar').click();
  await lupe.boton('Compartir enlace').click(); await lupe.ver('Listo, enlace copiado');
  const copiado = await lupe.evaluate(() => navigator.clipboard.readText());
  assert.ok(copiado.endsWith(`/zafo/?sala=${codigo}`), copiado);
  await ana.goto(`${DIR}?sala=${codigo}`); await ana.foto('04-invitada-chico');
  await entrar(ana, codigo, { enlace: true });
  await lupe.ver('Ya están los dos');
  await nivel(lupe, 'Caliente', 'Escoger'); await lupe.ver('Tú: Caliente. Falta que Ana escoja.'); await lupe.foto('05-espera-dos');
  await ana.ver('Lupe ya escogió.'); await ana.ver('Lupe reparte cuando estén todos.'); await ana.foto('05-espera-chico');
  await lupe.boton('Repartir cartas').click();
  await ana.ver('Mi mano'); await lupe.foto('06-mano', 1600); await ana.foto('06-mano-chico', 1600);
  assert.equal(await lupe.locator('.abanico button').count(), 6);
  await mano(codigo, 'Lupe', [1, 28, 29, 55, 106, 140]); await mano(codigo, 'Ana', [73, 81, 139, 89]);
  await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 6 && document.querySelector('.abanico .f-verde'));
  await lupe.waitForTimeout(2300);
  const carta = (await db.sql('select nombre from public.mdu_cartas where num=1'))[0]?.nombre;
  await lupe.locator('.abanico').getByRole('button', { name: carta, exact: true }).click();
  await lupe.getByLabel('Agrega un detalle (opcional)').fill('De pastor, con todo');
  await lupe.boton('Lanzar a Ana').click();
  await lupe.ver(`${carta} va para Ana`);
  await ana.ver('Lupe te lanzó una carta'); await ana.foto('07-recibe-chico', 1500);
  await ana.ver('De pastor, con todo');
  await ana.boton('Va, la cumplo').click(); await ana.ver('Cuando la cumplas ganas 3 puntos y Lupe gana 1.'); await ana.foto('08-va-chico'); await encima(ana, '.sello');
  await ana.boton('Volver a mi mano').click();
  await lupe.ver(`Ana aceptó ${carta}`); await lupe.foto('08-aviso', 300);
  await ana.boton(/^Pendientes/).click(); await ana.foto('09-pendientes-chico');
  await ana.boton('Ya cumplí').click(); await ana.ver('Falta que te confirmen');
  await lupe.boton(/^Pendientes/).click(); await lupe.ver('¿Ya cumplió?'); await lupe.foto('10-confirmar');
  await lupe.boton('Sí, cumplió').click();
  await ana.ver(`Cumpliste ${carta}`.replace('Cumpliste', 'cumpliste'));
  assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 3 });
  await ana.boton('Marcador').click(); await ana.foto('11-marcador-chico');
});

await caso('verdes: Nel, El Volado, Regateo y "Esta no"', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana');
  const codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  const n = Object.fromEntries((await db.sql('select num,nombre from public.mdu_cartas')).map(c => [c.num, c.nombre]));
  await mano(codigo, 'Lupe', [1, 28, 29, 30]); await mano(codigo, 'Ana', [139, 144, 146, 73]);
  await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 4); await lupe.waitForTimeout(500);
  await lanzarElegida(lupe, n[1], 'Lanzar a Ana');
  await ana.ver('Lupe te lanzó una carta'); await ana.boton('Responder con una verde').click();
  await ana.ver('Escoge tu respuesta'); await ana.locator('.lista-verdes').getByRole('button', { name: new RegExp('^' + n[144]) }).click();
  assert.ok(await ana.boton(`Usar ${n[144]}`).isDisabled());
  await ana.foto('12-verdes');
  await ana.locator('.lista-verdes').getByRole('button', { name: new RegExp('^' + n[139]) }).click(); await ana.boton(`Usar ${n[139]}`).click();
  await ana.ver('Cancelada. Tú gastaste tu verde y Lupe su carta.'); await ana.foto('13-nel'); await encima(ana, '.golpe');
  await ana.boton('Volver a mi mano').click(); await lupe.ver(`Ana canceló ${n[1]} con ${n[139]}`);
  await lanzarElegida(lupe, n[28], 'Lanzar a Ana');
  await ana.ver('Lupe te lanzó una carta'); await ana.boton('Responder con una verde').click();
  await ana.locator('.lista-verdes').getByRole('button', { name: new RegExp('^' + n[146]) }).click(); await ana.boton(`Usar ${n[146]}`).click();
  await ana.locator('.moneda').waitFor(); assert.equal(await ana.locator('.voltea.nueva').count(), 0, 'la carta no se voltea otra vez'); await ana.foto('14-volado', 600);
  await ana.getByText(/¡Ganaste! La carta se cancela\.|Perdiste\. Te toca cumplirla\./).waitFor(); await ana.foto('14-volado-fin', 1400); await encima(ana, '.moneda');
  await ana.boton('Volver a mi mano').click();
  await lanzarElegida(lupe, n[29], 'Lanzar a Ana');
  await ana.ver('Lupe te lanzó una carta'); await ana.boton(`Responder con ${n[144]}`).click();
  await ana.getByLabel('¿Qué cambias?').fill('Sí, pero el domingo'); await ana.boton(`Usar ${n[144]}`).click(); await ana.ver('Aceptada con tu cambio.'); await ana.boton('Volver a mi mano').click();
  await lupe.boton('Pendientes').click(); await lupe.ver('Cambio: Sí, pero el domingo'); await lupe.foto('15-regateo');
  const antes = await puntos(codigo);
  await lupe.boton('Mi mano').click();
  // Con dos pendientes ya no se le puede lanzar otra; si el volado la canceló, sí.
  if (await lupe.boton('Lanzar a Ana').isVisible()) {
    await lupe.boton('Lanzar a Ana').click(); await ana.ver('Lupe te lanzó una carta');
    await ana.boton(/^Esta no, paso sin carta/).click(); await ana.ver('La carta regresa a la mano de Lupe.'); await ana.foto('16-estano');
    assert.deepEqual(await puntos(codigo), antes);
    await ana.boton('Volver a mi mano').click(); await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 1);
  } else await lupe.boton('Ana: Ya tiene 2').waitFor();
});

await caso('amigos: tres personas, escoger a quién, El Suplente y llegar tarde', async () => {
  const beto = await celular('Beto'), caro = await celular('Caro', { quieto: true }), dani = await celular('Dani'), eli = await celular('Eli');
  const codigo = await crearSala(beto, { modo: 'Amigos', dura: 'Una noche' }); await entrar(caro, codigo); await entrar(dani, codigo);
  await beto.ver('Van 3 de 10'); await beto.foto('17-espera-amigos'); await beto.boton('Repartir cartas').click(); await caro.ver('Mi mano'); await dani.ver('Mi mano');
  await entrarTarde(eli, codigo); await beto.locator('.rivales').getByText('Eli').waitFor();
  const n = Object.fromEntries((await db.sql('select num,nombre from public.mdu_cartas')).map(c => [c.num, c.nombre]));
  await mano(codigo, 'Beto', [1, 106]); await mano(codigo, 'Caro', [145, 30]);
  await beto.waitForFunction(() => document.querySelectorAll('.abanico button').length === 2);
  assert.ok(await beto.boton('Escoge a quién').isDisabled());
  await beto.foto('18-rivales');
  await beto.locator('.rivales').getByRole('button', { name: 'Caro' }).click(); await lanzarElegida(beto, n[1], 'Lanzar a Caro');
  await caro.ver('Beto te lanzó una carta'); await caro.boton(`Responder con ${n[145]}`).click(); await caro.locator('.verde-opcion').getByRole('button', { name: 'Dani' }).click(); await caro.foto('19-suplente', 100);
  await caro.boton(`Usar ${n[145]}`).click(); await caro.ver('Ya le tocó a alguien más.'); await caro.boton('Volver a mi mano').click();
  await dani.ver('Beto te lanzó una carta'); await dani.ver('No tienes cartas verdes para responder.').catch(() => dani.ver('Llegó de rebote, así que ya no se responde con verde.')); await dani.foto('20-suplida');
  await eli.boton(/^Pendientes/).click(); await eli.ver('Entre los demás'); await eli.foto('21-entre-otros');
});
async function entrarTarde(p, codigo) { await p.goto(`${DIR}?sala=${codigo}`); await p.getByLabel('Tu nombre').fill(p.quien); await p.boton('Entrar a la sala').click(); await p.ver('Mi mano'); }

await caso('recargar, volver atrás, sesión vencida y quedarse sin internet', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana');
  const codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await ana.reload(); await ana.ver('Mi mano');
  await ana.goBack(); await ana.ver('Tus salas'); await ana.foto('22-tus-salas'); await ana.locator('.fila-sala').click(); await ana.ver('Mi mano');
  await enMenu(ana, 'Ir al inicio'); await ana.ver('Tus salas');
  assert.equal(new URL(ana.url()).search, ''); await ana.locator('.fila-sala').click(); await ana.ver('Mi mano');
  // Quien llegó por el enlace sale del juego con un solo "atrás".
  const nuevo = await celular('Nuevo'), otro = await celular('Otro'), c2 = await crearSala(otro);
  await nuevo.goto('about:blank'); await entrar(nuevo, c2, { enlace: true }); await nuevo.goBack(); assert.equal(nuevo.url(), 'about:blank');
  const { creadas } = web.ajustes;
  web.vencerSesiones();
  await ana.waitForTimeout(3000); await ana.reload(); await ana.ver('Mi mano');
  assert.equal(web.ajustes.creadas, creadas, 'no se crea otra cuenta al vencerse la sesión'); assert.ok(web.ajustes.renovadas > 0);
  await mano(codigo, 'Lupe', [1, 28]); await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 2);
  await lupe.context().setOffline(true); await lupe.ver('Sin conexión. Tu partida está a salvo; intento de nuevo.');
  await lupe.boton('Lanzar a Ana').click(); await lupe.ver('No hay conexión. Revisa tu internet.'); await lupe.foto('23-sin-internet', 400);
  await lupe.context().setOffline(false); await lupe.getByText('Sin conexión. Tu partida').waitFor({ state: 'detached', timeout: 20000 });
  await lupe.boton('Lanzar a Ana').click(); await ana.ver('Lupe te lanzó una carta');
  await ana.boton('Cerrar').click(); await ana.boton(/^Pendientes/).click(); await ana.boton('Ver carta').click(); await ana.ver('Lupe te lanzó una carta');
});

await caso('menús: la explicación desde el inicio, el menú de la sala en cada pantalla y los botones siempre a la vista', async () => {
  const lupe = await celular('Lupe', { tam: 'chico' }), ana = await celular('Ana', { tam: 'chico' });
  const aLaVista = async (p, t) => { await p.waitForTimeout(450); const c = await p.boton(t).boundingBox(); assert.ok(c && c.y >= 0 && c.y + c.height <= 640 && c.x >= 0 && c.x + c.width <= 360, `"${t}" se ve completo sin recorrer la pantalla`); };
  await lupe.goto(DIR); await lupe.foto('31-entrada-chico'); await lupe.boton(/^Cómo se juega/).click(); await lupe.ver('Escoge un juego y te lo explico en tres pasos.'); await lupe.foto('31-guias-chico', 600);
  // El buscador: sin acentos ni mayúsculas, primero los que empiezan así, y también por lo que dicen.
  const halla = async q => { await lupe.getByLabel('Buscar un juego').fill(q); await lupe.waitForTimeout(80); return lupe.locator('[role=dialog] .modo-juego b, dialog[open] .modo-juego b').allTextContents(); };
  assert.deepEqual((await halla('CONQUIAN')).slice(0, 1), ['Conquián']); assert.equal((await halla('que'))[0]?.startsWith('¿Qu') || (await halla('que')).length > 0, true); assert.ok((await halla('piramide'))[0] === 'La pirámide'); assert.deepEqual(await halla('zzz'), []); await lupe.ver('No hay ningún juego con “zzz”.');
  await halla('clasi'); await lupe.foto('31-buscar-chico', 300); await lupe.boton(/^Clásico/).click(); await lupe.ver('Lanza una carta'); await lupe.boton('Siguiente').click(); await lupe.boton('Siguiente').click(); await lupe.boton('Listo').click(); await lupe.getByText('Lanza una carta').waitFor({ state: 'detached' });
  await lupe.boton('Borrar lo que escribiste').click(); await lupe.boton(/^Dudo/).waitFor(); await lupe.boton('Cerrar').click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' });
  await lupe.boton('Crear una sala').click(); await lupe.ver('¿A qué juegan?'); await lupe.foto('32-juegos-chico'); await lupe.boton(/^Yo nunca/).click(); await aLaVista(lupe, 'Crear sala'); await aLaVista(lupe, /^Pareja/); await aLaVista(lupe, /^Amigos/); await lupe.foto('33-crear-chico');
  const codigo = await crearSala(lupe, { juego: 'Yo nunca', modo: 'Amigos' }); await aLaVista(lupe, 'Falta que entre alguien'); await lupe.foto('34-espera-chico');
  await abrirMenu(lupe); await lupe.foto('35-menu-espera-chico', 500); assert.equal(await lupe.boton('Terminar la partida').count(), 0); await lupe.boton('Cerrar').click();
  await lupe.boton('Cambiar de juego').click(); await lupe.foto('36-cambiar-chico', 500); await lupe.boton(/^Pregunta o reto/).click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' }); await lupe.ver('Contestas o cumples');
  await entrar(ana, codigo); await lupe.boton('Sacar a Ana').waitFor(); await lupe.boton('Empezar').click(); await ana.ver(/te toca|Le toca a/i);
  await abrirMenu(ana); await ana.foto('37-menu-partida-chico', 500); await ana.boton(/^Invitar a más/).click(); await ana.boton('Compartir enlace').click(); await ana.ver('Listo, enlace copiado'); await ana.boton('Cerrar').click();
  // Con salas guardadas, crear y entrar con código siguen a la mano aunque la lista sea larga.
  for (let i = 0; i < 5; i++) await crearSala(ana, { juego: ['Turbo', 'Infinito', 'Clásico', 'Yo nunca', '¿Me conoces?'][i], modo: 'Amigos' });
  await ana.goto(DIR); await ana.waitForFunction(() => document.querySelectorAll('.fila-sala').length === 6); await aLaVista(ana, 'Crear una sala'); await aLaVista(ana, 'Tengo un código'); await ana.foto('38-seis-salas-chico');
  await ana.boton('Tengo un código').click(); await ana.boton('Entrar a la sala').click(); await ana.ver('El código tiene 5 letras o números.'); await ana.foto('39-codigo-chico', 500); await ana.boton('Cerrar').click(); await ana.getByRole('dialog').waitFor({ state: 'detached' });
});

await caso('sonidos: cada toque suena una vez, la partida se oye en los dos celulares y se apagan desde el menú', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' });
  await lupe.goto(DIR); await lupe.waitForLoadState('networkidle'); await lupe.waitForTimeout(500); assert.deepEqual(await lupe.oye(), [], 'nada suena antes de tocar');
  await lupe.waitForTimeout(1500); await lupe.boton(/^Cómo se juega/).click(); await lupe.ver('Escoge un juego'); await lupe.waitForTimeout(200); assert.deepEqual(await lupe.oye(), ['abre']); await lupe.boton(/^Clásico/).click(); await lupe.waitForTimeout(700); assert.deepEqual(await lupe.oye(), ['abre', 'lanza']);
  await lupe.boton('Siguiente').click(); await lupe.waitForTimeout(200); assert.deepEqual(await lupe.oye(), ['verde']);
  await lupe.getByRole('dialog', { name: 'Clásico' }).getByRole('button', { name: 'Cerrar' }).click(); await lupe.waitForTimeout(200); assert.deepEqual(await lupe.oye(), ['cierra']); await lupe.boton('Cerrar').click(); await lupe.waitForTimeout(200); assert.deepEqual(await lupe.oye(), ['cierra']);
  await lupe.boton('Crear una sala').click(); await lupe.waitForTimeout(200); await lupe.boton('Volver').click(); await lupe.waitForTimeout(200); assert.deepEqual(await lupe.oye(), ['boton', 'atras']);
  const codigo = await crearSala(lupe); await lupe.oye();
  await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.waitForTimeout(100); assert.deepEqual(await lupe.oye(), ['entra']);
  await ana.oye(); await lupe.boton('Repartir cartas').click(); await lupe.ver('Mi mano'); await ana.ver('Mi mano'); await ana.waitForTimeout(300);
  for (const p of [lupe, ana]) { const o = await p.oye(); assert.deepEqual([o.filter(x => x === 'carta').length, o.filter(x => x === 'empieza').length], [6, 1], o.join()); }
  await mano(codigo, 'Lupe', [1, 28]); await mano(codigo, 'Ana', [146, 73]);
  const n = Object.fromEntries((await db.sql('select num,nombre from public.mdu_cartas')).map(x => [x.num, x.nombre]));
  await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 2); await lupe.waitForTimeout(500); await lupe.oye(); await ana.oye();
  await lanzarElegida(lupe, n[1], 'Lanzar a Ana'); await lupe.ver(`${n[1]} va para Ana`); assert.deepEqual(await lupe.oye(), ['escoge', 'lanza']);
  await ana.ver('Lupe te lanzó una carta'); await ana.waitForTimeout(1300); assert.deepEqual(await ana.oye(), ['llega']);
  await ana.boton('Va, la cumplo').click(); await ana.ver('Cuando la cumplas'); await ana.waitForTimeout(100); assert.deepEqual(await ana.oye(), ['boton', 'va']); await lupe.ver(`Ana aceptó ${n[1]}`); assert.deepEqual(await lupe.oye(), ['va']);
  await ana.boton('Volver a mi mano').click(); await ana.waitForTimeout(200); await ana.oye();
  await lanzarElegida(lupe, n[28], 'Lanzar a Ana'); await ana.ver('Lupe te lanzó una carta'); await ana.waitForTimeout(1300); await ana.oye(); await ana.boton(`Responder con ${n[146]}`).click(); await ana.waitForTimeout(300); await ana.boton(`Usar ${n[146]}`).click();
  await ana.locator('.moneda').waitFor(); await ana.waitForTimeout(100); const volado = await ana.oye(); assert.equal(volado.at(-2), 'moneda'); assert.match(volado.at(-1), /bien|mal/);
  await ana.boton('Volver a mi mano').click(); await ana.waitForTimeout(300); await ana.oye();
  // Se apagan en el menú, y así se quedan al volver a abrir. Al prenderlos se oye que ya están.
  await abrirMenu(ana); await ana.foto('80-menu-sonidos-chico'); const s = ana.getByRole('switch', { name: 'Sonidos' }); assert.equal(await s.isChecked(), true); await ana.oye();
  await s.click(); await ana.boton('Cerrar').click(); await ana.boton('Marcador').click(); await ana.waitForTimeout(200); assert.deepEqual(await ana.oye(), []);
  await ana.goto(DIR); await ana.getByRole('heading', { name: 'Tus salas' }).waitFor(); await ana.locator('.fila-sala').first().click(); await ana.ver('Mi mano'); await ana.waitForTimeout(500); assert.deepEqual(await ana.oye(), []);
  await ana.goto(DIR); const casa = ana.getByRole('switch', { name: 'Sonidos' }); await casa.scrollIntoViewIfNeeded(); assert.equal(await casa.isChecked(), false); await ana.foto('81-entrada-sonidos-chico');
  await casa.click(); await ana.waitForTimeout(900); assert.deepEqual(await ana.oye(), ['prende']);
});

await caso('sonidos: por rondas se oye el voto, la respuesta, la carta nueva y el final, y hay una página para oírlos', async () => {
  const [lupe, ana, beto] = await Promise.all(['Lupe', 'Ana', 'Beto'].map(x => celular(x)));
  const codigo = await crearSala(lupe, { juego: 'Más probable' }); await entrar(ana, codigo); await entrar(beto, codigo);
  await lupe.boton('Empezar').click(); for (const p of [lupe, ana, beto]) await p.locator('.persona').first().waitFor();
  await lupe.waitForTimeout(300); assert.ok((await lupe.oye()).includes('empieza')); await ana.oye(); await beto.oye();
  await lupe.locator('.persona').first().click(); await lupe.waitForTimeout(400); assert.deepEqual(await lupe.oye(), ['voto']);
  await ana.locator('.persona').first().click(); await beto.locator('.persona').first().click();
  for (const p of [lupe, ana, beto]) await p.boton('Siguiente carta').waitFor(); await lupe.waitForTimeout(200);
  assert.equal((await lupe.oye())[0], 'revela');
  await lupe.boton('Siguiente carta').click(); await ana.locator('.persona').first().waitFor(); await ana.waitForTimeout(200); assert.ok((await ana.oye()).includes('saca'));
  await db.sql(`update public.mdu_salas set estado='terminada',rev=rev+1 where codigo=$1`, [codigo]);
  await lupe.boton('Jugar otra vez').waitFor(); await lupe.waitForTimeout(200); assert.match((await lupe.oye()).at(-1), /gana|termina/);
  await lupe.goto(`${DIR}?sonidos`); await lupe.boton('Volado').waitFor(); assert.equal(await lupe.locator('.oir button').count(), Object.keys(SONIDOS).length); await lupe.foto('82-oir-sonidos');
  await lupe.boton('Volado').click(); await lupe.waitForTimeout(600); assert.deepEqual(await lupe.oye(), ['moneda']);
});

await caso('nombre de la sala: se pone al crear, lo ven los dos y cualquiera lo cambia', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' });
  await lupe.goto(DIR); await lupe.boton('Crear una sala').click(); await lupe.boton(/^Clásico/).click(); await lupe.getByLabel('¿Cómo te dicen?').fill('Lupe');
  await lupe.getByLabel('Nombre de la sala (opcional)').fill('Operación Tacos'); await lupe.foto('60-crear-con-nombre'); await lupe.boton('Crear sala').click();
  await lupe.ver('Operación Tacos'); const codigo = (await lupe.locator('.codigo-grande').textContent()).trim();
  await entrar(ana, codigo); await ana.ver('Operación Tacos'); await ana.foto('61-espera-nombre-chico');
  // Ana lo cambia y a Lupe le llega solo.
  await ana.boton('Cambiar nombre: Operación Tacos').click(); await ana.ver('Lo ven todos los de la sala y cualquiera lo puede cambiar.'); await ana.foto('62-cambiar-nombre-chico', 500);
  assert.equal(await ana.getByRole('textbox', { name: 'Nombre de la sala' }).inputValue(), 'Operación Tacos');
  await ana.getByRole('textbox', { name: 'Nombre de la sala' }).fill('WWWWWWWW WWWWWWW WWWWWWW'); await ana.getByRole('textbox', { name: 'Nombre de la sala' }).press('Enter');
  await lupe.ver('WWWWWWWW WWWWWWW WWWWWWW'); await ana.getByRole('dialog').waitFor({ state: 'detached' }); await ana.foto('63-nombre-largo-chico');
  assert.ok(await ana.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'un nombre largo no desborda la pantalla');
  await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano'); await ana.locator('.mesa-arriba').getByText('WWWWWWWW WWWWWWW WWWWWWW').waitFor(); await ana.foto('64-mesa-nombre-largo-chico', 1500);
  assert.ok(await ana.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // Desde el marcador, y la lista del inicio lo enseña.
  await enMenu(lupe, /^Cambiar nombre/); await lupe.getByRole('textbox', { name: 'Nombre de la sala' }).fill('Tú y yo ❤️‍🔥'); await lupe.foto('65-cambiar-en-partida', 500); await lupe.boton('Guardar').click();
  await ana.locator('.mesa-arriba').getByText('Tú y yo ❤️‍🔥').waitFor(); await lupe.boton('Marcador').click(); await lupe.foto('66-marcador-nombre'); await ana.foto('67-mesa-nombre-chico');
  await ana.goto(DIR); await ana.locator('.fila-sala').getByText('Tú y yo ❤️‍🔥').waitFor(); await ana.locator('.fila-sala').getByText('Lupe').waitFor(); await ana.foto('68-tus-salas-nombre-chico');
  await ana.boton('Borrar salas').click(); await ana.boton('Borrar Tú y yo ❤️‍🔥').click(); await ana.ver('¿Borrar Tú y yo ❤️‍🔥?'); await ana.boton('Mejor no').click(); await ana.locator('.fila-sala').click(); await ana.ver('Mi mano');
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where codigo=$1`, [codigo]); await ana.ver('Se acabó Tú y yo ❤️‍🔥'); await ana.foto('69-final-nombre-chico', 1200);
  // Sin nombre se invita a ponerlo; vacío lo quita; sin internet no se pierde lo escrito.
  await crearSala(lupe); await lupe.boton('Ponle nombre a la sala').click(); await lupe.getByRole('textbox', { name: 'Nombre de la sala' }).fill('Uno');
  await lupe.context().setOffline(true); await lupe.boton('Guardar').click(); await lupe.ver('No hay conexión. Revisa tu internet.'); assert.equal(await lupe.getByRole('textbox', { name: 'Nombre de la sala' }).inputValue(), 'Uno'); await lupe.context().setOffline(false);
  await lupe.boton('Guardar').click(); await lupe.boton('Cambiar nombre: Uno').click(); await lupe.getByRole('textbox', { name: 'Nombre de la sala' }).fill(''); await lupe.boton('Guardar').click(); await lupe.boton('Ponle nombre a la sala').waitFor(); await lupe.foto('70-espera-sin-nombre');
});

await caso('con internet lento, lo que tocas al abrir no se deshace cuando llega tu lista de salas', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana');
  await crearSala(ana); const codigo = await crearSala(lupe);
  // Ana ya tiene sesión: al abrir se pide su lista, que aquí tarda 2 segundos.
  let llegaron = 0;
  await ana.route('**/rpc/mdu_mis_salas', async r => { const x = await r.fetch(); await new Promise(f => setTimeout(f, 2000)); await r.fulfill({ response: x }); llegaron++; });
  const llega = async n => { while (llegaron < n) await ana.waitForTimeout(100); await ana.waitForTimeout(400); };
  await ana.goto(DIR); await ana.boton('Crear una sala').click(); await ana.ver('¿A qué juegan?'); assert.equal(llegaron, 0);
  await llega(1); assert.ok(await ana.getByText('¿A qué juegan?').isVisible(), 'crear sala no se cierra solo');
  await entrar(ana, codigo, { deprisa: true }); assert.equal(llegaron, 1);
  await llega(2); assert.ok(await ana.getByText('Pasa el código').isVisible(), 'no te saca de la sala a la que acabas de entrar');
});

await caso('errores al entrar: código que no existe, nombre repetido, sala llena', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana'), otra = await celular('Otra', { tam: 'chico' });
  const codigo = await crearSala(lupe);
  await ana.goto(DIR); await ana.boton('Entrar a la sala').click(); await ana.ver('El código tiene 5 letras o números.');
  await ana.getByLabel('Código').fill('zzzzz'); await ana.boton('Entrar a la sala').click(); await ana.ver('Escribe un nombre de 2 a 16 letras.');
  await ana.getByLabel('Tu nombre').fill('Lupe'); await ana.boton('Entrar a la sala').click(); await ana.ver('Ese código no existe. Revísalo con quien te invitó.');
  await ana.getByLabel('Código').fill(`https://velcoregames.com/zafo/?sala=${codigo}`); await ana.boton('Entrar a la sala').click(); await ana.ver('Ya hay alguien con ese nombre en la sala. Usa otro.');
  await ana.getByLabel('Tu nombre').fill('Ana'); await ana.boton('Entrar a la sala').click(); await ana.ver('Pasa el código');
  await otra.goto(`${DIR}?sala=${codigo}`); await otra.getByLabel('Tu nombre').fill('Otra'); await otra.boton('Entrar a la sala').click(); await otra.ver('La sala ya está llena.'); await otra.foto('24-llena-chico');
  await lupe.boton('Sacar a Ana').click(); await ana.ver('Ya no estás en esta sala.'); await ana.foto('25-sacada');
});

await caso('borrar la sala: desde el inicio, la espera, la partida y el final, y a los demás se les avisa', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' });
  const hay = async codigo => (await db.sql('select count(*)::int n from public.mdu_salas where codigo=$1', [codigo]))[0].n;
  // En la espera, sin haberla creado. "Mejor no" no borra nada.
  let codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos');
  await enMenu(ana, 'Borrar la sala'); await ana.ver('Se borra también para Lupe, con cartas y puntos. No se puede recuperar.'); await ana.foto('50-borrar-espera-chico', 500);
  await ana.boton('Mejor no').click(); await ana.ver('Pasa el código'); assert.equal(await hay(codigo), 1);
  await enMenu(ana, 'Borrar la sala'); await ana.boton('Sí, borrarla').click(); await ana.ver('Crear una sala'); assert.equal(await hay(codigo), 0);
  assert.equal(await ana.getByRole('alert').count(), 0, 'a quien la borró no se le regaña');
  await lupe.ver('Alguien borró la sala.'); await lupe.foto('51-la-borraron'); assert.equal(await lupe.getByText('Tus salas').count(), 0);
  // A media partida, desde el marcador.
  codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await ana.boton('Marcador').click(); await ana.foto('52-borrar-marcador-chico'); await enMenu(ana, 'Borrar la sala'); await ana.boton('Sí, borrarla').click(); await ana.ver('Crear una sala'); await lupe.ver('Alguien borró la sala.');
  // Al final.
  codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where codigo=$1`, [codigo]); await ana.ver('Se acabó'); await ana.foto('53-borrar-final-chico', 1200);
  await enMenu(ana, 'Borrar la sala'); await ana.boton('Sí, borrarla').click(); await ana.ver('Crear una sala'); await lupe.ver('Alguien borró la sala.');
  // Desde "Tus salas", sin abrirla, y solo esa.
  const una = await crearSala(lupe), dos = await crearSala(lupe); await entrar(ana, dos); await lupe.ver('Ya están los dos');
  await lupe.goto(DIR); await lupe.ver('Tus salas'); await lupe.locator('.fila-sala').first().waitFor(); assert.equal(await lupe.locator('.fila-sala').count(), 2); await lupe.foto('54-tus-salas');
  assert.equal(await lupe.boton('Borrar la sala con Ana').count(), 0, 'para borrar primero hay que pedirlo');
  await lupe.boton('Borrar salas').click(); await lupe.foto('54-tus-salas-borrar', 300); await lupe.boton('Borrar la sala con Ana').click(); await lupe.ver('Se borra también para Ana'); await lupe.foto('55-borrar-inicio', 500);
  await lupe.context().setOffline(true); await lupe.boton('Sí, borrarla').click(); await lupe.ver('No hay conexión. Revisa tu internet.'); await lupe.context().setOffline(false); assert.equal(await hay(dos), 1);
  await lupe.boton('Sí, borrarla').click(); await lupe.waitForFunction(() => document.querySelectorAll('.fila-sala').length === 1);
  assert.equal(await hay(dos), 0); assert.equal(await hay(una), 1); await ana.ver('Alguien borró la sala.');
  await lupe.boton('Borrar la sala nueva').click(); await lupe.ver('No se puede recuperar.'); await lupe.boton('Sí, borrarla').click(); await lupe.getByText('Tus salas').waitFor({ state: 'detached' }); assert.equal(await hay(una), 0);
});

await caso('primera vez: cada juego se explica solo una vez, a quien entra en la espera y a quien creó al empezar', async () => {
  const lupe = await celular('Lupe', { primeraVez: true }), ana = await celular('Ana', { tam: 'chico', primeraVez: true }), hoja = p => p.locator('dialog[open]');
  const codigo = await crearSala(lupe); assert.equal(await hoja(lupe).count(), 0, 'a quien está pasando el código no le estorba');
  await entrar(ana, codigo); await ana.ver('Lanza una carta'); await ana.foto('40-guia-1-chico', 700);
  const alto = async t => Math.round((await ana.boton(t).boundingBox()).y), y1 = await alto('Siguiente');
  await ana.boton('Siguiente').click(); await ana.ver('Responde a tu modo'); await ana.foto('41-guia-2-chico', 1000); assert.equal(await alto('Siguiente'), y1, 'el botón no brinca entre pasos');
  // Quien creó la sala toca Repartir: primero se le explica, y cerrar la explicación no empieza nada.
  await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await lupe.ver('Lanza una carta'); await lupe.foto('40-guia-1', 700);
  await lupe.boton('Cerrar').click(); await hoja(lupe).waitFor({ state: 'detached' }); await lupe.waitForTimeout(400); assert.equal((await db.sql('select estado from public.mdu_salas where codigo=$1', [codigo]))[0].estado, 'espera');
  await lupe.boton('Repartir cartas').click(); await lupe.boton('Saltar').click(); await lupe.boton('Lanzar a Ana').waitFor(); assert.equal(await lupe.locator('.abanico button').count(), 6);
  // Ya empezaron: a Ana no se le corta la explicación, y las cartas esperan a que termine.
  await ana.waitForTimeout(2500); assert.equal(await hoja(ana).getByText('Responde a tu modo').count(), 1); assert.equal(await ana.locator('.abanico button').count(), 0, 'las cartas se reparten al terminar la explicación');
  await mano(codigo, 'Lupe', [1]); await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 1); await lupe.boton('Lanzar a Ana').click();
  await ana.waitForTimeout(2200); assert.equal(await ana.getByText('Lupe te lanzó una carta').count(), 0, 'la carta no interrumpe la explicación');
  await ana.boton('Siguiente').click(); await ana.ver('Gana quien tenga más puntos cuando se acabe el tiempo que escogieron.'); await ana.foto('42-guia-3-chico'); assert.equal(await alto('Listo'), y1, 'el botón no brinca en el último paso');
  await ana.boton('Paso anterior').or(ana.locator('.guia-antes')).first().click(); await ana.ver('Responde a tu modo'); await ana.boton('Siguiente').click();
  await ana.boton('Listo').click(); await ana.ver('Lupe te lanzó una carta'); await ana.boton('Va, la cumplo').click(); await ana.boton('Volver a mi mano').click();
  await ana.reload(); await ana.ver('Mi mano'); await ana.locator('.abanico button').first().waitFor(); assert.equal(await ana.getByText('Lanza una carta').count(), 0, 'ya no vuelve a salir');
  await enMenu(ana, /^Cómo se juega/); await ana.foto('30-reglas'); await ana.boton('Ver la explicación').click(); await ana.ver('Lanza una carta'); await ana.boton('Cerrar').click(); await ana.ver('Cómo se juega');
  // Otro juego: se explica aparte, también si cambian a la mitad.
  const beto = await celular('Beto', { primeraVez: true }), caro = await celular('Caro', { tam: 'chico', primeraVez: true }), c2 = await crearSala(beto, { juego: 'Yo nunca', modo: 'Amigos' });
  await entrar(caro, c2); await caro.ver('Sale una frase'); await caro.boton('Saltar').click(); await hoja(caro).waitFor({ state: 'detached' });
  await beto.boton('Empezar').click(); await beto.ver('Sale una frase'); await beto.boton('Siguiente').click(); await beto.boton('Siguiente').click(); await hoja(beto).getByRole('button', { name: 'Empezar' }).click(); await caro.boton('Yo sí').waitFor();
  await enMenu(beto, 'Cambiar de juego'); await beto.boton(/^Dudo/).click(); for (const p of [beto, caro]) { await p.locator('.guia').waitFor(); await p.boton('Saltar').waitFor(); } await caro.foto('42-guia-dudo-chico', 700); await caro.boton('Saltar').click(); await hoja(caro).waitFor({ state: 'detached' });
  await beto.boton('Saltar').click(); await hoja(beto).waitFor({ state: 'detached' }); await enMenu(beto, 'Cambiar de juego'); await juegoDe(beto, 'Yo nunca').click(); await beto.boton('Yo sí').waitFor(); await beto.waitForTimeout(1500); assert.equal(await hoja(beto).count(), 0, 'el que ya se explicó no se repite');
});

await caso('el enlace compartido enseña la imagen del juego', async () => {
  const p = await celular('Lupe'); await p.goto(`${DIR}?sala=TACO7`);
  const dato = n => p.locator(`meta[property="og:${n}"]`).getAttribute('content');
  const url = new URL(await dato('image')); assert.equal(url.origin, 'https://velcoregames.com');
  const r = await p.request.get(web.origen + url.pathname); assert.equal(r.status(), 200); assert.equal(r.headers()['content-type'], 'image/jpeg');
  const foto = await r.body(); assert.ok(foto.length < 300_000, `pesa ${foto.length}`);
  const [ancho, alto] = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + b; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, foto.toString('base64'));
  assert.deepEqual([ancho, alto], [1200, 630]); assert.deepEqual([await dato('image:width'), await dato('image:height')], ['1200', '630']);
});

const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const publicada = async p => (await p.request.get(DIR + 'version.json')).json();
const regresar = p => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

await caso('versión nueva del juego: avisa al volver, se actualiza con un toque y la partida sigue', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana');
  const codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  const real = await publicada(ana);
  await ana.waitForTimeout(800); assert.equal(await ana.getByText('Hay una versión nueva').count(), 0, 'con la versión al día no avisa');
  web.ajustes.version = { ...real, web: 'otra' };
  try {
    await regresar(ana); await ana.ver('Hay una versión nueva'); await ana.foto('43-version-nueva', 500);
    await ana.boton('Más tarde').click(); await regresar(ana); await ana.waitForTimeout(500); assert.equal(await ana.getByText('Hay una versión nueva').count(), 0, 'no insiste en la misma visita');
    await ana.reload(); await ana.ver('Hay una versión nueva');
    await Promise.all([ana.waitForEvent('load'), ana.boton('Actualizar').click()]); await ana.ver('Mi mano');
    await ana.waitForTimeout(800); assert.equal(await ana.getByText('Hay una versión nueva').count(), 0, 'si el sitio tarda en cambiar, no se queda dando vueltas');
  } finally { web.ajustes.version = null; }
});

await caso('una sola versión: el mismo número en el navegador del celular y en la app; y la app pide actualizarse antes que nada', async () => {
  const p = await celular('Lupe', { ua: ANDROID }), real = await publicada(p), dice = q => q.locator('.version').innerText();
  assert.equal(real.version, real.app.nombre, 'el juego y la app publicados llevan el mismo número');
  await p.goto(`${DIR}?app=${real.app.codigo}`); await p.ver('Crear una sala'); assert.equal(new URL(p.url()).search, '', 'el dato de la app no se queda en la dirección');
  assert.equal(await p.boton('Instalar en mi celular').count(), 0); assert.equal(await dice(p), `Versión ${real.version}`);
  const otra = { codigo: real.app.codigo + 1, nombre: '0.9.9', archivo: 'zafo-0.9.9.apk' }, descarga = '/zafo/descargas/zafo-0.9.9.apk';
  web.ajustes.version = { version: '0.9.9', web: 'otra', app: otra };
  try {
    await regresar(p); await p.ver('Actualiza la app'); await p.ver('Ya salió la 0.9.9.'); await p.foto('44-app-nueva', 500); assert.equal(await p.getByText('Hay una versión nueva').count(), 0, 'primero la app');
    assert.equal(await p.getByRole('link', { name: 'Descargar versión 0.9.9' }).getAttribute('href'), descarga);
    // Si la deja para después, el juego sí se puede poner al día; y la app no insiste hasta que la vuelvan a abrir.
    await p.boton('Más tarde').click(); await p.ver('Hay una versión nueva'); await p.ver('Es la 0.9.9.'); await p.boton('Más tarde').click(); await regresar(p); await p.waitForTimeout(500); assert.equal(await p.getByRole('dialog').count(), 0);
    await p.reload(); await p.ver('Hay una versión nueva'); await p.boton('Más tarde').click(); await p.waitForTimeout(400); assert.equal(await p.getByRole('dialog').count(), 0, 'al recargar tampoco insiste con la app');
    const liga = p.getByRole('link', { name: 'Actualiza la app a la 0.9.9' }); assert.equal(await liga.getAttribute('href'), descarga); await p.foto('44-app-atrasada', 300);
    await p.goto(`${DIR}?app=${real.app.codigo}`); await p.ver('Actualiza la app'); await p.getByRole('link', { name: 'Descargar versión 0.9.9' }).waitFor();
    web.ajustes.version = { ...real, app: otra };
    await p.goto(`${DIR}?app=${otra.codigo}&sala=TACO7`); await p.ver('Te invitaron a la sala TACO7'); await p.waitForTimeout(500); assert.equal(await p.getByText('Actualiza la app').count(), 0);
    const web1 = await celular('Ana', { ua: ANDROID }); await web1.goto(DIR); await web1.ver('Crear una sala'); await web1.waitForTimeout(500); assert.equal(await web1.getByText('Actualiza la app').count(), 0, 'en el navegador no pide actualizar la app');
    assert.equal(await dice(web1), `Versión ${real.version}`);
  } finally { web.ajustes.version = null; }
});

await caso('la dirección de antes: un enlace viejo lleva a la nueva con todo y sala, y con la sesión que ya tenía', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana'), codigo = await crearSala(lupe);
  await ana.goto(`${ANTES}?sala=${codigo}`); await ana.waitForURL(`${DIR}?sala=${codigo}`); await ana.ver(`Te invitaron a la sala ${codigo}`); assert.equal(await ana.title(), 'Zafo · Velcore Games');
  await ana.getByLabel('Tu nombre').fill('Ana'); await ana.boton('Entrar a la sala').click(); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await ana.goto(`${ANTES}?sala=${codigo}`); await ana.waitForURL(`${DIR}?sala=${codigo}`); await ana.ver('Mi mano');
  await ana.goto(ANTES); await ana.waitForURL(DIR); await ana.ver('Tus salas');
  await ana.goto(`${ANTES}#google=.${codigo}`); await ana.waitForURL(u => u.pathname === '/zafo/', { timeout: 9000 });
  // Lo que pide quien tenía abierta la versión de antes, y el icono que ya está en una pantalla de inicio.
  const lee = async u => (await ana.request.get(u)).json(), m = await lee(ANTES + 'manifest.webmanifest');
  assert.deepEqual(await lee(ANTES + 'version.json'), await lee(DIR + 'version.json'));
  assert.deepEqual([m.name, m.short_name, m.id, m.start_url, m.scope], ['Zafo', 'Zafo', '/me-debes-una/', '/me-debes-una/', '/me-debes-una/']);
  const n = await lee(DIR + 'manifest.webmanifest'); assert.deepEqual([n.name, n.id, n.start_url, n.scope], ['Zafo', '/zafo/', '/zafo/', '/zafo/']);
  for (const i of [...m.icons, ...n.icons]) assert.equal((await ana.request.get(web.origen + i.src)).status(), 200, i.src);
});

await caso('la dirección de antes: la app 1.2 y el icono de la pantalla de inicio se quedan ahí, funcionan y comparten la nueva', async () => {
  const app = await celular('Lupe', { ua: ANDROID }), icono = await celular('Ana', { ua: IPHONE }), real = await publicada(app);
  await icono.context().addInitScript(() => { navigator.standalone = true; });
  web.ajustes.version = { ...real, app: { codigo: 4, nombre: '1.3', archivo: 'zafo-1.3.apk' } };
  try {
    await app.goto(`${ANTES}?app=3`); await app.ver('Actualiza la app'); assert.equal(app.url(), ANTES);
    assert.equal(await app.getByRole('link', { name: 'Descargar versión 1.3' }).getAttribute('href'), '/zafo/descargas/zafo-1.3.apk'); await app.boton('Más tarde').click();
  } finally { web.ajustes.version = null; }
  await app.boton('Crear una sala').click(); await app.boton(/^Clásico/).click(); await app.boton(/^Pareja/).click(); await app.boton('Una semana').click(); await app.getByLabel('¿Cómo te dicen?').fill('Lupe'); await app.boton('Crear sala').click(); await app.ver('Pasa el código');
  const codigo = (await app.locator('.codigo-grande').textContent()).trim(); assert.equal(app.url(), `${ANTES}?sala=${codigo}`);
  await app.evaluate(() => { navigator.share = undefined; }); await app.boton('Compartir enlace').click(); await app.ver('Listo, enlace copiado');
  const copiado = await app.evaluate(() => navigator.clipboard.readText()); assert.ok(copiado.includes('Zafo') && copiado.endsWith(`${DIR}?sala=${codigo}`), copiado);
  await icono.goto(ANTES); await icono.ver('Crear una sala'); assert.equal(icono.url(), ANTES);
  await icono.getByLabel('Código').fill(codigo); await icono.getByLabel('Tu nombre').fill('Ana'); await icono.boton('Entrar a la sala').click(); await app.ver('Ya están los dos'); await app.boton('Repartir cartas').click();
  await icono.ver('Mi mano'); assert.equal(icono.url(), `${ANTES}?sala=${codigo}`); await icono.reload(); await icono.ver('Mi mano'); await icono.goBack(); await icono.ver('Tus salas'); assert.equal(icono.url(), ANTES);
});

await caso('instalar: Android con APK, iPhone con instrucciones', async () => {
  const a = await celular('Lupe', { ua: ANDROID }), i = await celular('Ana', { ua: IPHONE });
  await a.goto(DIR); await a.boton('Instalar en mi celular').click(); await a.foto('45-instalar-android', 500);
  const { app } = await publicada(a); assert.ok(app, 'falta el APK en publico/descargas');
  const r = await a.request.get(web.origen + await a.getByRole('link', { name: /^Descargar el APK/ }).getAttribute('href')); assert.equal(r.status(), 200); assert.equal((await r.body()).subarray(0, 2).toString(), 'PK');
  await i.goto(DIR); await i.boton('Instalar en mi celular').click(); await i.ver('Agregar a inicio'); await i.foto('46-instalar-iphone', 500); assert.equal(await i.getByRole('link', { name: /APK/ }).count(), 0);
  // El botón de la portada de Velcore Games llega con ?instalar y abre la ventana de una vez.
  for (const p of [a, i]) { await p.goto(`${DIR}?instalar`); await p.getByRole('dialog', { name: 'Instalar en mi celular' }).waitFor(); assert.equal(new URL(p.url()).search, ''); }
  const m = await (await a.request.get(DIR + 'manifest.webmanifest')).json();
  for (const { src, sizes } of m.icons) { const f = await a.request.get(web.origen + src); assert.equal(f.status(), 200, src); assert.equal((await f.body()).readUInt32BE(16), parseInt(sizes), src); }
});

await caso('abrir sin internet: el juego se guarda solo, abre igual y se juega con un solo celular', async () => {
  const p = await celular('Lupe', { tam: 'chico' }); await p.goto(DIR); await p.ver('Crear una sala'); await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => localStorage.getItem('mdu_guardado') === '1', null, { timeout: 20000 });
  const { archivos } = await publicada(p), hay = await p.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).map(q => new URL(q.url).pathname));
  for (const f of archivos) assert.ok(hay.includes(`/zafo/${f}`), `falta guardar ${f}`);
  assert.ok(!hay.some(x => /\.apk|version\.json|velcore-cloud|\/sb\//.test(x)), 'ni la app, ni la versión, ni nada de las salas se guarda');
  await p.context().setOffline(true); await p.reload(); await p.ver('Estás sin internet'); await p.foto('47-sin-internet-chico', 600);
  // Una pantalla que nunca había abierto, con todo y sus cartas.
  await p.boton('Jugar con un solo celular').first().click(); await p.boton(/^El Impostor/).click(); for (const [i, n] of ['Ana', 'Beto', 'Caro'].entries()) await p.getByLabel(`Persona ${i + 1}`, { exact: true }).fill(n); await p.boton('Empezar').click(); await p.ver('Pásale el celular a Ana'); await p.foto('47-sin-internet-jugando-chico', 500);
  await p.goto(`${DIR}?celular=nunca`); await p.boton('Empezar').waitFor(); await p.goto(`${DIR}?historial`); await p.ver('Historial');
  await p.goto(DIR); await p.ver('Estás sin internet'); await p.context().setOffline(false); await p.getByText('Estás sin internet').waitFor({ state: 'detached' });
  // Con señal pero el sitio caído: abre lo guardado. Y con el sitio de vuelta, manda lo publicado.
  try { web.ajustes.caido = true; await p.reload(); await p.ver('Crear una sala'); } finally { web.ajustes.caido = false; }
  await p.reload(); await p.ver('Crear una sala');
  // Sin lo guardado todavía, explica en vez de mostrar el error del navegador, e insiste sola.
  const q = await celular('Ana'); await q.goto(DIR); await q.evaluate(() => navigator.serviceWorker.ready); await q.reload(); await q.ver('Crear una sala'); await q.evaluate(async () => { for (const c of await caches.keys()) await caches.delete(c); });
  await q.context().setOffline(true); await q.reload(); await q.ver('Sin internet'); await q.foto('47-abrir-sin-internet', 300); await q.context().setOffline(false); await q.ver('Crear una sala');
  try { web.ajustes.caido = true; await q.evaluate(async () => { for (const c of await caches.keys()) await caches.delete(c); }); await q.reload(); await q.ver('Sin internet'); } finally { web.ajustes.caido = false; }
  await q.ver('Crear una sala');
});

await caso('invitados apagados en Supabase: se explica y no truena', async () => {
  web.ajustes.invitados = false;
  try { const p = await celular('Lupe'); await p.goto(`${DIR}?crear=clasico`); await p.getByLabel('¿Cómo te dicen?').fill('Lupe'); await p.boton('Crear sala').click(); await p.ver('El juego todavía no está abierto. Vuelve pronto.'); }
  finally { web.ajustes.invitados = true; }
});

await caso('final y revancha: los dos llegan a la misma sala', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' });
  const codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await db.sql(`update public.mdu_jugadores set puntos=case nombre when 'Ana' then 7 else 4 end where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]);
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where codigo=$1`, [codigo]);
  await lupe.ver('Ganó Ana'); await ana.ver('¡Ganaste!'); await lupe.foto('26-final', 1400); await ana.foto('26-final-chico', 100);
  await lupe.boton('Revancha').click(); await lupe.ver('Pasa el código');
  await ana.boton('Entrar a la revancha').click(); await ana.ver('Pasa el código'); await lupe.ver('Ya están los dos');
  assert.equal(await lupe.locator('.codigo-grande').textContent(), await ana.locator('.codigo-grande').textContent());
});

await caso('turbo: escoger el modo, volver atrás, tiempos cortos y ganar al llegar a 20', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' });
  await ana.goto(`${DIR}?crear`); await ana.foto('60-modos-chico'); await ana.boton(/^Infinito/).click(); await ana.ver('No tiene final.'); await ana.foto('60-infinito-chico');
  await ana.goBack(); await ana.ver('¿A qué juegan?'); await ana.boton(/^Turbo/).click(); await ana.boton('Volver').click(); await ana.ver('¿A qué juegan?'); await ana.boton('Volver').click(); await ana.ver('Crear una sala');
  const codigo = await crearSala(lupe, { juego: 'Turbo' }); await lupe.ver('Se acaba cuando alguien llega a 20 puntos.');
  await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await ana.foto('61-turbo-espera-chico'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano'); await ana.ver('Meta: 20 puntos');
  await mano(codigo, 'Lupe', [151, 160, 169, 175, 106, 140]); await mano(codigo, 'Ana', [161, 139]); await lupe.locator('.abanico').getByRole('button', { name: 'El Refil', exact: true }).waitFor(); await lupe.foto('62-turbo-mano', 1600);
  await db.sql(`update public.mdu_jugadores set puntos=17 where nombre='Ana' and sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]);
  await lanzarElegida(lupe, 'El Refil', 'Lanzar a Ana'); await ana.ver('Contesta en 3 min'); await ana.foto('62-turbo-recibe-chico', 1400); await ana.boton('Va, la cumplo').click(); await ana.boton('Volver a mi mano').click();
  await ana.boton('Marcador').click(); await ana.ver('Tu próxima carta llega en'); await ana.foto('63-turbo-marcador-chico'); await ana.boton(/^Pendientes/).click(); await ana.boton('Ya cumplí').click();
  await lupe.boton(/^Pendientes/).click(); await lupe.boton('Sí, cumplió').click(); await ana.ver('¡Ganaste!'); await lupe.ver('Ganó Ana');
  await lupe.boton('Revancha').click(); await lupe.ver('Pasa el código'); await lupe.ver('Se acaba cuando alguien llega a 20 puntos.');
});

await caso('infinito: sin límite, y cualquiera la termina con aviso', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico', primeraVez: true });
  const codigo = await crearSala(lupe, { juego: 'Infinito' }); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await lupe.ver('Mi mano'); await lupe.ver('Sin límite');
  await ana.boton('Siguiente').click(); await ana.boton('Siguiente').click(); await ana.ver('Aquí no hay final'); await ana.foto('64-infinito-guia-chico'); await ana.boton('Listo').click();
  await enMenu(lupe, 'Ir al inicio'); await lupe.ver('Infinito con Ana'); await lupe.ver('Sin límite'); await lupe.foto('65-infinito-inicio');
  await lupe.boton(/Infinito con Ana/).first().click(); await lupe.boton('Marcador').click(); await enMenu(lupe, 'Terminar la partida'); await lupe.ver('Se acaba para todos'); await lupe.foto('66-terminar');
  await lupe.boton('Seguimos jugando').click(); assert.equal((await db.sql('select estado from public.mdu_salas where codigo=$1', [codigo]))[0].estado, 'jugando');
  await enMenu(lupe, 'Terminar la partida'); await lupe.boton('Sí, terminar').click(); await lupe.ver('Empate'); await ana.ver('Empate');
});

await caso('calientes: solo pareja, los dos aceptan y pasar es gratis', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' });
  await ana.goto(`${DIR}?crear=caliente`); await ana.ver('Es para dos personas'); assert.equal(await ana.boton(/^Amigos/).count(), 0); await ana.foto('67-calientes-crear-chico');
  const codigo = await crearSala(lupe, { juego: 'Calientes', dura: 'Una noche' }); await entrar(ana, codigo); await lupe.ver('Ya están los dos');
  assert.ok(await lupe.boton('Falta que los dos escojan').isDisabled()); await nivel(lupe, 'Caliente'); await ana.ver('Lupe ya escogió.'); await ana.foto('68-calientes-espera-chico');
  assert.ok(await lupe.boton('Falta que los dos escojan').isDisabled()); await nivel(ana, 'Caliente'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano'); await lupe.foto('69-calientes-mano', 1600);
  assert.equal(await lupe.locator('.abanico button').count(), 6);
  await mano(codigo, 'Lupe', [181, 187, 198, 209, 140]); await lupe.locator('.abanico').getByRole('button', { name: 'El Cuello', exact: true }).waitFor().catch(() => {});
  await db.sql(`update public.mdu_jugadores set puntos=4 where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]);
  await lupe.waitForTimeout(2200); await lupe.locator('.abanico button').first().click(); await lupe.boton('Lanzar a Ana').click(); await ana.ver('Lupe te lanzó una carta'); await ana.foto('70-calientes-recibe-chico', 1400);
  await ana.boton('Esta no, paso sin carta', { exact: true }).click(); await ana.boton('Volver a mi mano').click(); assert.deepEqual(await puntos(codigo), { Lupe: 4, Ana: 4 });
});

await caso('pregunta o reto: tres personas, turnos, pasar, saltar a quien se distrae y salirse', async () => {
  const gente = [await celular('Lupe'), await celular('Ana', { tam: 'chico' }), await celular('Beto', { quieto: true })];
  const codigo = await crearSala(gente[0], { juego: 'Pregunta o reto', modo: 'Amigos' }); await gente[0].ver('Contestas o cumples');
  await entrar(gente[1], codigo); await gente[1].ver('Lupe empieza cuando estén todos.'); await entrar(gente[2], codigo); await gente[0].ver('Van 3 de 10'); await gente[0].foto('71-turnos-espera');
  // Empieza Ana, para ver el celular chico.
  await gente[0].boton('Empezar').click(); await gente[0].ver(/te toca|Le toca a/i); await db.sql(`update public.mdu_salas s set rev=rev+1,turno_id=(select id from public.mdu_jugadores where sala_id=s.id and nombre='Ana') where codigo=$1`, [codigo]);
  const [lupe, ana, beto] = gente;
  await ana.ver('¡Te toca!'); await ana.foto('72-turnos-escoge-chico'); const pista = await ana.getByText('Escoge una. Si la carta').boundingBox(); assert.ok(pista.y + pista.height <= 640, 'la pista de escoger se ve completa'); await lupe.ver('Ana está escogiendo…'); await beto.ver('Después sigues tú.'); await lupe.foto('72-turnos-espera-turno'); assert.equal(await lupe.boton(/^Saltar/).count(), 0);
  await ana.boton(/^Pregunta/).click(); await ana.boton(/^Ya contesté/).waitFor(); await lupe.locator('.carta.f-pregunta').waitFor(); await ana.foto('73-turnos-carta-chico', 1500);
  const paso = await ana.boton('Paso, sin perder puntos').boundingBox(); assert.ok(paso.y + paso.height <= 640, 'los dos botones del turno se ven sin recorrer la pantalla');
  await lupe.foto('73-turnos-carta', 300);
  assert.equal(await lupe.locator('.carta-nombre').first().textContent(), await ana.locator('.carta-nombre').first().textContent());
  await ana.boton(/^Ya contesté/).click(); await beto.ver('¡Te toca!'); await lupe.ver(/^Ana contestó /);
  await beto.boton(/^Reto/).click(); await beto.boton('Paso, sin perder puntos').click(); await lupe.ver('¡Te toca!'); await lupe.boton(/^Reto/).click(); await lupe.foto('74-turnos-reto', 1500); await lupe.boton(/^Ya lo hice/).click();
  await ana.ver('¡Te toca!'); assert.deepEqual(await puntos(codigo), { Lupe: 2, Ana: 1, Beto: 0 });
  await db.sql(`update public.mdu_salas set turno_desde=turno_desde-interval '2 minutes',rev=rev+1 where codigo=$1`, [codigo]); await lupe.boton('Saltar el turno de Ana').click(); await beto.ver('¡Te toca!');
  await ana.boton('Marcador').click(); await ana.ver(/Tú contestaste|Beto pasó/); await ana.foto('75-turnos-marcador-chico');
  await enMenu(ana, 'Salir de la partida'); await ana.boton('Sí, salir').click(); await ana.ver('Crear una sala'); await beto.ver('Después sigue Lupe.').catch(() => {}); await beto.boton(/^Pregunta/).click(); await beto.boton(/^Ya contesté/).click(); await lupe.ver('¡Te toca!');
  await lupe.boton('Marcador').click(); await enMenu(lupe, 'Terminar la partida'); await lupe.boton('Sí, terminar').click(); await beto.ver('Ganó Lupe'); await beto.boton('Jugar otra vez').click(); await lupe.ver(/te toca|Le toca a/i); await beto.ver('0 puntos');
});

const EL_MAZO = JSON.parse(readFileSync(join(AQUI, '../src/mazos.json'), 'utf8'));
const rondaDe = async codigo => (await db.sql('select r.*,(select nombre from public.mdu_jugadores where id=r.quien) as quien_nombre from public.mdu_rondas r join public.mdu_salas s on s.id=r.sala_id where s.codigo=$1 order by r.num desc limit 1', [codigo]))[0];
const atrasarRonda = codigo => db.sql(`update public.mdu_rondas set desde=desde-interval '2 minutes' where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]).then(() => db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]));
async function grupo(juego, nombres, { modo = 'Amigos', chico = 1, empezar = true, ayuda = false } = {}) {
  const gente = []; for (const [i, n] of nombres.entries()) gente.push(await celular(n, { tam: i === chico ? 'chico' : 'grande' }));
  const codigo = await crearSala(gente[0], { juego, modo });
  for (const p of gente.slice(1)) await entrar(p, codigo);
  if (ayuda) await db.sql('update public.mdu_salas set ayuda=true,rev=rev+1 where codigo=$1', [codigo]);
  if (empezar) await gente[0].boton('Empezar').click();
  return { gente, codigo };
}

await caso('el impostor: tres mínimo, carta secreta, votar, atrapar y adivinar', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { tam: 'chico' }), beto = await celular('Beto'), caro = await celular('Caro'); const gente = [lupe, ana, beto, caro];
  await lupe.goto(DIR); await lupe.boton('Crear una sala').click(); await lupe.ver('Para adivinar'); assert.equal(await lupe.locator('.modos button').count(), 45); await lupe.foto('80-modos'); await lupe.evaluate(() => scrollTo(0, 700)); await lupe.foto('80-modos-medio', 300); await lupe.evaluate(() => scrollTo(0, 9999)); await lupe.foto('80-modos-abajo', 300);
  const codigo = await crearSala(lupe, { juego: 'El Impostor' }); assert.ok(await lupe.boton('Faltan 2 personas').isDisabled()); await entrar(ana, codigo); await lupe.boton('Falta 1 persona').waitFor(); await entrar(beto, codigo); await entrar(caro, codigo); await caro.foto('81-impostor-espera');
  await lupe.boton('Empezar').click(); for (const p of gente) await p.ver('Toca para ver tu carta'); await ana.foto('82-impostor-tapada-chico'); assert.ok(await ana.boton('Ya dimos pistas, a votar').isDisabled());
  const r = await rondaDe(codigo), palabra = EL_MAZO.find(c => c.num === r.carta).nombre, imp = gente.find(p => p.quien === r.quien_nombre), otros = gente.filter(p => p !== imp);
  assert.equal(await imp.getByText(palabra, { exact: true }).count(), 0); for (const p of gente) await p.boton('Tu carta secreta').click();
  await imp.locator('.secreta .tarjeta-texto', { hasText: 'Eres el impostor' }).waitFor(); for (const p of otros) await p.locator('.secreta .tarjeta-texto', { hasText: palabra }).waitFor(); await imp.foto('83-impostor-soy'); await otros[0].foto('83-impostor-palabra'); if (imp !== ana) await ana.foto('83-impostor-palabra-chico');
  await ana.boton(/Toca otra vez/).click(); await ana.boton('Tu carta secreta').waitFor(); await otros[0].boton('Ya dimos pistas, a votar').click(); for (const p of gente) await p.ver('¿Quién es el impostor?'); await ana.foto('84-impostor-votar-chico');
  await imp.locator('.persona', { hasText: otros[0].quien }).click(); await imp.ver(/^Faltan /); for (const p of otros) await p.locator('.persona', { hasText: imp.quien }).click();
  await imp.ver('Te atraparon. ¿Cuál era la palabra?'); await otros[0].ver(`Atraparon a ${imp.quien}`); await imp.foto('85-impostor-adivina'); await otros[0].foto('85-impostor-otros'); await imp.locator('.palabras').getByRole('button', { name: palabra, exact: true }).click();
  await imp.ver('El impostor eras tú'); await imp.ver('Adivinaste la palabra y ganas 2 puntos.'); await otros[0].ver(`El impostor era ${imp.quien}`); await ana.foto('86-impostor-final-chico', 1300); await imp.foto('86-impostor-final');
  const p = await puntos(codigo); assert.equal(p[imp.quien], 2); assert.equal(p[otros[1].quien], 1);
  await ana.boton('Siguiente carta').click(); await lupe.ver('Carta 2 de 5'); await lupe.ver('Toca para ver tu carta');
  await lupe.boton('Marcador').click(); await lupe.foto('87-impostor-marcador'); await enMenu(lupe, /^Cómo se juega/); await lupe.ver(/El Impostor\./); await lupe.foto('87-impostor-reglas');
});

await caso('más probable: votar, empate de nadie, llegar tarde, seguir sin quien se distrae y salirse', async () => {
  const { gente, codigo } = await grupo('Más probable', ['Lupe', 'Ana', 'Beto']); const [lupe, ana, beto] = gente, votar = (p, n) => p.locator('.persona', { hasText: n }).click();
  await ana.ver('¿Por quién votas?'); await ana.foto('88-probable-chico'); await votar(lupe, 'Beto'); await lupe.ver('Faltan Ana y Beto'); assert.equal(await lupe.locator('.persona[aria-pressed=true]').textContent(), 'Beto'); await lupe.foto('88-probable-espero');
  await votar(ana, 'Beto'); await votar(beto, 'Lupe'); await lupe.ver('Ganó Beto'); await beto.ver('Ganaste tú'); await lupe.ver('+1 punto para ti'); await ana.foto('89-probable-final-chico', 1300); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 1, Beto: 0 });
  const dani = await celular('Dani'); await dani.goto(`${DIR}?sala=${codigo}`); await dani.getByLabel('Tu nombre').fill('Dani'); await dani.boton('Entrar a la sala').click(); await dani.ver('Ganó Beto');
  await lupe.boton('Siguiente carta').click(); for (const p of [...gente, dani]) await p.ver('Carta 2 de 12'); await votar(lupe, 'Lupe'); await votar(ana, 'Ana'); await votar(beto, 'Beto'); await lupe.ver('Falta Dani'); assert.equal(await lupe.boton('Seguir sin Dani').count(), 0);
  await atrasarRonda(codigo); await lupe.boton('Seguir sin Dani').click(); await dani.ver('No se pusieron de acuerdo'); await dani.boton('Siguiente carta').click(); await dani.ver('¿Por quién votas?'); await dani.ver('Carta 3 de 12');
  const eva = await celular('Eva'); await eva.goto(`${DIR}?sala=${codigo}`); await eva.getByLabel('Tu nombre').fill('Eva'); await eva.boton('Entrar a la sala').click(); await eva.ver('Entras en la siguiente carta.'); await eva.foto('90-probable-llega-tarde');
  await dani.boton('Marcador').click(); await enMenu(dani, 'Salir de la partida'); await dani.boton('Sí, salir').click(); await dani.ver('Crear una sala'); for (const p of gente) await votar(p, 'Ana'); await lupe.ver('Ganó Ana');
});

await caso('yo nunca y ¿me conoces? en pareja: secreto, revelar, cambiar de juego y picantes', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Yo nunca', ['Lupe', 'Ana'], { modo: 'Pareja', empezar: false });
  for (const p of [lupe, ana]) await nivel(p, 'Coqueto', 'Escoger'); await lupe.ver('Los dos ya escogieron.'); await lupe.foto('91-nunca-espera'); await lupe.boton('Empezar').click();
  await ana.ver('¿Tú qué dices?'); await ana.foto('92-nunca-chico'); await ana.boton('Yo sí').click(); await ana.ver('Falta Lupe'); await ana.boton('Yo nunca').click(); await ana.boton('Yo sí').click(); await lupe.boton('Yo sí').waitFor(); assert.equal(await lupe.getByText(/Ana/).count(), 0);
  await lupe.boton('Yo nunca').click(); await lupe.ver('1 de 2 sí lo han hecho'); await ana.ver('+1 punto para ti'); await lupe.foto('93-nunca-final', 1300); await ana.foto('93-nunca-final-chico', 100);
  await enMenu(lupe, 'Cambiar de juego'); await lupe.ver('Con la misma gente y sin perder sus puntos.'); assert.ok(await lupe.boton(/^El Impostor/).isDisabled()); assert.ok(await lupe.boton(/^Yo nunca/).isDisabled()); await lupe.foto('94-cambiar'); await lupe.boton(/^¿Me conoces\?/).click();
  await lupe.ver('Contesta sobre ti'); await ana.ver('¿Qué contestó Lupe?'); await ana.ver('Ahora juegan ¿Me conoces?'); await ana.foto('95-conoces-chico', 5000); await lupe.foto('95-conoces-mia', 100);
  await lupe.locator('.respuesta').nth(2).click(); await ana.locator('.respuesta').nth(2).click(); await ana.ver('Esto contestó Lupe'); await ana.ver('+1 punto para ti'); await ana.foto('96-conoces-final-chico', 1300); assert.deepEqual(await puntos(codigo), { Lupe: 0, Ana: 2 });
  await ana.boton('Siguiente carta').click(); await ana.ver('Contesta sobre ti'); await lupe.ver('¿Qué contestó Ana?');
  await ana.reload(); await ana.ver('Contesta sobre ti');
});

await caso('la mejor respuesta: escoger, votar sin saber de quién es, terminar y jugar otra vez en la misma sala', async () => {
  const { gente, codigo } = await grupo('La mejor respuesta', ['Lupe', 'Ana', 'Beto']); const [lupe, ana, beto] = gente;
  await ana.ver('Escoge tu mejor carta'); await ana.foto('97-frase-chico'); await lupe.foto('97-frase', 100); assert.ok(await ana.boton('Escoge una de tus cartas').isDisabled());
  const jugadas = {}; for (const p of gente) { const b = p.locator('.respuesta').nth(1); jugadas[p.quien] = await b.textContent(); await b.click(); if (p === ana) await p.foto('98-frase-puesta-chico', 300); await p.boton('Jugar esta').click(); if (p !== beto) await p.ver('Ya jugaste'); if (p === lupe) await p.foto('98-frase-jugada', 300); }
  for (const p of gente) await p.ver('¿Cuál es la mejor?'); await ana.foto('99-frase-votar-chico'); assert.ok(await ana.boton(jugadas.Ana).isDisabled()); assert.equal(await lupe.getByText(/De Ana|De Beto/).count(), 0);
  await lupe.boton(jugadas.Ana, { exact: true }).click(); await ana.boton(jugadas.Beto, { exact: true }).click(); await beto.boton(jugadas.Ana, { exact: true }).click(); await lupe.ver('Ganó la de Ana'); await ana.ver('Ganó la tuya'); await ana.ver('+2 puntos para ti'); await ana.foto('99-frase-final-chico', 1300); await lupe.foto('99-frase-final', 100);
  await db.sql('update public.mdu_rondas set va=de where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]);
  await beto.boton('Ver quién ganó').click(); await lupe.ver('Ganó Ana'); await beto.foto('99-rondas-final', 1500); await beto.boton('Cambiar de juego').click(); await beto.ver('los puntos empiezan de cero'); await beto.boton(/^Más probable/).click();
  for (const p of gente) { await p.ver('Carta 1 de 12'); await p.ver('0 puntos'); }
});

await caso('diez personas votan en un celular chico, y las palabras largas caben', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Más probable', ['Lupe', 'Ana', 'Beto']);
  const [s] = await db.sql('select id from public.mdu_salas where codigo=$1', [codigo]);
  for (let i = 0; i < 7; i++) await db.sql('insert into public.mdu_jugadores(sala_id,user_id,nombre,nombre_norm) values($1,$2,$3,$3)', [s.id, await db.nuevaCuenta(), ['Maximiliano José', 'WWWWWWWWWWWWWWWW', 'Mariana', 'Iris', 'Hugo', 'Fernanda', 'Tío Chuy'][i]]);
  await db.sql('select private.mdu_nueva_ronda($1,2,12)', [s.id]); await db.sql('update public.mdu_salas set rev=rev+1 where id=$1', [s.id]); await ana.ver('Carta 2 de 12'); assert.equal(await ana.locator('.persona').count(), 10); await ana.foto('99-diez-chico'); await lupe.ver('Carta 2 de 12');
  await lupe.locator('.persona').first().click(); await lupe.ver('Faltan 9 personas');
  await enMenu(lupe, 'Cambiar de juego'); await lupe.boton(/^El Impostor/).click(); await ana.ver('Toca para ver tu carta'); await ana.boton('Tu carta secreta').click(); await ana.waitForTimeout(800);
  // Se mide el peor caso, sin depender de a quién le tocó empezar ni de quién es el impostor: el nombre más largo arriba y la pista del grupo más largo abajo.
  const palabras = EL_MAZO.filter(c => c.mazo === 'palabra'), grupo_ = palabras.map(c => c.grupo).sort((a, b) => b.length - a.length)[0];
  const malas = await ana.evaluate(({ palabras, grupo }) => {
    const m = document.querySelector('.secreta .tarjeta-marco'), n = m.querySelector('.tarjeta-texto'), svg = m.querySelector('svg'), titulo = document.querySelector('.ronda-titulo h1');
    n.style.overflowWrap = 'normal'; // que una palabra partida cuente como que no cabe
    const cabe = x => { n.textContent = x[0]; n.style.setProperty('--letras', x[1]); return m.scrollHeight <= m.clientHeight + 1 && m.scrollWidth <= m.clientWidth + 1 && n.scrollWidth <= n.clientWidth + 1 && svg.getBoundingClientRect().height >= 40; };
    const sub = document.createElement('span'); sub.className = 'tarjeta-sub'; sub.textContent = `La palabra es de "${grupo}". Disimula.`;
    m.querySelector('.tarjeta-sub')?.remove(); m.querySelector('.tarjeta-arriba span').textContent = grupo;
    return ['Empieza Ana', 'Empieza WWWWWWWWWWWWWWWW'].flatMap(t => {
      titulo.textContent = t; sub.remove(); if (m.querySelector('.tarjeta-arriba').getBoundingClientRect().height > 28) return [`${t}: el tema se parte`];
      const no = palabras.filter(x => !cabe(x)); m.append(sub);
      return [...no, ...(cabe(['Eres el impostor', 8]) ? [] : [['Eres el impostor']])].map(x => `${t}: ${x[0]}`);
    });
  }, { palabras: palabras.map(c => [c.nombre, letras(c.nombre)]), grupo: grupo_ });
  assert.deepEqual(malas, []);
});

/** Le quita segundos a la fase de ahora, como si ya hubieran pasado. */
const adelantar = (codigo, segundos) => db.sql(`update public.mdu_rondas set desde=desde-$2*interval '1 second' where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo, segundos]).then(() => db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]));
/** Deja la mesa de Última carta como se necesita: `manos` por nombre, la carta de arriba, y a quién le toca. */
async function acomodarMesa(codigo, { manos, arriba, color, turno, total = 104 }) {
  const [s] = await db.sql('select id from public.mdu_salas where codigo=$1', [codigo]), quien = Object.fromEntries((await db.sql('select id,nombre from public.mdu_jugadores where sala_id=$1', [s.id])).map(j => [j.nombre, j.id]));
  const fuera = new Set([...Object.values(manos).flat(), arriba]), monton = Array.from({ length: total }, (_, i) => i).filter(n => !fuera.has(n));
  for (const [n, l] of Object.entries(manos)) await db.sql('update public.mdu_naipes set cartas=$2 where jugador_id=$1', [quien[n], l]);
  await db.sql(`update public.mdu_ultimas set mesa=$2,monton=$3,color=$4,turno=$5,robada=null,callado=null,ultimo=null,pila=0,desde=now(),paso=paso+1 where sala_id=$1`, [s.id, [arriba], monton, color, quien[turno]]);
  await db.sql('update public.mdu_salas set rev=rev+1 where id=$1', [s.id]);
}

await caso('última carta: poner, tomar, escoger color y persona, cantar, cachar, ganar la mano y deber una', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Última carta', ['Lupe', 'Ana', 'Beto'], { ayuda: true }); for (const p of [lupe, ana, beto]) await p.ver('Mano 1 de 3');
  // Quién empieza la primera mano es al azar.
  await db.sql(`update public.mdu_ultimas set turno=(select id from public.mdu_jugadores where sala_id=mdu_ultimas.sala_id and nombre='Lupe'),paso=paso+1 where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]);
  await lupe.ver('Te toca'); await ana.ver('Le toca a Lupe'); assert.equal(await ana.locator('.manita button').count(), 7); await lupe.foto('A1-ultima'); await ana.foto('A1-ultima-chico', 100);
  // Lupe: 7 de Corazón, Salta de Corazón, 3 de Hoja, Cambia color y Me debes una. Va el 7 de Luna.
  await acomodarMesa(codigo, { manos: { Lupe: [12, 18, 52, 96, 100], Ana: [24, 26, 60], Beto: [72, 74, 76, 5] }, arriba: 36, color: 1, turno: 'Lupe' });
  const naipe = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true });
  await naipe(lupe, 'Me debes una').waitFor(); assert.ok(await naipe(lupe, '3 de Hoja').isDisabled()); assert.ok(await naipe(lupe, 'Salta de Corazón').isDisabled()); await lupe.foto('A2-ultima-mi-turno'); await lupe.oye();
  await naipe(lupe, 'Me debes una').click(); await lupe.ver('¿Qué color sigue?'); await lupe.foto('A3-ultima-color', 500); await lupe.getByRole('dialog').getByRole('button', { name: 'Hoja' }).click(); await lupe.ver('¿Quién toma 3 cartas?'); await lupe.foto('A3-ultima-quien', 500); await lupe.getByRole('dialog').getByRole('button', { name: /Beto/ }).click();
  await ana.ver('Te toca'); await ana.ver('Lupe puso Me debes una. Beto toma 3.'); await beto.ver('Lupe puso Me debes una. Tú tomas 3.'); assert.equal(await beto.locator('.manita button').count(), 7); assert.ok((await beto.oye()).includes('llega'));
  // Ana sí tiene Hoja (60 es el 7 de Hoja): la juega. Antes, Beto no puede hacer nada.
  assert.equal(await beto.locator('.manita button:enabled').count(), 0); await naipe(ana, '7 de Hoja').click(); await beto.ver('Te toca'); await beto.ver('Ana puso 7 de Hoja.');
  // Beto se queda sin nada que poner: toma una y pasa o la juega.
  await acomodarMesa(codigo, { manos: { Lupe: [12, 18], Ana: [24, 26], Beto: [72, 74, 76] }, arriba: 60, color: 2, turno: 'Beto' }); await beto.ver('No tienes con qué. Toma una.'); await beto.foto('A4-ultima-tomar');
  await db.sql(`update public.mdu_ultimas set monton=array_prepend(48::smallint,array_remove(monton,48::smallint)) where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]);
  await beto.locator('.monton').click(); await beto.waitForFunction(() => document.querySelectorAll('.manita button').length === 4); await beto.foto('A5-ultima-tomada', 500); await beto.boton('Quedármela y pasar').click(); await lupe.ver('Te toca'); await lupe.ver('Beto pasó.');
  // Lupe se queda con una y canta; Ana se queda con una, no canta y la cachan.
  await naipe(lupe, '7 de Corazón').click(); await lupe.boton('¡Última carta!').waitFor(); await lupe.foto('A6-ultima-cantar'); await lupe.boton('¡Última carta!').click(); await ana.ver('Lupe dijo ¡Última carta!'); await ana.ver('Te toca');
  await acomodarMesa(codigo, { manos: { Lupe: [18], Ana: [2, 26], Beto: [72, 74, 76, 48] }, arriba: 12, color: 0, turno: 'Ana' }); await naipe(ana, '2 de Corazón').click(); await ana.boton('¡Última carta!').waitFor(); await ana.foto('A6-ultima-cantar-chico', 300);
  assert.equal(await lupe.boton(/se le olvidó/).count(), 0); await lupe.boton('¡A Ana se le olvidó! Que tome 2').waitFor(); await lupe.foto('A7-ultima-cachar', 200); await lupe.boton(/se le olvidó/).click(); await ana.ver('Lupe te cachó: tomas 2.'); assert.equal(await ana.locator('.manita button').count(), 3);
  // Lupe gana la mano con su última carta y quien tiene más le debe una.
  await acomodarMesa(codigo, { manos: { Lupe: [18], Ana: [24, 26, 28], Beto: [72, 74, 76, 48, 50] }, arriba: 12, color: 0, turno: 'Lupe' }); await lupe.oye(); await beto.oye(); await naipe(lupe, 'Salta de Corazón').click();
  await lupe.ver('Ganaste la mano'); await beto.ver('Lupe ganó la mano'); await lupe.ver('Beto se quedó con más cartas y te debe una:'); await beto.ver('Te quedaste con más cartas y le debes una a Lupe:'); await ana.ver('Beto se quedó con más cartas y le debe una a Lupe:'); await lupe.ver('+3 puntos para ti'); await ana.ver('+1 punto para ti');
  await lupe.foto('A8-ultima-gane', 1300); await ana.foto('A8-ultima-fin-chico', 100); assert.ok((await lupe.oye()).includes('bien')); assert.ok((await beto.oye()).includes('mal')); assert.deepEqual(await puntos(codigo), { Lupe: 3, Ana: 1, Beto: 0 });
  await ana.boton('Siguiente mano').click(); await lupe.ver('Mano 2 de 3'); assert.equal(await lupe.locator('.manita button').count(), 7); await lupe.boton('Marcador').click(); await lupe.foto('A9-ultima-marcador'); await lupe.boton('Juego').click();
  // Quien se tarda se puede saltar, y quien llega tarde entra en la siguiente mano.
  const [t] = await db.sql(`select j.nombre from public.mdu_ultimas u join public.mdu_salas s on s.id=u.sala_id join public.mdu_jugadores j on j.id=u.turno where s.codigo=$1`, [codigo]), otro = [lupe, ana, beto].find(p => p.quien !== t.nombre);
  await db.sql(`update public.mdu_ultimas set desde=desde-interval '1 minute' where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]); await otro.boton(`Saltar a ${t.nombre}`).click(); await otro.ver(`A ${t.nombre} le saltaron el turno.`);
  const dani = await celular('Dani'); await dani.goto(`${DIR}?sala=${codigo}`); await dani.getByLabel('Tu nombre').fill('Dani'); await dani.boton('Entrar a la sala').click(); await dani.ver('Entras en la siguiente mano.'); await dani.foto('A9-ultima-llega-tarde');
});

await caso('última carta: diez personas y manos enormes en un celular chico', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Última carta', ['Lupe', 'Ana'], { modo: 'Pareja' }); await ana.ver('Mano 1 de 3');
  await acomodarMesa(codigo, { manos: { Lupe: [20], Ana: Array.from({ length: 24 }, (_, i) => i * 4) }, arriba: 40, color: 1, turno: 'Ana' }); await ana.ver('Te toca'); await ana.foto('B1-ultima-24-chico'); await ana.evaluate(() => scrollTo(0, 9999)); await ana.foto('B1-ultima-24-chico-abajo', 300);
  for (const b of await ana.locator('.manita button').all()) assert.ok((await b.boundingBox()).width >= 40);
  const [s] = await db.sql('select id from public.mdu_salas where codigo=$1', [codigo]);
  for (const n of ['Maximiliano José', 'WWWWWWWWWWWWWWWW', 'Mariana', 'Iris', 'Hugo', 'Fernanda', 'Tío Chuy', 'Ññandú 🌮']) await db.sql('insert into public.mdu_jugadores(sala_id,user_id,nombre,nombre_norm) values($1,$2,$3,$3)', [s.id, await db.nuevaCuenta(), n]);
  await enMenu(ana, 'Cambiar de juego'); await ana.boton(/^Yo nunca/).click(); await ana.ver('¿Tú qué dices?'); await enMenu(ana, 'Cambiar de juego'); await juegoDe(ana, 'Última carta').click(); await ana.ver('Mano 1 de 3'); assert.equal(await ana.locator('.tira li').count(), 10); await ana.foto('B2-ultima-diez-chico');
  await db.sql(`update public.mdu_ultimas set turno=(select id from public.mdu_jugadores where sala_id=$1 and nombre='WWWWWWWWWWWWWWWW'),paso=paso+1 where sala_id=$1`, [s.id]); await db.sql('update public.mdu_salas set rev=rev+1 where id=$1', [s.id]); await ana.ver('Le toca a WWWWWWWWWWWWWWWW'); await ana.foto('B2-ultima-diez-turno-chico');
});

/** Deja una mesa de baraja como se necesita: cartas y datos de cada quien por nombre, y lo de la mesa. */
async function ponerMesa(codigo, { asientos = {}, turno, boton, dato = {}, ...m } = {}) {
  const [s] = await db.sql('select id from public.mdu_salas where codigo=$1', [codigo]);
  // Recién tocado «Empezar» puede que todavía no se reparta: si se acomoda antes, el reparto lo encima.
  for (let i = 0; i < 90 && !(await db.sql('select 1 from public.mdu_mesas where sala_id=$1', [s.id])).length; i++) await new Promise(r => setTimeout(r, 100));
  const quien = Object.fromEntries((await db.sql('select id,nombre from public.mdu_jugadores where sala_id=$1', [s.id])).map(j => [j.nombre, j.id]));
  for (const [n, o] of Object.entries(asientos)) await db.sql(`update public.mdu_asientos set ${Object.keys(o).map((k, i) => `${k}=$${i + 2}`)} where jugador_id=$1`, [quien[n], ...Object.values(o)]);
  if (turno) m.turno = quien[turno]; if (boton) dato.boton = quien[boton];
  const l = Object.entries(m);
  await db.sql(`update public.mdu_mesas set dato=dato||$2::jsonb,desde=now(),paso=paso+1${l.map(([k], i) => `,${k}=$${i + 3}`).join('')} where sala_id=$1`, [s.id, JSON.stringify(dato), ...l.map(x => x[1])]);
  await db.sql('update public.mdu_salas set rev=rev+1 where id=$1', [s.id]);
}
const atrasarMesa = (codigo, segundos) => db.sql(`update public.mdu_mesas set desde=desde-$2*interval '1 second' where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo, segundos]).then(() => db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]));
const mesaDe = async codigo => (await db.sql('select m.* from public.mdu_mesas m join public.mdu_salas s on s.id=m.sala_id where s.codigo=$1', [codigo]))[0];
/** Llena la sala con más gente, sin abrir un celular por cada quien. */
async function llenar(codigo, nombres) { const [s] = await db.sql('select id from public.mdu_salas where codigo=$1', [codigo]); for (const n of nombres) await db.sql('insert into public.mdu_jugadores(sala_id,user_id,nombre,nombre_norm) values($1,$2,$3,$3)', [s.id, await db.nuevaCuenta(), n]); await db.sql('update public.mdu_salas set rev=rev+1 where id=$1', [s.id]); }
const OCHO = ['Maximiliano José', 'WWWWWWWWWWWWWWWW', 'Mariana', 'Iris', 'Hugo', 'Fernanda', 'Tío Chuy', 'Ññandú 🌮'], LIBRE = { listo: false, estado: null };
/** Que quepa sin recorrer la pantalla: lo que se toca tiene que quedar a la vista. */
/** Se mide ya quieta: mientras algo entra girando puede asomarse de más. */
/** Con la letra grande se vale recorrer hacia abajo, pero nada se sale de lado ni se corta dentro de su botón. */
const sinCortes = async (p, que) => assert.deepEqual(await p.evaluate(() => [
  ...(document.documentElement.scrollWidth > innerWidth + 1 ? [`de ancho: ${document.documentElement.scrollWidth} de ${innerWidth}`] : []),
  ...[...document.querySelectorAll('button, h1, h2, .campo, .tarjeta-texto, .mensaje')].filter(e => e.checkVisibility() && !e.closest('.cartas, .mano, .abanico, .mis-tapadas, .pisos, .ru-pozo') && e.textContent.trim() && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 4)).map(e => `${e.className || e.tagName}: ${e.textContent.trim().slice(0, 50)}`),
]), [], `${que}: con letra grande algo se corta`);
const cabe = async (p, que) => { /* Con la cortina encima no hay nada que medir. */ await p.locator('.cortina').waitFor({ state: 'detached' }); if (process.env.MDU_LETRA) return sinCortes(p, que); const mide = () => p.evaluate(() => [document.documentElement.scrollHeight, innerHeight]); let r = await mide(); for (let i = 0; i < 12 && r[0] > r[1] + 1; i++) { await p.waitForTimeout(150); r = await mide(); } assert.ok(r[0] <= r[1] + 1, `${que}: no cabe sin recorrer (${r.join(' de ')})`); };

await caso('veintiuna: apostar, pedir, pasarse, doblar, ganarle a la casa y cobrar', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Veintiuna', ['Lupe', 'Ana', 'Beto']); for (const p of [lupe, ana, beto]) await p.ver('¿Cuánto apuestas?'); await lupe.ver('Mano 1 de 6'); await lupe.foto('J1-21-apostar', 1500); await ana.foto('J1-21-apostar-chico', 100); await cabe(ana, 'apostar');
  await lupe.boton('Quitar').click(); assert.ok(await lupe.boton('Apostar 0').isDisabled()); await lupe.boton('Sumar 25').click(); await lupe.boton('Sumar 10').click(); await lupe.oye(); await lupe.boton('Apostar 35').click(); await lupe.ver('Apostaste 35 fichas'); await lupe.ver('Faltan Ana y Beto'); await lupe.foto('J2-21-aposte');
  assert.ok((await lupe.oye()).includes('ficha')); await lupe.boton('Cambiar mi apuesta').click(); await lupe.boton('Sumar 5', { exact: true }).click(); await lupe.boton('Apostar 40').click(); await lupe.ver('Apostaste 40 fichas');
  await ana.boton('Todo').click(); await ana.boton('Apostar 100').click(); await ana.ver('Falta Beto'); await beto.boton('Apostar 10').click(); await lupe.ver('La casa');
  // La casa enseña un 10 y esconde un 6. Salen: 5, 10, 8, 9.
  await ponerMesa(codigo, { fase: 'jugar', mesa: [8, 4], monton: [16, 21, 6, 7, 2, 3], asientos: { Lupe: { cartas: [17, 3], ...LIBRE }, Ana: { cartas: [21, 18], ...LIBRE }, Beto: { cartas: [3, 4], ...LIBRE } } });
  await lupe.ver('¿Otra o te plantas?'); await lupe.foto('J3-21-jugar', 1600); await ana.foto('J3-21-jugar-chico', 100); await cabe(ana, 'jugar');
  await lupe.boton('Otra carta').click(); await lupe.locator('.vale', { hasText: '16' }).waitFor(); await ana.boton('Otra carta').click(); await ana.ver('Te pasaste'); await ana.foto('J4-21-me-pase-chico', 1300); assert.ok(await ana.boton('Otra carta').count() === 0);
  await beto.boton(/^Doblar/).click(); await lupe.boton('Me planto').click(); await lupe.ver(/La casa se pasó|La casa se quedó con/); await lupe.foto('J5-21-fin', 2600); await ana.foto('J5-21-fin-chico', 100); await beto.ver('Ganaste 20');
  const a = await db.sql('select j.nombre,a.fichas,a.gana from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id join public.mdu_salas s on s.id=a.sala_id where s.codigo=$1 order by 1', [codigo]); assert.deepEqual(a.map(x => [x.fichas, x.gana]), [[0, -100], [120, 20], [140, 40]]);
  await ana.ver('Perdiste 100'); await ana.ver('Te quedaste sin fichas. Gana Lupe.'); await lupe.ver('Ana se quedó sin fichas. ¡Ganas tú!'); await beto.ver('Ana se quedó sin fichas. Gana Lupe.'); await lupe.ver('Mano 1 de 6'); await lupe.ver('¡Te llevaste la mesa!'); await ana.ver('Le debes una a Lupe:'); assert.equal(await ana.boton('Siguiente mano').count(), 0);
  await lupe.boton('Marcador').click(); await lupe.ver('140 fichas'); await lupe.ver('0 fichas'); await lupe.foto('J6-21-marcador'); await ana.boton('Ver quién ganó').click(); await ana.boton('Jugar otra vez').waitFor(); assert.deepEqual(await puntos(codigo), { Lupe: 5, Beto: 3, Ana: 0 });
});

await caso('veintiuna: la última mano reparte puntos y alguien debe una; diez personas', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Veintiuna', ['Lupe', 'Ana', 'Beto']); await beto.ver('¿Cuánto apuestas?'); await ponerMesa(codigo, { mano: 6, asientos: { Ana: { fichas: 60 }, Lupe: { fichas: 150 } } }); await ana.ver('Mano 6 de 6');
  for (const p of [lupe, ana, beto]) await p.boton('Apostar 10').click(); await lupe.ver('La casa');
  await ponerMesa(codigo, { fase: 'jugar', mesa: [8, 7], monton: [16, 21, 6, 7, 2, 3], asientos: { Lupe: { cartas: [8, 21], ...LIBRE }, Ana: { cartas: [21, 18], ...LIBRE }, Beto: { cartas: [8, 20], ...LIBRE } } });
  for (const p of [lupe, ana, beto]) await p.boton('Me planto').click(); await lupe.ver('¡Te llevaste la mesa!'); await ana.ver('Le debes una a Lupe:'); await beto.ver('Ana le debe una a Lupe:'); await lupe.ver('+5 puntos para ti'); await lupe.foto('J7-21-ultima', 2600); await ana.foto('J7-21-ultima-chico', 100); await ana.evaluate(() => scrollTo(0, 9999)); await ana.foto('J7-21-ultima-chico-abajo', 300);
  await ana.boton('Ver quién ganó').click(); await lupe.boton('Jugar otra vez').waitFor(); assert.deepEqual(await puntos(codigo), { Lupe: 5, Beto: 3, Ana: 0 }); await lupe.foto('J8-21-final', 2500);
  await llenar(codigo, OCHO.slice(0, 7)); await lupe.boton('Jugar otra vez').click(); await ana.ver('¿Cuánto apuestas?'); assert.equal(await ana.locator('.tira li').count(), 10); await ana.foto('J9-21-diez-chico', 1500); await cabe(ana, 'diez');
});

await caso('siete y media: la primera carta solo la ves tú, y las figuras valen medio', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Siete y media', ['Lupe', 'Ana'], { modo: 'Pareja' }); for (const p of [lupe, ana]) await p.boton('Apostar 10').click(); await lupe.ver('La casa');
  // Lupe trae un 7 de oros y le sale una sota de copas: siete y media. Ana trae un 4 de espadas y toma un 5.
  await ponerMesa(codigo, { fase: 'jugar', mesa: [34], monton: [17, 24, 38, 1, 2, 3], asientos: { Lupe: { cartas: [6], ...LIBRE }, Ana: { cartas: [23], ...LIBRE } } }); await lupe.ver('¿Otra o te plantas?'); await lupe.foto('K1-siete', 1400); await ana.foto('K1-siete-chico', 100); await cabe(ana, 'siete');
  await lupe.boton('Otra carta').click(); await lupe.ver('¡Siete y media!'); await ana.ver('?+½'); await lupe.foto('K2-siete-y-media', 900); await ana.boton('Otra carta').click(); await ana.ver('Perdiste 10'); await lupe.ver('¡Ganaste 20!'); await lupe.foto('K3-siete-fin', 2500); await ana.foto('K3-siete-fin-chico', 100);
});

await caso('póker: ciegas, igualar, subir, el centro, retirarse y enseñar', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Póker', ['Lupe', 'Ana', 'Beto'], { ayuda: true }); await lupe.ver('Mano 1 de 8');
  await ponerMesa(codigo, { asientos: { Lupe: { cartas: [12, 25], apuesta: 0, ronda: 0, fichas: 100, ...LIBRE }, Ana: { cartas: [11, 10], apuesta: 1, ronda: 1, fichas: 99, ...LIBRE }, Beto: { cartas: [14, 32], apuesta: 2, ronda: 2, fichas: 98, ...LIBRE } }, turno: 'Lupe', boton: 'Lupe', monton: [9, 38, 30, 8, 0, 5, 6], dato: { va: 2, sube: 2 } });
  await lupe.ver('Te toca'); await lupe.ver('Par de ases'); await ana.ver('Le toca a Lupe'); await ana.ver('La apuesta va en 2'); await lupe.foto('L1-poker', 1500); await ana.foto('L1-poker-chico', 100); await cabe(ana, 'póker'); assert.ok(await ana.boton('Igualar 1').isDisabled());
  await lupe.boton('Subir', { exact: true }).click(); await lupe.ver('¿Hasta cuánto subes?'); await lupe.foto('L2-poker-subir', 600); await lupe.getByRole('slider').fill('10'); await lupe.boton('Subir a 10').click(); await ana.ver('Te toca'); await ana.ver('Lupe subió a 10.'); await ana.foto('L3-poker-me-toca-chico', 900); await ana.boton('Igualar 9').click(); await beto.ver('Te toca'); await beto.boton('Me voy').click(); await beto.ver('Te fuiste. A ver quién gana.');
  await lupe.waitForFunction(() => document.querySelectorAll('.poker-mesa [data-c]').length === 3); await beto.foto('L4-poker-tres', 1300); assert.equal(await lupe.locator('.bote b').textContent(), '22');
  await ana.ver('Te toca'); await ana.boton('Paso').click(); await lupe.boton('Paso').click(); await lupe.waitForFunction(() => document.querySelectorAll('.poker-mesa [data-c]').length === 4); await ana.boton('Subir', { exact: true }).click(); await ana.boton('Todo', { exact: true }).click(); await ana.foto('L5-poker-con-todo-chico', 500); await ana.getByRole('dialog').getByRole('button', { name: /^Voy con todo/ }).click(); await ana.ver('Vas con todo. A ver qué sale.');
  await lupe.boton('Qué le gana a qué').click(); await lupe.ver('Escalera de color'); await lupe.foto('L6-poker-ayuda', 500); await lupe.boton('Cerrar').click(); await lupe.boton(/^Voy con todo \(90\)/).click();
  await ana.ver(/Ganaste|Perdiste/); await ana.foto('L7-poker-fin-chico', 2600); await lupe.foto('L7-poker-fin', 100); await beto.foto('L7-poker-fin-otro', 100);
  // Las dos iban con todo: quien perdió se quedó sin fichas y ahí acaba, en la mano 1.
  await beto.ver(/^(Lupe|Ana) se quedó sin fichas\. Gana (Lupe|Ana)\.$/); await beto.ver('Mano 1 de 8'); await lupe.boton('Ver quién ganó').click(); await ana.boton('Jugar otra vez').waitFor(); await llenar(codigo, OCHO.slice(0, 7)); await lupe.boton('Jugar otra vez').click(); await ana.ver('Mano 1 de 8');
  const m = await mesaDe(codigo); await db.sql('update public.mdu_mesas set fase=$2 where sala_id=$1', [m.sala_id, 'resultado']); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]); await ana.boton('Siguiente mano').click(); await ana.ver('Mano 2 de 8'); await ana.waitForFunction(() => document.querySelectorAll('.tira li').length === 10); await ana.foto('L8-poker-diez-chico', 1600); await cabe(ana, 'póker de diez');
});

await caso('mayor o menor: la escalera, fallar, plantarse y llegar arriba', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Mayor o menor', ['Lupe', 'Ana', 'Beto']); for (const p of [lupe, ana, beto]) await p.boton('Apostar 10').click(); await lupe.ver('¿La que sigue es mayor o menor?');
  await ponerMesa(codigo, { mesa: [6], monton: [21, 3, 25, 0, 24, 9] }); await lupe.foto('M1-mayor', 1300); await ana.foto('M1-mayor-chico', 100); await cabe(ana, 'mayor');
  await lupe.boton('Mayor', { exact: true }).click(); await lupe.ver('A ver qué sale…'); await ana.boton('Menor', { exact: true }).click(); await beto.boton('Mayor', { exact: true }).click(); await ana.ver('Fallaste. A ver quién aguanta.'); await ana.foto('M2-mayor-falle-chico', 1300); await lupe.boton('Me planto con 15').waitFor(); await lupe.foto('M2-mayor-atine', 100);
  await beto.boton('Me planto con 15').click(); await lupe.boton('Menor', { exact: true }).click(); await beto.ver('Te plantaste con 15'); await lupe.boton('Me planto con 20').waitFor(); await lupe.boton('Mayor', { exact: true }).click(); await lupe.boton('Me planto con 30').waitFor(); await lupe.foto('M3-mayor-tres', 1200); await lupe.boton('Menor', { exact: true }).click(); await lupe.boton('Me planto con 50').waitFor(); await lupe.boton('Mayor', { exact: true }).click(); await lupe.ver('¡Ganaste 70!'); await lupe.foto('M4-mayor-fin', 1800); await beto.ver('¡Ganaste 5!'); await ana.ver('Perdiste 10');
  // Con menos de 5 fichas se apuesta lo que queda.
  await ponerMesa(codigo, { asientos: { Ana: { fichas: 3 } } }); await lupe.locator('.tira li', { hasText: /3$/ }).waitFor(); await lupe.boton('Siguiente mano').click(); await ana.ver('Mano 2 de 5'); await ana.foto('M5-mayor-quedan-tres-chico', 900); await ana.boton('Quitar').click(); assert.ok(await ana.boton('Apostar 0').isDisabled()); await ana.boton('Todo').click(); await ana.boton('Apostar 3').click(); await ana.ver('Apostaste 3 fichas');
});

await caso('carrera de caballos: escoger, correr con el reloj de todos y cobrar triple', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Carrera de caballos', ['Lupe', 'Ana', 'Beto']); await lupe.ver('¿Cuál va a ganar?'); assert.ok(await lupe.boton('Apostar 10').isDisabled()); await lupe.foto('N1-caballos-escoger', 1400); await ana.foto('N1-caballos-escoger-chico', 100); await cabe(ana, 'caballos');
  await lupe.boton('Caballo de oros').click(); await lupe.boton('Apostar 10').click(); await lupe.ver('Apostaste 10 fichas'); await lupe.foto('N2-caballos-listo'); await ana.boton('Caballo de copas').click(); await ana.boton('Apostar 10').click();
  // Los lados y el orden en que salen: gana oros después de que los cuatro pasan la primera marca y se regresa copas.
  await ponerMesa(codigo, { monton: [10, 20, 30, 0, 1, 2, 11, 21, 31, 3, 4, 5, 12, 6, 7, 9, 13, 14] }); await beto.boton('Caballo de copas').click(); await beto.boton('Apostar 10').click();
  await lupe.ver('En sus marcas…'); await lupe.foto('N3-caballos-arrancan', 200); await ana.ver(/Avanza el de/); await ana.foto('N4-caballos-corren-chico', 3200); await cabe(ana, 'la carrera'); await lupe.foto('N4-caballos-corren', 100); await lupe.boton('Marcador').click(); await lupe.ver('90 fichas'); await lupe.boton('Juego').click();
  await lupe.ver('¡Ganaste 30!'); await ana.ver('Perdiste 10'); await lupe.foto('N5-caballos-fin', 1500); assert.ok((await lupe.oye()).includes('galope')); await lupe.boton('Otra carrera').click(); await ana.ver('Carrera 2 de 4');
});

await caso('mentirosa: poner tapadas, reclamar, creer y quedarse sin cartas', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Mentirosa', ['Lupe', 'Ana', 'Beto']); await lupe.ver('Mano 1 de 2'); assert.equal(await lupe.locator('.manita button').count(), 7);
  await ponerMesa(codigo, { turno: 'Lupe', dato: { toca: 6, n: 0, quien: null, dijo: null }, asientos: { Lupe: { cartas: [6, 16, 2, 9, 33] }, Ana: { cartas: [7, 17, 27, 1, 22, 35] }, Beto: { cartas: [0, 10] } } });
  await lupe.ver('Te toca'); await lupe.ver('Pon de 1 a 4 cartas y di que son sietes'); await ana.ver('Tocan sietes'); await lupe.foto('O1-mentirosa', 1500); await ana.foto('O1-mentirosa-chico', 100);
  const naipe = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true });
  await naipe(lupe, 'Siete de oros').click(); await naipe(lupe, 'Rey de oros').click(); await lupe.foto('O2-mentirosa-escoger', 400); await lupe.boton('Poner 2 y decir "2 sietes"').click(); await ana.ver('Lupe dijo: 2 sietes'); await ana.ver('Te toca'); await ana.foto('O3-mentirosa-dijo-chico', 700); await ana.boton('Dales chance de reclamar…').waitFor().catch(() => {}); assert.equal(await lupe.boton('¡Mentirosa!').count(), 0);
  await beto.boton('¡Mentirosa!').click(); await lupe.ver('Era mentira: te llevas 2 cartas.'); await beto.ver('Era mentira: Lupe se lleva 2 cartas.'); await beto.foto('O4-mentirosa-cachada', 700); await lupe.waitForFunction(() => document.querySelectorAll('.manita button').length === 5); await ana.foto('O4-mentirosa-cachada-chico', 500);
  await naipe(ana, 'Sota de oros').click(); await ana.boton('Poner 1 y decir "1 sota"').click(); await beto.ver('Ana dijo: 1 sota'); await beto.ver('Te toca'); await naipe(beto, 'As de oros').click(); await naipe(beto, 'As de copas').click(); await beto.boton('Poner 2 y decir "2 caballos"').click(); await beto.ver('Era tu última carta. A ver si te creen.'); await ana.ver('Es la última carta de Beto. ¿Le crees?'); await ana.foto('O5-mentirosa-ultima-chico', 700);
  await ana.boton('Le creo').click(); await lupe.boton('Le creo').click(); await beto.ver('Ganaste la mano'); await beto.foto('O6-mentirosa-fin', 1600); await ana.foto('O6-mentirosa-fin-chico', 100); assert.deepEqual(await puntos(codigo), { Beto: 3, Ana: 1, Lupe: 1 });
});

await caso('mentirosa: muchísimas cartas y diez personas en un celular chico', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Mentirosa', ['Lupe', 'Ana', 'Beto'], { empezar: false }); await llenar(codigo, OCHO.slice(0, 7)); await lupe.boton('Empezar').click(); await ana.ver('Mano 1 de 2'); assert.equal(await ana.locator('.tira li').count(), 10);
  await ponerMesa(codigo, { turno: 'Ana', asientos: { Ana: { cartas: Array.from({ length: 38 }, (_, i) => i * 2) } } }); await ana.ver('Te toca'); await ana.foto('O7-mentirosa-38-chico', 1800); await ana.evaluate(() => scrollTo(0, 9999)); await ana.foto('O7-mentirosa-38-chico-abajo', 300);
});

await caso('burro castigado: seguir el palo, tomar, salvarse y quedarse de burro', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Burro castigado', ['Lupe', 'Ana', 'Beto'], { ayuda: true }); await lupe.ver('Mano 1 de 3'); assert.equal(await lupe.locator('.manita button').count(), 5);
  await ponerMesa(codigo, { turno: 'Lupe', monton: [21, 33, 5, 8, 12], asientos: { Lupe: { cartas: [9, 14] }, Ana: { cartas: [22, 30, 15] }, Beto: { cartas: [3, 4, 16] } } }); await lupe.ver('Abres tú. Tira la que quieras.'); await lupe.foto('P1-burro', 1500); await ana.foto('P1-burro-chico', 100); await cabe(ana, 'burro');
  const naipe = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true });
  await naipe(lupe, 'Rey de oros').click(); await ana.ver('No tienes oros. Toma del montón.'); await ana.foto('P2-burro-tomar-chico', 900); await ana.locator('.mazo').click({ force: true }); await ana.waitForFunction(() => document.querySelectorAll('.manita button').length === 4); await ana.locator('.mazo').click({ force: true }); await ana.waitForFunction(() => document.querySelectorAll('.manita button').length === 5); await ana.locator('.mazo').click({ force: true }); await ana.ver('Tira una de oros'); await ana.foto('P3-burro-ya-tengo-chico', 900); await naipe(ana, 'Seis de oros').click();
  await beto.ver('Tira una de oros'); assert.ok(await naipe(beto, 'Siete de copas').isDisabled()); await naipe(beto, 'Cuatro de oros').click(); await lupe.ver('La más alta fue tuya. Abres tú.'); await lupe.foto('P4-burro-gane-la-vuelta', 900); await naipe(lupe, 'Cinco de copas').click(); await lupe.ver('¡Te salvaste! A ver quién se queda de burro.'); await ana.ver('Te toca'); await naipe(ana, 'Seis de copas').click(); await naipe(beto, 'Siete de copas').click(); await beto.ver('Te toca'); await naipe(beto, 'Cinco de oros').click();
  await ana.ver('Te tocó ser el burro'); await ana.foto('P5-burro-fin-chico', 1500); await lupe.ver('+3 puntos para ti'); await lupe.foto('P5-burro-fin', 100); assert.deepEqual(await puntos(codigo), { Lupe: 3, Beto: 1, Ana: 0 });
});

await caso('burro castigado: diez personas', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Burro castigado', ['Lupe', 'Ana', 'Beto'], { empezar: false }); await llenar(codigo, OCHO.slice(0, 7)); await lupe.boton('Empezar').click(); await ana.ver('Mano 1 de 3'); const j = await db.sql('select j.id from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id where s.codigo=$1 order by unido_en', [codigo]);
  await ponerMesa(codigo, { turno: 'Ana', dato: { palo: 0, baza: j.filter((_, i) => i !== 1).map((x, i) => [x.id, i]) }, asientos: { Ana: { cartas: [9, 14, 23] } } }); await ana.ver('Te toca'); await ana.foto('P6-burro-diez-chico', 1500); await lupe.foto('P6-burro-diez', 100); await cabe(ana, 'burro de diez');
});

await caso('lotería: salen solas, marcar, equivocarse, gritar lotería y nadie gana', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Lotería', ['Lupe', 'Ana', 'Beto'], { ayuda: true }); await lupe.ver('Corre y se va corriendo…'); await lupe.foto('Q1-loteria-espera', 1500); await ana.foto('Q1-loteria-espera-chico', 100); await cabe(ana, 'lotería');
  const [t] = await db.sql(`select a.cartas from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id join public.mdu_salas s on s.id=j.sala_id where s.codigo=$1 and j.nombre='Lupe'`, [codigo]), m = await mesaDe(codigo), quiero = [t.cartas[0], t.cartas[5], t.cartas[10], t.cartas[15]], NOMBRE = Object.fromEntries(JSON.parse(readFileSync(join(AQUI, '../src/cartas.json'), 'utf8')).map(c => [c.num, c.nombre]));
  await ponerMesa(codigo, { mesa: [...quiero.slice(0, 3), ...m.mesa.filter(n => !quiero.includes(n)).slice(0, 2), quiero[3], ...m.mesa.filter(n => !quiero.includes(n)).slice(2)] }); await atrasarMesa(codigo, 24); await lupe.ver('Van 5 de 54'); await lupe.foto('Q2-loteria', 700); await ana.foto('Q2-loteria-chico', 100); await cabe(ana, 'lotería andando');
  const casilla = n => lupe.locator('.tabla').getByRole('button', { name: NOMBRE[n], exact: true }); await casilla(quiero[3]).click(); await lupe.ver('Esa no ha salido.'); for (const n of quiero.slice(0, 3)) await casilla(n).click(); assert.equal(await lupe.boton('¡Lotería!').count(), 0); await lupe.reload(); await lupe.waitForFunction(() => document.querySelectorAll('.tabla [aria-pressed="true"]').length === 3); await lupe.ver('Van 6 de 54'); await casilla(quiero[3]).click(); await lupe.boton('¡Lotería!').waitFor(); await lupe.foto('Q3-loteria-gane', 500);
  await lupe.boton('Las que ya salieron').click(); await lupe.ver('Que las cante este celular'); await lupe.foto('Q4-loteria-salieron', 500); await lupe.boton('Cerrar').click(); await lupe.boton('¡Lotería!').click(); await lupe.ver('¡Lotería! Ganaste'); await ana.ver('¡Lotería de Lupe!'); await lupe.ver('+3 puntos para ti'); await ana.foto('Q5-loteria-fin-chico', 1500); await lupe.foto('Q5-loteria-fin', 100);
  await ana.boton('Otra tabla').click(); await ana.ver('Juego 2 de 4'); assert.equal(await lupe.locator('.tabla [aria-pressed="true"]').count(), 0); await atrasarMesa(codigo, 5 + 60 * 4.5); await ana.ver('Ya salieron todas. ¿Nadie tiene lotería?'); await ana.boton('Terminar sin ganador').click(); await beto.ver('Nadie gritó lotería'); assert.deepEqual(await puntos(codigo), { Lupe: 3, Ana: 0, Beto: 0 });
});

await caso('el rey manda: voltear, retos, quién perdió, la regla y quien la rompe', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('El Rey manda', ['Lupe', 'Ana', 'Beto']); await lupe.ver('Carta 1 de 15');
  await ponerMesa(codigo, { turno: 'Lupe', monton: [9, 4, 1, 2, 15, 26, 7, 8, 11, 12, 13, 14, 16, 17, 18] }); await lupe.ver('Te toca voltear'); await ana.ver('Lupe va a voltear'); await lupe.foto('R1-rey-voltear', 1300); await ana.foto('R1-rey-voltear-chico', 100);
  await lupe.ver('Te toca voltear'); await lupe.boton('Toca la carta').click({ force: true }); await lupe.ver('Nueva regla'); await ana.ver('Lupe va a poner una regla.'); await lupe.foto('R2-rey-regla', 900); await lupe.boton('Hablen de usted').click(); await lupe.boton('Poner la regla').click(); await ana.ver('Hablen de usted'); await ana.ver('Te toca voltear'); await ana.ver('Te toca voltear'); await ana.boton('Toca la carta').click({ force: true }); await ana.ver('Digan…'); await ana.foto('R3-rey-reto-chico', 900); await cabe(ana, 'el rey'); await beto.ver('Ana dice quién perdió.'); await beto.foto('R3-rey-reto-otro', 100);
  await ana.locator('.personas').getByRole('button', { name: 'Beto' }).click(); await beto.ver('Beto perdió. Los demás ganan 1 punto.').catch(() => beto.ver('Tú perdiste. Los demás ganan 1 punto.')); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 1, Beto: 0 });
  await beto.ver('Te toca voltear'); await beto.boton('Toca la carta').click({ force: true }); await beto.ver('¿A quién escoges?'); assert.equal(await beto.locator('.personas button').count(), 2); await beto.locator('.personas').getByRole('button', { name: 'Ana' }).click(); await lupe.ver('Te toca voltear'); await lupe.boton('Toca la carta').click({ force: true }); await lupe.boton('Ni modo, pierdo yo').click(); await ana.ver('Te toca voltear');
  await beto.boton('¡La rompió!').click(); await beto.ver('¿Quién rompió la regla?'); await beto.foto('R4-rey-rompio', 1200);
  // La lista no se vuelve a montar con cada actualización: parpadearía y se comería toques.
  const deLupe = await beto.getByRole('dialog').getByRole('button', { name: 'Lupe' }).elementHandle(); await beto.waitForTimeout(2300); assert.ok(await deLupe.evaluate(e => e.isConnected), 'la lista se volvió a montar');
  await beto.getByRole('dialog').getByRole('button', { name: 'Lupe' }).click(); await ana.ver('Lupe rompió la regla: −1 punto.'); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 2, Beto: 2 });
  await ponerMesa(codigo, { mano: 15 }); await ana.ver('Te toca voltear'); await ana.boton('Toca la carta').click({ force: true }); await ana.boton('Nadie').click(); await ana.ver(/perdió más veces|perdiste más veces/); await ana.foto('R5-rey-fin-chico', 1500); await lupe.boton('Ver quién ganó').click(); await ana.ver('Resultados').catch(() => {}); await ana.foto('R6-rey-final-chico', 1500);
});

await caso('sin piedad: juntar cartas, cambiar manos, quedar fuera y cambiar de juego', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Sin piedad', ['Lupe', 'Ana', 'Beto'], { ayuda: true }); await lupe.ver('Mano 1 de 2'); const naipe = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true });
  await acomodarMesa(codigo, { manos: { Lupe: [18, 136, 12], Ana: [142, 24, 30], Beto: [72, 74, 76, 5] }, arriba: 36, color: 1, turno: 'Lupe', total: 144 }); await lupe.ver('Te toca'); await lupe.foto('S1-piedad', 1500); await ana.foto('S1-piedad-chico', 100);
  await naipe(lupe, 'Más seis').click(); await lupe.ver('¿Qué color sigue?'); await lupe.getByRole('dialog').getByRole('button', { name: 'Hoja' }).click(); await ana.ver('Te toca'); await ana.foto('S2-piedad-pila-chico', 900); await naipe(ana, 'Más diez').click(); await ana.getByRole('dialog').getByRole('button', { name: 'Luna' }).click(); await beto.ver('Te toca'); await beto.locator('.pila', { hasText: '+16' }).waitFor(); await beto.foto('S3-piedad-16', 900); await beto.locator('.monton').click({ force: true }); await beto.waitForFunction(() => document.querySelectorAll('.manita button').length === 20); await beto.foto('S4-piedad-20', 1800);
  await acomodarMesa(codigo, { manos: { Lupe: [18, 12], Ana: [24, 30, 31], Beto: Array.from({ length: 23 }, (_, i) => 40 + i) }, arriba: 14, color: 0, turno: 'Lupe', total: 144 }); await naipe(lupe, '7 de Corazón').click(); await lupe.ver('¿Con quién cambias tu mano?').catch(() => {}); await lupe.foto('S5-piedad-siete', 500); await lupe.getByRole('dialog').getByRole('button', { name: /Beto/ }).click(); await lupe.waitForFunction(() => document.querySelectorAll('.manita button').length === 23); await lupe.foto('S6-piedad-23', 1600); await ana.foto('S6-piedad-23-otro-chico', 100);
  await enMenu(ana, 'Cambiar de juego'); await ana.foto('S7-cambiar-44-chico', 600); await ana.boton(/^Póker/).click(); await lupe.ver('Mano 1 de 8'); await enMenu(ana, 'Cómo se juega').catch(() => {}); await ana.foto('S8-reglas-poker-chico', 600);
});

await caso('palabra prohibida y mímica: explicar un minuto, atinar, pasar, deshacer, recargar y el tiempo', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Palabra prohibida', ['Lupe', 'Ana', 'Beto'], { chico: 0 }); await lupe.ver('Te toca explicar'); await ana.ver('Le toca a Lupe'); await ana.ver('Turno 1 de 6'); await lupe.foto('C1-prohibida-preparar-chico'); await ana.foto('C1-prohibida-esperar', 100);
  await lupe.boton('Empezar, tienes 1 minuto').click(); await lupe.ver('¿Quién le atinó?'); await ana.ver('Lupe explica. Digan en voz alta lo que crean que es.'); const r = await rondaDe(codigo), cartas = r.cartas.map(n => EL_MAZO.find(c => c.num === n)); await lupe.ver(cartas[0].nombre); for (const x of cartas[0].opciones) await lupe.locator('.prohibidas').getByText(x, { exact: true }).waitFor();
  assert.equal(await ana.getByText(cartas[0].nombre, { exact: true }).count(), 0); await lupe.foto('C2-prohibida-explica-chico'); await ana.foto('C2-prohibida-adivinan', 100);
  const toca = n => lupe.locator('.persona', { hasText: n }).click(), va = i => lupe.locator('.ronda .palabra-grande', { hasText: cartas[i].nombre }).waitFor();
  await toca('Ana'); await va(1); await toca('Ana'); await va(2); await lupe.ver('Van 2'); await lupe.boton('Deshacer').click(); await va(1); await lupe.boton('Pasar esta').click(); await va(2); await toca('Beto'); await va(3); await lupe.ver('Van 2');
  await lupe.reload(); await va(3); await lupe.ver('Van 2'); await lupe.boton('Deshacer').click(); await va(2); await toca('Beto'); await va(3); await lupe.oye(); await adelantar(codigo, 53 - (await lupe.locator('.cuenta').textContent().then(t => 60 - Number(t)))); await lupe.locator('.cuenta[data-poco]').waitFor(); await ana.locator('.cuenta[data-poco]').waitFor(); await ana.foto('C3-prohibida-ultimos', 100);
  await lupe.ver('Se acabó el tiempo'); await lupe.foto('C3-prohibida-tiempo-chico', 200); const o = await lupe.oye(); assert.ok(o.includes('tic') && o.includes('vencida'), o.join()); await toca('Ana');
  for (const p of [lupe, ana, beto]) await p.ver('Adivinaron 3'); await lupe.ver('Explicaste tú.'); await ana.ver('Le atinaste tú'); await lupe.ver('+3 puntos para ti'); assert.deepEqual(await puntos(codigo), { Lupe: 3, Ana: 2, Beto: 1 }); await lupe.foto('C4-prohibida-final-chico', 1300); await ana.foto('C4-prohibida-final', 100);
  await beto.boton('Siguiente turno').click(); await ana.ver('Te toca explicar'); await enMenu(beto, 'Cambiar de juego'); await beto.boton(/^Mímica/).click(); await lupe.ver('Te toca actuar').catch(() => {}); const m = await rondaDe(codigo), actua = [lupe, ana, beto].find(p => p.quien === m.quien_nombre); await actua.foto('C5-mimica-preparar'); await actua.boton('Empezar, tienes 1 minuto').click();
  await actua.locator('.palabra-grande', { hasText: EL_MAZO.find(c => c.num === m.cartas[0]).nombre }).waitFor(); await actua.foto('C6-mimica-actua'); const mira = [lupe, ana, beto].find(p => p !== actua); await mira.ver(`${actua.quien} actúa. Digan en voz alta lo que crean que es.`);
  await adelantar(codigo, 61); await actua.ver('Se acabó el tiempo'); await actua.boton('No, nadie').click(); await mira.ver('No adivinaron ninguna'); await mira.foto('C7-mimica-final', 1300);
});

await caso('mímica en pareja: un solo botón, y al final son equipo', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Mímica', ['Lupe', 'Ana'], { modo: 'Pareja' }); await ana.ver('Le toca a Lupe'); await lupe.boton('Empezar, tienes 1 minuto').click(); await lupe.boton('¡Le atinó!').click(); await lupe.ver('Va 1'); await lupe.foto('C8-mimica-pareja'); await lupe.boton('¡Le atinó!').click(); await adelantar(codigo, 61); await lupe.boton('Sí, le atinó').click(); await ana.ver('Adivinaron 3'); assert.deepEqual(await puntos(codigo), { Lupe: 3, Ana: 3 });
  await db.sql('update public.mdu_rondas set va=de where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]); await ana.boton('Ver quién ganó').click(); await lupe.ver('¡Qué buen equipo!'); await lupe.ver('Entre los dos juntaron 6 puntos.'); await lupe.foto('C9-equipo-final', 1500);
});

await caso('la bomba: tic, tac, explota y se dice a quién', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('La bomba', ['Lupe', 'Ana', 'Beto'], { chico: 0 }); await lupe.ver('Tienes la bomba'); await ana.ver('Lupe tiene la bomba'); const tema = () => rondaDe(codigo).then(r => EL_MAZO.find(c => c.num === r.carta).nombre), t1 = await tema(); await lupe.ver(t1); assert.equal(await ana.getByText(t1).count(), 0); await lupe.foto('D1-bomba-preparar-chico'); await ana.foto('D1-bomba-esperar', 100);
  await lupe.boton('Otro tema').click(); await lupe.waitForFunction(t => !document.body.textContent.includes(t), t1); const t2 = await tema(); await lupe.ver(t2); await lupe.oye(); await lupe.boton('Prender la mecha').click(); await lupe.ver('Di algo y pasa el celular'); await ana.ver('La bomba está con Lupe'); await ana.ver(t2); await lupe.foto('D2-bomba-viva-chico'); await ana.foto('D2-bomba-otros', 100); await lupe.waitForTimeout(1200); const o = await lupe.oye(); assert.ok(o.filter(x => x === 'tic').length >= 2, o.join());
  const { dato } = await rondaDe(codigo); await adelantar(codigo, dato - 3); await lupe.ver('¿A quién le explotó?'); await lupe.foto('D3-bomba-pum-chico', 150); assert.ok((await lupe.oye()).includes('bum')); await lupe.locator('.persona:enabled', { hasText: 'Beto' }).click();
  await ana.ver('Le explotó a Beto'); await beto.ver('Te explotó a ti'); await ana.ver('+1 punto para ti'); await beto.foto('D4-bomba-final', 1300); await lupe.foto('D4-bomba-final-chico', 100); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 1, Beto: 0 }); await beto.boton('Siguiente carta').click(); await ana.ver('Tienes la bomba');
});

await caso('cada quien con lo suyo: el navegador del celular y la app solo enseñan cosas de ahí', async () => {
  const cel = await celular('Lupe', { ua: ANDROID }), app = await celular('Ana', { ua: ANDROID }), dos = [cel, app];
  const { app: { codigo: n } } = await publicada(cel);
  for (const p of dos) await p.context().addInitScript(() => { window.uso = []; navigator.vibrate = () => { window.uso.push('vibra'); return true; }; navigator.share = async () => { window.uso.push('comparte'); }; });
  const lee = async p => (await p.evaluate(() => (document.querySelector('dialog[open]') ?? document.body).innerText)).replace(/\s+/g, ' ');
  const AJENO = new Map([[cel, /computadora|\bclic\b/i], [app, /computadora|\bclic\b|navegador|instalar|APK/i]]);
  const revisa = async (p, donde) => { const t = await lee(p), m = t.match(AJENO.get(p)); assert.ok(!m, `${p.quien}, ${donde}: dice "${m?.[0]}" en "${t.slice(Math.max(0, (m?.index ?? 0) - 40), (m?.index ?? 0) + 60)}"`); return t; };
  for (const p of dos) { await p.goto(p === app ? `${DIR}?app=${n}` : DIR); await p.ver('Crear una sala'); await p.waitForTimeout(300); const t = await revisa(p, 'entrada'); assert.ok(/vibre/.test(t)); assert.equal(/Instalar en mi celular/.test(t), p === cel); }
  await app.foto('71-entrada-app');
  const codigo = await crearSala(cel, { juego: 'La bomba', modo: 'Amigos' }); await revisa(cel, 'espera');
  await app.goto(`${DIR}?app=${n}&sala=${codigo}`); await app.getByLabel('Tu nombre').fill('Ana'); await app.boton('Entrar a la sala').click(); await app.ver('Pasa el código');
  await cel.boton('Compartir enlace').click(); assert.deepEqual(await cel.evaluate(() => window.uso), ['comparte']);
  for (const p of dos) { await abrirMenu(p); const t = await revisa(p, 'menú'); assert.ok(t.includes(p === app ? 'Préndelos en los ajustes de tu celular' : 'Toca el icono junto a la dirección'), `${p.quien}: ${t}`); assert.ok(/vibre/.test(t)); if (p === app) await p.foto('74-menu-app', 500); await p.locator('dialog[open]').getByRole('button', { name: /^Cómo se juega/ }).click(); await p.ver('prende la mecha'); await revisa(p, 'reglas'); await p.boton('Cerrar').click(); }
  await cel.boton('Empezar').click(); await cel.ver('Tienes la bomba'); await app.ver('Lupe tiene la bomba'); for (const p of dos) await revisa(p, 'la bomba');
  await cel.boton('Prender la mecha').click(); await cel.ver('Di algo y pasa el celular'); await app.ver('La bomba está con Lupe'); for (const p of dos) await revisa(p, 'la bomba prendida');
});

/** El dibujo que debe tener el QR de una dirección. */
const qrDe = texto => { const q = qrcode(0, 'M'); q.addData(texto); q.make(); let d = ''; for (let y = 0; y < q.getModuleCount(); y++) for (let x = 0; x < q.getModuleCount(); x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return d; };
const abreEn = async (p, url) => { await p.locator('.compu-qr .qr').waitFor(); await p.waitForFunction(d => document.querySelector('.compu-qr .qr path')?.getAttribute('d') === d, qrDe(url), { timeout: 4000 }).catch(() => assert.fail(`el QR no lleva a ${url}`)); };

await caso('en la computadora no se juega: sale un QR que abre lo mismo en el celular', async () => {
  const pc = await celular('Compu', { tam: 'compu', ua: WINDOWS });
  for (const [va, lleva, dice] of [['', '', 'el juego se abre ahí'], ['?sala=abcde', '?sala=ABCDE', 'Te invitaron a la sala ABCDE'], ['?crear=bomba', '?crear=bomba', 'el juego se abre ahí'], ['?instalar', '?instalar=1', 'el juego se abre ahí'], ['?sala=ab', '', 'el juego se abre ahí']]) {
    await pc.goto(DIR + va); await pc.getByRole('heading', { name: 'Zafo se juega en el celular' }).waitFor(); await pc.ver(dice); await abreEn(pc, DIR + lleva);
    await pc.boton('Copiar enlace').click(); await pc.ver('Listo, enlace copiado'); assert.equal(await pc.evaluate(() => navigator.clipboard.readText()), DIR + lleva);
    assert.equal(await pc.getByText(/Crear una sala|Instalar en mi celular|Versión/).count(), 0, 'nada del juego');
  }
  assert.equal(await pc.locator('link[rel="manifest"]').count(), 0, 'el navegador no ofrece instalarlo'); assert.equal(await pc.evaluate(() => localStorage.getItem('mdu_sesion_v1')), null, 'no abre una sesión');
  assert.equal(await pc.getByRole('link', { name: 'Conocer el juego' }).getAttribute('href'), '/juegos/zafo/'); await pc.goto(`${DIR}?sala=ABCDE`); await pc.foto('70-compu');
  for (const [w, h] of [[1920, 1080], [1024, 768], [700, 900], [420, 700]]) { await pc.setViewportSize({ width: w, height: h }); await pc.foto(`70-compu-${w}`, 400); }
  await pc.goto(`${ANTES}?sala=ABCDE`); await abreEn(pc, `${DIR}?sala=ABCDE`); assert.ok(pc.url().startsWith(DIR), 'la dirección de antes lleva a la de ahora');
  await pc.goto(`${DIR}?sonidos`); await pc.boton('Volado').waitFor();
  // Un celular que pide el sitio de escritorio sigue siendo un celular.
  const cel = await celular('Lupe', { ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36' }); await cel.goto(DIR); await cel.ver('Crear una sala');
});

await caso('quien jugaba en la computadora se lleva sus salas con el QR, y ahí se apagan los avisos', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana'), codigos = [];
  for (const juego of ['La bomba', 'Clásico']) { const c = await crearSala(lupe, { juego }); codigos.push(c); await entrar(ana, c); }
  const sesion = await lupe.evaluate(() => localStorage.getItem('mdu_sesion_v1')), yo = JSON.parse(sesion).userId;
  // La computadora, tal como quedó: con la sesión de Lupe y los avisos prendidos.
  const pc = await conAvisos('Compu', { tam: 'compu', ua: WINDOWS }), { direccion: p_direccion, p256dh: p_p256dh, auth: p_auth } = pc.suscripcion, apuntada = async () => (await db.sql('select count(*)::int n from public.mdu_celulares where direccion=$1', [p_direccion]))[0].n;
  await pc.goto(`${DIR}?sonidos`); await pc.evaluate(() => navigator.serviceWorker.ready);
  assert.ok((await db.llamarComo('authenticated', yo, 'mdu_avisos_prender', { p_direccion, p_p256dh, p_auth, p_zona: null })).ok); assert.equal(await apuntada(), 1);
  await pc.evaluate(s => { localStorage.setItem('mdu_sesion_v1', s); localStorage.setItem('mdu_avisos', 'si'); localStorage.setItem('prueba_permiso', 'granted'); localStorage.setItem('prueba_llave', 'AAAA'); localStorage.setItem('vg_account_session_v2', JSON.stringify({ userId: 'otro', email: 'x@x.x', username: 'Otra', accessToken: 'a', refreshToken: 'r', expiresAt: Date.now() + 36e5 })); }, sesion); // con la cuenta de Duck Heist abierta: el QR se lleva solo las de invitado
  const elPase = async () => (await db.sql('select pase from public.mdu_pases where user_id=$1', [yo]))[0]?.pase;
  await pc.goto(DIR); await pc.ver('Las 2 salas que tienes aquí se pasan a ese celular.'); const pase = await elPase(); await abreEn(pc, `${DIR}?pase=${pase}`); await pc.foto('70-compu-salas');
  await pc.boton('Copiar enlace').click(); await pc.ver('Listo, enlace copiado'); assert.equal(await pc.evaluate(() => navigator.clipboard.readText()), DIR, 'el enlace que se comparte no lleva el pase');
  for (let i = 0; i < 40 && await apuntada(); i++) await pc.waitForTimeout(100); assert.equal(await apuntada(), 0, 'la computadora ya no recibe avisos');
  const nuevo = await celular('Lupe cel'); await nuevo.goto(`${DIR}?pase=${pase}`); await nuevo.locator('.fila-sala').nth(1).waitFor(); assert.equal(await nuevo.locator('.fila-sala').count(), 2); assert.equal(new URL(nuevo.url()).search, '', 'el pase no se queda en la dirección'); await nuevo.foto('70-cel-con-salas');
  await pc.ver('Listo, tus salas ya están en tu celular.'); assert.ok(await pc.evaluate(() => localStorage.getItem('vg_account_session_v2')), 'la cuenta de los demás juegos sigue abierta'); await abreEn(pc, DIR); await pc.foto('70-compu-listo', 300);
  const tarde = await celular('Otra'); await tarde.goto(`${DIR}?pase=${pase}`); await tarde.ver('Ese pase no sirve o ya se venció'); await tarde.ver('Crear una sala'); assert.equal(await tarde.locator('.fila-sala').count(), 0);
  // Con el enlace de una sala: el celular entra directo a esa.
  await pc.evaluate(s => localStorage.setItem('mdu_sesion_v1', s), await nuevo.evaluate(() => localStorage.getItem('mdu_sesion_v1')));
  const dos = await celular('Lupe dos'), id = await nuevo.evaluate(() => JSON.parse(localStorage.getItem('mdu_sesion_v1')).userId);
  await pc.goto(`${DIR}?sala=${codigos[0]}`); await pc.ver('Las 2 salas que tienes aquí'); const otro = (await db.sql('select pase from public.mdu_pases where user_id=$1', [id]))[0].pase; await abreEn(pc, `${DIR}?sala=${codigos[0]}&pase=${otro}`);
  await dos.goto(`${DIR}?sala=${codigos[0]}&pase=${otro}`); await dos.ver('Pasa el código'); assert.equal(new URL(dos.url()).search, `?sala=${codigos[0]}`); assert.equal((await dos.locator('.codigo-grande').textContent()).trim(), codigos[0]);
});

await caso('sintonía y puro cuento: pista, mover la marca, escoger verdad o cuento y quién cayó', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Sintonía', ['Lupe', 'Ana', 'Beto'], { chico: 0 }); await lupe.ver('Da una pista'); await ana.ver('Lupe está pensando su pista'); await db.sql('update public.mdu_rondas set dato=30 where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]); await lupe.locator('.escala-meta[style*="30%"]').waitFor(); await lupe.foto('E1-sintonia-pista-chico'); await ana.foto('E1-sintonia-esperar', 100); assert.equal(await ana.locator('.escala-meta').count(), 0);
  assert.ok(await lupe.boton('Mandar la pista').isDisabled()); await lupe.getByLabel('Tu pista').fill('Café de la oficina'); await lupe.boton('Mandar la pista').click(); await ana.ver('¿Dónde va?'); await ana.ver('“Café de la oficina”'); await lupe.ver('Están buscando tu marca'); assert.equal(await ana.locator('.escala-meta').count(), 0);
  // Se arrastra con el dedo, no solo con el teclado.
  const riel = await ana.getByRole('slider').boundingBox(); await ana.touchscreen.tap(riel.x + 22 + (riel.width - 44) * 0.33, riel.y + riel.height / 2); const puse = Number(await ana.getByRole('slider').inputValue()); assert.ok(Math.abs(puse - 33) <= 3, `quedó en ${puse}`); await ana.foto('E2-sintonia-mover'); await ana.boton('Aquí va').click(); await ana.ver('Falta Beto'); await ana.getByRole('slider').fill('31'); await ana.boton('Cambiarla').click();
  await beto.getByRole('slider').fill('77'); await beto.boton('Aquí va').click(); for (const p of [lupe, ana]) await p.ver('¡En sintonía!'); await beto.ver('En otro canal'); await ana.ver('A 1 de la marca'); await lupe.foto('E3-sintonia-final-chico', 1300); await beto.foto('E3-sintonia-final', 100); assert.deepEqual(await puntos(codigo), { Lupe: 3, Ana: 3, Beto: 0 });
  await enMenu(ana, 'Cambiar de juego'); await ana.boton(/^Puro cuento/).click(); await ana.waitForTimeout(2500); const r = await rondaDe(codigo), todos = [lupe, ana, beto], quien = todos.find(p => p.quien === r.quien_nombre), [x, y] = todos.filter(p => p !== quien);
  await quien.ver('¿Qué les vas a contar?'); await x.ver(`${quien.quien} está pensando qué contar`); await quien.foto('E4-cuento-escoger'); await quien.boton('Un cuento').click(); await quien.ver('Escogiste contar un cuento. Que te crean.'); await x.ver(`¿Le crees a ${quien.quien}?`); await quien.foto('E5-cuento-cuenta', 300); await x.foto('E5-cuento-creer', 100); assert.equal(await x.getByText(/Escogiste/).count(), 0);
  await x.boton('Le creo').click(); await y.boton('Puro cuento').click(); for (const p of todos) await p.ver('Era puro cuento'); await quien.ver('Engañaste a 1 persona.'); await y.ver('+1 punto para ti'); await x.foto('E6-cuento-final', 1300);
});

await caso('el menú no se cierra solo cuando el juego avanza mientras está abierto', async () => {
  const { gente: [lupe, ana] } = await grupo('Palabra prohibida', ['Lupe', 'Ana'], { modo: 'Pareja' }); await ana.ver('Le toca a Lupe'); await abrirMenu(ana); const menu = ana.getByRole('dialog').getByRole('button', { name: 'Cambiar de juego' }); await menu.waitFor();
  await lupe.boton('Empezar, tienes 1 minuto').click(); await lupe.locator('.palabra-grande').waitFor(); await ana.getByText('Lupe explica. Digan en voz alta lo que crean que es.').waitFor({ state: 'attached' }); await ana.waitForTimeout(400); assert.ok(await menu.isVisible());
});

await caso('los modos nuevos caben: las palabras, los temas y los extremos más largos en un celular chico', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Palabra prohibida', ['Lupe', 'Ana'], { chico: 0, modo: 'Pareja' }); await ana.ver('Le toca a Lupe'); await lupe.boton('Empezar, tienes 1 minuto').click(); await lupe.locator('.palabra-grande').waitFor();
  const de = m => EL_MAZO.filter(c => c.mazo === m);
  const malas = await lupe.evaluate(({ prohibidas, mimicas }) => {
    const n = document.querySelector('.palabra-grande'), lista = document.querySelector('.prohibidas'), arriba = document.querySelector('.tarjeta-arriba span'), abajo = document.querySelector('.mi-turno .enlace');
    n.style.overflowWrap = 'normal'; for (const li of lista.children) li.style.overflowWrap = 'normal';
    const cabe = () => [n, ...lista.children].every(e => e.scrollWidth <= e.clientWidth + 1) && document.documentElement.scrollWidth <= innerWidth && abajo.getBoundingClientRect().bottom <= innerHeight;
    const pone = c => { n.textContent = c.nombre; n.toggleAttribute('data-larga', c.nombre.length > 16); };
    const a = prohibidas.filter(c => { pone(c); [...lista.children].forEach((li, i) => { li.textContent = c.opciones[i]; }); return !cabe(); }); lista.style.display = 'none';
    return [...a, ...mimicas.filter(c => { pone(c); arriba.textContent = c.grupo; return !cabe(); })].map(c => c.nombre);
  }, { prohibidas: de('prohibida'), mimicas: de('mimica') });
  assert.deepEqual(malas, []);
  await enMenu(ana, 'Cambiar de juego'); await ana.boton(/^Sintonía/).click(); await lupe.locator('.escala-extremos, .ronda-titulo').first().waitFor(); const p = await lupe.boton('Mandar la pista').count() ? lupe : ana; await p.locator('.escala-extremos').waitFor();
  assert.deepEqual(await p.evaluate(([l, alto]) => { const [a, b] = document.querySelectorAll('.escala-extremos span'); return l.filter(c => { a.textContent = c.opciones[0]; b.textContent = c.opciones[1]; return [a, b].some(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height > alto); }).map(c => c.nombre); }, [de('sintonia'), process.env.MDU_LETRA ? 68 : 44]), []);
});

/** Las preguntas de un mazo que harían recorrer la pantalla, con cuánto se pasan. */
async function noCaben(p, mazo) {
  if (process.env.MDU_LETRA) return [];
  await p.waitForFunction(() => document.querySelectorAll('.tarjeta-texto').length === 1); await p.waitForTimeout(900);
  return p.evaluate(textos => {
    const t = document.querySelector('.tarjeta-texto'), antes = t.textContent, malas = [];
    for (const x of textos) { t.textContent = x; delete t.dataset.largo; if (x.length > 42) t.dataset.largo = x.length > 75 ? 'mas' : 'si'; const de = document.documentElement.scrollHeight - innerHeight; if (de > 1 || t.scrollWidth > t.clientWidth + 1) malas.push(`${de} ${x}`); }
    t.textContent = antes; return malas;
  }, EL_MAZO.filter(c => c.mazo === mazo).map(c => c.nombre));
}
await caso('las preguntas más largas caben sin recorrer en un celular chico: las de amigos', async () => {
  const { gente: [lupe, ana] } = await grupo('Yo nunca', ['Lupe', 'Ana', 'Beto']), malas = {}; await ana.ver('¿Tú qué dices?'); malas.nunca = await noCaben(ana, 'nunca');
  for (const [juego, mazo, espera] of [['Más probable', 'probable', '¿Quién es más probable que'], ['Piensen igual', 'piensen', 'Escribe lo que pondría la mayoría'], ['Más a fondo', 'fondo', 'Contesten todos en voz alta']]) { await enMenu(lupe, 'Cambiar de juego'); await lupe.boton(new RegExp(`^${juego}`)).click(); await ana.getByText(espera).first().waitFor(); malas[mazo] = await noCaben(ana, mazo); }
  assert.deepEqual(malas, { nunca: [], probable: [], piensen: [], fondo: [] });
});
await caso('las preguntas más largas caben sin recorrer en un celular chico: las de pareja', async () => {
  const { gente: [caro, dani] } = await grupo('Telepatía', ['Caro', 'Dani'], { modo: 'Pareja' }), malas = {}; await dani.ver('Escribe lo primero que pienses'); malas.telepatia = await noCaben(dani, 'telepatia');
  const { gente: [eva, leo] } = await grupo('Preguntas calientes', ['Eva', 'Leo'], { empezar: false }); await nivel(eva, 'Caliente'); await nivel(leo, 'Caliente'); await eva.boton('Empezar').click(); await leo.ver('Contesten los dos, sin pena'); malas.ardientes = await noCaben(leo, 'ardientes');
  await enMenu(eva, 'Cambiar de juego'); await eva.boton(/^Antojos/).click(); await leo.ver('¿Se te antoja?'); malas.antojos = await noCaben(leo, 'antojos');
  assert.deepEqual(malas, { telepatia: [], ardientes: [], antojos: [] });
});
await caso('las cartas de todos los mazos caben en un celular chico', async () => {
  const lupe = await celular('Lupe', { tam: 'chico', quieto: true }), ana = await celular('Ana', { tam: 'chico', quieto: true });
  const codigo = await crearSala(lupe, { juego: 'Pregunta o reto' }); await entrar(ana, codigo); await lupe.boton('Empezar').click();
  await lupe.ver('¡Te toca!').catch(() => {}); const p = await lupe.boton(/^Reto/).isVisible() ? lupe : ana; await p.boton(/^Reto/).click(); await p.locator('.carta-nombre').first().waitFor(); await p.waitForTimeout(600);
  const malas = await p.evaluate(({ cartas, dibujo }) => {
    const c = document.querySelector('.carta'), n = c.querySelector('.carta-nombre'), t = c.querySelector('.carta-texto'), m = c.querySelector('.carta-marco'), svg = c.querySelector('svg');
    return cartas.filter(x => {
      n.textContent = x.nombre; t.textContent = x.texto; n.classList.toggle('largo', x.largo);
      return m.scrollHeight > m.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1 || svg.getBoundingClientRect().height < c.getBoundingClientRect().height * dibujo;
    }).map(x => `${x.num} ${x.nombre}`);
    // Con la letra grande el dibujo le deja lugar al texto.
  }, { dibujo: process.env.MDU_LETRA ? 0.18 : 0.28, cartas: JSON.parse(readFileSync(join(AQUI, '../src/cartas.json'), 'utf8')).map(x => ({ ...x, largo: palabraLarga(x.nombre) })) });
  assert.deepEqual(malas, []);
});

await caso('diez personas en el marcador y nombres largos', async () => {
  const beto = await celular('Beto', { tam: 'chico', quieto: true });
  const codigo = await crearSala(beto, { modo: 'Amigos', dura: 'Un mes' });
  for (const nombre of ['Maximiliano José', 'WWWWWWWWWWWWWWWW', 'Caro', 'Dani', 'Eli', 'Fer', 'Gabo', 'Hugo', 'Ññandú 🌮']) { const p = await db.persona(); const r = await p.llamar('unirse', { p_codigo: codigo, p_nombre: nombre }); assert.ok(r.ok, `${nombre} ${r.code}`); }
  await beto.ver('Sala llena'); await beto.foto('27-diez-espera-chico'); await beto.boton('Repartir cartas').click(); await beto.ver('Mi mano');
  await mano(codigo, 'Beto', [1, 2, 3, 28, 29, 30, 55, 106, 139, 140]); await beto.waitForFunction(() => document.querySelectorAll('.abanico button').length === 10); await beto.foto('28-diez-mano-chico');
  await beto.boton('Marcador').click(); await beto.foto('29-diez-marcador-chico');
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where codigo=$1`, [codigo]); await beto.ver('Se acabó'); await beto.foto('30-diez-final-chico');
});

await caso('avisos: pregunta una vez, llega el aviso, al tocarlo abre la sala y se apagan desde el marcador', async () => {
  const lupe = await conAvisos('Lupe'), ana = await conAvisos('Ana', { tam: 'chico' });
  const codigo = await crearSala(lupe); await lupe.boton('Avísame cuando entren').waitFor(); await lupe.foto('60-avisame-entren');
  await lupe.boton('Avísame cuando entren').click(); await lupe.ver('Te avisamos cuando entren.');
  await lupe.goto('about:blank');
  await entrar(ana, codigo); await cartero();
  const [a] = await lupe.llega();
  assert.deepEqual(a, { titulo: 'Ana entró a la sala', cuerpo: 'Ya están los dos: empieza cuando quieras.', sala: codigo, marca: `${DIR}aviso-v2.png`, icono: `${DIR}icono-v3-192.png` });
  for (const u of [a.marca, a.icono]) assert.equal((await ana.request.get(u)).status(), 200, u);
  await lupe.goto(`${DIR}?sala=${codigo}`); await lupe.ver('Ya están los dos'); await lupe.waitForTimeout(300); assert.deepEqual(await lupe.enBarra(), [], 'al abrir la sala se quita su aviso');
  await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano'); await lupe.ver('Mi mano');
  await mano(codigo, 'Lupe', [1, 28, 29, 30]); await mano(codigo, 'Ana', [2, 3]); await db.sql('delete from public.mdu_avisos');
  const n = Object.fromEntries((await db.sql('select num,nombre from public.mdu_cartas')).map(c => [c.num, c.nombre]));
  await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 4); await lupe.waitForTimeout(500);
  await lanzarElegida(lupe, n[1], 'Lanzar a Ana'); await lupe.waitForTimeout(900);
  assert.equal(await lupe.getByRole('dialog', { name: '¿Te avisamos?' }).count(), 0, 'a quien ya los prendió no se le pregunta');
  await ana.ver('Lupe te lanzó una carta'); await ana.waitForTimeout(1500); await ana.boton('Va, la cumplo').click(); await ana.boton('Volver a mi mano').click();
  await ana.getByRole('dialog', { name: '¿Te avisamos?' }).waitFor(); await ana.foto('61-pregunta-chico');
  await ana.boton('Sí, avísame').click(); await ana.getByRole('dialog').waitFor({ state: 'detached' });
  assert.equal((await db.sql(`select count(*)::int n from public.mdu_celulares where direccion=$1`, [ana.suscripcion.direccion]))[0].n, 1);
  await lanzarElegida(ana, n[2], 'Lanzar a Lupe'); await ana.waitForTimeout(900); assert.equal(await ana.getByRole('dialog').count(), 0, 'solo se pregunta una vez');
  // Con la sala a la vista no sale nada en la barra; desde la entrada sí, y al tocarlo abre la sala.
  await db.sql('delete from public.mdu_avisos'); await lupe.ver('Ana te lanzó una carta'); await lupe.boton('Cerrar').click();
  await lanzarElegida(lupe, n[28], 'Lanzar a Ana'); await ana.ver('Lupe te lanzó una carta'); await cartero(); await ana.waitForTimeout(1000); assert.deepEqual(await ana.enBarra(), []);
  await ana.goto(DIR); await ana.ver('Crear una sala'); await db.sql('delete from public.mdu_avisos');
  await db.sql('delete from public.mdu_jugadas where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]);
  await lanzarElegida(lupe, n[29], 'Lanzar a Ana'); await lupe.waitForTimeout(700); await cartero();
  assert.deepEqual((await ana.llega()).map(x => x.titulo), ['Lupe te lanzó una carta']);
  await ana.tocarAviso('Lupe te lanzó una carta'); await ana.waitForURL(`${DIR}?sala=${codigo}`); await ana.ver('Lupe te lanzó una carta'); assert.deepEqual(await ana.enBarra(), []);
  await ana.reload(); await ana.ver('Lupe te lanzó una carta'); await ana.boton('Cerrar').first().click(); await abrirMenu(ana);
  const s = ana.getByRole('switch', { name: /Avisos/ }); assert.equal(await s.isChecked(), true); await s.scrollIntoViewIfNeeded(); await ana.foto('62-interruptor-chico');
  await s.click(); await ana.waitForFunction(() => !document.querySelector('.avisos-cel input').checked);
  assert.equal((await db.sql(`select count(*)::int n from public.mdu_celulares where direccion=$1`, [ana.suscripcion.direccion]))[0].n, 0);
  await s.click(); await ana.waitForFunction(() => document.querySelector('.avisos-cel input').checked);
  assert.equal((await db.sql(`select count(*)::int n from public.mdu_celulares where direccion=$1`, [ana.suscripcion.direccion]))[0].n, 1);
});

await caso('avisos: al pasar de la dirección de antes a la nueva siguen llegando, y no llegan dobles', async () => {
  const lupe = await celular('Lupe'), ana = await conAvisos('Ana', { app: true });
  const codigo = await crearSala(lupe), n = Object.fromEntries((await db.sql('select num,nombre from public.mdu_cartas')).map(c => [c.num, c.nombre]));
  const apuntadas = async () => (await db.sql('select direccion from public.mdu_celulares where direccion=any($1)', [[ana.suscripcion.direccion, ana.deAntes.direccion]])).map(x => x.direccion);
  const limpia = async () => { await db.sql('delete from public.mdu_jugadas where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]); await lupe.waitForTimeout(700); await db.sql('delete from public.mdu_avisos'); };
  // Prende los avisos con el icono de antes.
  await ana.goto(ANTES); await ana.getByLabel('Código').fill(codigo); await ana.getByLabel('Tu nombre').fill('Ana'); await ana.boton('Entrar a la sala').click(); await ana.ver('Pasa el código');
  await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await mano(codigo, 'Lupe', [1, 28, 29, 30]); await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 4);
  await abrirMenu(ana); const s = ana.getByRole('switch', { name: /Avisos/ }); if (!await s.isChecked()) await s.click(); await ana.waitForFunction(() => document.querySelector('.avisos-cel input').checked);
  assert.deepEqual(await apuntadas(), [ana.deAntes.direccion]);
  // Ya está en la dirección nueva, pero no ha abierto la sala: todavía le llegan por la de antes, y al tocar el aviso abre la sala.
  await ana.goto(DIR); await ana.ver('Tus salas'); await limpia(); await lanzarElegida(lupe, n[1], 'Lanzar a Ana'); await lupe.waitForTimeout(700); await cartero();
  assert.deepEqual((await ana.llega(ANTES)).map(x => x.titulo), ['Lupe te lanzó una carta']);
  await ana.tocarAviso('Lupe te lanzó una carta', ANTES); await ana.waitForURL(`${DIR}?sala=${codigo}`); await ana.ver('Lupe te lanzó una carta');
  // Al abrirla, los avisos se pasan a la nueva y se apagan los de la otra.
  for (let i = 0; i < 40 && (await apuntadas()).join() !== ana.suscripcion.direccion; i++) await ana.waitForTimeout(100);
  assert.deepEqual(await apuntadas(), [ana.suscripcion.direccion]); assert.deepEqual(await ana.enBarra(ANTES), [], 'lo que ya se vio se quita de la barra aunque haya llegado por la otra');
  await ana.goto(DIR); await ana.ver('Tus salas'); await limpia(); await lanzarElegida(lupe, n[28], 'Lanzar a Ana'); await lupe.waitForTimeout(700); await cartero();
  assert.equal((await ana.llega(DIR)).length, 1); assert.equal((await ana.enBarra(ANTES)).length, 0);
  // Y si vuelve a abrir el icono de antes, al revés.
  await ana.goto(`${ANTES}?sala=${codigo}`); await ana.ver('Lupe te lanzó una carta'); for (let i = 0; i < 40 && (await apuntadas()).join() !== ana.deAntes.direccion; i++) await ana.waitForTimeout(100);
  assert.deepEqual(await apuntadas(), [ana.deAntes.direccion]);
  await ana.boton('Cerrar').first().click(); await abrirMenu(ana); await s.click(); await ana.waitForFunction(() => !document.querySelector('.avisos-cel input').checked); assert.deepEqual(await apuntadas(), []);
});

await caso('avisos: quien dice "Ahora no" o los bloquea no se vuelve a topar con la pregunta', async () => {
  const lupe = await conAvisos('Lupe'), ana = await conAvisos('Ana', { contesta: 'denied' });
  const codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano'); await lupe.ver('Mi mano');
  await mano(codigo, 'Lupe', [1, 28]); await mano(codigo, 'Ana', [2, 3]);
  const n = Object.fromEntries((await db.sql('select num,nombre from public.mdu_cartas')).map(c => [c.num, c.nombre]));
  for (const p of [lupe, ana]) await p.waitForFunction(() => document.querySelectorAll('.abanico button').length === 2);
  await lupe.waitForTimeout(500); await lanzarElegida(lupe, n[1], 'Lanzar a Ana'); await lupe.boton('Ahora no').click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' });
  await lupe.waitForTimeout(600); await lanzarElegida(lupe, n[28], 'Lanzar a Ana'); await lupe.waitForTimeout(900); assert.equal(await lupe.getByRole('dialog').count(), 0);
  await ana.ver('Lupe te lanzó una carta'); await ana.waitForTimeout(1200); await ana.boton('Cerrar').click(); await ana.boton('Sí, avísame').click();
  await ana.getByRole('dialog', { name: '¿Te avisamos?' }).waitFor({ state: 'detached' });
  await ana.waitForTimeout(600); if (await ana.getByRole('dialog').count()) await ana.boton('Cerrar').click();
  await abrirMenu(ana); await ana.ver('Los bloqueaste.'); await ana.getByText('Los bloqueaste.').scrollIntoViewIfNeeded(); await ana.foto('63-bloqueados');
  assert.equal((await db.sql(`select count(*)::int n from public.mdu_celulares where direccion=any($1)`, [[ana, lupe].map(p => p.suscripcion.direccion)]))[0].n, 0);
});

await caso('avisos en iPhone: en Safari enseña los pasos y el pase, y en la app se siguen las partidas', async () => {
  const lupe = await celular('Lupe'), ana = await celular('Ana', { ua: IPHONE }), app = await conAvisos('Ana', { ua: IPHONE, app: true });
  const codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await abrirMenu(ana); await ana.boton('Recibir avisos').click(); await ana.getByRole('group', { name: 'Tu pase' }).getByText(/^[A-Z0-9]{4} [A-Z0-9]{4}$/).waitFor(); await ana.foto('64-iphone-pase');
  await ana.boton('Copiar el pase').click(); await ana.ver('Listo, pase copiado'); const pase = await ana.evaluate(() => navigator.clipboard.readText());
  await app.goto(DIR); await app.ver('Crear una sala'); assert.equal(await app.boton('Instalar en mi celular').count(), 0); await app.boton('Tengo un pase').click();
  await app.getByRole('textbox', { name: 'Tu pase' }).fill('abcd'); await app.boton('Traer mis partidas').click(); await app.ver('El pase tiene 8 letras o números.');
  await app.getByRole('textbox', { name: 'Tu pase' }).fill('AAAA AAAA'); await app.boton('Traer mis partidas').click(); await app.ver('Ese pase no sirve o ya se venció.'); await app.foto('65-iphone-escribir-pase', 400);
  await app.getByRole('textbox', { name: 'Tu pase' }).fill(` ${pase.toLowerCase()} `); await app.boton('Traer mis partidas').click(); await app.getByRole('dialog').waitFor({ state: 'detached' });
  await app.ver('Tus salas'); await app.foto('66-iphone-app-salas'); await app.locator('.fila-sala').first().click(); await app.ver('Mi mano');
  await abrirMenu(app); await app.getByRole('switch', { name: /Avisos/ }).click(); await app.waitForFunction(() => document.querySelector('.avisos-cel input').checked); await app.boton('Cerrar').click();
  await mano(codigo, 'Lupe', [1, 28]); await lupe.waitForFunction(() => document.querySelectorAll('.abanico button').length === 2); await lupe.waitForTimeout(500); await db.sql('delete from public.mdu_avisos');
  await lanzarElegida(lupe, (await db.sql('select nombre from public.mdu_cartas where num=1'))[0].nombre, 'Lanzar a Ana'); await app.ver('Lupe te lanzó una carta'); await cartero();
  assert.equal((await app.llega()).length, 1, 'en iPhone siempre se enseña: si no, el sistema apaga los avisos');
  await ana.ver('Crear una sala');
});

// La oferta al abrir tapa el botón de la entrada.
const GOOGLE = p => p.locator('dialog[open] .google, body:not(:has(dialog[open])) .google').first();
const conGoogle = async (p, cuenta) => { await p.locator('.google').first().waitFor(); await p.waitForTimeout(600); await GOOGLE(p).click(); await p.getByRole('link', { name: cuenta }).click(); };
const mesas = async correo => (await db.sql('select s.codigo from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id join auth.users u on u.id=j.user_id where u.email=$1 and j.salio_en is null order by 1', [correo])).map(x => x.codigo);

await caso('google: el botón sale cuando está prendido, el invitado se lleva sus salas y sus avisos, y las ve en otro celular', async () => {
  const lupe = await celular('Lupe'), ana = await conAvisos('Ana'), otro = await celular('Ana', { tam: 'chico' });
  const codigo = await crearSala(lupe); await entrar(ana, codigo); await lupe.ver('Ya están los dos'); await lupe.boton('Repartir cartas').click(); await ana.ver('Mi mano');
  await abrirMenu(ana); await ana.getByRole('switch', { name: /Avisos/ }).click(); await ana.waitForFunction(() => document.querySelector('.avisos-cel input').checked);
  await ana.goto(DIR); await ana.getByRole('heading', { name: 'Tus salas' }).waitFor(); await ana.waitForTimeout(500); assert.equal(await ana.boton('Entrar con Google').count(), 0, 'apagado en Supabase: no sale');
  web.ajustes.google = true;
  await ana.reload(); await ana.ver('Guarda tus salas'); assert.ok(await ana.locator('dialog[open] p').evaluate(e => parseFloat(getComputedStyle(e).fontSize)) < 24, 'la oferta con letra de texto, no de reloj'); assert.equal(await ana.evaluate(() => document.activeElement.tagName), 'DIALOG', 'sale sola: no empieza con la X marcada'); await ana.foto('69-google-oferta'); await ana.boton('Ahora no').click(); await ana.boton('Entrar con Google').waitFor(); await ana.foto('70-google-entrada'); await ana.reload(); await ana.boton('Entrar con Google').waitFor(); await ana.waitForTimeout(500); assert.equal(await ana.locator('dialog[open]').count(), 0, 'Ahora no se respeta'); await otro.goto(DIR); await otro.boton('Ahora no').click(); await otro.boton('Entrar con Google').scrollIntoViewIfNeeded(); await otro.foto('70-google-chico');
  await conGoogle(ana, 'ana@ejemplo.com'); await ana.ver('Entraste como ana@ejemplo.com'); await ana.getByRole('heading', { name: 'Tus salas' }).waitFor(); assert.equal(ana.url(), DIR, 'la dirección queda limpia');
  // La ficha de arriba dice que hay sesión y abre el perfil.
  assert.match(await ana.locator('.ficha-cuenta').innerText(), /ana\s*Sesión iniciada/); await ana.locator('.ficha-cuenta').click(); await ana.getByRole('heading', { name: 'Tu perfil' }).waitFor(); await ana.waitForTimeout(400); await ana.foto('71-perfil'); await ana.boton('Listo').click(); await ana.getByRole('heading', { name: 'Tu perfil' }).waitFor({ state: 'detached' });
  await ana.getByText('Entraste como').scrollIntoViewIfNeeded(); await ana.foto('71-google-cuenta');
  assert.deepEqual(await mesas('ana@ejemplo.com'), [codigo]);
  assert.equal((await db.sql('select u.email from public.mdu_celulares c join auth.users u on u.id=c.user_id where c.direccion=$1', [ana.suscripcion.direccion]))[0]?.email, 'ana@ejemplo.com', 'los avisos siguen a la cuenta');
  assert.equal(await ana.evaluate(() => localStorage.getItem('mdu_sesion_v1') ?? localStorage.getItem('vg_google_ida')), null); assert.equal(await ana.evaluate(() => JSON.parse(localStorage.getItem('vg_account_session_v2')).username), 'Ana_MX', 'es la misma cuenta de los demás juegos');
  await conGoogle(otro, 'ana@ejemplo.com'); await otro.locator('.fila-sala').first().click(); await otro.ver('Mi mano'); assert.equal(await otro.locator('.abanico button').count(), 6);
  await ana.locator('.fila-sala').first().click(); await ana.ver('Mi mano');
  // La cuenta sigue ahí cuando la sesión se renueva.
  web.vencerSesiones(); await otro.goto(DIR); await otro.getByRole('heading', { name: 'Tus salas' }).waitFor(); await otro.ver('Entraste como ana@ejemplo.com');
  // Salir: las salas y los avisos dejan de estar en este celular, y al volver a entrar regresan.
  await ana.goto(DIR); await ana.boton('Salir de la cuenta').click(); await ana.foto('72-google-salir', 500); await ana.boton('Me quedo').click(); await ana.ver('Entraste como'); await ana.boton('Salir de la cuenta').click(); await ana.boton('Sí, salir').click();
  await ana.boton('Entrar con Google').waitFor(); assert.equal(await ana.getByRole('heading', { name: 'Tus salas' }).count(), 0, 'ya no se ven sus salas'); assert.equal(web.ajustes.salidas, 1); await ana.waitForTimeout(400); assert.equal(await ana.boton('Entrar con Google').isEnabled(), true); assert.equal(await ana.locator('dialog[open]').count(), 0, 'al salir no se le ofrece en seguida');
  assert.equal((await db.sql('select count(*)::int n from public.mdu_celulares where direccion=$1', [ana.suscripcion.direccion]))[0].n, 0, 'ya no le llegan sus avisos');
  const otra = await crearSala(ana); assert.deepEqual(await mesas('ana@ejemplo.com'), [codigo]);
  await ana.goto(DIR); await conGoogle(ana, 'ana@ejemplo.com'); await ana.ver('Entraste como'); await ana.waitForFunction(() => document.querySelectorAll('.fila-sala').length === 2);
  assert.deepEqual(await mesas('ana@ejemplo.com'), [codigo, otra].sort());
  web.ajustes.google = false;
});

await caso('google: cancelar no cambia nada, la invitación se conserva y si fallan las salas se pasan después', async () => {
  web.ajustes.google = true;
  const lupe = await celular('Lupe'), ana = await celular('Ana');
  const codigo = await crearSala(lupe), suya = await crearSala(ana);
  await ana.goto(DIR); await conGoogle(ana, 'Cancelar'); await ana.ver('No entraste con Google. Todo sigue como estaba.'); await ana.boton('Ahora no').click(); await ana.waitForURL(DIR); await ana.getByRole('heading', { name: 'Tus salas' }).waitFor(); await ana.boton('Entrar con Google').waitFor(); await ana.foto('73-google-cancelado');
  // Un código que nadie pidió desde este celular se ignora.
  await ana.goto(`${DIR}?code=de-otra-persona`); await ana.getByRole('heading', { name: 'Tus salas' }).waitFor(); await ana.boton('Entrar con Google').waitFor();
  // Con el enlace de una invitación, al volver sigue ahí. Y las salas de invitado no se pierden aunque falle el momento de pasarlas.
  await ana.route('**/rpc/mdu_pase_usar', r => r.abort()); await ana.goto(`${DIR}?sala=${codigo}`); await conGoogle(ana, 'lupe@ejemplo.com');
  await ana.ver('Ya entraste, pero faltan las salas'); assert.equal(ana.url(), `${DIR}?sala=${codigo}`); assert.deepEqual(await mesas('lupe@ejemplo.com'), []);
  await ana.unroute('**/rpc/mdu_pase_usar'); await ana.getByLabel('Tu nombre').fill('Ana'); await ana.boton('Entrar a la sala').click(); await ana.ver('Pasa el código');
  await ana.goto(DIR); await ana.waitForFunction(() => !localStorage.getItem('mdu_sesion_v1')); await ana.reload(); await ana.waitForFunction(() => document.querySelectorAll('.fila-sala').length === 2);
  assert.deepEqual(await mesas('lupe@ejemplo.com'), [codigo, suya].sort());
  web.ajustes.google = false;
});

await caso('google: desde www las salas también se pasan, y dentro de Facebook se explica dónde abrirlo', async () => {
  web.ajustes.google = true;
  const ana = await celular('Ana'), www = DIR.replace('localhost', 'www.localhost'), antes = await mesas('ana@ejemplo.com');
  const codigo = await crearSala(ana); await ana.evaluate(() => localStorage.clear()); // esa sala era de otra visita
  await ana.goto(www); await sinOferta(ana); await ana.boton('Crear una sala').click(); await ana.boton(/^Turbo/).click(); await ana.boton(/^Pareja/).click(); await ana.getByLabel('¿Cómo te dicen?').fill('Ana'); await ana.boton('Crear sala').click(); await ana.ver('Pasa el código');
  const suya = (await ana.locator('.codigo-grande').textContent()).trim(); assert.notEqual(suya, codigo);
  await ana.goto(www); await conGoogle(ana, 'ana@ejemplo.com'); await ana.ver('Entraste como ana@ejemplo.com'); assert.equal(ana.url(), DIR);
  assert.deepEqual(await mesas('ana@ejemplo.com'), [...antes, suya].sort());
  const cara = await celular('Beto', { ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0]' });
  await cara.goto(DIR); await cara.ver('Para entrar con Google, abre esta página en Chrome o Safari.'); assert.equal(await cara.boton('Entrar con Google').count(), 0);
  web.ajustes.google = false;
});

// ---------------------------------------------------------------- los juegos de la 1.7

const INGLESAS = t => t.split(' ').map(x => 's h c d'.split(' ').indexOf(x.at(-1)) * 13 + ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(x.slice(0, -1).toUpperCase()));
const ESPANOLAS = t => t.split(' ').map(x => 'oceb'.indexOf(x.at(-1)) * 10 + (n => (n < 8 ? n - 1 : n - 3))(Number(x.slice(0, -1))));
const quienEs = async (codigo, id) => (await db.sql('select nombre from public.mdu_jugadores where id=$1', [id]))[0].nombre;
const idDe = async (codigo, nombre) => (await db.sql('select j.id from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id where s.codigo=$1 and j.nombre=$2', [codigo, nombre]))[0].id;
/** Le toca escoger a alguien en la ronda de ahora: su celular y los de los demás. */
const deQuien = async (codigo, gente) => { const n = (await rondaDe(codigo)).quien_nombre; return [gente.find(p => p.quien === n), gente.filter(p => p.quien !== n)]; };
const persona = (p, n) => p.locator('.persona', { hasText: n });
const escribe = async (p, t, boton = 'Listo') => { await p.locator('form .campo').first().fill(t); await p.boton(boton, { exact: true }).click(); };

await caso('basta: escribir, gritar, tachar y contar', async () => {
  const { gente, codigo } = await grupo('¡Basta!', ['Lupe', 'Ana', 'Beto']); const [lupe, ana, beto] = gente; await lupe.ver('Llena los cinco y grita');
  const L = (await rondaDe(codigo)).dato.letra ?? await lupe.locator('.tarjeta-letra').textContent(), campo = (p, i) => p.locator('.basta .campo').nth(i); await lupe.foto('N1-basta', 1200); await ana.foto('N1-basta-chico', 100); await cabe(ana, 'basta');
  assert.ok(await ana.boton('Te faltan 5').isDisabled()); await campo(ana, 0).fill(L === 'Z' ? 'Agua' : 'Zapato'); await ana.ver(`No va con ${L}`); await ana.foto('N2-basta-no-va-chico', 200);
  for (let i = 0; i < 5; i++) await campo(ana, i).fill(`${L}${['ana', 'erro', 'olor', 'iudad', 'osa'][i]}`); await campo(lupe, 0).fill(`${L}ANÁ`); await campo(lupe, 1).fill(`${L}ato`); await lupe.waitForTimeout(200); await ana.boton('¡Basta!', { exact: true }).click();
  for (const p of gente) await p.ver('Revisen las hojas'); await lupe.foto('N3-basta-revisa', 500); await ana.foto('N3-basta-revisa-chico', 100);
  // La primera la pusieron las dos: vale 5. A la segunda de Ana la tachan las otras dos personas.
  assert.equal(await lupe.locator('.revisa section').first().locator('small', { hasText: '5' }).count(), 2);
  for (const p of [lupe, beto]) await p.locator('.revisa section').nth(1).locator('button', { hasText: `${L}erro` }).click(); await ana.locator('.revisa section').nth(1).getByText('2 la tacharon').waitFor();
  for (const p of gente) await p.boton('Ya revisé').click(); await lupe.ver('La mejor hoja fue la de Ana'); await ana.ver('Tu hoja fue la mejor'); await lupe.foto('N4-basta-final', 1300); await ana.foto('N4-basta-final-chico', 100); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 3, Beto: 0 });
});

await caso('paranoia: la pregunta es secreta hasta que la moneda diga', async () => {
  const { gente, codigo } = await grupo('Paranoia', ['Lupe', 'Ana', 'Beto', 'Caro']); await gente[0].getByText(/leyendo su pregunta|en voz alta/).first().waitFor(); const [lee, otros] = await deQuien(codigo, gente), [b, c] = otros; await lee.ver('Di un nombre en voz alta');
  const texto = await lee.locator('.tarjeta-texto').textContent(); await b.ver(`${lee.quien} está leyendo su pregunta`); assert.equal(await b.getByText(texto).count(), 0); await lee.foto('N5-paranoia-lee'); await b.foto('N5-paranoia-otros', 100);
  await persona(lee, b.quien).click(); await b.ver(`${lee.quien} dijo tu nombre`); await c.ver(`${lee.quien} dijo: ${b.quien}`); await b.foto('N6-paranoia-moneda', 600); assert.equal(await b.getByText(texto).count(), 0); await b.boton('Águila').click();
  await c.getByText(/Se supo la pregunta|Se queda en secreto/).first().waitFor(); const salio = (await rondaDe(codigo)).dato.salio ?? await c.getByText('Se supo la pregunta').count() > 0; assert.equal(await c.getByText(texto).count() > 0, !!salio); await c.foto('N7-paranoia-final', 1600); await gente[1].foto('N7-paranoia-final-chico', 100);
  assert.equal((await puntos(codigo))[salio ? b.quien : lee.quien], 1);
});

await caso('en pareja: telepatía, más a fondo y que no quepa nadie más', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Telepatía', ['Lupe', 'Ana'], { modo: 'Pareja' }); await ana.ver('Escribe lo primero que pienses'); await ana.foto('N8-telepatia-chico'); await cabe(ana, 'telepatía');
  await escribe(lupe, 'Refri'); await lupe.ver('Pusiste: Refri'); await lupe.ver('Falta Ana'); /* La carta misma puede decir refri. */ assert.equal(await ana.getByText('Refri').count(), await ana.locator('.tarjeta-texto', { hasText: 'refri' }).count()); await lupe.boton('Cambiarla').click(); await escribe(lupe, 'refrí'); await escribe(ana, 'Refrigerador');
  await lupe.ver('¿Alguna es la misma?'); await lupe.foto('N9-telepatia-iguales'); await lupe.locator('.respuesta').nth(0).click(); await lupe.ver(/¿Con cuál va/); await lupe.locator('.respuesta').nth(1).click();
  await ana.ver('¡Pensaron lo mismo!'); await ana.foto('N9-telepatia-final-chico', 1300); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 1 });
  await enMenu(lupe, 'Cambiar de juego'); assert.ok(await lupe.boton(/^El lobo/).isDisabled()); assert.ok(await lupe.boton(/^Antojos/).isDisabled()); await lupe.boton(/^Más a fondo/).click(); await ana.ver('Contesten los dos en voz alta'); await ana.ver('Para romper el hielo'); await ana.foto('O1-fondo-chico', 1300); await lupe.foto('O1-fondo', 100); await cabe(ana, 'más a fondo');
  const antes = await ana.locator('.tarjeta-texto').textContent(); await ana.boton('Mejor otra pregunta').click(); await ana.waitForFunction(t => document.querySelector('.tarjeta-texto')?.textContent !== t, antes); await ana.boton('Ya contesté').click(); await lupe.boton('Paso esta').click(); await lupe.ver('Pregunta 2 de 12'); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 2 });
  // En los de platicar nadie le gana a nadie.
  await enMenu(lupe, 'Terminar la partida'); await lupe.boton('Sí, terminar').click(); await ana.ver('Ahora se conocen más'); await ana.ver('Si algo se quedó a medias, sigan platicando.'); assert.equal(await ana.locator('.podio').count(), 0); await ana.foto('O2-fondo-final-chico', 1200); await cabe(ana, 'el final de más a fondo');
});

await caso('preguntas calientes y antojos: mayores de edad, manda el nivel más bajo y solo se ve lo que quieren los dos', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Preguntas calientes', ['Lupe', 'Ana'], { empezar: false }); assert.ok(await lupe.boton('Falta que los dos escojan').isDisabled()); await ana.boton('Escoger mi nivel').click(); await ana.boton('No', { exact: true }).click(); assert.equal(await ana.getByRole('dialog').count(), 0);
  await nivel(lupe, 'Sin censura'); await lupe.ver('Tú: Sin censura. Falta que Ana escoja.'); await ana.ver('Lupe ya escogió.'); assert.equal(await ana.getByText('Sin censura').count(), 0, 'no se dice qué escogió la otra persona'); await ana.foto('O3-calientes-espera-chico'); assert.ok(await lupe.boton('Falta que los dos escojan').isDisabled());
  await nivel(ana, 'Caliente'); await lupe.boton('Empezar').click(); await ana.ver('Contesten los dos, sin pena'); const [s] = await db.sql('select picantes,nivel,tragos from public.mdu_salas where codigo=$1', [codigo]); assert.deepEqual(s, { picantes: true, nivel: 2, tragos: false }); await cabe(ana, 'preguntas calientes');
  await ana.boton('Paso esta').click(); await lupe.boton('Ya contesté').click(); await lupe.ver('Pregunta 2 de 12'); await enMenu(lupe, 'Cambiar de juego'); await lupe.boton(/^Antojos/).click(); await ana.ver('¿Se te antoja?'); await cabe(ana, 'antojos');
  await lupe.boton('Sí', { exact: true }).click(); await ana.boton('No', { exact: true }).click(); for (const p of [lupe, ana]) { await p.ver('Idea 2 de 15'); assert.equal(await p.getByText(/no quiso|dijo que/).count(), 0, 'no se dice que alguien no quiso'); }
  await lupe.boton('Sí', { exact: true }).click(); await ana.boton('Tal vez', { exact: true }).click(); await ana.ver('¡Los dos quieren!'); await ana.ver('Pero alguien puso "tal vez". Platíquenlo antes.'); await lupe.boton('Siguiente idea').click(); await lupe.boton('Ver su lista: va 1').click(); await lupe.ver('Hay un tal vez'); await lupe.boton('Cerrar').click();
  // Bajarle vale luego luego, y sin nivel ya no se puede seguir en este juego.
  await abrirMenu(ana); assert.equal(await ana.boton(/^Modo tragos/).count(), 0, 'con las calientes no se toma'); await ana.boton(/^Cartas calientes/).click(); await ana.boton(/^Coqueto/).click(); await lupe.waitForTimeout(500); assert.equal((await db.sql('select nivel from public.mdu_salas where codigo=$1', [codigo]))[0].nivel, 1);
  await enMenu(ana, /^Cartas calientes/); await ana.boton(/^No, gracias/).click(); await ana.ver(/cambien de juego|Cambien de juego/); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 0 });
});

await caso('piensen igual y di 3: la mayoría, quien piensa raro y los cinco segundos', async () => {
  const { gente, codigo } = await grupo('Piensen igual', ['Lupe', 'Ana', 'Beto', 'Caro']), [lupe, ana, beto, caro] = gente; await ana.ver('Escribe lo que pondría la mayoría'); await ana.foto('O4-piensen-chico'); await db.sql(`update public.mdu_jugadores set puntos=1 where nombre='Beto' and sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]); for (const [p, t] of [[lupe, 'Taco'], [ana, 'tacos'], [beto, 'Pizza'], [caro, 'Taquitos']]) await escribe(p, t);
  await ana.ver('¿Alguna es la misma?'); await ana.foto('O5-piensen-juntar-chico'); const r = t => ana.locator('.respuesta', { hasText: t }); await r('Taquitos').click(); await r(/^[Tt]acos?/).first().click(); await ana.waitForFunction(() => document.querySelectorAll('.respuesta').length === 2); await ana.boton('Así están bien').click(); await beto.ver('Pensaste distinto a todos: −1 punto'); await beto.foto('O5-piensen-final', 1300); assert.deepEqual(await puntos(codigo), { Lupe: 1, Ana: 1, Beto: 0, Caro: 1 });
  await enMenu(lupe, 'Cambiar de juego'); await lupe.boton(/^Di 3 en 5/).click(); const [dice, otros] = await (async () => { await lupe.getByText(/tres cosas/).first().waitFor(); return deQuien(codigo, gente); })(); await dice.ver('Vas a decir tres cosas'); await dice.foto('O6-di3-antes'); await dice.boton('Empezar').click(); await otros[0].locator('.cuenta').waitFor(); await dice.foto('O7-di3-corre', 500); await otros[0].foto('O7-di3-otros', 50);
  await dice.ver('A ver si las cuentan…'); await otros[0].ver(`¿${dice.quien} alcanzó a decir tres?`); await otros[0].foto('O8-di3-votan'); for (const p of otros) await p.boton('Sí, las tres').click(); await dice.ver('¡Lo lograste!'); await dice.foto('O8-di3-final', 1300);
});

await caso('teléfono dibujado: escribir, dibujar, describir y ver los cuadernos', async () => {
  const { gente, codigo } = await grupo('Teléfono dibujado', ['Lupe', 'Ana', 'Beto']), [lupe, ana, beto] = gente; for (const p of gente) await p.ver('Escribe algo para dibujar'); await ana.foto('P1-dibujado-escribe-chico'); await cabe(ana, 'escribir para dibujar'); await ana.boton(/^Usar esta idea/).click(); await ana.boton('Listo', { exact: true }).click(); await escribe(lupe, 'Un pez en bicicleta'); await escribe(beto, 'Mi suegra bailando');
  for (const p of gente) await p.locator('.se-dibuja').waitFor();
  const dibuja = async (p, trazos) => { const c = await p.locator('.se-dibuja').boundingBox(); for (const t of trazos) { await p.mouse.move(c.x + c.width * t[0][0], c.y + c.height * t[0][1]); await p.mouse.down(); for (const [x, y] of t.slice(1)) await p.mouse.move(c.x + c.width * x, c.y + c.height * y, { steps: 6 }); await p.mouse.up(); } };
  const CARA = [Array.from({ length: 25 }, (_, i) => [0.5 + 0.3 * Math.cos(i / 24 * 6.3), 0.5 + 0.3 * Math.sin(i / 24 * 6.3)]), [[0.4, 0.42], [0.41, 0.46]], [[0.6, 0.42], [0.61, 0.46]], [[0.38, 0.6], [0.5, 0.68], [0.62, 0.6]]];
  await ana.foto('P2-dibujado-hoja-chico', 300); await cabe(ana, 'dibujar'); for (const p of gente) await dibuja(p, CARA); assert.equal(await ana.locator('.se-dibuja path').count(), 4); await ana.boton('Deshacer').click(); assert.equal(await ana.locator('.se-dibuja path').count(), 3); await ana.foto('P3-dibujado-va-chico', 200); await lupe.foto('P3-dibujado-va', 100);
  // Lo que se lleva dibujado sigue ahí aunque se recargue la página.
  await ana.reload(); await ana.waitForFunction(() => document.querySelectorAll('.se-dibuja path').length === 3); for (const p of gente) await p.boton('Ya quedó').click(); await lupe.ver('¿Qué dibujaron?'); await lupe.foto('P4-dibujado-describe'); await ana.foto('P4-dibujado-describe-chico', 100); for (const p of gente) await escribe(p, `Una cara de ${p.quien}`);
  await lupe.ver('Cuaderno 1 de 3'); await lupe.foto('P5-dibujado-cuaderno', 2200); await ana.foto('P5-dibujado-cuaderno-chico', 100); for (let i = 0; i < 3; i++) { await lupe.ver(`Cuaderno ${i + 1} de 3`); await lupe.locator('.estrella:is(button)').first().click(); await lupe.boton(i < 2 ? 'Siguiente cuaderno' : 'Contar las estrellas').click(); }
  await lupe.getByText(/estrellas?$/).first().waitFor(); await lupe.foto('P6-dibujado-final', 1300); assert.equal(Object.values(await puntos(codigo)).reduce((x, y) => x + y, 0), 3);
});

await caso('el lobo: papeles secretos, una noche, la bruja, votar y acabar', async () => {
  const { gente, codigo } = await grupo('El lobo', ['Lupe', 'Ana', 'Beto', 'Caro', 'Dany', 'Eli'], { empezar: false }); await gente[0].ver('Eli'); await gente[0].boton('Empezar').click(); for (const p of gente) await p.ver(/para ver quién eres/); await gente[1].foto('P7-lobo-papel-chico'); await cabe(gente[1], 'ver mi papel');
  const de = {}; for (const p of gente) { assert.ok(await p.boton('Ya sé quién soy').isDisabled()); await p.locator('.secreta').click(); const t = await p.locator('.secreta .tarjeta-texto').textContent(); (de[t.replace(/^Eres (del )?/, '')] ??= []).push(p); }
  assert.deepEqual(Object.fromEntries(Object.entries(de).map(([k, v]) => [k, v.length])), { lobo: 1, vidente: 1, bruja: 1, pueblo: 3 }); const [lobo] = de.lobo, [vidente] = de.vidente, [bruja] = de.bruja, [p1, p2] = de.pueblo; await lobo.foto('P8-lobo-soy'); await vidente.foto('P8-lobo-vidente', 100); await bruja.foto('P8-lobo-bruja', 100); await p1.foto('P8-lobo-pueblo', 100);
  for (const p of gente) await p.boton('Ya sé quién soy').click(); await lobo.ver('¿A quién atacan?'); await vidente.ver('¿A quién quieres ver?'); await p1.ver('¿De quién sospechas?'); await lobo.foto('P9-lobo-noche'); await gente[1].foto('P9-lobo-noche-chico', 100);
  await persona(vidente, lobo.quien).click(); await vidente.ver('Es lobo'); await vidente.foto('P9-lobo-vio'); await persona(lobo, p1.quien).click(); for (const p of [...de.pueblo, bruja]) await persona(p, lobo.quien).click();
  await bruja.ver(`Esta noche atacaron a ${p1.quien}.`); await p1.ver('La bruja está pensando'); await bruja.foto('Q1-lobo-bruja'); await bruja.boton('No usar nada').click(); await p1.ver('Te sacaron esta noche'); await p1.ver('Ya saliste. Mira sin decir nada.'); await p2.ver(`Esta noche sacaron a ${p1.quien}`); await p2.foto('Q2-lobo-dia', 1300); await p1.foto('Q2-lobo-fuera', 100);
  assert.equal(await p1.locator('.persona').count(), 0); for (const p of [lobo, vidente, bruja, ...de.pueblo.slice(1)]) await (p === lobo ? persona(p, p2.quien) : persona(p, lobo.quien)).click(); await p2.ver('Ganó el pueblo'); await lobo.ver('Ganó el pueblo'); await p2.foto('Q3-lobo-final', 1300); await gente[1].foto('Q3-lobo-final-chico', 100); const t = await puntos(codigo); assert.equal(t[lobo.quien], 0); assert.equal(t[p1.quien], 3, 'quien salió también gana con su equipo');
});

await caso('la pirámide: aprenderse las cartas, dar, creer, dudar y enseñar', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('La pirámide', ['Lupe', 'Ana', 'Beto']); await ana.ver('Apréndete tus cartas');
  await ponerMesa(codigo, { mesa: INGLESAS('5s 6s 7s 8s 9s 10s js qs ks as 2h 3h 4h 5h 6h'), asientos: { Lupe: { cartas: INGLESAS('5d 2d 3d 4d') }, Ana: { cartas: INGLESAS('9d 2c 3c 4c') } } }); await ana.foto('Q4-piramide-aprende-chico', 1300); await lupe.foto('Q4-piramide-aprende', 100); await cabe(ana, 'pirámide');
  for (const p of [lupe, ana, beto]) await p.boton('Ya me las aprendí').click(); await lupe.boton('Voltear la primera').click(); await ana.ver('¿Tienes un cinco?'); await ana.foto('Q5-piramide-salio-chico', 900); await persona(lupe, 'Ana').click(); await ana.ver('Lupe te da 1 castigo'); await ana.foto('Q5-piramide-me-dan-chico', 600); await cabe(ana, 'me dan un castigo'); await ana.boton('Le creo').click();
  await persona(ana, 'Beto').click(); await beto.ver('Ana te da 1 castigo'); await beto.boton('Lo dudo').click(); await ana.ver('¡Dudan de ti!'); await ana.foto('Q6-piramide-dudan-chico', 600); await ana.boton('Tu carta 1, tapada').click({ force: true }); await beto.ver('Era mentira: Ana se lleva 2 castigos.'); await beto.foto('Q6-piramide-mentira', 1200);
  await ponerMesa(codigo, { dato: { va: 15, tiros: [] } }); await atrasarMesa(codigo, 9); await lupe.boton('Cerrar la mano').click(); await beto.ver(/^Empate: (tú y Lupe|Lupe y tú)$/); await ana.ver(/^Empate: (Beto y Lupe|Lupe y Beto)$/); await beto.foto('Q7-piramide-final', 1300); await ana.foto('Q7-piramide-final-chico', 100); assert.equal((await puntos(codigo)).Beto, 3);
});

await caso('el autobús: cuatro preguntas, quién se sube y bajarse', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('El autobús', ['Lupe', 'Ana', 'Beto']); await ana.ver('¿Roja o negra?'); await ponerMesa(codigo, { monton: INGLESAS('2h 3s 4s 5h 9s 9h 4h 5s kh 2d 2c 3c') }); await ana.foto('Q8-autobus-color-chico'); await cabe(ana, 'autobús');
  const todos = async (...v) => { for (const [i, p] of [lupe, ana, beto].entries()) await p.boton(v[i], { exact: true }).click(); }; await lupe.boton('Roja').click(); await lupe.ver('Dijiste: roja. Puedes cambiarla mientras falta alguien.'); await ana.boton('Roja').click(); await beto.boton('Roja').click();
  await lupe.ver('¿Mayor o menor que la tuya?'); await lupe.ver('Le atinaste'); await ana.ver('Fallaste: 1 castigo'); await lupe.foto('R4-autobus-mayor', 1200); await todos('Mayor', 'Mayor', 'Menor').catch(async () => { for (const [i, p] of [lupe, ana, beto].entries()) await p.locator('.boton.flecha', { hasText: ['Mayor', 'Mayor', 'Menor'][i] }).click(); });
  await lupe.ver('¿Dentro o fuera de las dos?'); for (const [i, p] of [lupe, ana, beto].entries()) await p.locator('.boton.flecha', { hasText: ['Dentro', 'Fuera', 'Dentro'][i] }).click(); await lupe.ver('¿De qué palo?'); await ana.foto('R5-autobus-palo-chico', 900); await cabe(ana, 'autobús, el palo'); for (const [i, p] of [lupe, ana, beto].entries()) await p.locator('.de-palo', { hasText: ['Diamantes', 'Tréboles', 'Picas'][i] }).click();
  await beto.ver('¡Te subiste al autobús!'); await lupe.ver('Beto se subió al autobús'); const m = await mesaDe(codigo); await ponerMesa(codigo, { monton: INGLESAS('9s 9h kd 3s 4s 5s 6s 7s 8s'), dato: { bus: { ...m.dato.bus, fila: INGLESAS('5s') } } }); await beto.foto('R6-autobus-arriba', 900); const digo = async t => { const p = (await mesaDe(codigo)).paso; await beto.locator('.boton.flecha', { hasText: t }).click(); for (let i = 0; i < 40 && (await mesaDe(codigo)).paso === p; i++) await beto.waitForTimeout(50); };
  await digo('Mayor'); await digo('Mayor'); await digo('Menor'); await ana.ver('Falló: otra vez desde el principio.'); await ana.foto('R6-autobus-falla-chico', 600); await digo('Menor'); for (let i = 0; i < 4; i++) await digo('Mayor'); await lupe.ver('Beto se quedó', { timeout: 3000 }).catch(() => {}); await lupe.locator('.resultado, .filas').first().waitFor(); await lupe.foto('R7-autobus-final', 1300); assert.deepEqual(await puntos(codigo), { Lupe: 3, Ana: 1, Beto: 0 });
});

await caso('la pirinola y el dudo: girar, pujar, dudar y destapar', async () => {
  const { gente, codigo } = await grupo('La pirinola', ['Lupe', 'Ana', 'Beto']), [lupe, ana, beto] = gente; await ana.ver('Giro 1 de'); await ponerMesa(codigo, { turno: 'Ana' }); await ana.ver('Te toca girarla'); await ana.foto('T1-pirinola-chico', 1200); await cabe(ana, 'pirinola'); await ana.boton('Girarla').click(); await lupe.ver('Girando…'); await lupe.foto('T2-pirinola-gira', 300); await lupe.ver('Le salió a Ana'); await lupe.foto('T3-pirinola-cae', 700);
  const total = async () => (await mesaDe(codigo)).dato.centro + (await db.sql('select sum(a.fichas)::integer as n from public.mdu_asientos a join public.mdu_salas s on s.id=a.sala_id where s.codigo=$1', [codigo]))[0].n; assert.equal(await total(), 30);
  await ponerMesa(codigo, { asientos: { Lupe: { fichas: 0, estado: 'salio' }, Beto: { fichas: 0, estado: 'salio' } }, turno: 'Ana' }); await db.sql('select private.mdu_pirinola_pone($1,null,1)', [(await mesaDe(codigo)).sala_id]).catch(() => {}); await ana.boton('Girarla').click(); await ana.ver('Te llevaste más fichas'); await ana.foto('T4-pirinola-final-chico', 1300);
  await enMenu(lupe, 'Cambiar de juego').catch(async () => {}); await lupe.boton(/^Dudo/).click(); await ana.ver(/Abre/); await ponerMesa(codigo, { turno: 'Lupe', asientos: { Lupe: { cartas: [1, 3, 3, 2, 6] }, Ana: { cartas: [3, 4, 4, 5, 5] }, Beto: { cartas: [1, 2, 2, 6, 6] } } });
  await lupe.ver('Abres tú: di cuántos hay de una cara'); await lupe.foto('T5-dudo-abre', 900); for (let i = 0; i < 2; i++) await lupe.boton('Uno más').click(); await lupe.boton('Cara de treses').click(); await lupe.boton('Digo 3 treses').click(); await ana.ver('Lupe dice: hay 3 treses'); await ana.foto('T6-dudo-turno-chico', 700); await cabe(ana, 'dudo'); assert.equal(await beto.boton('¡Dudo!').count(), 0);
  await ana.boton('Uno más').click(); await ana.boton('Uno más').click(); await ana.boton('Cara de treses').click(); await ana.boton('Digo 5 treses').click(); await beto.boton('¡Dudo!').click(); await beto.ver('Había 5 treses'); await beto.ver('Pierdes un dado'); await beto.foto('T7-dudo-abierto', 1500); await ana.foto('T7-dudo-abierto-chico', 100); await cabe(ana, 'dudo abierto'); await lupe.boton('Otra vuelta').click(); await beto.ver('Hay 14 dados en la mesa. Los unos valen por cualquiera.');
  await ponerMesa(codigo, { turno: 'Beto', asientos: { Beto: { cartas: [4] }, Lupe: { cartas: [2, 2] }, Ana: { cartas: [], estado: 'salio' } }, dato: { salieron: [await idDe(codigo, 'Ana')] } }); await ana.ver('Te quedaste sin dados. A ver quién gana.'); await beto.ver('Hay 3 dados en la mesa.'); for (let i = 0; i < 2; i++) await beto.boton('Uno más').click(); await beto.boton('Cara de cuatros').click(); await beto.boton('Digo 3 cuatros').click(); await lupe.boton('¡Dudo!').click(); await lupe.ver('Te quedaste con los últimos dados'); await lupe.foto('T8-dudo-final', 1300); assert.equal((await puntos(codigo)).Lupe >= 5, true);
});

await caso('presidente: tirar iguales, pasar, limpiar, salir y cambiar cartas', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Presidente', ['Lupe', 'Ana', 'Beto'], { ayuda: true }); await lupe.ver('Mano 1 de 4').catch(() => {}); await ana.foto('T9-presidente-chico', 1500); await cabe(ana, 'presidente');
  await ponerMesa(codigo, { turno: 'Lupe', mesa: [], dato: { n: 0, num: null, quien: null, pila: [], salieron: [], puestos: [], cambio: [] }, asientos: { Lupe: { cartas: INGLESAS('3s 3h 9s'), listo: false }, Ana: { cartas: INGLESAS('4s 4h 10s'), listo: false }, Beto: { cartas: INGLESAS('5s 6h ks'), listo: false } } });
  const carta = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true }); await lupe.ver('Abres tú. Tira una, o varias iguales.'); await carta(lupe, '3 de picas').click(); await carta(lupe, '3 de corazones').click(); await lupe.foto('U1-presidente-abre', 500); await lupe.boton('Tirar 2 treses').click(); await ana.ver('Te toca'); await ana.foto('U2-presidente-turno-chico', 900);
  assert.ok(await carta(ana, '10 de picas').isDisabled()); await carta(ana, '4 de picas').click(); await ana.boton('Tirar 2 cuatros').click(); await beto.ver('No tienes con qué ganarle.'); await beto.boton('Paso', { exact: true }).click(); await lupe.boton('Paso', { exact: true }).click(); await ana.ver('Nadie te ganó. Abres con lo que quieras.'); await carta(ana, '10 de picas').click(); await ana.boton('Tirar un diez').click(); await ana.ver('¡Te quedaste sin cartas!'); await ana.foto('U3-presidente-sali-chico', 900);
  await carta(beto, 'Rey de picas').click(); await beto.locator('.mandos .amarillo').click(); await lupe.boton('Paso', { exact: true }).click(); await carta(beto, '5 de picas').click(); await beto.locator('.mandos .amarillo').click(); await carta(lupe, '9 de picas').click(); await lupe.locator('.mandos .amarillo').click(); await ana.ver('Quedaste de Presidente').catch(() => ana.ver(/Presidente/)); await ana.foto('U4-presidente-final-chico', 1300); assert.deepEqual(await puntos(codigo), { Lupe: 0, Ana: 3, Beto: 0 });
  await lupe.boton('Siguiente mano').click(); await ana.ver('Antes de empezar'); await ana.ver('Recibiste'); await ana.foto('U5-presidente-cambio-chico', 1500); await cabe(ana, 'presidente, el cambio');
});

await caso('conquián y memorama: bajar juego, tirar, y los favores de cada par', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Conquián', ['Lupe', 'Ana'], { modo: 'Pareja', ayuda: true }); await ana.getByText(/[Dd]estapa/).first().waitFor(); await ana.foto('U6-conquian-chico', 1500); await cabe(ana, 'conquián');
  await ponerMesa(codigo, { turno: 'Lupe', monton: ESPANOLAS('7e 7b 3b 4b'), asientos: { Lupe: { cartas: ESPANOLAS('1o 2o 4c 4e 5b 6b 12o 12c') }, Ana: { cartas: ESPANOLAS('7o 7c 10e 11e 1b 2b 3c 5c') } }, dato: { carta: ESPANOLAS('3o')[0], de: await idDe(codigo, 'Lupe'), quedan: 2, tirar: false, tapada: false, bajadas: {} } });
  const carta = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true }); await lupe.ver('¿Te sirve esta carta?'); await lupe.foto('U7-conquian-turno', 1200); assert.ok(await carta(lupe, 'Rey de oros').isDisabled()); await carta(lupe, 'As de oros').click(); await carta(lupe, 'Dos de oros').click(); await lupe.boton('Bajar 3 cartas').click(); await lupe.ver('Bajaste juego. Ahora tira una.'); await lupe.foto('U8-conquian-tira', 900); await carta(lupe, 'Rey de oros').click();
  await ana.ver('¿Te sirve esta carta?'); await ana.ver('La tiró Lupe'); await ana.foto('U9-conquian-me-tiraron-chico', 900); await cabe(ana, 'conquián, con juegos bajados'); await ana.boton('No me sirve').click(); await ana.ver('Toca el montón para voltearla.'); await ana.foto('U9-conquian-destapa-chico', 700); await lupe.ver('Ana va a destapar'); await ana.boton('Destapa tu carta').click(); await ana.ver('Del montón'); await carta(ana, 'Siete de oros').click(); await carta(ana, 'Siete de copas').click(); await ana.boton('Bajar 3 cartas').click(); await carta(ana, 'Cinco de copas').click(); await lupe.ver('La tiró Ana'); await lupe.foto('V1-conquian-dos-juegos', 900);
  await enMenu(lupe, 'Cambiar de juego'); await lupe.boton(/^Memorama con premio/).click(); await ana.locator('.memorama button').nth(19).waitFor(); await ponerMesa(codigo, { turno: 'Ana' }); await ana.ver('Voltea dos'); await ana.foto('V2-memorama-chico', 1200); await cabe(ana, 'memorama');
  const { monton } = await mesaDe(codigo), par = x => monton.map((y, i) => [y, i + 1]).filter(([y]) => y === x).map(([, i]) => i), [x, y, z] = [...new Set(monton)]; await ana.boton(`Carta ${par(x)[0]}, tapada`, { exact: true }).click(); await ana.ver('Voltea otra'); await ana.boton(`Carta ${par(x)[1]}, tapada`, { exact: true }).click(); await ana.ver('¡Par! Sigues tú'); await lupe.ver('¡Par! Sigue Ana'); await lupe.foto('V3-memorama-par', 1200);
  await ana.boton(`Carta ${par(y)[0]}, tapada`, { exact: true }).click(); await ana.boton(`Carta ${par(z)[0]}, tapada`, { exact: true }).click(); await ana.ver('No eran iguales'); await lupe.ver('No eran iguales'); await ana.foto('V4-memorama-fallo-chico', 700); await lupe.boton(/^Ver el favor/).first().click(); await lupe.ver('Se lo debes a Ana'); await lupe.foto('V5-memorama-favor', 700); await lupe.boton('Cerrar').click();
  for (const q of new Set(monton)) if (q !== x) for (const i of par(q).reverse()) { const p = (await mesaDe(codigo)).paso; await lupe.boton(`Carta ${i}, tapada`, { exact: true }).click(); for (let k = 0; k < 40 && (await mesaDe(codigo)).paso === p; k++) await lupe.waitForTimeout(40); }
  await lupe.ver('Encontraste más pares'); await lupe.ver('Favores que se deben'); await lupe.foto('V6-memorama-final', 1300); await ana.foto('V6-memorama-final-chico', 100);
});

await caso('papelitos: escribir, sacar contra el reloj, recargar a la mitad y tres vueltas', async () => {
  const { gente, codigo } = await grupo('Papelitos', ['Lupe', 'Ana', 'Beto', 'Caro']); for (const p of gente) await p.ver('Escribe 3 papelitos'); await gente[1].foto('V7-papelitos-escribe-chico'); await cabe(gente[1], 'papelitos'); const quien = async () => { const n = await quienEs(codigo, (await mesaDe(codigo)).turno); return gente.find(p => p.quien === n); };
  for (const p of gente) { for (let i = 0; i < 3; i++) await p.locator('.papelito').nth(i).fill(`${p.quien} ${i + 1}`); await p.boton('Echarlos al sombrero').click(); } await gente[0].ver('Sacar papelitos', { exact: true }).catch(() => {}); let p = await quien(); await p.boton('Sacar papelitos').waitFor(); await p.foto('V8-papelitos-turno'); const otro = gente.find(x => x !== p); await otro.foto('V8-papelitos-otro', 100);
  await p.boton('Sacar papelitos').click(); await p.locator('.papelito.grande').waitFor(); await p.foto('V9-papelitos-saca', 500); assert.equal(await otro.locator('.papelito').count(), 0); const lee = () => p.locator('.papelito.grande:not(.adios)').first().textContent(), primero = await lee(); await p.boton('Pasar este').click(); assert.notEqual(await lee(), primero); for (let i = 0; i < 3; i++) await p.boton('¡Le atinaron!').click(); await p.ver('Van 3'); await p.reload(); await p.ver('Van 3'); await otro.foto('W1-papelitos-reloj', 200);
  await atrasarMesa(codigo, 44); await p.ver('Se acabó el tiempo').catch(() => {}); await p.locator('.papelito.grande[data-acabo]').waitFor(); await p.foto('W2-papelitos-ultima', 200); await p.locator('.boton.verde').click(); await otro.ver('Los que salieron').catch(() => {}); await otro.locator('.leidos li').nth(3).waitFor(); await otro.foto('W3-papelitos-leidos', 900); assert.equal((await mesaDe(codigo)).dato.puntos.reduce((x, y) => x + y, 0), 4);
  p = await quien(); await p.boton('Sacar papelitos').click(); for (let i = 0; i < 8; i++) await p.boton('¡Le atinaron!').click(); await otro.ver(/vuelta 1/i); await otro.foto('W4-papelitos-vuelta', 1300); await otro.boton('Siguiente vuelta').click(); await otro.ver('Vuelta 2 de 3'); await otro.ver('Sin hablar y sin hacer sonidos.');
});

await caso('modo tragos: se prende con mayoría de edad, quien no toma tiene retos y nunca va con las calientes', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Más probable', ['Lupe', 'Ana', 'Beto'], { empezar: false }); await lupe.boton(/^Modo tragos/).click(); await lupe.ver('¿Eres mayor de edad?'); await lupe.foto('W5-tragos-edad', 500); await lupe.boton('Sí, tengo 18 o más').click(); await lupe.getByRole('switch', { name: /^Jugar con tragos/ }).click(); await lupe.foto('W6-tragos-prende', 600); await lupe.boton('Cerrar').click();
  // A los demás se les pregunta una vez. Si alguien no es mayor, se apaga para todos.
  await lupe.boton('Empezar').click(); for (const p of [ana, beto]) await p.ver('¿Por quién votas?'); await ana.ver('¿Eres mayor de edad?'); await ana.foto('W7-tragos-pregunta-chico', 600); await beto.ver('¿Eres mayor de edad?'); await beto.boton('No', { exact: true }).click(); await ana.getByRole('dialog').waitFor({ state: 'detached' }); assert.equal((await db.sql('select tragos from public.mdu_salas where codigo=$1', [codigo]))[0].tragos, false);
  await enMenu(lupe, /^Modo tragos/); await lupe.getByRole('switch', { name: /^Jugar con tragos/ }).click(); await lupe.boton('Cerrar').click(); for (const p of [ana, beto]) await p.boton('Sí, tengo 18 o más').click(); await enMenu(ana, /^Modo tragos/); await ana.getByRole('switch', { name: /^Yo no tomo alcohol/ }).click(); await ana.waitForTimeout(400); await ana.boton('Cerrar').click();
  for (const p of [lupe, beto]) await persona(p, 'Ana').click(); await persona(ana, 'Beto').click(); await ana.ver(/^Te toca: /); await lupe.ver('A quién le toca'); await lupe.foto('W8-tragos-reparte', 1300); await ana.foto('W8-tragos-reto-chico', 100); assert.equal(await ana.getByText(/Te toca 1 trago/).count(), 0);
  await lupe.boton('Siguiente carta').click(); for (const p of [lupe, ana]) await persona(p, 'Beto').click(); await persona(beto, 'Lupe').click(); await beto.ver('Te toca 1 trago'); await beto.ver(/^O cumple: /); const reto = (await beto.getByText(/^O cumple: /).textContent()).slice(2); await lupe.ver(`O ${reto}`);
  // Cada cinco cartas hay agua para todos.
  await beto.boton('Siguiente carta').click(); await lupe.ver('Carta 3 de'); await db.sql('update public.mdu_rondas set num=10 where sala_id=(select id from public.mdu_salas where codigo=$1) and num=3', [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]);
  for (const p of [lupe, ana, beto]) { await p.reload(); await p.ver('¿Por quién votas?'); }
  for (const [p, n] of [[lupe, 'Ana'], [ana, 'Lupe'], [beto, 'Ana']]) await persona(p, n).click(); await ana.ver('Ronda de agua'); await ana.foto('W9-tragos-agua-chico', 1300);
});

await caso('noche de juegos: la lista, la tabla que suma, el que sigue entra solo, esperen y quién ganó la noche', async () => {
  const { gente: [ana, beto, caro], codigo } = await grupo('Yo nunca', ['Ana', 'Beto', 'Caro'], { empezar: false });
  await ana.boton(/^Noche de juegos/).click(); await ana.foto('N1-lista', 600); assert.equal(await ana.getByRole('dialog').getByRole('button', { name: /^(Calientes|Clásico)/ }).count(), 0, 'ni calientes ni de varios días');
  await ana.boton('Ármala por mí').click(); assert.equal(await ana.locator('.modo-juego-lugar').count(), 5); await ana.boton('Quitar todos').click();
  await ana.getByRole('dialog').getByRole('button', { name: /^Más probable/ }).click(); await ana.getByRole('dialog').getByRole('button', { name: /^Paranoia/ }).click(); await ana.getByRole('dialog').getByRole('button', { name: /^Más probable/ }).scrollIntoViewIfNeeded(); await ana.foto('N1-lista-va', 500);
  await ana.boton('Guardar 2 juegos').click(); await beto.ver('Siguen: Más probable, Paranoia'); await ana.foto('N2-espera', 500); await beto.foto('N2-espera-chico', 300);
  await ana.boton('Empezar').click(); await ana.ver('¿Tú qué dices?'); await ana.boton('Yo sí').click(); await beto.boton('Yo nunca').click(); await caro.boton('Yo nunca').click(); await ana.ver('+1 punto para ti'); await ana.foto('N3-jugando');
  const fin = async p => { await enMenu(p, 'Terminar la partida'); await p.boton('Sí, terminar').click(); };
  await fin(ana); await beto.ver('Ganó Ana'); await beto.ver(/^Empieza en/); await beto.foto('N4-sigue-chico', 1500); await ana.foto('N4-sigue', 100); assert.equal(await ana.getByText('Así va la noche').count(), 0, 'con un solo juego la tabla sería el mismo podio');
  // Abrir algo en el podio los hace esperar a todos.
  await beto.boton('Esperen').click(); await ana.ver('En pausa, sigue'); await ana.foto('N5-pausa', 300);
  await caro.boton('Jugar Más probable').click(); for (const p of [ana, beto, caro]) await p.ver('¿Por quién votas?');
  for (const p of [ana, beto, caro]) await p.locator('.persona', { hasText: 'Beto' }).click(); await ana.ver('Ganó Beto');
  await fin(caro); await ana.ver('Así va la noche'); await ana.foto('N6-tabla', 1600); await beto.foto('N6-tabla-chico', 100); assert.deepEqual(await ana.locator('.tabla-noche li').evaluateAll(l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim())).then(l => l.length), 3);
  // Nadie toca nada y entra solo.
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '17 seconds',rev=rev+1 where codigo=$1`, [codigo]); for (const p of [ana, beto, caro]) await p.locator('.ronda').waitFor({ timeout: 15000 });
  const [{ tipo }] = await db.sql('select tipo from public.mdu_salas where codigo=$1', [codigo]); assert.equal(tipo, 'paranoia');
  await fin(beto); await ana.boton('Ver quién ganó la noche').waitFor(); await ana.foto('N7-acabo-lista', 1300); await ana.boton('Ver quién ganó la noche').click();
  for (const p of [ana, beto, caro]) await p.ver('Jugaron 2 juegos.'); await ana.waitForTimeout(2600); await ana.foto('N8-campeon', 1800); await beto.foto('N8-campeon-chico', 100);
  await ana.ver('Premios de la noche'); assert.equal(await ana.locator('.premios li').count(), 3, 'un título para cada quien'); const titulos = p => p.locator('.premios li b').allTextContents(); assert.deepEqual(await titulos(ana), await titulos(beto), 'todos ven los mismos'); assert.equal(new Set(await titulos(ana)).size, 3); await ana.locator('.premios').getByRole('button', { name: 'Presumir' }).click(); await ana.locator('.muestra img').waitFor(); await ana.foto('N9-premios', 500); await ana.boton('Cerrar').click(); await ana.locator('.premios').scrollIntoViewIfNeeded(); await ana.foto('N8-premios', 400);
  await ana.boton('Presumir').first().click(); await ana.locator('.muestra img').waitFor(); await ana.foto('N9-presumir', 500); await ana.boton('Cerrar').click();
  await beto.boton('Todavía no acaba').click(); await ana.boton('Jugar otra vez').waitFor(); await ana.boton('Terminar la noche').click(); await beto.boton('Otra noche').click(); await beto.foto('N10-otra-noche-chico', 500); await beto.locator('.modo-juego', { hasText: 'Más probable' }).click(); await ana.ver('¿Por quién votas?');
  assert.deepEqual((await db.sql('select noche from public.mdu_salas where codigo=$1', [codigo])).map(x => x.noche), [2]);
});

await caso('¿qué jugamos?: propone según cuántos son y el ambiente, guarda favoritos y recuerda los últimos', async () => {
  const ana = await celular('Ana', { tam: 'chico' }); await ana.goto(DIR); await ana.boton('Crear una sala').click(); await ana.boton(/^¿Qué jugamos\?/).waitFor(); await ana.foto('Q1-cerrada-chico', 900);
  await ana.boton(/^¿Qué jugamos\?/).click(); await ana.locator('.propuesta h3').waitFor(); await ana.foto('Q2-propone-chico', 500);
  const primero = await ana.locator('.propuesta h3').textContent(); await ana.boton('Otro', { exact: true }).click(); assert.notEqual(await ana.locator('.propuesta h3').textContent(), primero);
  await ana.boton('En pareja').click(); assert.equal(await ana.getByText('¿Cuántos son?').count(), 0); await ana.foto('Q3-pareja-chico', 400); await ana.boton('De fiesta').click(); for (let i = 0; i < 9; i++) if (await ana.boton('Uno más').isEnabled()) await ana.boton('Uno más').click(); assert.equal(await ana.locator('.cuantas b').textContent(), '10');
  const juego = await ana.locator('.propuesta h3').textContent(); await ana.locator('.propuesta').getByRole('button', { name: 'Guardar en favoritos' }).click(); await ana.boton('Quitar de favoritos').waitFor(); await ana.boton('Jugar este').click();
  await ana.getByLabel('¿Cómo te dicen?').waitFor(); assert.equal(await ana.locator('h1').first().textContent(), juego); await ana.foto('Q4-crear-chico', 600);
  await ana.reload(); await ana.goto(DIR); await ana.boton('Crear una sala').click(); await ana.getByRole('region', { name: 'Tus favoritos' }).getByRole('button', { name: juego }).waitFor(); await ana.foto('Q5-favoritos-chico', 700);
  const codigo = await crearSala(ana, { juego: 'Yo nunca', modo: 'Amigos' }); const beto = await celular('Beto'); await entrar(beto, codigo); await ana.boton('Empezar').click(); await beto.ver('¿Tú qué dices?');
  await beto.goto(DIR); await beto.boton('Crear una sala').click(); await beto.getByRole('region', { name: 'Los últimos' }).getByRole('button', { name: 'Yo nunca' }).waitFor(); await beto.foto('Q6-ultimos', 600);
});

await caso('presumir: la imagen sale con el ganador, se manda o se guarda, y los calientes no la llevan', async () => {
  const { gente: [ana, beto] } = await grupo('Mímica', ['Ana', 'Beto', 'Caro', 'Dani', 'Eva', 'Fer'].slice(0, 2), { modo: 'Amigos', empezar: false }).catch(() => grupo('Yo nunca', ['Ana', 'Beto'], { empezar: false }));
  for (const p of [ana, beto]) await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { window.mandado = { texto: d.text, tipo: d.files[0].type, pesa: d.files[0].size }; }; });
  await ana.boton('Empezar').click(); await beto.locator('.ronda').waitFor(); const codigo = (await db.sql('select codigo from public.mdu_salas order by creada_en desc limit 1'))[0].codigo;
  await db.sql(`update public.mdu_jugadores set puntos=case nombre when 'Ana' then 7 else 4 end where sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]);
  await enMenu(ana, 'Terminar la partida'); await ana.boton('Sí, terminar').click(); await beto.ver('Ganó Ana'); await ana.foto('P1-podio', 1700); await beto.foto('P1-podio-chico', 100);
  await ana.boton('Presumir').click(); await ana.locator('.muestra img').waitFor(); await ana.foto('P2-presumir', 600);
  const bytes = await ana.evaluate(async () => [...new Uint8Array(await (await fetch(document.querySelector('.muestra img').src)).arrayBuffer())]); (await import('node:fs')).writeFileSync(join(CAPTURAS, 'P3-imagen.png'), Buffer.from(bytes));
  await ana.boton('Mandar', { exact: true }).click(); const m = await ana.evaluate(() => window.mandado); assert.match(m.texto, /^Ganó Ana en .+\. Jueguen ustedes también: http.*\/zafo\/$/); assert.equal(m.tipo, 'image/png'); assert.ok(m.pesa > 20000);
  const { gente: [lupe, memo] } = await grupo('Preguntas calientes', ['Lupe', 'Memo'], { modo: 'Pareja', empezar: false }); for (const p of [lupe, memo]) await nivel(p, 'Coqueto', 'Escoger'); await lupe.boton('Empezar').click(); await memo.locator('.ronda').waitFor();
  await enMenu(lupe, 'Terminar la partida'); await lupe.boton('Sí, terminar').click(); await memo.boton('Jugar otra vez').waitFor(); await memo.foto('P4-calientes-chico', 1400); assert.equal(await memo.boton('Presumir').count(), 0); assert.equal(await memo.getByText('Noche de juegos').count(), 0);
});

await caso('preguntas del grupo: cada quien escribe las suyas, salen sin decir de quién son y se guardan para otra sala', async () => {
  const { gente: [ana, beto, caro], codigo } = await grupo('Yo nunca', ['Ana', 'Beto', 'Caro'], { empezar: false });
  await beto.boton(/^Preguntas del grupo/).click(); await beto.ver('Todavía no escribes ninguna.'); await beto.foto('G1-propias-chico', 500);
  await beto.getByLabel('Yo nunca', { exact: true }).fill('he cantado en el baño de la oficina'); await beto.boton('Agregar').click(); await beto.ver('Listo, ya puede salir.'); await beto.ver('Yo nunca he cantado en el baño de la oficina.');
  await beto.getByLabel('Yo nunca', { exact: true }).fill('yo nunca he cantado en el baño de la oficina'); await beto.boton('Agregar').click(); await beto.getByRole('alert').waitFor(); await beto.foto('G2-repetida-chico', 400);
  await beto.boton('Reto', { exact: true }).click(); await beto.getByLabel('Reto para quien le toque').fill('Imita a quien llegó tarde'); await beto.boton('Agregar').click(); await beto.ver('Imita a quien llegó tarde'); await beto.boton('Cerrar').click();
  await ana.boton(/^Preguntas del grupo/).click(); await ana.ver('Todavía no escribes ninguna.'); assert.equal(await ana.getByText('baño de la oficina').count(), 0, 'las de los demás son sorpresa'); await ana.boton('Cerrar').click();
  // Con varias escritas salen luego luego.
  await db.sql(`insert into public.mdu_propias(user_id,modo,mazo,texto) select user_id,'amigos','nunca',x from public.mdu_jugadores,unnest(array['Yo nunca me he dormido en una junta.','Yo nunca le he dicho "mamá" a mi jefa.','Yo nunca me he comido el pastel de otra persona.','Yo nunca he dejado en visto a Caro.','Yo nunca he llegado tarde por la torta.','Yo nunca he bailado arriba de una silla.','Yo nunca he dicho que ya iba en camino desde la cama.','Yo nunca he cantado en un camión.']) x where nombre='Beto' and sala_id=(select id from public.mdu_salas where codigo=$1)`, [codigo]);
  await ana.boton('Empezar').click(); await ana.ver('¿Tú qué dices?'); let salio = false;
  for (let i = 0; i < 15 && !salio; i++) { salio = await ana.getByText('Del grupo').count() > 0; if (!salio) { for (const p of [ana, beto, caro]) await p.boton('Yo nunca').click(); await ana.boton('Siguiente carta').click(); for (const p of [ana, beto, caro]) await p.ver(`Carta ${i + 2} de 15`); } }
  await ana.ver('Del grupo'); assert.equal(await ana.getByText('Beto escribió').count(), 0); await ana.foto('G3-sale', 800); await beto.foto('G3-sale-chico', 100);
  await enMenu(ana, 'Cambiar de juego'); await ana.getByRole('dialog').getByRole('button', { name: /^Pregunta o reto/ }).click(); await ana.ver(/te toca|Le toca a/i); await db.sql(`update public.mdu_salas set turno_id=(select j.id from public.mdu_jugadores j where j.sala_id=mdu_salas.id and j.nombre='Ana'),rev=rev+1 where codigo=$1`, [codigo]);
  await ana.ver('¡Te toca!'); await ana.boton(/^Reto/).click(); await ana.locator('.escena .carta').waitFor(); await ana.foto('G4-reto', 1600);
  const otra = await crearSala(beto, { juego: 'Yo nunca', modo: 'Amigos' }); assert.notEqual(otra, codigo); await beto.boton(/^Preguntas del grupo/).click(); await beto.ver('Yo nunca he cantado en el baño de la oficina.'); await beto.boton('Quitar: Yo nunca he cantado en el baño de la oficina.').click(); await beto.waitForFunction(() => document.querySelectorAll('.propias li').length === 8);
});

await caso('caras y reacciones: escoger cara al entrar y en la espera, que nadie la repita, y mandar reacciones', async () => {
  const ana = await celular('Ana', { tam: 'chico' }), beto = await celular('Beto'); await ana.goto(DIR); await ana.boton('Crear una sala').click(); await ana.boton(/^Yo nunca/).click(); await ana.boton('Cambiar tu cara').click(); assert.equal(await ana.locator('.muchas-caras button').count(), 20); await ana.foto('C1-caras-chico', 500);
  await ana.locator('.muchas-caras button').nth(7).click(); await ana.getByLabel('¿Cómo te dicen?').fill('Ana'); await ana.boton(/^Amigos/).click(); await ana.boton('Crear sala').click(); await ana.ver('Pasa el código'); const codigo = (await ana.locator('.codigo-grande').textContent()).trim();
  await entrar(beto, codigo); const caras = async () => Object.fromEntries((await db.sql('select nombre,cara from public.mdu_jugadores where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo])).map(x => [x.nombre, x.cara])); for (let i = 0; i < 30 && (await caras()).Ana !== 7; i++) await beto.waitForTimeout(100); assert.equal((await caras()).Ana, 7);
  await beto.locator('.gente').getByRole('button', { name: 'Cambiar tu cara' }).click(); assert.ok(await beto.locator('.muchas-caras button').nth(7).isDisabled(), 'esa ya la trae Ana'); await beto.locator('.muchas-caras button').nth(12).click(); await ana.foto('C2-espera-chico', 900); assert.equal((await caras()).Beto, 12);
  await ana.boton('Empezar').click(); await ana.ver('¿Tú qué dices?'); await ana.boton('Mandar una reacción').click(); await ana.locator('.reacciones button').nth(5).waitFor(); await ana.foto('C3-reacciones-chico', 500);
  await ana.locator('.reacciones button').nth(1).click(); await ana.locator('.flota').waitFor(); await beto.locator('.flota').waitFor(); await beto.waitForTimeout(500); await beto.screenshot({ path: join(CAPTURAS, 'C4-llega.png') }); await beto.getByText(/^Ana: /).waitFor({ state: 'attached' });
  await beto.waitForFunction(() => !document.querySelector('.flota')); await ana.boton('Yo sí').click(); assert.equal(await ana.locator('.reacciones').count(), 0, 'se cierra al tocar fuera'); await ana.reload(); await ana.ver('¿Tú qué dices?'); assert.equal(await ana.locator('.flota').count(), 0, 'las viejas no vuelven a salir');
});

const mandaCel = async (p, t) => { await p.goto(DIR); await p.boton(/^Jugar con un solo celular/).click(); await p.foto('U1-juegos' + (t ?? ''), 600); };
const apuntar = async (p, nombres) => { for (const [i, n] of nombres.entries()) { if (await p.getByLabel(`Persona ${i + 1}`, { exact: true }).count() === 0) await p.boton('Agregar a alguien').click(); await p.getByLabel(`Persona ${i + 1}`, { exact: true }).fill(n); } };
await caso('un solo celular: yo nunca se juega sin sala ni internet, se queda guardado y da ganador', async () => {
  const ana = await celular('Ana', { tam: 'chico' }), antes = (await db.sql('select count(*)::int n from public.mdu_salas'))[0].n; await mandaCel(ana); await ana.boton(/^Yo nunca/).click();
  await ana.boton('Empezar').click(); await ana.ver('Se juega con 2 personas o más.'); await apuntar(ana, ['Ana', 'Ana']); await ana.boton('Empezar').click(); await ana.ver('Hay dos personas con el mismo nombre.'); await apuntar(ana, ['Ana', 'Beto', 'Caro', 'Dani']); await ana.foto('U2-gente-chico', 500); await ana.context().setOffline(true); await ana.boton('Empezar').click();
  await ana.ver('¿Quiénes sí lo han hecho?'); await ana.ver('1 de 15'); await ana.locator('.persona', { hasText: 'Beto' }).click(); await ana.locator('.persona', { hasText: 'Dani' }).click(); await ana.foto('U3-nunca-chico', 700); await ana.boton('Siguiente', { exact: true }).click(); await ana.ver('2 de 15'); await ana.boton('Nadie').click(); await ana.ver('3 de 15');
  await ana.boton('Así van').click(); await ana.getByRole('dialog').waitFor(); await ana.foto('U4-van-chico', 500); await ana.boton('Cerrar').click();
  await ana.boton('Volver').click(); await ana.boton('Salir', { exact: true }).click(); await ana.context().setOffline(false); await mandaCel(ana, '-seguir'); await ana.boton(/^Seguir donde se quedaron/).click(); await ana.ver('3 de 15'); await ana.locator('.persona', { hasText: 'Beto' }).click(); await ana.boton('Siguiente', { exact: true }).click();
  await ana.boton('Volver').click(); await ana.boton('Terminar y ver quién ganó').click(); await ana.ver('Ganó Beto'); await ana.foto('U5-podio-chico', 1700); await ana.boton('Presumir').click(); await ana.locator('.muestra img').waitFor(); await ana.boton('Cerrar').click(); await ana.boton('Jugar otra vez').click(); await ana.ver('1 de 15');
  assert.equal((await db.sql('select count(*)::int n from public.mdu_salas'))[0].n, antes);
});
await caso('un solo celular: pregunta o reto por turnos, y desde crear sala', async () => {
  const ana = await celular('Ana'); await ana.goto(DIR); await ana.boton('Crear una sala').click(); await ana.boton(/^Pregunta o reto/).click(); await ana.boton('Jugar con un solo celular').click(); await apuntar(ana, ['Ana', 'Beto']); await ana.boton('Quitar a Persona 3').click(); await ana.boton('Empezar').click();
  await ana.ver(/^Le toca a/); await ana.foto('U6-turno'); await ana.boton(/^Pregunta/).click(); await ana.boton(/^Ya contesté/).waitFor(); await ana.foto('U7-pregunta', 1500); await ana.boton(/^Ya contesté/).click(); await ana.ver('2 de 12'); await ana.boton(/^Reto/).click(); await ana.boton(/^Ya lo hice/).waitFor(); await ana.foto('U8-reto', 1500); await ana.boton('Paso').click(); await ana.ver('3 de 12');
});
await caso('un solo celular: el impostor pasa de mano en mano, la carta solo se ve apretada y se señala', async () => {
  const ana = await celular('Ana', { tam: 'chico' }); await mandaCel(ana); await ana.boton(/^El Impostor/).click(); await apuntar(ana, ['Ana', 'Beto', 'Caro', 'Dani']); await ana.boton('Empezar').click();
  const vistas = {}; for (const n of ['Ana', 'Beto', 'Caro', 'Dani']) {
    await ana.ver(`Pásale el celular a ${n}`); assert.ok(await ana.boton('Ya la vi').isDisabled()); assert.equal(await ana.locator('.secreta .tarjeta-texto').textContent(), ''); if (n === 'Ana') await ana.foto('U9-pasar-chico', 700);
    const c = await ana.locator('.secreta').boundingBox(); await ana.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await ana.mouse.down(); await ana.waitForFunction(() => document.querySelector('.secreta .tarjeta-texto').textContent); vistas[n] = await ana.locator('.secreta .tarjeta-texto').textContent(); if (n !== 'Ana' && !vistas.foto) { vistas.foto = n; await ana.waitForTimeout(700); await ana.screenshot({ path: join(CAPTURAS, 'U10-carta-chico.png') }); }
    if (vistas[n] === 'Eres el impostor') { await ana.waitForTimeout(600); await ana.screenshot({ path: join(CAPTURAS, 'U10-impostor-chico.png') }); } await ana.mouse.up(); await ana.boton('Ya la vi').click();
  }
  delete vistas.foto; const imp = Object.keys(vistas).filter(n => vistas[n] === 'Eres el impostor'); assert.equal(imp.length, 1); const palabra = Object.values(vistas).find(v => v !== 'Eres el impostor'); assert.equal(Object.values(vistas).filter(v => v === palabra).length, 3);
  await ana.ver(/^Empieza /); await ana.foto('U11-pistas-chico'); await ana.boton('Ya dimos pistas, a señalar').click(); await ana.foto('U12-senalar-chico'); await ana.locator('.persona', { hasText: imp[0] }).click(); await ana.ver(`¡Atraparon a ${imp[0]}!`); await ana.foto('U13-adivina-chico'); await ana.locator('.palabras').getByRole('button', { name: palabra, exact: true }).click();
  await ana.ver(`${imp[0]} adivinó la palabra`); await ana.foto('U14-resultado-chico'); await ana.boton('Otra palabra').click(); await ana.ver('2 de 5'); await ana.ver('Pásale el celular a Ana');
});

/** Abre los de un solo celular en uno chico, sin internet y con el reloj en la mano. */
async function unCel(t) {
  const ana = await celular('Ana', { tam: 'chico' }); await mandaCel(ana, t); assert.equal(await ana.locator('.de-uno').count(), 13); await ana.context().setOffline(true); await ana.clock.install();
  const abre = async (juego, nombres = ['Ana', 'Beto', 'Caro', 'Dani']) => { await ana.boton(juego).click(); await apuntar(ana, nombres); await ana.boton('Empezar').click(); }, sale = async () => { await ana.boton('Volver').click(); await ana.boton('Terminar y ver quién ganó').click(); await ana.boton('Otro juego').click(); };
  return { ana, abre, sale, pasa: s => ana.clock.runFor(s * 1000), toca: n => ana.locator('.persona', { hasText: n }).first().click(), sigue: () => ana.boton('Siguiente turno').click(), quien: async () => (await ana.locator('.turno-quien h1').textContent()).replace('Pásale el celular a ', '') };
}
await caso('un solo celular: mímica, palabra prohibida por equipos y la bomba, sin internet', async () => {
  const { ana, abre, sale, pasa, toca, sigue, quien } = await unCel('-13');
  // Mímica: un minuto con las palabras, quién atinó, pasar y cómo van.
  await abre(/^Mímica/); const q = await quien(), otros = ['Ana', 'Beto', 'Caro', 'Dani'].filter(n => n !== q); await ana.foto('n23-V1-mimica-listo-chico', 750); await ana.boton('Empezar, tienes 1 minuto').click(); await ana.ver('¿Quién le atinó?'); assert.equal(await ana.locator('.persona', { hasText: q }).count(), 0, 'quien actúa no se puede señalar'); await toca(otros[0]); await pasa(1); await toca(otros[1]); await pasa(1); await ana.boton('Pasar esta').click(); await ana.foto('n23-V2-mimica-corre-chico', 0);
  await pasa(61); await ana.ver('Se acabó el tiempo'); await ana.boton('No, nadie').click(); await ana.ver('Adivinaron 2'); await pasa(2); await ana.foto('n23-V3-mimica-resultado-chico', 750); assert.deepEqual(await ana.locator('.tabla-noche li').evaluateAll(l => l.map(x => x.querySelector('.nombre').textContent + x.querySelector('b').textContent)), ['Ana', 'Beto', 'Caro', 'Dani'].map(n => n + (n === q ? 2 : otros.indexOf(n) < 2 ? 1 : 0))); await sigue(); assert.notEqual(await quien(), q); await sale();
  // Palabra prohibida por equipos.
  await ana.boton(/^Palabra prohibida/).click(); await apuntar(ana, ['Ana', 'Beto', 'Caro', 'Dani']); await ana.getByRole('switch').last().click(); await ana.foto('n23-V4-equipos-chico', 750); await ana.getByRole('button', { name: /^Ana/ }).or(ana.locator('.apuntados li').first().locator('.redondo').first()).first().click(); await ana.boton('Empezar').click(); await ana.getByRole('alert').waitFor(); await ana.foto('n23-V4-equipos-falta-chico', 750); await ana.locator('.apuntados li').first().locator('.redondo').first().click(); await ana.boton('Empezar').click();
  await ana.ver(/Solo adivina tu equipo/); await ana.foto('n23-V5-prohibida-equipos-chico', 750); await ana.boton('Empezar, tienes 1 minuto').click(); await ana.boton('¡Le atinaron!').click(); await pasa(1); await ana.boton('¡Le atinaron!').click(); await ana.foto('n23-V6-prohibida-corre-chico', 0); await pasa(61); await ana.boton(/Sí, le atin/).click(); await ana.ver('Adivinaron 3'); await pasa(2); await ana.foto('n23-V7-prohibida-resultado-chico', 750);
  await ana.boton('Volver').click(); await ana.boton('Terminar y ver quién ganó').click(); await ana.ver(/^Ganó el Equipo/); await pasa(3); await ana.foto('n23-V8-ganan-chico', 750); await ana.boton('Otro juego').click();
  // La bomba.
  await abre(/^La bomba/); await ana.foto('n23-V9-bomba-chico', 750); await ana.boton(/Prender/).click(); await pasa(3); await ana.foto('n23-V10-bomba-corre-chico', 0); await pasa(80); await ana.locator('.persona').first().waitFor(); await ana.foto('n23-V11-bomba-quien-chico', 750); await toca('Beto'); await ana.ver('Le explotó a Beto'); await pasa(2); await ana.foto('n23-V12-bomba-resultado-chico', 750); await sigue(); await sale();
});
await caso('un solo celular: más probable, di 3 y puro cuento, sin internet', async () => {
  const { ana, abre, sale, pasa, toca, sigue, quien } = await unCel('-14');
  // Más probable: se puede señalar a más de uno.
  await abre(/^Más probable/); await ana.ver('A la de tres, señalen'); await toca('Caro'); await ana.foto('n23-V13-probable-chico', 750); await ana.boton('Siguiente', { exact: true }).click(); await ana.ver('2 de 15'); await sale();
  // Di 3: cinco segundos.
  await abre(/^Di 3/); await ana.boton(/Empezar|Listo/).last().click(); await pasa(2); await ana.foto('n23-V14-tres-chico', 0); await pasa(4); await ana.boton(/^Sí/).waitFor(); await ana.foto('n23-V15-tres-alcanzo-chico', 750); await ana.boton(/^Sí/).click(); await ana.ver('2 de 12').catch(() => {}); await sale();
  // Puro cuento.
  await abre(/^Puro cuento/); const c = await quien(); await ana.foto('n23-V16-cuento-chico', 750); await ana.boton(/cuento/i).last().click(); await ana.ver(`${c} cuenta su historia`).catch(() => {}); await ana.foto('n23-V17-cuento-creen-chico', 750); await ana.locator('.persona').first().click(); await ana.boton('Ver si era cierto').click(); await pasa(2); await ana.foto('n23-V18-cuento-resultado-chico', 750); await sigue(); await sale();
});
await caso('un solo celular: ¿me conoces?, sintonía, piensen igual y más a fondo, sin internet', async () => {
  const { ana, abre, sale, pasa, toca, sigue } = await unCel('-15');
  // ¿Me conoces?
  await abre(/^¿Me conoces/); await ana.foto('n23-V19-conoces-chico', 750); await ana.locator('.respuesta').first().click(); await ana.foto('n23-V20-conoces-dicen-chico', 750); await ana.locator('.respuesta').first().click(); await pasa(1); await ana.locator('.respuesta').nth(1).click(); await pasa(1); await ana.locator('.respuesta').first().click(); await pasa(2); await ana.foto('n23-V21-conoces-resultado-chico', 750); await sigue(); await sale();
  // Sintonía: la marca solo se ve apretada.
  await abre(/^Sintonía/); assert.ok(await ana.boton('Ya di mi pista').isDisabled()); assert.equal(await ana.locator('.escala-meta').count(), 0); await ana.foto('n23-V22-sintonia-chico', 750); const m = await ana.locator('.apretar').boundingBox(); await ana.mouse.move(m.x + 40, m.y + 20); await ana.mouse.down(); await ana.locator('.escala-meta').waitFor(); await ana.waitForTimeout(700); await ana.screenshot({ path: join(CAPTURAS, 'n23-V23-sintonia-marca-chico.png') }); await ana.mouse.up(); assert.equal(await ana.locator('.escala-meta').count(), 0); await ana.foto('n23-V24-sintonia-pista-chico', 750); await ana.boton('Ya di mi pista').click();
  await ana.locator('.escala input').fill('70'); await ana.foto('n23-V25-sintonia-mueven-chico', 750); await ana.boton('Aquí').click(); await pasa(2); await ana.foto('n23-V26-sintonia-resultado-chico', 750); await sigue(); await sale();
  // Piensen igual y Más a fondo.
  await abre(/^Piensen igual/); await toca('Ana'); await toca('Beto'); await ana.foto('n23-V27-piensen-chico', 750); await ana.boton('Siguiente', { exact: true }).click(); await sale();
  await abre(/^Más a fondo/); await ana.foto('n23-V28-fondo-chico', 750); await ana.boton(/^Ya/).click(); await ana.ver('2 de 12'); await ana.boton('Volver').click(); await ana.boton(/^Terminar/).click(); await pasa(2); await ana.foto('n23-V29-fondo-fin-chico', 750); assert.equal(await ana.boton('Presumir').count(), 0);
});
await caso('no me gustó: esa pregunta ya no sale, ni en un solo celular ni en la sala, y se manda al volver el internet', async () => {
  const { gente: [ana, beto, caro], codigo } = await grupo('Yo nunca', ['Ana', 'Beto', 'Caro']); await ana.ver('¿Tú qué dices?'); assert.equal(await ana.boton('Esta no me gustó: que ya no nos salga').count(), 0, 'mientras contestan no estorba');
  for (const p of [ana, beto, caro]) await p.boton('Yo nunca').click(); const { carta } = await rondaDe(codigo), no = ana.boton('Esta no me gustó: que ya no nos salga'); await no.waitFor(); await ana.foto('n23-W1-no-gusta'); await beto.foto('n23-W1-no-gusta-chico', 100); await no.click(); await ana.ver('Ya no les sale'); await ana.foto('n23-W2-ya-no', 300);
  const guardadas = async () => (await db.sql(`select num from public.mdu_no_gusta where user_id=(select user_id from public.mdu_jugadores where nombre='Ana' and sala_id=(select id from public.mdu_salas where codigo=$1))`, [codigo])).map(x => x.num); for (let i = 0; i < 40 && !(await guardadas()).length; i++) await ana.waitForTimeout(100); assert.deepEqual(await guardadas(), [carta]);
  await no.click(); for (let i = 0; i < 40 && (await guardadas()).length; i++) await ana.waitForTimeout(100); assert.deepEqual(await guardadas(), []);
  await mandaCel(ana, '-no'); await ana.boton(/^Yo nunca/).click(); await apuntar(ana, ['Ana', 'Beto']); await ana.boton('Quitar a Persona 3').click(); await ana.context().setOffline(true); await ana.boton('Empezar').click(); await no.click(); await ana.ver('Ya no les sale'); await ana.foto('n23-W3-no-gusta-cel', 300); assert.deepEqual(await guardadas(), []);
  await ana.context().setOffline(false); for (let i = 0; i < 60 && !(await guardadas()).length; i++) await ana.waitForTimeout(100); assert.equal((await guardadas()).length, 1);
});
await caso('modo familiar: se prende al escoger juego, quita lo de grandes y los tragos, y en la sala vale para todos', async () => {
  const ana = await celular('Ana', { tam: 'chico' }), beto = await celular('Beto'); await ana.goto(DIR); await ana.boton('Crear una sala').click(); await juegoDe(ana, 'Yo nunca').waitFor(); const todos = await ana.locator('.modo-juego').count(); await ana.getByRole('switch', { name: /^Modo familiar/ }).click(); await ana.foto('n23-X1-crear-chico', 500); assert.equal(await ana.locator('.modo-juego').count(), todos - 4); for (const t of ['Calientes', 'Antojos', 'Paranoia']) assert.equal(await juegoDe(ana, t).count(), 0, t); for (const t of ['Peda', 'Pareja']) assert.equal(await ana.locator('.grupos').getByRole('button', { name: t }).count(), 0, t); for (const t of ['Para la peda', 'De novios']) assert.equal(await ana.getByText(t).count(), 0, t);
  await juegoDe(ana, 'Yo nunca').click(); await ana.getByLabel('¿Cómo te dicen?').fill('Ana'); assert.equal(await ana.boton(/^Pareja/).count(), 0); await ana.foto('n23-X2-crear-sala-chico', 400); await ana.boton('Crear sala').click(); await ana.ver('Pasa el código'); const codigo = (await ana.locator('.codigo-grande').textContent()).trim(), sala = async () => (await db.sql('select familiar,equipos,tragos from public.mdu_salas where codigo=$1', [codigo]))[0];
  assert.equal((await sala()).familiar, true); await entrar(beto, codigo); await beto.boton(/^Modo familiar/).waitFor(); await ana.foto('n23-X3-espera-chico', 700); await beto.foto('n23-X3-espera', 100); for (const p of [ana, beto]) { assert.equal(await p.boton(/^Modo tragos/).count(), 0); assert.equal(await p.boton(/^Preguntas del grupo/).count(), 0); }
  await ana.boton('Empezar').click(); for (const p of [ana, beto]) await p.ver('¿Tú qué dices?'); await enMenu(beto, 'Cambiar de juego'); assert.equal(await beto.getByRole('dialog').getByRole('button', { name: /^Paranoia/ }).count(), 0); await beto.boton('Cerrar').click();
  await enMenu(beto, /^Modo familiar/); await beto.foto('n23-X4-hoja', 400); await beto.getByRole('switch', { name: /^Modo familiar/ }).click(); for (let i = 0; i < 40 && (await sala()).familiar; i++) await beto.waitForTimeout(100); assert.equal((await sala()).familiar, false); await beto.boton('Cerrar').click(); await enMenu(beto, 'Cambiar de juego'); assert.equal(await beto.getByRole('dialog').getByRole('button', { name: /^Paranoia/ }).count(), 1);
});
await caso('por equipos: se hacen en la espera, mímica va equipo contra equipo, gana un equipo y ¡basta! cuenta junto', async () => {
  const { gente: [lupe, ana, beto, caro], codigo } = await grupo('Mímica', ['Lupe', 'Ana', 'Beto', 'Caro'], { chico: 0, empezar: false }), gente = [lupe, ana, beto, caro], por = Object.fromEntries(gente.map(p => [p.quien, p])); await lupe.boton(/^Jugar por equipos/).click(); await lupe.getByRole('switch').click(); await lupe.boton('Revolver').waitFor(); await lupe.foto('n23-Y1-equipos-chico', 500);
  const bando = async () => Object.fromEntries((await db.sql('select nombre,bando from public.mdu_jugadores where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo])).map(x => [x.nombre, x.bando])); const antes = (await bando()).Lupe; await lupe.boton(/^Pasarme a/).click(); for (let i = 0; i < 40 && (await bando()).Lupe === antes; i++) await lupe.waitForTimeout(100); assert.notEqual((await bando()).Lupe, antes); await lupe.boton(/^Pasarme a/).click(); for (let i = 0; i < 40 && (await bando()).Lupe !== antes; i++) await lupe.waitForTimeout(100); await lupe.boton('Cerrar').click(); await ana.ver(/^Vas con (Sol|Luna)/); await ana.foto('n23-Y2-espera', 400);
  await lupe.boton('Empezar').click(); for (const p of gente) await p.ver(/Turno 1 de/); const r = await rondaDe(codigo), b = await bando(), actua = por[r.quien_nombre], suyo = gente.find(p => p !== actua && b[p.quien] === b[actua.quien]), otro = gente.find(p => b[p.quien] !== b[actua.quien]); await actua.ver(/Solo adivina tu equipo/); await suyo.ver('Te toca adivinar con tu equipo.'); await actua.foto('n23-Y3-listo'); await otro.foto('n23-Y3-listo-otro', 100);
  await actua.boton('Empezar, tienes 1 minuto').click(); await actua.boton('¡Le atinaron!').waitFor(); await suyo.ver('Tu equipo adivina: digan en voz alta lo que crean que es.'); await otro.ver(/^Adivina el otro equipo/); await actua.boton('¡Le atinaron!').click(); await actua.ver('Va 1'); await actua.boton('¡Le atinaron!').click(); await actua.ver('Van 2'); await actua.foto('n23-Y4-actua', 300); await suyo.foto('n23-Y4-adivina', 100); await adelantar(codigo, 61); await actua.ver('Se acabó el tiempo'); await actua.boton('No, nadie').click();
  for (const p of gente) await p.ver('Adivinaron 2'); await suyo.ver('+2 puntos para ti'); await suyo.foto('n23-Y5-resultado', 1300); await lupe.foto('n23-Y5-resultado-chico', 100); await db.sql('update public.mdu_rondas set va=de where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo]); await db.sql('update public.mdu_salas set rev=rev+1 where codigo=$1', [codigo]); await lupe.boton('Ver quién ganó').click();
  await suyo.ver('¡Ganó tu equipo!'); await otro.ver(/^Ganó el Equipo/); await suyo.foto('n23-Y6-final', 2200); await lupe.foto('n23-Y6-final-chico', 100); await otro.boton('Cambiar de juego').first().click(); await otro.getByRole('dialog').getByRole('button', { name: /^¡Basta!/ }).click(); await suyo.ver('Llena los cinco y grita'); const L = (await rondaDe(codigo)).dato?.letra ?? await suyo.locator('.tarjeta-letra').textContent();
  for (let i = 0; i < 5; i++) await suyo.locator('.basta .campo').nth(i).fill(`${L}${['ana', 'erro', 'olor', 'iudad', 'osa'][i]}`); await suyo.waitForTimeout(300); await suyo.boton('¡Basta!', { exact: true }).click(); for (const p of gente) await p.ver('Revisen las hojas'); for (const p of gente) await p.boton('Ya revisé').click(); await otro.ver(/^La mejor hoja fue la del Equipo/); await suyo.foto('n23-Y7-basta', 1300); await lupe.foto('n23-Y7-basta-chico', 100);
});

await caso('una tablet: escribir, dibujar y las mesas nuevas en una pantalla ancha', async () => {
  const lupe = await celular('Lupe', { tam: 'tablet' }), ana = await celular('Ana'), beto = await celular('Beto'); await lupe.goto(DIR); await lupe.boton('Crear una sala').click(); await lupe.foto('X1-modos-tablet', 600); const codigo = await crearSala(lupe, { juego: '¡Basta!', modo: 'Amigos' }); for (const p of [ana, beto]) await entrar(p, codigo); await lupe.foto('X2-espera-tablet'); await lupe.boton('Empezar').click(); await lupe.ver('Llena los cinco y grita'); await lupe.foto('X3-basta-tablet', 1200);
  const van = [['Piensen igual', 'piensen'], ['Teléfono dibujado', 'dibujado'], ['La pirámide', 'piramide'], ['El autobús', 'autobus'], ['La pirinola', 'pirinola'], ['Presidente', 'presidente'], ['Dudo', 'dudo'], ['Conquián', 'conquian'], ['Rummy 500', 'rummy'], ['Memorama con premio', 'memorama'], ['Paranoia', 'paranoia'], ['Di 3 en 5', 'tres'], ['Más a fondo', 'fondo']];
  for (const [t, id] of van) { await enMenu(lupe, 'Cambiar de juego'); await lupe.boton(new RegExp('^' + t)).click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' }); await lupe.foto(`X4-${id}-tablet`, 1500); }
});

// ---------------------------------------------------------------- 0.2.5: Rummy 500, Conquián a mano y «Con ayuda»

await caso('rummy 500: tomar, bajar, agregar, equivocarse, cerrar y deber una', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Rummy 500', ['Lupe', 'Ana'], { modo: 'Pareja' }); await ana.ver('Mano 1'); await ana.getByText(/Toma una carta|Le toca a Lupe/).first().waitFor(); assert.equal(await ana.locator('.manita button').count(), 13); await ana.foto('n25-R1-rummy-chico', 1700); await cabe(ana, 'rummy'); await lupe.foto('n25-R1-rummy', 100);
  await ponerMesa(codigo, { turno: 'Lupe', mesa: INGLESAS('7h 2d kc 9d'), monton: INGLESAS('3s 8c jd 4d 6c 10h'), dato: { que: 'tomar', juegos: [], debe: null }, asientos: { Lupe: { cartas: INGLESAS('7s 7c 5h 6h 10s jc') }, Ana: { cartas: INGLESAS('8h qh qs qc 2c 9h') } } });
  const carta = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true }), pozo = (p, n) => p.locator('.ru-pozo').getByRole('button', { name: new RegExp(`^${n}`) });
  await lupe.ver('Saca del mazo, o toca una del pozo.'); assert.equal(await lupe.locator('[data-abre], .manita [data-sirve]').count(), 0, 'sin ayuda no se marca nada'); await pozo(lupe, '2 de diamantes').click(); await lupe.ver('Te llevas 3 y en este turno usas el 2 de diamantes.'); await lupe.foto('n25-R2-rummy-pozo', 400); await lupe.boton('Tomar 3 del pozo').click(); await lupe.ver('Esa no te sirve ahorita.');
  await pozo(lupe, '7 de corazones').click(); await lupe.boton('Tomar 4 del pozo').click(); await lupe.ver('Baja el 7 de corazones'); assert.equal(await lupe.locator('.manita button').count(), 10); await lupe.foto('n25-R3-rummy-debe', 1100); await carta(lupe, '10 de picas').click(); await lupe.boton('Tirar', { exact: true }).click(); await lupe.ver('Primero baja la que tomaste de en medio del pozo.');
  await carta(lupe, '7 de corazones').click(); await lupe.boton('Bajar', { exact: true }).click(); await lupe.ver(/^Eso no es un juego/); await carta(lupe, '10 de picas').click(); await carta(lupe, '5 de corazones').click(); await carta(lupe, '6 de corazones').click(); await lupe.boton('Bajar', { exact: true }).click(); await lupe.ver('Baja juegos o tira una'); await ana.ver('Lupe bajó 3 cartas: +15.'); await lupe.foto('n25-R4-rummy-baje', 900); await lupe.boton('Juntar por número').click(); await lupe.boton('Juntar por palo').waitFor();
  await carta(lupe, '2 de diamantes').click(); await lupe.boton('Tirar', { exact: true }).click(); await ana.ver('Toma una carta'); await ana.foto('n25-R5-rummy-turno-chico', 900); await cabe(ana, 'rummy, mi turno'); await ana.boton('Sacar del mazo').first().click(); await ana.ver('Te salió el 3 de picas.'); await carta(ana, '8 de corazones').click(); await carta(ana, '9 de corazones').click(); await ana.foto('n25-R6-rummy-escogi-chico', 400); await ana.locator('.ru-juego').first().click(); await ana.ver('Baja juegos o tira una'); await lupe.ver('Ana agregó 2 cartas: +10.');
  for (const n of ['Reina de corazones', 'Reina de picas', 'Reina de tréboles']) await carta(ana, n).click(); await ana.boton('Bajar', { exact: true }).click(); await lupe.ver('Ana bajó 3 cartas: +30.'); await carta(ana, '2 de tréboles').click(); await ana.boton('Tirar', { exact: true }).click(); await lupe.ver('Toma una carta'); await lupe.foto('n25-R7-rummy-dos-juegos', 900); await lupe.locator('.ru-mazo').click({ force: true }); await lupe.ver('Te salió el 8 de tréboles.'); await carta(lupe, '8 de tréboles').click(); await lupe.boton('Tirar', { exact: true }).click(); await ana.ver('Toma una carta');
  await ponerMesa(codigo, { asientos: { Ana: { cartas: INGLESAS('10h'), fichas: 300 } } }); await ana.boton('Sacar del mazo').first().click(); await ana.ver(/^Te salió/); await carta(ana, '10 de corazones').click(); await ana.boton('Bajar', { exact: true }).click(); await ana.ver('Baja juegos o tira una'); await ana.locator('.manita button').first().click(); await ana.boton('Tirar', { exact: true }).click(); await ana.ver('¡Ganaste el Rummy!').catch(() => ana.ver('¡Cerraste!')); await ana.foto('n25-R8-rummy-fin-chico', 1500); await lupe.foto('n25-R8-rummy-fin', 100);
});

await caso('rummy 500: ocho personas, muchas cartas y con ayuda', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Rummy 500', ['Lupe', 'Ana', 'Beto'], { empezar: false, ayuda: true }); await llenar(codigo, OCHO.slice(0, 5)); await lupe.boton('Empezar').click(); await ana.ver('Mano 1'); assert.equal(await ana.locator('.manita button').count(), 7); const id = await idDe(codigo, 'Lupe'), otra = await idDe(codigo, 'Ana');
  await ponerMesa(codigo, { turno: 'Ana', mesa: INGLESAS('7h 2d kc 9d 3s 8c jd 4d 6c 10h qs 5c 2s ad'), dato: { que: 'tomar', juegos: [['5h 6h 7h', id], ['js qs ks', otra], ['9s 9h 9c', id], ['3d 4d 5d 6d', otra], ['10s 10c 10d', id]].map(([c, q]) => ({ c: INGLESAS(c), de: c.split(' ').map(() => q) })), debe: null }, asientos: { Ana: { cartas: INGLESAS('2h 2c as 8h 7d kh 4s 4c 3c'), fichas: 125, ronda: 20 } } });
  await ana.ver('Toma una carta'); assert.ok(await ana.locator('.ru-pozo [data-abre]').count() > 0, 'con ayuda se marca lo que sirve del pozo'); await ana.foto('n25-R9-rummy-ocho-chico', 1200); await lupe.foto('n25-R9-rummy-ocho', 100); await sinCortes(ana, 'rummy de ocho'); await ana.boton('Sacar del mazo').first().click(); await ana.ver('Baja juegos o tira una'); await ana.locator('.manita [data-sirve]').first().waitFor(); assert.ok(await ana.locator('.manita button:not([data-sirve])').count() > 0); await ana.locator('.manita').getByRole('button', { name: '8 de corazones', exact: true }).click(); await ana.locator('.ru-juego[data-cabe]').first().waitFor(); await ana.foto('n25-R9-rummy-ayuda-chico', 700);
});

await caso('sin ayuda: nadie dice qué jugar, equivocarse no quita nada, y «Con ayuda» se prende a media partida', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Última carta', ['Lupe', 'Ana', 'Beto'], { empezar: false }); await lupe.ver('Nadie te dice qué jugar. Préndela si alguien apenas aprende.'); await lupe.foto('n25-A1-espera', 700); await lupe.boton(/^Con ayuda/).click(); await lupe.getByRole('switch', { name: /^Con ayuda/ }).waitFor(); await lupe.foto('n25-A2-hoja', 500); await lupe.boton('Cerrar').click(); await lupe.boton('Empezar').click(); await ana.ver('Mano 1 de 3');
  const naipe = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true }), todas = async (p, que) => { assert.equal(await p.locator('.manita button:disabled').count(), 0, que); assert.equal(await p.locator('.manita button:not([data-sirve])').count(), 0, que); };
  await acomodarMesa(codigo, { manos: { Lupe: [12, 18, 52, 96, 100], Ana: [24, 26, 60], Beto: [72, 74, 76, 5] }, arriba: 36, color: 1, turno: 'Lupe' }); await lupe.ver('Pon una del mismo color o número. Si no tienes, toma.'); await naipe(lupe, '3 de Hoja').waitFor(); await todas(lupe, 'última carta'); await lupe.foto('n25-A3-ultima', 900); await naipe(lupe, '3 de Hoja').click(); await lupe.ver('Esa carta no va: tiene que ser del mismo color o número.'); await naipe(lupe, '7 de Corazón').click(); await ana.ver('Te toca');
  await enMenu(lupe, 'Cambiar de juego'); await juegoDe(lupe, 'Burro castigado').click(); await ana.ver('Van').catch(() => {}); await ponerMesa(codigo, { turno: 'Lupe', monton: [21, 33, 5, 8, 12], asientos: { Lupe: { cartas: [9, 14] }, Ana: { cartas: [22, 30, 15, 7] }, Beto: { cartas: [3, 4, 16] } } }); await lupe.ver('Abres tú. Tira la que quieras.'); await naipe(lupe, 'Rey de oros').click(); await ana.ver('Tira una de oros. Si no tienes, toma del montón.'); await todas(ana, 'burro'); await ana.foto('n25-A4-burro-chico', 900);
  await naipe(ana, 'Seis de copas').click(); await ana.ver('Tira una del mismo palo.'); await ana.locator('.mazo').click({ force: true }); await ana.ver('Sí tienes de ese palo. Tírala.'); await naipe(ana, 'Sota de oros').click(); await beto.ver('Te toca');
  await enMenu(lupe, 'Cambiar de juego'); await juegoDe(lupe, 'Presidente').click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' }); await ponerMesa(codigo, { turno: 'Ana', mesa: INGLESAS('9h 9c'), dato: { n: 2, num: 6, quien: await idDe(codigo, 'Lupe'), pila: INGLESAS('9h 9c'), salieron: [], puestos: [], cambio: [] }, asientos: { Lupe: { cartas: INGLESAS('3s 3h 9s'), listo: false }, Ana: { cartas: INGLESAS('4s 4h 10s 10h js'), listo: false }, Beto: { cartas: INGLESAS('5s 6h ks'), listo: false } } });
  await ana.ver('Tira 2 iguales más altas, o pasa.'); await todas(ana, 'presidente'); await naipe(ana, '4 de picas').click(); await naipe(ana, '4 de corazones').click(); await ana.foto('n25-A5-presidente-chico', 700); await ana.locator('.mandos .amarillo').click(); await ana.ver('Tiene que ser más alta que la de la mesa.'); await naipe(ana, '10 de picas').click(); await ana.locator('.mandos .amarillo').click(); await ana.ver('Tira la misma cantidad que hay en la mesa.'); await naipe(ana, '10 de corazones').click(); await ana.locator('.mandos .amarillo').click(); await beto.ver('Te toca');
  await enMenu(lupe, 'Cambiar de juego'); await juegoDe(lupe, 'Conquián').click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' }); await ponerMesa(codigo, { turno: 'Ana', monton: ESPANOLAS('3o 7b 3b 4b'), asientos: { Ana: { cartas: ESPANOLAS('1o 2o 4c 4e 5b 6b 12o 12c') }, Lupe: { cartas: ESPANOLAS('7o 7c 10e 11e 1b 2b 3c 5c') } }, dato: { carta: null, tapada: true, origen: 'monton', de: await idDe(codigo, 'Ana'), quedan: 2, tirar: false, bajadas: {} } });
  await ana.ver('Destapa tu carta'); await lupe.ver('Ana va a destapar'); await ana.foto('n25-A6-conquian-tapada-chico', 900); await cabe(ana, 'conquián, sin destapar'); await ana.boton('Destapa tu carta').click(); await ana.ver('Si te sirve, escoge las tuyas que van con ella. Si no, déjala pasar.'); await todas(ana, 'conquián'); await ana.foto('n25-A7-conquian-destape-chico', 1000); await cabe(ana, 'conquián, sin ayuda'); await naipe(ana, 'As de oros').click(); await naipe(ana, 'Rey de oros').click(); await ana.locator('.mandos .amarillo').click(); await ana.ver(/^Eso no es un juego/); await naipe(ana, 'Rey de oros').click(); await naipe(ana, 'Dos de oros').click(); await ana.boton('Bajar 3 cartas').click(); await ana.ver('Bajaste juego. Ahora tira una.'); await naipe(ana, 'Rey de copas').click(); await lupe.ver('La tiró Ana');
  await enMenu(lupe, 'Cambiar de juego'); await juegoDe(lupe, 'Lotería').click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' }); await ana.ver('Corre y se va corriendo…'); await atrasarMesa(codigo, 24); await ana.ver(/^Van [567] de 54/); await ana.boton('¡Lotería!').click(); await ana.ver('Cantaste en falso'); await beto.ver('Ana cantó en falso'); await ana.boton(/^Espera [123] cartas?$/).waitFor(); await ana.foto('n25-A8-loteria-falso-chico', 500); await cabe(ana, 'lotería, en falso'); await atrasarMesa(codigo, 20); await ana.boton('¡Lotería!').waitFor();
  await enMenu(ana, /^Con ayuda/); await ana.getByRole('switch', { name: /^Con ayuda/ }).click(); await ana.waitForFunction(() => document.querySelector('dialog[open] [role=switch]').checked); await ana.boton('Cerrar').click(); await ana.ver('Junta 4 en línea, en esquinas o en el centro.'); await lupe.ver('Junta 4 en línea, en esquinas o en el centro.'); await enMenu(lupe, 'Cómo se juega'); await lupe.ver('Van con ayuda: el juego marca lo que puedes jugar.');
});

await caso('invitar con un toque: los de antes, les sale al abrir, entran directo, "Ahora no" y no recibir más', async () => {
  const lupe = await celular('Lupe', { tam: 'chico' }), ana = await celular('Ana'), beto = await celular('Beto', { tam: 'chico' }), invita = p => p.getByText('Lupe te invita a jugar').waitFor({ timeout: 20000 }); // la entrada pregunta cada 15 segundos
  const codigo = await crearSala(lupe, { juego: 'Yo nunca', modo: 'Amigos' }); assert.equal(await lupe.getByText('Con quienes ya jugaste').count(), 0, 'la primera vez no hay a quién');
  for (const p of [ana, beto]) await entrar(p, codigo); await lupe.boton('Empezar').click(); await ana.boton('Yo sí').waitFor(); await ana.goto(DIR); await beto.goto(DIR); await ana.ver('Tus salas');
  const c2 = await crearSala(lupe, { juego: 'El Impostor', modo: 'Amigos' }); await lupe.ver('Con quienes ya jugaste'); await lupe.locator('.tira-gente button').nth(1).waitFor(); await lupe.boton('Invitar a Ana').scrollIntoViewIfNeeded(); await lupe.foto('V1-invitar-chico', 700);
  await lupe.boton('Invitar a Ana').click(); await lupe.getByText('Falta que entre').waitFor(); await lupe.ver('Ana la va a ver cuando abra Zafo. Si urge, mándale el enlace.'); await lupe.foto('V2-invitada-chico', 700);
  assert.ok(await lupe.boton('Ana: Invitación enviada').isDisabled());
  // A Ana le sale sola en la entrada y entra sin escribir nada, con el nombre que ya usa.
  await invita(ana); await ana.ver(/El Impostor · Hay 1 persona esperando/); await ana.foto('V3-te-invitan', 600); await ana.boton('Entrar', { exact: true }).click(); await ana.ver('Pasa el código'); await ana.ver('Ana (tú)'); assert.equal(new URL(ana.url()).searchParams.get('sala'), c2);
  await lupe.boton('Sacar a Ana').waitFor(); await lupe.getByText('Falta que entre').waitFor({ state: 'detached' });
  // Beto dice que ahorita no: a Lupe se le dice, y la invitación ya no le vuelve a salir.
  await lupe.boton('Invitar a Beto').click(); await invita(beto); await beto.foto('V4-te-invitan-chico', 600); await beto.boton('Ahora no').click(); await beto.getByText('Lupe te invita a jugar').waitFor({ state: 'detached' }); await lupe.getByText('Ahorita no puede').first().waitFor(); await lupe.foto('V5-ahorita-no-chico', 500);
  await beto.reload(); await beto.ver('Tus salas'); await beto.waitForTimeout(600); assert.equal(await beto.getByText('Lupe te invita a jugar').count(), 0);
  // El enlace de una sala a la que ya lo invitaron también entra directo.
  const c3 = await crearSala(lupe, { juego: 'Yo nunca', modo: 'Amigos' }); await lupe.boton('A todos los de la última vez').click(); await lupe.locator('.por-llegar').nth(1).waitFor(); await ana.goto(`${DIR}?sala=${c3}`); await ana.ver('Ana (tú)'); await ana.ver('Pasa el código');
  await beto.goto(DIR); await invita(beto); await beto.boton('No recibir más de Lupe').click(); await beto.getByText('Lupe te invita a jugar').waitFor({ state: 'detached' });
  // Ya jugando, desde el menú: el enlace y la misma lista. Quitar a alguien lo saca de ahí.
  await lupe.boton('Empezar').click(); await lupe.boton('Yo sí').waitFor(); await enMenu(lupe, /^Invitar a más/); await lupe.locator('.lista-gente li').nth(1).waitFor(); await lupe.foto('V6-invitar-menu-chico', 600); await lupe.boton('Quitar a Beto de tu lista').click(); await lupe.waitForFunction(() => document.querySelectorAll('.lista-gente li').length === 1); await lupe.boton('Cerrar').click();
  // Un juego de pareja caliente: no se dice cuál es.
  const c4 = await crearSala(lupe, { juego: 'Calientes', modo: 'Pareja' }); await ana.goto(DIR); await lupe.boton('Invitar a Ana').click(); await invita(ana); const dice = await ana.locator('.te-invitan').innerText(); assert.ok(!/calient/i.test(dice), dice); await ana.boton('Entrar', { exact: true }).click(); await ana.ver('Pasa el código'); assert.equal(new URL(ana.url()).searchParams.get('sala'), c4);
});

await caso('historial: quién gana más, en qué es mejor cada quien, las últimas partidas, sin sala y borrarlo', async () => {
  const lupe = await celular('Lupe', { tam: 'chico' }), ana = await celular('Ana'); await lupe.goto(DIR); await lupe.boton(/^Historial/).click(); await lupe.ver('Todavía no hay partidas'); await lupe.foto('V7-historial-vacio-chico', 400); await lupe.boton('Volver').click(); await lupe.boton(/^Cómo se juega/).waitFor();
  const gana = async (codigo, n) => { await db.sql('update public.mdu_jugadores set puntos=case when nombre=$2 then 9 else 4 end where sala_id=(select id from public.mdu_salas where codigo=$1)', [codigo, n]); await db.sql(`update public.mdu_salas set estado='terminada',rev=rev+1 where codigo=$1`, [codigo]); };
  const una = await crearSala(lupe, { juego: 'Yo nunca', modo: 'Amigos' }); await entrar(ana, una); await lupe.boton('Empezar').click(); await ana.boton('Yo sí').waitFor(); await gana(una, 'Ana'); await ana.boton('Presumir').waitFor();
  const dos = await crearSala(lupe, { juego: 'El Impostor', modo: 'Amigos' }); await db.sql(`update public.mdu_salas set tipo='conoces' where codigo=$1`, [dos]); await entrar(ana, dos); await lupe.boton('Empezar').click(); await ana.ver(/Ronda 1/i).catch(() => {}); await gana(dos, 'Lupe');
  const tres = await crearSala(lupe, { juego: 'Yo nunca', modo: 'Amigos' }); await entrar(ana, tres); await lupe.boton('Empezar').click(); await ana.boton('Yo sí').waitFor(); await gana(tres, 'Ana'); await ana.boton('Presumir').waitFor();
  // Aunque borren la sala, lo jugado se queda.
  await db.sql('delete from public.mdu_salas where codigo=$1', [una]);
  await lupe.goto(DIR); await lupe.boton(/^Historial/).click(); await lupe.ver('Quién gana más'); await lupe.ver('Ganó 2 de 3 juegos'); await lupe.ver('Ganaste 1 de 3 juegos'); await lupe.ver('Lo suyo: Yo nunca'); await lupe.ver('Las últimas partidas'); assert.equal(await lupe.locator('.partidas li').count(), 3); await lupe.ver('Hoy'); await lupe.foto('V8-historial-chico', 500);
  await lupe.locator('.partidas li').last().scrollIntoViewIfNeeded(); await lupe.foto('V9-historial-partidas-chico', 400);
  await ana.goto(`${DIR}?historial`); await ana.ver('Ganaste 2 de 3 juegos'); await ana.foto('V8-historial', 600); await ana.goBack().catch(() => {});
  await lupe.goto(`${DIR}?sala=${tres}`); await lupe.boton('Presumir').waitFor(); await enMenu(lupe, /^Historial/); await lupe.ver('Entre quienes están aquí'); await lupe.ver('Ganó 2 de 3 juegos'); await lupe.foto('V10-historial-sala-chico', 600); await lupe.boton('Cerrar').click();
  await lupe.goto(`${DIR}?historial`); await lupe.boton('Borrar mi historial').click(); await lupe.ver('¿Borrar tu historial?'); await lupe.foto('V11-borrar-historial-chico', 500); await lupe.boton('Mejor no').click(); await lupe.boton('Borrar mi historial').click(); await lupe.boton('Sí, borrar').click(); await lupe.ver('Todavía no hay partidas');
  await ana.goto(`${DIR}?historial`); await ana.ver('Ganaste 2 de 3 juegos'); assert.equal(await ana.getByText('Lupe').count(), 0, 'a quien se borró ya no se le nombra');
});

await caso('el dorso: se escoge en la entrada, se ve en las cartas tapadas y se queda', async () => {
  const lupe = await celular('Lupe', { tam: 'chico' }); await lupe.goto(DIR); await lupe.boton(/^El dorso de tus cartas/).click(); await lupe.getByRole('dialog').waitFor(); await lupe.foto('V12-dorsos-chico', 600);
  for (const d of ['Rayas', 'Papel picado', 'Escamas', 'Oro', 'Talavera']) await lupe.boton(d, { exact: true }).click(); await lupe.boton('Cerrar').click(); await lupe.ver(/Talavera\. Solo cambia en tu celular/); assert.equal(await lupe.evaluate(() => document.documentElement.dataset.dorso), 'talavera');
  await lupe.reload(); await lupe.boton(/^Talavera|^El dorso de tus cartas/).waitFor(); assert.equal(await lupe.evaluate(() => document.documentElement.dataset.dorso), 'talavera');
  const codigo = await crearSala(lupe, { juego: 'Última carta', modo: 'Amigos' }), ana = await celular('Ana'); await entrar(ana, codigo); await lupe.boton('Empezar').click(); await lupe.locator('.naipe').first().waitFor(); await lupe.foto('V13-dorso-ultima-chico', 2500); await ana.foto('V13-dorso-ultima', 300);
});

// ------------------------------------------------------------------ 2.4: cuánto dura, la voz, la letra grande y las opiniones
/** Cambia la voz del celular por una que apunta lo que dice. */
const conVoz = p => p.addInitScript(() => {
  window.dicho = [];
  class Frase { constructor(t) { this.text = t; } }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Frase, configurable: true });
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'en-US' }, { lang: 'es_MX' }], cancel() {}, speak(x) { window.dicho.push(x.text); } }, configurable: true });
});
const dijo = p => p.evaluate(() => window.dicho.splice(0));
const llave = (p, t) => p.getByRole('switch', { name: new RegExp('^' + t) });
await caso('cuánto dura: se escoge al crear, se cambia entre todos y a medio juego, y el celular se acuerda', async () => {
  const ana = await celular('Ana', { tam: 'chico' }), beto = await celular('Beto'); await ana.goto(DIR); await ana.boton('Crear una sala').click();
  await juegoDe(ana, 'Clásico').click(); await ana.getByLabel('¿Cómo te dicen?').waitFor(); await ana.boton('Una semana').waitFor(); assert.equal(await ana.boton('Corta').count(), 0, 'el Clásico tiene sus días'); await ana.boton('Volver').click();
  await juegoDe(ana, 'Yo nunca').click(); await ana.getByLabel('¿Cómo te dicen?').fill('Ana'); assert.equal(await ana.boton('Normal').getAttribute('aria-pressed'), 'true'); await ana.boton('Corta').click(); await ana.boton('Corta').scrollIntoViewIfNeeded(); await ana.foto('n24-A1-crear-chico', 500); await ana.boton('Crear sala').click(); await ana.ver('Pasa el código');
  await ana.ver('Corta: 8 cartas'); await ana.foto('n24-A2-espera-chico', 700); const codigo = (await ana.locator('.codigo-grande').textContent()).trim(); await entrar(beto, codigo); await beto.boton(/^Cuánto dura/).click(); await beto.boton(/^Larga\s*25 cartas/).waitFor(); assert.equal(await beto.boton(/^Corta/).getAttribute('aria-pressed'), 'true');
  await beto.foto('n24-A3-hoja', 500); await beto.boton(/^Larga/).click(); await ana.ver('Larga: 25 cartas'); await beto.boton('Listo', { exact: true }).click(); await ana.boton('Empezar').click(); await ana.ver('1 de 25');
  await enMenu(ana, /^Cuánto dura/); await ana.foto('n24-A4-hoja-chico', 500); await ana.boton(/^Corta/).click(); await beto.ver('1 de 8'); await ana.boton('Listo', { exact: true }).click(); await ana.ver('1 de 8');
  await enMenu(beto, /^Cómo se juega/); await beto.ver(/Esta partida es de 8 cartas/); await beto.boton('Cerrar').click();
  assert.equal(await beto.evaluate(() => localStorage.getItem('mdu_largo')), '1'); assert.equal(await ana.evaluate(() => localStorage.getItem('mdu_largo')), '-1');
  // Se cuenta que empezó, sin decir de quién.
  assert.deepEqual((await db.sql(`select tipo,donde,empezadas,gente from public.mdu_uso where tipo='nunca' and donde='sala' and largo=1`))[0], { tipo: 'nunca', donde: 'sala', empezadas: 1, gente: 2 });
});
await caso('un solo celular: cuánto dura, y se cuentan las partidas cuando hay cuenta e internet', async () => {
  const ana = await celular('Ana', { tam: 'chico' }); await mandaCel(ana, '-24'); await ana.boton(/^Yo nunca/).click(); await apuntar(ana, ['Ana', 'Beto', 'Caro']); await ana.boton(/^Corta\s*8 cartas/).click(); await ana.boton(/^Corta/).scrollIntoViewIfNeeded(); await ana.foto('n24-B1-gente-chico', 500); await ana.boton('Empezar').click(); await ana.ver('1 de 8');
  for (let i = 1; i < 8; i++) { await ana.boton('Nadie').click(); await ana.ver(`${i + 1} de 8`); } await ana.boton('Nadie').click(); await ana.boton('Jugar otra vez').waitFor(); await ana.foto('n24-B2-final-chico', 1200);
  const van = () => ana.evaluate(() => JSON.parse(localStorage.getItem('mdu_cuentas') ?? '[]').map(c => [c.t, c.l, c.q, c.g, c.p])); assert.deepEqual(await van(), [['nunca', -1, 'empezo', 3, 0], ['nunca', -1, 'acabo', 3, 0]], 'sin cuenta se quedan en el celular');
  await ana.boton('Jugar otra vez').click(); await ana.ver('1 de 8'); await ana.boton('Nadie').click(); await ana.boton('Nadie').click(); await ana.boton('Volver').click(); await ana.boton('Terminar y ver quién ganó').click(); await ana.boton('Otro juego').click(); assert.deepEqual((await van()).slice(2), [['nunca', -1, 'empezo', 3, 0], ['nunca', -1, 'dejo', 3, 25]]);
  await crearSala(ana, { juego: 'Yo nunca', modo: 'Amigos' }); await ana.goto(DIR); await ana.waitForFunction(() => !localStorage.getItem('mdu_cuentas'));
  assert.deepEqual((await db.sql(`select sum(empezadas)::int e,sum(acabadas)::int a,sum(dejadas)::int d,sum(gente)::int g,sum(avance)::int v from public.mdu_uso where tipo='nunca' and donde='celular' and largo=-1`))[0], { e: 2, a: 1, d: 1, g: 6, v: 25 });
});
await caso('leer en voz alta: dice la pregunta de todos, nunca lo secreto, y solo en el celular que lo prende', async () => {
  const gente = []; for (const [i, n] of ['Ana', 'Beto', 'Caro'].entries()) { const p = await celular(n, { tam: i === 1 ? 'chico' : 'grande' }); await conVoz(p); gente.push(p); } const [ana, beto, caro] = gente;
  const codigo = await crearSala(ana, { juego: 'Yo nunca', modo: 'Amigos' }); await entrar(beto, codigo); await entrar(caro, codigo); 
  await abrirMenu(beto); await llave(beto, 'Leer en voz alta').scrollIntoViewIfNeeded(); await beto.foto('n24-C1-menu-chico', 500); await llave(beto, 'Leer en voz alta').check(); assert.deepEqual(await dijo(beto), ['Listo. Yo leo las preguntas.']); await beto.boton('Cerrar').click();
  await ana.boton('Empezar').click(); await beto.ver('1 de 15'); await beto.waitForFunction(() => window.dicho.length); const texto = (await beto.locator('.tarjeta-texto').textContent()).trim(); assert.deepEqual(await dijo(beto), [texto]); assert.deepEqual(await dijo(ana), [], 'los demás celulares se quedan callados');
  await beto.boton('Leerla otra vez').click(); assert.deepEqual(await dijo(beto), [texto]); assert.equal(await ana.boton('Leerla otra vez').count(), 0); await beto.foto('n24-C2-nunca-chico', 700);
  // El Impostor: la palabra no se dice.
  const otra = await crearSala(beto, { juego: 'El Impostor', modo: 'Amigos' }); await entrar(ana, otra); await entrar(caro, otra); await dijo(beto); await beto.boton('Empezar').click(); await beto.ver('1 de 5'); await beto.waitForTimeout(1200); assert.deepEqual(await dijo(beto), []); assert.equal(await beto.boton('Leerla otra vez').count(), 0);
  // Pregunta o reto, y se apaga.
  const reto = await crearSala(beto, { juego: 'Pregunta o reto', modo: 'Amigos' }); await entrar(ana, reto); await beto.boton('Empezar').click(); await beto.waitForTimeout(900); await ((await beto.boton(/^Pregunta/).count()) ? beto : ana).boton(/^Pregunta/).click(); await beto.waitForFunction(() => window.dicho.length); await beto.foto('n24-C3-reto-chico', 900); assert.equal((await dijo(beto))[0], (await beto.locator('.escena .carta-texto').first().textContent()).trim());
  await abrirMenu(beto); await llave(beto, 'Leer en voz alta').uncheck(); await beto.boton('Cerrar').click(); assert.equal(await beto.boton('Leerla otra vez').count(), 0);
});
if (!process.env.MDU_LETRA) await caso('letra grande: cambia en todo el celular, se queda guardada y nada se corta', async () => {
  const ana = await celular('Ana', { tam: 'chico' }), beto = await celular('Beto'); await ana.goto(DIR); const mide = q => ana.locator(q).first().evaluate(e => parseFloat(getComputedStyle(e).fontSize)); const antes = await mide('.renglon-texto small');
  await llave(ana, 'Letra grande').check(); assert.ok(Math.abs(await mide('.renglon-texto small') / antes - 1.2) < 0.01); await llave(ana, 'Letra grande').scrollIntoViewIfNeeded(); await ana.foto('n24-D1-entrada-chico', 400); await ana.reload(); await llave(ana, 'Letra grande').waitFor(); assert.ok(await llave(ana, 'Letra grande').isChecked()); await ana.foto('n24-D1b-entrada-chico', 400);
  await ana.boton('Crear una sala').click(); await ana.foto('n24-D2-juegos-chico', 600); await juegoDe(ana, '¿Me conoces?').click(); await ana.getByLabel('¿Cómo te dicen?').waitFor(); await ana.foto('n24-D3-crear-chico', 500); await ana.goto(DIR);
  const codigo = await crearSala(ana, { juego: 'Yo nunca', modo: 'Amigos' }); await entrar(beto, codigo); await ana.foto('n24-D4-espera-chico', 500); await ana.boton('Empezar').click(); await ana.ver('1 de 15'); await ana.foto('n24-D5-nunca-chico', 700); await abrirMenu(ana); await ana.foto('n24-D6-menu-chico', 500); await ana.boton('Cerrar').click(); assert.equal(await beto.evaluate(() => document.documentElement.dataset.letra ?? ''), '', 'es de ese celular');
});
await caso('opinión: una cara y unas palabras, llega sin nombre, y cómo va Zafo solo lo ve quien lo hizo', async () => {
  web.ajustes.google = true; const ana = await celular('Ana', { tam: 'chico' }); await ana.goto(DIR); await sinOferta(ana); await ana.boton(/^Danos tu opinión/).click(); assert.ok(await ana.boton('Escoge una cara').isDisabled()); await ana.boton('Me gustó', { exact: true }).click(); await ana.getByLabel('Cuéntanos más, si quieres').fill('Me gusta jugar con mi familia.'); await ana.foto('n24-E1-opinion-chico', 500); await ana.boton('Mandar', { exact: true }).click(); await ana.ver('Ya nos llegó. Con esto sabemos qué mejorar.'); await ana.foto('n24-E2-gracias-chico', 400); await ana.boton('Listo', { exact: true }).click();
  const [o] = await db.sql('select * from public.mdu_opiniones order by id desc limit 1'); assert.equal(o.cara, 3); assert.equal(o.texto, 'Me gusta jugar con mi familia.'); assert.equal(o.tipo, null); assert.deepEqual(Object.keys(o).sort(), ['cara', 'dia', 'id', 'texto', 'tipo', 'version']);
  await conGoogle(ana, 'ana@ejemplo.com'); await ana.ver('Entraste como ana@ejemplo.com'); await ana.locator('.ficha-cuenta').click(); await ana.getByRole('heading', { name: 'Tu perfil' }).waitFor(); await ana.waitForTimeout(600); assert.equal(await ana.boton(/^Cómo va Zafo/).count(), 0, 'a los demás no les sale'); await ana.boton('Listo', { exact: true }).click();
  await db.sql(`insert into private.mdu_duenos select id from auth.users where email='ana@ejemplo.com' on conflict do nothing`); await db.sql(`insert into public.mdu_uso(dia,tipo,donde,largo,empezadas,acabadas,dejadas,gente,avance) select (now() at time zone 'America/Mexico_City')::date,* from (values ('impostor','sala',0,14,11,2,70,90),('loteria','sala',1,9,4,5,45,210),('basta','sala',-1,3,0,0,12,0),('mimica','celular',0,6,5,1,30,40)) v on conflict do nothing`);
  await ana.locator('.ficha-cuenta').click(); await ana.boton(/^Cómo va Zafo/).waitFor(); await ana.foto('n24-E3-perfil-chico', 500); await ana.boton(/^Cómo va Zafo/).click(); await ana.ver('Me gusta jugar con mi familia.'); await ana.foto('n24-E4-como-va-chico', 600); await ana.getByRole('heading', { name: 'Qué tan largas las escogen' }).scrollIntoViewIfNeeded(); await ana.foto('n24-E5-como-va-chico', 300); await ana.boton('Listo', { exact: true }).scrollIntoViewIfNeeded(); await ana.foto('n24-E6-como-va-chico', 300); await ana.boton('7 días', { exact: true }).click(); await ana.ver('El Impostor'); web.ajustes.google = false;
});

// ---------------------------------------------------------------- 0.2.6: llevar las cartas con el dedo y tu color

/** Lleva algo con el dedo, de verdad: toca, se mueve por pasos y suelta. Con `antes` se mira a medio camino. Al final no queda nada en el aire. */
async function lleva(p, de, a, { antes, regresa = false, queda = false } = {}) {
  p.cdp ??= await p.context().newCDPSession(p); await de.waitFor(); await p.waitForTimeout(450); const centro = async l => { const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = await centro(de), [X, Y] = Array.isArray(a) ? a : await centro(a);
  const ev = (type, px, py) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] });
  await ev('touchStart', x, y); for (let k = 1; k <= 10; k++) { await ev('touchMove', x + ((X - x) * k) / 10, y + ((Y - y) * k) / 10); await p.waitForTimeout(18); }
  await p.locator('.en-mano').waitFor({ timeout: 3000 }); await p.waitForTimeout(160); await antes?.(); await ev('touchEnd'); if (queda) return;
  await p.waitForFunction(() => !document.querySelector('.en-mano, .se-fue, [data-suelta], [data-arrastra]'), null, { timeout: 6000 });
  if (regresa) assert.ok(await de.isVisible());
}
const enElAire = p => p.locator('.en-mano > div').count(), enLaMano = p => p.locator('.manita button').count();

await caso('con el dedo: última carta, fuera de lugar, la que no va, la buena, escoger color y tomar', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Última carta', ['Lupe', 'Ana', 'Beto']); await ana.ver('Mano 1 de 3'); const naipe = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true });
  await acomodarMesa(codigo, { manos: { Lupe: [12, 18, 52, 96, 100], Ana: [24, 26, 60], Beto: [72, 74, 76, 5] }, arriba: 36, color: 1, turno: 'Ana' }); await ana.ver('Te toca');
  const d = ana.locator('.descarte'); await lleva(ana, naipe(ana, '2 de Luna'), [180, 620], { regresa: true }); assert.equal(await enLaMano(ana), 3); await ana.oye();
  await lleva(ana, naipe(ana, '7 de Hoja'), d, { antes: async () => { assert.equal(await enElAire(ana), 1); assert.equal(await ana.locator('.descarte[data-encima]').count(), 1); await ana.foto('n26-D1-ultima-en-el-dedo-chico'); } });
  await beto.ver('Te toca'); await beto.ver('Ana puso 7 de Hoja.'); assert.equal(await enLaMano(ana), 2); assert.ok((await ana.oye()).includes('escoge'));
  await lleva(beto, naipe(beto, '3 de Corazón').or(naipe(beto, '1 de Sol')).first(), beto.locator('.descarte'), { regresa: true }); await beto.ver('Esa carta no va: tiene que ser del mismo color o número.'); assert.equal(await enLaMano(beto), 4);
  await lleva(beto, beto.locator('.monton'), beto.locator('.manita'), { antes: () => beto.foto('n26-D2-ultima-tomar') }); await beto.waitForFunction(() => document.querySelectorAll('.manita button').length === 5);
  await acomodarMesa(codigo, { manos: { Lupe: [12, 18, 52, 96, 100], Ana: [24, 26, 60], Beto: [72, 74, 76, 5] }, arriba: 36, color: 1, turno: 'Lupe' }); await lupe.ver('Te toca');
  // La que cambia de color espera en la mesa mientras se escoge; si se arrepiente, regresa.
  const suelta = async () => { await lleva(lupe, naipe(lupe, 'Cambia color'), lupe.locator('.descarte'), { queda: true }); await lupe.ver('¿Qué color sigue?'); assert.equal(await enElAire(lupe), 1); };
  await lupe.waitForTimeout(500); await suelta(); await lupe.foto('n26-D3-ultima-color', 400); await lupe.keyboard.press('Escape'); await lupe.waitForFunction(() => !document.querySelector('.en-mano, .se-fue')); assert.equal(await enLaMano(lupe), 5);
  await lupe.waitForTimeout(400); await suelta(); await lupe.getByRole('dialog').getByRole('button', { name: 'Hoja' }).click(); await ana.ver('Te toca'); await ana.ver(/Lupe puso Cambia color/); await lupe.waitForFunction(() => !document.querySelector('.en-mano, .se-fue')); assert.equal(await enLaMano(lupe), 4);
  // Tocarlas sigue igual.
  await naipe(ana, '7 de Hoja').click(); await beto.ver('Te toca');
});

await caso('con el dedo: burro, presidente, mentirosa y conquián', async () => {
  const { gente: [lupe, ana, beto], codigo } = await grupo('Burro castigado', ['Lupe', 'Ana', 'Beto']); const naipe = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true }), otro = async n => { await enMenu(lupe, 'Cambiar de juego'); await juegoDe(lupe, n).click(); await lupe.getByRole('dialog').waitFor({ state: 'detached' }); };
  await ponerMesa(codigo, { turno: 'Lupe', monton: [21, 33, 5, 8, 12], asientos: { Lupe: { cartas: [9, 14] }, Ana: { cartas: [22, 30, 15] }, Beto: { cartas: [3, 4, 16] } } }); await lupe.ver('Abres tú. Tira la que quieras.');
  await lleva(lupe, naipe(lupe, 'Rey de oros'), lupe.locator('.burro-pano')); await ana.ver('Tira una de oros. Si no tienes, toma del montón.'); await lleva(ana, ana.locator('.monton.mazo'), ana.locator('.manita'), { antes: () => ana.foto('n26-D4-burro-tomar-chico') }); await ana.waitForFunction(() => document.querySelectorAll('.manita button').length > 3);
  await otro('Presidente'); await ponerMesa(codigo, { turno: 'Ana', mesa: INGLESAS('9h 9c'), dato: { n: 2, num: 6, quien: await idDe(codigo, 'Lupe'), pila: INGLESAS('9h 9c'), salieron: [], puestos: [], cambio: [] }, asientos: { Lupe: { cartas: INGLESAS('3s 3h 9s'), listo: false }, Ana: { cartas: INGLESAS('4s 4h 10s 10h js'), listo: false }, Beto: { cartas: INGLESAS('5s 6h ks'), listo: false } } });
  await ana.ver('Tira 2 iguales más altas, o pasa.'); const pano = ana.locator('.presidente-pano'); await lleva(ana, naipe(ana, '10 de picas'), pano, { regresa: true }); await ana.ver('Tira la misma cantidad que hay en la mesa.'); await naipe(ana, '10 de picas').click();
  await lleva(ana, naipe(ana, '10 de corazones'), pano, { antes: async () => { assert.equal(await enElAire(ana), 2, 'se van las dos'); await ana.foto('n26-D5-presidente-dos-chico'); } }); await beto.ver('Te toca'); assert.equal(await enLaMano(ana), 3);
  await otro('Mentirosa'); await ponerMesa(codigo, { turno: 'Ana', asientos: { Lupe: { cartas: [0, 1, 2] }, Ana: { cartas: [3, 4, 5, 6, 7] }, Beto: { cartas: [8, 9, 10] } } }); await ana.ver('Te toca'); const quedan = await enLaMano(ana); await ana.locator('.manita button').nth(0).click(); await lleva(ana, ana.locator('.manita button').nth(2), ana.locator('.mentirosa-pano'), { antes: async () => { assert.equal(await enElAire(ana), 2); await ana.foto('n26-D6-mentirosa-chico'); } }); await ana.waitForFunction(n => document.querySelectorAll('.manita button').length === n - 2, quedan);
  await otro('Conquián'); await ponerMesa(codigo, { turno: 'Ana', monton: ESPANOLAS('3o 7b 3b 4b'), asientos: { Ana: { cartas: ESPANOLAS('1o 2o 4c 4e 5b 6b 12o 12c') }, Lupe: { cartas: ESPANOLAS('7o 7c 10e 11e 1b 2b 3c 5c') } }, dato: { carta: null, tapada: true, origen: 'monton', de: await idDe(codigo, 'Ana'), quedan: 2, tirar: false, bajadas: {} } });
  await ana.ver('Destapa tu carta'); const sale = ana.locator('.conquian-sale'); await lleva(ana, ana.locator('.monton-quedan'), sale); await ana.ver('Si te sirve, escoge las tuyas que van con ella. Si no, déjala pasar.');
  // De una en una se quedan escogidas; ya con las dos, se bajan juntas.
  await lleva(ana, naipe(ana, 'As de oros'), sale, { regresa: true }); assert.equal(await ana.locator('.manita [data-voy]').count(), 1); await naipe(ana, 'Dos de oros').click(); await lleva(ana, naipe(ana, 'Dos de oros'), sale, { antes: () => ana.foto('n26-D7-conquian-chico') }); await ana.ver('Bajaste juego. Ahora tira una.');
  await lleva(ana, naipe(ana, 'Rey de copas'), sale); await lupe.ver('La tiró Ana');
});

await caso('con el dedo y por persona: rummy 500', async () => {
  const { gente: [lupe, ana], codigo } = await grupo('Rummy 500', ['Lupe', 'Ana'], { modo: 'Pareja' }); await ana.ver('Mano 1'); const carta = (p, n) => p.locator('.manita').getByRole('button', { name: n, exact: true }), id = await idDe(codigo, 'Lupe');
  await ponerMesa(codigo, { turno: 'Ana', mesa: INGLESAS('7h 2d kc 9d'), monton: INGLESAS('3s 8c jd 4d 6c 10h'), dato: { que: 'tomar', juegos: [{ c: INGLESAS('5h 6h 7s'.replace('7s', '4h')).sort((a, b) => a - b), de: [id, id, id] }], debe: null }, asientos: { Lupe: { cartas: INGLESAS('7s 7c 10s jc') }, Ana: { cartas: INGLESAS('kh ks qs qc 2c 9h as') } } });
  await ana.ver('Toma una carta'); assert.deepEqual(await ana.locator('.ru-de h2').allInnerTexts(), ['Lupe']);
  // Del pozo se vienen todas las de encima, y esa se queda debiendo.
  await lleva(ana, ana.locator('.ru-pozo button').nth(2), ana.locator('.manita'), { antes: async () => { assert.equal(await enElAire(ana), 2); await ana.foto('n26-D8-rummy-pozo-chico'); } }); await ana.ver('Baja el rey de tréboles'); assert.equal(await enLaMano(ana), 9);
  await lleva(ana, carta(ana, '2 de tréboles'), ana.locator('.ru-pozo'), { regresa: true }); await ana.ver('Primero baja la que tomaste de en medio del pozo.');
  const mesa = ana.locator('.ru-juegos'); await carta(ana, 'Rey de tréboles').click(); await carta(ana, 'Rey de corazones').click(); await lleva(ana, carta(ana, 'Rey de picas'), mesa, { antes: () => ana.foto('n26-D9-rummy-bajar-chico') }); await ana.ver('Baja juegos o tira una'); await lupe.ver('Ana bajó 3 cartas: +30.');
  assert.deepEqual(await ana.locator('.ru-de h2').allInnerTexts(), ['Lupe', 'Tú']); assert.deepEqual(await lupe.locator('.ru-de h2').allInnerTexts(), ['Ana', 'Tú']); assert.deepEqual(await ana.locator('.ru-juego').evaluateAll(l => l.map(e => e.dataset.i)), ['0', '1']);
  assert.ok(await ana.locator('.ru-juego > span').first().evaluate(e => parseFloat(getComputedStyle(e).borderBottomWidth)) >= 6, 'la línea de color es más gruesa'); await ana.foto('n26-R1-rummy-por-persona-chico', 800); await lupe.foto('n26-R1-rummy-por-persona', 100); await cabe(ana, 'rummy por persona');
  await lleva(ana, carta(ana, '2 de tréboles'), ana.locator('.ru-juego').first(), { regresa: true }); await ana.ver(/no queda/); await lleva(ana, carta(ana, '2 de tréboles'), ana.locator('.ru-pozo')); await lupe.ver('Toma una carta');
  await lleva(lupe, lupe.locator('.ru-mazo'), lupe.locator('.manita')); await lupe.ver(/^Te salió/); assert.equal(await enLaMano(lupe), 5);
});

await caso('tu color: se escoge en los ajustes, así te ven todos, y si otra persona llegó antes con ese te toca uno parecido', async () => {
  const lupe = await celular('Lupe', { tam: 'chico' }), ana = await celular('Ana'), beto = await celular('Beto'), fondo = (p, n) => p.locator('.gente li', { hasText: n }).locator('.cara').first().evaluate(e => getComputedStyle(e).backgroundColor), ROJO = 'rgb(255, 74, 92)', AZUL = 'rgb(77, 141, 255)';
  await lupe.goto(DIR); await lupe.boton(/^Tu color/).click(); assert.equal(await lupe.locator('.colores-mios button').count(), 12); await lupe.ver('Escoge tu favorito y con ese sales en todos los juegos.'); await lupe.boton('Rojo', { exact: true }).click(); await lupe.ver('Con este sales en todos los juegos.'); await lupe.foto('n26-C1-tu-color-chico', 500); await lupe.boton('Cerrar').click(); await lupe.boton(/^Tu color/).getByText('Rojo').waitFor();
  const codigo = await crearSala(lupe, { juego: 'Yo nunca', modo: 'Amigos' }); await entrar(ana, codigo); await entrar(beto, codigo); await ana.waitForFunction(r => getComputedStyle(document.querySelector('.gente li .cara')).backgroundColor === r, ROJO); assert.equal(await fondo(beto, 'Lupe'), ROJO);
  // Ana también quiere el rojo: se lo queda Lupe, que llegó antes.
  await ana.boton(/^Cambiar tu cara y tu color/).click(); await ana.boton('Rojo', { exact: true }).click(); await ana.ver('Lupe llegó antes con el rojo. En esta sala sales con el naranja.'); await ana.foto('n26-C2-ya-lo-trae', 600); await ana.boton('Cerrar').click(); await beto.waitForFunction(() => getComputedStyle([...document.querySelectorAll('.gente li')].find(l => l.textContent.includes('Ana')).querySelector('.cara')).backgroundColor === 'rgb(255, 130, 40)'); assert.equal(await fondo(lupe, 'Lupe'), ROJO);
  // A media partida, desde el menú, y se ve en la tira y en el marcador de todos.
  await lupe.boton('Empezar').click(); await beto.boton('Yo sí').waitFor(); await enMenu(beto, /^Tu color/); await beto.boton('Azul', { exact: true }).click(); await beto.boton('Cerrar').last().click(); await beto.waitForFunction(() => document.querySelectorAll('dialog[open]').length < 2); if (await beto.boton('Cerrar').count()) await beto.boton('Cerrar').click(); await ana.boton('Marcador').click(); await ana.waitForFunction(a => [...document.querySelectorAll('.cara')].some(e => getComputedStyle(e).backgroundColor === a), AZUL); await ana.foto('n26-C3-marcador', 500);
  // En la siguiente sala entra ya con el suyo, sin volver a escogerlo.
  const otra = await crearSala(ana, { juego: 'Yo nunca', modo: 'Amigos' }); await entrar(beto, otra); await ana.waitForFunction(a => [...document.querySelectorAll('.gente .cara')].some(e => getComputedStyle(e).backgroundColor === a), AZUL); assert.equal(await fondo(beto, 'Ana'), ROJO); await beto.foto('n26-C4-otra-sala', 400);
});

await navegador.close(); await completo?.close(); await web.parar(); await db.parar(); rmSync(compilado, { recursive: true, force: true });
console.log(fallas.length ? `\n${fallas.length} fallas:\n- ${fallas.join('\n- ')}` : '\nTodo bien.');
process.exit(fallas.length ? 1 : 0);
