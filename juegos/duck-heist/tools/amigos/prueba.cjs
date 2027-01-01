// Agregar amigos e invitarlos, con navegadores de verdad (PC y celular) y las funciones de la base en un Postgres temporal.
//   U=http://127.0.0.1:5199 CAPTURAS=carpeta node tools/amigos/prueba.cjs [situación…]
const { chromium, devices } = require('playwright'), { nube } = require('./nube.cjs');
const U = process.env.U || 'http://127.0.0.1:5199', C = process.env.CAPTURAS, espera = ms => new Promise(r => setTimeout(r, ms));
const args = ['--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let bien = 0; const fallas = [];
const ok = (que, si, extra = '') => { if (si) bien++; else fallas.push(`${que}${extra === '' ? '' : `: ${typeof extra === 'string' ? extra : JSON.stringify(extra)}`}`); };

/** Un aparato con su cuenta. `cel`: celular con dedos. */
async function aparato(n, nav, quien, cel, ruta = '') {
  const c = await nav.newContext(cel ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 1280, height: 720 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(), mal = [];
  if (!quien) await c.addInitScript(() => (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now()))));
  await n.conecta(c, quien); p.on('pageerror', e => mal.push(e.message)); p.on('console', m => m.type() === 'error' && !/WebSocket|ERR_INTERNET/.test(m.text()) && mal.push(m.text().slice(0, 200)));
  const x = { p, c, mal, cel, quien };
  x.id = i => p.locator(`[data-id="${i}"]`); x.toca = async i => { const l = typeof i === 'string' ? x.id(i) : i; await l.waitFor({ timeout: 12000 }); await (cel ? l.tap() : l.click()); };
  x.ve = (t, ms = 14000) => p.waitForFunction(([s, f]) => new RegExp(s, f).test(document.querySelector('.mn')?.innerText ?? document.body.innerText) || [...document.querySelectorAll('.mn')].some(q => new RegExp(s, f).test(q.innerText)), [t.source, t.flags], { timeout: ms }).then(() => true, () => false);
  x.dice = () => p.evaluate(() => [...document.querySelectorAll('.mn,.vg-page,main')].map(q => q.innerText).join(' | ').replace(/\s+/g, ' ').slice(0, 500)); x.foto = q => C ? espera(cel ? 450 : 400).then(() => p.screenshot({ path: `${C}/am-${q}-${cel ? 'cel' : 'pc'}.png` })) : null;
  x.guarida = () => p.waitForSelector('.mn-guarida', { timeout: 25000 }); x.abre = async () => { await x.guarida(); await x.toca('amigos'); await p.waitForSelector('.mn-amigos'); };
  await p.goto(U + (cel ? '/duck-heist-movil/' : '/duck-heist') + ruta); return x;
}
const S = {
  async agregar(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'), [pc, cel] = await Promise.all([aparato(n, nav, a, false), aparato(n, nav, b, true)]);
    await Promise.all([pc.abre(), cel.guarida()]); ok('sin amigos lo dice', await pc.ve(/Aquí van tus amigos/), await pc.dice()); await pc.foto('vacia');
    await pc.id('usuario').fill('nadie_así'); await pc.p.keyboard.press('Enter'); ok('un nombre imposible se explica', await pc.ve(/Escribe su usuario tal como sale/)); await pc.id('usuario').fill('Nadie_X'); await pc.toca('agregar'); ok('quien no existe se dice', await pc.ve(/Nadie se llama Nadie_X/));
    await pc.id('usuario').fill('beto_99'); await pc.p.keyboard.press('Enter'); ok('mandarla con Enter avisa', await pc.ve(/Falta que beto_99 te acepte/)); ok('queda pendiente en la lista', await pc.ve(/Beto_99\s+Todavía no te contesta/), await pc.dice()); ok('el campo se vacía', await pc.id('usuario').inputValue() === '');
    ok('al otro le llega el aviso en la guarida', await cel.ve(/Ana_R quiere agregarte/)); ok('y un punto en el botón', await cel.p.locator('[data-id=amigos] .mn-punto-rojo').count() === 1); await cel.foto('aviso');
    await cel.toca('amigos'); ok('ahí está la solicitud', await cel.ve(/Ana_R\s+Quiere agregarte/), await cel.dice()); await cel.foto('solicitud'); await cel.toca('si-Ana_R');
    ok('aceptar avisa y lo pone en la lista', await cel.ve(/Tú y Ana_R ya son amigos/) && await cel.ve(/Ana_R\s+En la guarida/), await cel.dice()); ok('a quien la mandó también le avisa', await pc.ve(/Beto_99 te aceptó/)); ok('y lo ve conectado', await pc.ve(/1 amigo conectado/) && await pc.ve(/Beto_99\s+En la guarida/), await pc.dice()); await Promise.all([pc.foto('lista'), cel.foto('lista')]);
    // Quitarlo pide confirmar, y Escape solo cierra la ventana.
    await pc.toca('quitar-Beto_99'); ok('quitar pregunta', await pc.ve(/¿Quitar a Beto_99\?/)); await pc.foto('quitar'); await pc.p.keyboard.press('Escape'); await espera(200); ok('Escape deja todo igual', await pc.p.locator('.mn-ventana').count() === 0 && await pc.p.locator('.mn-amigos').count() === 1);
    await pc.toca('quitar-Beto_99'); await pc.toca('aceptar'); ok('se va de su lista', await pc.ve(/Aquí van tus amigos/), await pc.dice()); ok('y de la del otro', await cel.ve(/Aquí van tus amigos/), await cel.dice()); return [pc, cel];
  },
  async invitar(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); const [pc, cel] = await Promise.all([aparato(n, nav, a, false), aparato(n, nav, b, true)]);
    await cel.guarida(); await pc.abre(); await pc.toca('invitar-Beto_99'); await pc.p.waitForSelector('.jt-sala', { timeout: 25000 }); const codigo = (await pc.p.textContent('.jt-clave')).trim();
    ok('un toque abre la sala y le avisa', await pc.ve(/Le avisamos a Beto_99/, 20000), await pc.dice()); ok('se ve en un lugar libre', await pc.ve(/Beto_99\s+Invitación mandada/), await pc.dice()); await pc.foto('sala');
    ok('al otro le sale la tarjeta', await cel.p.waitForSelector('.am-tarjeta', { timeout: 14000 }).then(() => true, () => false)); await cel.foto('tarjeta'); await cel.toca('invita-entrar'); await cel.p.waitForSelector('.jt-sala', { timeout: 25000 });
    ok('entra a esa sala sin escribir nada', (await cel.p.textContent('.jt-clave')).trim() === codigo); ok('quien invitó lo ve entrar', await pc.ve(/Ya entró/, 20000), await pc.dice()); ok('y ya no está en dos lugares', await pc.id('invitar-Beto_99').count() === 0 && await pc.p.locator('.jt-lugares li', { hasText: 'Beto_99' }).count() === 1, await pc.dice()); await Promise.all([pc.foto('juntos'), cel.foto('juntos')]);
    // Volver a cargar regresa a la misma sala, sin invitar otra vez.
    ok('la dirección queda limpia', !/abre|invita|ya/.test(new URL(pc.p.url()).search + new URL(cel.p.url()).search), pc.p.url()); ok('se invitó una sola vez', n.pedidos.filter(q => q[1] === 'vg_amigos_invitar').length === 1); return [pc, cel];
  },
  async sala(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'), l = await Promise.all(['Caro', 'Dani_dani_dani_dani1', 'Eli'].map(n.cuenta)); await n.amigos(a, b); for (const q of l) await n.amigos(a, q); const [cel, pc] = await Promise.all([aparato(n, nav, a, true), aparato(n, nav, b, false)]);
    await Promise.all([pc.abre(), cel.abre()]); await cel.toca('abrir'); await cel.p.waitForSelector('.jt-sala', { timeout: 25000 }); ok('tu amigo conectado está en un lugar libre', await cel.id('invitar-Beto_99').waitFor({ timeout: 20000 }).then(() => true, () => false), await cel.dice()); await cel.foto('sala');
    await cel.toca('mas-amigos'); ok('el más abre toda la lista', await cel.ve(/Invitar amigos/) && await cel.ve(/Caro\s+Sin conexión/), await cel.dice()); await cel.foto('sala-lista'); await cel.toca('invitar-Caro'); ok('a quien no está se le explica', await cel.ve(/Caro no está conectado/)); await cel.toca('cancelar');
    await cel.toca('invitar-Beto_99'); ok('se puede contestar desde Con amigos', await pc.ve(/Beto_99|Ana_R\s+Te invita a su sala/)); await pc.id('no-Ana_R').waitFor({ timeout: 14000 }); await pc.foto('invita'); await pc.toca('no-Ana_R'); ok('decir que no la quita', await pc.id('no-Ana_R').waitFor({ state: 'detached', timeout: 9000 }).then(() => true, () => false));
    ok('quien invitó se entera', await cel.ve(/Beto_99 ahora no puede/), await cel.dice()); await cel.foto('sala-no'); await cel.id('invitar-Beto_99').waitFor(); await cel.toca('invitar-Beto_99'); await pc.id('entrar-Ana_R').waitFor({ timeout: 14000 });
    // Cierra la sala justo antes de que el otro toque Entrar: su pantalla todavía enseña la invitación.
    let suelta; const pausa = new Promise(r => { suelta = r; }); n.frena = (u, q) => u === 'Beto_99' && q === 'vg_amigos_ver' ? pausa : null; await cel.toca('salir'); ok('al salir de la sala regresas a Con amigos', await cel.p.waitForSelector('.mn-amigos', { timeout: 12000 }).then(() => true, () => false), await cel.dice()); ok('la invitación sigue pintada', await pc.id('entrar-Ana_R').count() === 1); await pc.toca('entrar-Ana_R');
    ok('una invitación que ya no sirve lo dice', await pc.ve(/Esa invitación ya no sirve/), await pc.dice()); n.frena = null; suelta(); ok('y no te deja esperando', await pc.p.locator('.mn-amigos').count() === 1 && await pc.id('entrar-Ana_R').waitFor({ state: 'detached', timeout: 14000 }).then(() => true, () => false)); return [pc, cel];
  },
  async partida(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); const [pc, cel] = await Promise.all([aparato(n, nav, a, false), aparato(n, nav, b, true)]);
    await cel.guarida(); await cel.toca('atraco'); await cel.toca('entrar'); await espera(1500); for (let i = 0; i < 6 && !await cel.p.locator('.pt-pausa').count(); i++) { await cel.p.touchscreen.tap(420, 120); await espera(900); }
    await pc.abre(); ok('se ve que está en un atraco', await pc.ve(/Beto_99\s+En un atraco/, 26000), await pc.dice()); await pc.toca('invitar-Beto_99'); await pc.p.waitForSelector('.jt-sala', { timeout: 25000 });
    ok('a media partida sale un letrero', await cel.p.waitForSelector('.am-letrero', { timeout: 26000 }).then(() => true, () => false)); await cel.foto('letrero'); ok('y se quita solo', await cel.p.waitForSelector('.am-letrero', { state: 'detached', timeout: 9000 }).then(() => true, () => false));
    await cel.toca(cel.p.locator('.pt-pausa')); await cel.toca('salir'); await cel.toca('aceptar'); await cel.guarida(); ok('la tarjeta espera en la guarida', await cel.p.waitForSelector('.am-tarjeta', { timeout: 14000 }).then(() => true, () => false)); await cel.toca('invita-no'); ok('decir que no la quita', await cel.p.waitForSelector('.am-tarjeta', { state: 'detached', timeout: 9000 }).then(() => true, () => false)); return [pc, cel];
  },
  async enlace(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'), pc = await aparato(n, nav, a, false); await pc.abre(); await pc.toca('mi-enlace'); ok('mandar mi enlace lo copia', await pc.ve(/Enlace copiado/)); const url = await pc.p.evaluate(() => navigator.clipboard.readText()); ok('es el suyo', url === `${U}/duck-heist?amigo=Ana_R`, url);
    const cel = await aparato(n, nav, b, true); await cel.guarida(); await cel.p.goto(url); await cel.p.waitForSelector('.mn-amigos', { timeout: 25000 }); ok('en el celular abre la versión de dedos', /duck-heist-movil/.test(cel.p.url()) && !/amigo=/.test(cel.p.url()), cel.p.url());
    ok('ofrece agregarla', await cel.ve(/Ana_R\s+Abriste su enlace/), await cel.dice()); await cel.foto('enlace'); await cel.toca('agregar-enlace'); ok('se manda la solicitud', await cel.ve(/Falta que Ana_R te acepte/)); ok('y llega', await pc.ve(/Beto_99\s+Quiere agregarte/), await pc.dice());
    const inv = await aparato(n, nav, null, false, '?amigo=Ana_R'); await inv.p.waitForSelector('.mn-amigos', { timeout: 25000 }); ok('sin cuenta, el enlace ofrece crearla', await inv.ve(/Ana_R te quiere en su lista/) && await inv.id('crear').count() === 1, await inv.dice()); await inv.foto('sin-cuenta'); return [pc, cel, inv];
  },
  async sinCuenta(n, nav) {
    const l = [await aparato(n, nav, null, false), await aparato(n, nav, null, true)];
    for (const x of l) { await x.abre(); ok('sin cuenta ofrece crearla', await x.ve(/Agrega a tus amigos/)); await x.foto('invitado'); await x.id('codigo').fill('ABC'); await x.toca('entrar'); ok('un código corto se explica', await x.ve(/El código tiene 5/)); await x.toca('abrir'); await x.p.waitForSelector('.jt-sala', { timeout: 25000 }); ok('la sala es la de siempre', await x.ve(/Lugar libre/) && await x.id('mas-amigos').count() === 0, await x.dice()); }
    const codigo = (await l[0].p.textContent('.jt-clave')).trim(); await l[1].toca('salir'); await l[1].p.goto(U + '/duck-heist-movil/'); await l[1].abre(); await l[1].id('codigo').fill(codigo.toLowerCase()); await l[1].toca('entrar'); await l[1].p.waitForSelector('.jt-sala', { timeout: 25000 }); ok('entrar con el código funciona', await l[0].ve(/Ya entró/, 20000), await l[0].dice());
    ok('sin cuenta no se pregunta nada', !n.pedidos.some(q => q[1].startsWith('vg_amigos')), n.pedidos); return l;
  },
  async agregarEnSala(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'), [pc, cel] = await Promise.all([aparato(n, nav, a, false, '?juntos&abre'), aparato(n, nav, b, true)]); await cel.guarida(); await pc.p.waitForSelector('.jt-sala', { timeout: 25000 }); const codigo = (await pc.p.textContent('.jt-clave')).trim();
    await cel.p.goto(`${U}/duck-heist-movil/?juntos=${codigo}`); await cel.p.locator('.vg-account-primary').tap(); await cel.p.waitForSelector('.jt-sala', { timeout: 25000 }); ok('a quien no es tu amigo se le puede agregar', await pc.id('agregar-Beto_99').waitFor({ timeout: 14000 }).then(() => true, () => false), await pc.dice()); await cel.id('agregar-Ana_R').waitFor({ timeout: 14000 }); await Promise.all([pc.foto('agregar-sala'), cel.foto('agregar-sala')]);
    await pc.toca('agregar-Beto_99'); ok('queda mandada', await pc.ve(/Solicitud mandada/)); ok('al otro le dice Aceptar', await cel.ve(/Aceptar/), await cel.dice()); await cel.toca('agregar-Ana_R'); ok('quedan de amigos', await cel.ve(/ya son amigos/) && await pc.ve(/te aceptó/), await pc.dice()); ok('y el botón se quita', await pc.id('agregar-Beto_99').count() === 0 && await cel.id('agregar-Ana_R').count() === 0); return [pc, cel];
  },
  async final(n, nav) {
    // Juegan sin ser amigos: al terminar se agregan ahí mismo. A media partida entre amigos también avisa quien invita.
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'), c = await n.cuenta('Caro'); await n.amigos(b, c); const [pc, cel] = await Promise.all([aparato(n, nav, a, false, '?juntos&abre&retraso=0'), aparato(n, nav, b, true)]); await cel.guarida(); await pc.p.waitForSelector('.jt-sala', { timeout: 25000 }); const codigo = (await pc.p.textContent('.jt-clave')).trim();
    await cel.p.goto(`${U}/duck-heist-movil/?juntos=${codigo}&ya&retraso=0`); await cel.p.waitForSelector('.jt-sala', { timeout: 25000 }); await pc.ve(/Pueden empezar ya/); await pc.toca('empezar'); const juega = x => x.p.waitForFunction(() => window.juntos?.partida.fase === 'juega' && window.juntos.engine.state === 'PLAYING', null, { timeout: 25000 }); for (const x of [pc, cel]) { await x.p.waitForFunction(() => window.juntos?.partida.fase === 'juega', null, { timeout: 25000 }); }
    await espera(1500); await pc.p.keyboard.press('Enter'); await cel.p.touchscreen.tap(420, 120); await Promise.all([juega(pc), juega(cel)]); await c.llama('vg_amigos_ver', { p_haciendo: 'juntos', p_aspecto: 'robber' }); await c.llama('vg_amigos_invitar', { p_usuario: 'Beto_99', p_codigo: 'ACDEF' });
    ok('jugando con amigos también sale el letrero', await cel.p.waitForSelector('.am-letrero', { timeout: 26000 }).then(() => true, () => false)); await cel.foto('letrero-juntos'); for (const x of [pc, cel]) await x.p.evaluate(() => { window.juntos.engine.player.hp = 0; });
    await Promise.all([pc, cel].map(x => x.p.waitForSelector('.jt-final', { timeout: 20000 }))); ok('al terminar ofrece agregarse', await pc.id('agregar-Beto_99').waitFor({ timeout: 25000 }).then(() => true, () => false)); await Promise.all([pc.foto('final'), cel.foto('final')]);
    ok('sin escribir nada, te ven con tu usuario', (await pc.p.locator('.jt-final tbody th').allInnerTexts()).map(q => q.trim()).join() === 'Ana_R (tú),Beto_99', await pc.p.locator('.jt-final tbody th').allInnerTexts());
    // Con cuatro y tres por agregar, en el celular más bajito, todo sigue a la mano.
    const cabe = await (async () => { const antes = cel.p.viewportSize(); await cel.p.setViewportSize({ width: 640, height: 330 }); const r = await cel.p.evaluate(() => { const t = document.querySelector('.jt-final tbody'), f = document.querySelector('.am-final'), hijos = []; for (let i = 0; i < 2; i++) { hijos.push(t.appendChild(t.rows[0].cloneNode(true)), f.appendChild(f.children[0].cloneNode(true))); } const s = document.querySelector('.jt-final>section'); s.scrollTop = 1e4; const q = s.getBoundingClientRect(), b = [...s.querySelectorAll('footer button')].at(-1).getBoundingClientRect(); const sale = [...s.querySelectorAll('button')].some(x => { const y = x.getBoundingClientRect(); return y.left < q.left || y.right > q.right; }); hijos.forEach(h => h.remove()); return { arriba: q.top >= -1, abajo: q.bottom <= innerHeight + 1, boton: b.bottom <= innerHeight, sale }; }); await cel.p.setViewportSize(antes); return r; })(); ok('la cuenta final cabe con cuatro', cabe.arriba && cabe.abajo && cabe.boton && !cabe.sale, cabe); await pc.toca('agregar-Beto_99'); ok('queda mandada', await pc.ve(/Solicitud mandada a Beto_99/)); ok('el otro puede aceptar ahí', await cel.ve(/Aceptar a Ana_R/, 26000), await cel.dice()); await cel.toca('agregar-Ana_R'); ok('y ya no se ofrece', await cel.id('agregar-Ana_R').waitFor({ state: 'detached', timeout: 9000 }).then(() => true, () => false)); return [pc, cel];
  },
  async botones(n, nav) {
    // Los que faltan: retirar, decir que no, dejar un enlace, mandar el tuyo desde el celular y las dos puertas a la cuenta.
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'), [cel, pc] = await Promise.all([aparato(n, nav, a, true, '?amigo=Caro'), aparato(n, nav, b, false)]);
    await cel.p.waitForSelector('.mn-amigos', { timeout: 25000 }); await cel.toca('no-enlace'); ok('un enlace se puede dejar', !await cel.ve(/Abriste su enlace/, 600)); await cel.p.evaluate(() => { navigator.share = async d => { window.mande = d; }; }); await cel.toca('mi-enlace'); await espera(300); ok('en el celular se manda con lo que tengas', (await cel.p.evaluate(() => window.mande?.url)) === `${U}/duck-heist?amigo=Ana_R`);
    await cel.id('usuario').fill('@Beto_99'); await cel.toca('agregar'); await cel.id('retirar-Beto_99').waitFor(); await pc.abre(); await pc.id('si-Ana_R').waitFor({ timeout: 14000 }); await cel.toca('retirar-Beto_99'); ok('una solicitud se puede retirar', await cel.ve(/Aquí van tus amigos/)); ok('y se le quita al otro', await pc.id('si-Ana_R').waitFor({ state: 'detached', timeout: 14000 }).then(() => true, () => false));
    await cel.id('usuario').fill('Ana_R'); await cel.toca('agregar'); ok('agregarte a ti no se puede', await cel.ve(/Ese es tu propio usuario/)); await cel.id('usuario').fill('Beto_99'); await cel.toca('agregar'); await pc.id('nop-Ana_R').waitFor({ timeout: 14000 }); await pc.toca('nop-Ana_R'); ok('decir que no la quita', await pc.ve(/Aquí van tus amigos/)); await cel.toca('volver'); await cel.guarida(); ok('la flecha regresa a la guarida', await cel.p.locator('.mn-guarida').count() === 1);
    const inv = await aparato(n, nav, null, false); await inv.abre(); await inv.toca('crear'); ok('Crear cuenta abre la cuenta', await inv.p.waitForSelector('.vg-account-tabs', { timeout: 12000 }).then(() => true, () => false)); await inv.p.goto(U + '/duck-heist'); await inv.p.evaluate(() => (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now())))); await inv.p.reload(); await inv.abre(); await inv.toca('tengo'); ok('Ya tengo cuenta también', await inv.p.waitForSelector('.vg-account-tabs', { timeout: 12000 }).then(() => true, () => false)); return [cel, pc, inv];
  },
  async sinBase(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); n.sinAmigos = true; const x = await aparato(n, nav, a, false); await x.abre(); ok('con la base sin amigos, la pantalla abre igual', await x.ve(/Tu lista no contesta/), await x.dice()); await x.foto('no-hay'); await espera(9000);
    ok('y no insiste', n.pedidos.filter(q => q[1] === 'vg_amigos_ver').length === 1, n.pedidos.filter(q => q[1] === 'vg_amigos_ver').length); await x.toca('abrir'); await x.p.waitForSelector('.jt-sala', { timeout: 25000 }); ok('la sala abre', await x.ve(/Lugar libre/)); ok('sin errores del juego', x.mal.every(q => /404/.test(q)), x.mal); return [];
  },
  async sesion(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b);
    // La sesión vence a media visita: se renueva una sola vez aunque el guardado y los amigos la pidan juntos.
    const y = await aparato(n, nav, b, true); await y.abre(); ok('hay lista', await y.ve(/Ana_R/)); const z = await aparato(n, nav, a, false); await z.abre(); n.renovadas = 0; await y.p.evaluate(() => { const s = JSON.parse(localStorage.getItem('vg_account_session_v2')); s.expiresAt = Date.now() + 1000; localStorage.setItem('vg_account_session_v2', JSON.stringify(s)); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); });
    await espera(3000); ok('la sesión se renueva una vez', n.renovadas === 1 && n.repetidas === 0, [n.renovadas, n.repetidas]); n.vence(b); n.renovadas = 0; await espera(14000); ok('si el servidor dice que venció, también', n.renovadas === 1 && n.repetidas === 0, [n.renovadas, n.repetidas]); ok('la lista sigue', await y.ve(/Ana_R/)); y.mal.length = 0;
    n.caida = true; await espera(11000); ok('sin conexión conserva la lista y lo dice', await y.ve(/Ana_R\s+Sin conexión/), await y.dice()); n.caida = false; ok('y vuelve sola', await y.ve(/Ana_R\s+En la guarida/, 30000), await y.dice()); return [];
  },
};
(async () => {
  const pide = process.argv.slice(2).filter(q => S[q]), lista = pide.length ? pide : Object.keys(S);
  for (const q of lista) {
    const n = await nube(), nav = await chromium.launch({ ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } } : {}), args }), antes = fallas.length;
    try { const l = await S[q](n, nav); for (const x of l) ok(`${x.cel ? 'celular' : 'PC'} sin errores`, !x.mal.length, x.mal); } catch (e) { fallas.push(`se detuvo: ${e.message.split('\n')[0]} ${(e.stack.match(/prueba\.cjs:\d+:\d+/g) ?? []).join(' ')}`); }
    await nav.close(); await n.db.parar(); console.log(`${q}: ${fallas.length === antes ? 'bien' : 'MAL'}`);
  }
  for (const f of fallas) console.log('  ✗ ' + f); console.log(`${bien} comprobaciones bien, ${fallas.length} mal`); process.exit(fallas.length ? 1 : 0);
})();
