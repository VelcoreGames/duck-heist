// Marcas entre amigos, con navegadores de verdad (PC y celular) y las funciones de la base en un Postgres temporal.
//   U=http://127.0.0.1:5199 CAPTURAS=carpeta node tools/marcas/prueba.cjs [situación…]
// Necesita el servidor de desarrollo: la partida se termina tocando el motor, que solo ahí se puede alcanzar.
const { chromium, devices } = require('playwright'), { nube } = require('../amigos/nube.cjs');
const U = process.env.U || 'http://127.0.0.1:5199', C = process.env.CAPTURAS, espera = ms => new Promise(r => setTimeout(r, ms));
let bien = 0; const fallas = [];
const ok = (que, si, extra = '') => { if (si) bien++; else fallas.push(`${que}${extra === '' ? '' : `: ${typeof extra === 'string' ? extra : JSON.stringify(extra)}`}`); };
const dia = (n = 0) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

/** Un aparato con su cuenta. `trae`: lo que ya tiene guardado. `hora`: la hora que marca su reloj. */
async function aparato(n, nav, quien, cel, { trae = {}, hora } = {}) {
  const c = await nav.newContext({ ...(cel ? devices['Pixel 7 landscape'] : { viewport: { width: 1280, height: 720 } }), timezoneId: 'UTC' }), p = await c.newPage(), mal = [];
  await c.addInitScript(([t, invitado]) => { if (sessionStorage.getItem('trae')) return; sessionStorage.setItem('trae', '1'); if (invitado) (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now()))); for (const [k, v] of Object.entries(t)) localStorage.setItem(k, JSON.stringify(v)); }, [trae, !quien]);
  if (hora) await p.clock.install({ time: hora });
  p.on('request', r => { if (r.url().includes('/src/marcas/marcas.ts')) x.modulo = r.url(); });
  await n.conecta(c, quien); p.on('pageerror', e => mal.push(e.message)); p.on('console', m => m.type() === 'error' && !/WebSocket|ERR_INTERNET/.test(m.text()) && mal.push(m.text().slice(0, 200)));
  const x = { p, c, mal, cel, quien };
  x.id = i => p.locator(`[data-id="${i}"]`); x.toca = async i => { const l = x.id(i).last(); await l.waitFor({ timeout: 12000 }); if (i === 'guarida') await espera(1600); /* el ticket no acepta toques al salir */ await (cel ? l.tap() : l.click()); };
  x.dice = () => p.evaluate(() => [...document.querySelectorAll('.mn')].map(q => q.innerText).join(' | ').replace(/\s+/g, ' ').slice(0, 600));
  x.ve = (t, ms = 14000) => p.waitForFunction(([s, f]) => new RegExp(s, f).test([...document.querySelectorAll('.mn')].map(q => q.innerText).join(' | ').replace(/\s+/g, ' ')), [t.source, t.flags], { timeout: ms }).then(() => true, () => false);
  x.foto = q => C ? espera(700).then(() => p.screenshot({ path: `${C}/mq-${q}-${cel ? 'cel' : 'pc'}.png` })) : null;
  x.guarida = () => p.waitForSelector('.mn-guarida', { timeout: 20000 }).catch(async () => { throw new Error('no llegó al inicio: ' + await x.dice() + (C ? await p.screenshot({ path: C + '/atorado.png' }) && '' : '')); }); x.diario = async () => { await x.guarida(); await x.toca('diario'); await p.waitForSelector('.mn-diario'); };
  x.motor = (f, a) => p.evaluate(async ([s, a, m]) => { const e = (await import(m)).marcas.e; return new Function('e', 'a', s)(e, a); }, [`return (${f})(e, a)`, a, x.modulo]);
  /** Empieza, espera a estar jugando y termina con esos guardias derrotados: 32 puntos cada uno. */
  x.juega = async guardias => { await x.toca('empezar'); await x.jugando(); await x.motor((e, n) => { e.stats.enemiesDefeated = n; e.player.shield = e.player.contactShield = 0; e.player.hp = 0; }, guardias); };
  x.jugando = async () => { for (let i = 0; i < 30 && !await x.motor(e => e.state === 'PLAYING'); i++) { await (cel ? p.touchscreen.tap(420, 120) : p.keyboard.press('Enter')); await espera(400); } };
  await p.goto(U + (cel ? '/duck-heist-movil/' : '/duck-heist')); return x;
}
const S = {
  async tabla(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'), d = await n.cuenta('Caro'); await n.amigos(a, b); await n.amigos(a, d); await b.llama('vg_marcas_poner', { p_dia: dia(-1), p_puntos: 900, p_piso: 2, p_records: {} }); await a.llama('vg_marcas_poner', { p_dia: dia(-1), p_puntos: 500, p_piso: 2, p_records: {} });
    const [pc, cel] = await Promise.all([aparato(n, nav, a, false), aparato(n, nav, b, true)]); await Promise.all([pc.diario(), cel.diario()]);
    ok('nadie ha jugado', await pc.ve(/Nadie ha jugado hoy.*Te toca abrir/), await pc.dice()); ok('de quién es el pan de ayer', await pc.ve(/El pan de ayer es de Beto_99\./), await pc.dice()); await pc.foto('nadie');
    await cel.juega(200); await cel.p.waitForSelector('.mn-recibo', { timeout: 20000 }); ok('con la tabla vacía el ticket es el de siempre', await cel.p.locator('.mq-ticket').count() === 0);
    ok('sin volver a entrar, aparece en la tabla de la otra persona', await pc.ve(/Beto_99 Pan de ayer.* 6,\d{3}/, 26000), await pc.dice()); ok('y dice quién falta', await pc.ve(/Hoy no ha jugado Caro\./)); await pc.foto('ya-jugo');
    await pc.juega(300); ok('al terminar entras en primer lugar', await pc.ve(/Entraste en primer lugar/, 20000), await pc.dice()); ok('y dice por cuánto', await pc.ve(/Vas en primero: le llevas 3,\d{3} puntos a Beto_99/), await pc.dice()); await pc.foto('ticket');
    await cel.toca('guarida'); await cel.guarida(); ok('en el inicio dice que te pasaron', await cel.ve(/Te pasaron/, 70000), await cel.dice()); ok('con su punto rojo', await cel.p.locator('[data-id=diario] .mn-punto-rojo').count() === 1); await cel.foto('te-pasaron');
    await cel.toca('diario'); ok('la tabla lo cuenta', await cel.ve(/Vas en segundo lugar.*A 3,\d{3} puntos de Ana_R/), await cel.dice()); await cel.foto('tabla'); await cel.toca('volver'); await cel.guarida(); ok('ya lo viste: el punto se quita', await cel.p.locator('[data-id=diario] .mn-punto-rojo').count() === 0 && await cel.ve(/En segundo/), await cel.dice());
    // Sin mejorar: la marca queda igual y dice cuánto faltó.
    await cel.toca('diario'); await cel.juega(100); ok('sin mejorar sigues donde ibas', await cel.ve(/Sigues en segundo lugar/, 20000), await cel.dice()); ok('y dice cuánto faltó', await cel.ve(/Te faltaron 6,\d{3} puntos para pasar a Ana_R/), await cel.dice()); await cel.foto('ticket-sigue');
    return [pc, cel];
  },
  async partida(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); await b.llama('vg_marcas_poner', { p_dia: dia(), p_puntos: 5000, p_piso: 3, p_records: { sinfin: { normal: 3 } } });
    const x = await aparato(n, nav, a, true); await x.diario(); await x.ve(/Beto_99/); await x.toca('empezar'); await x.jugando(); ok('mientras juegas dice a quién sigues', await x.ve(/Beto_99 lleva 5,000/), await x.dice()); await x.foto('sigues'); const antes = n.pedidos.filter(q => q[1].startsWith('vg_marcas')).length;
    await x.motor(e => { e.stats.enemiesDefeated = 200; }); ok('y cuando lo pasas, que vas en primero', await x.ve(/Vas en primero/), await x.dice()); await x.foto('primero'); await espera(22000); ok('a media partida no se pregunta nada', n.pedidos.filter(q => q[1].startsWith('vg_marcas')).length === antes); await x.motor(e => { e.player.shield = 0; e.player.hp = 0; }); await x.ve(/Entraste/, 20000);
    await x.toca('guarida'); await x.guarida(); await x.toca('sinfin'); await x.toca('entrar'); await x.jugando(); await espera(1200); await x.motor(e => { e.endless.round = 3; }); await espera(1500); ok('en su misma ronda todavía no', await x.p.locator('.am-letrero').count() === 0);
    await x.motor(e => { e.endless.round = 4; }); ok('en Sin fin sale a quién pasaste', await x.p.waitForSelector('[data-pieza=pasaste]', { timeout: 4000 }).then(() => true, () => false) && await x.ve(/Pasaste a Beto_99 Su récord en Normal es la ronda 3\./), await x.dice()); await x.foto('pasaste'); ok('y se quita solo', await x.p.waitForSelector('.am-letrero', { state: 'detached', timeout: 9000 }).then(() => true, () => false));
    return [x];
  },
  async cara(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); await b.llama('vg_marcas_poner', { p_dia: dia(), p_puntos: 5000, p_piso: 3, p_records: { sinfin: { hard: 11 }, banco: { hard: 1445 }, tren: { normal: 900 }, sebusca: 0 } });
    const trae = { duckheist_endless_records: { hard: { round: 14, time: 9000, kills: 90 } } }, [pc, cel] = await Promise.all([aparato(n, nav, a, false, { trae }), aparato(n, nav, b, true)]);
    await pc.diario(); await pc.toca('cara-Beto_99'); ok('tocar su renglón abre el cara a cara', await pc.ve(/Te gana 3 a 1/), await pc.dice()); await pc.foto('cara'); await pc.toca('marca-banco'); await pc.toca('ir'); await pc.p.waitForSelector('.mn-plan'); ok('Ir por su marca deja puesto el Plan', await pc.motor(e => `${e.lugar} ${e.difficultyIndex}`) === 'banco 2', await pc.motor(e => `${e.lugar} ${e.difficultyIndex}`)); await pc.foto('plan');
    await cel.guarida(); await cel.toca('amigos'); ok('en Con amigos se dice qué ven', await cel.ve(/Tus amigos ven dónde andas y tus marcas/), await cel.dice()); await cel.toca('cara-Ana_R'); ok('su récord llegó sin jugar nada más', await cel.ve(/Ronda 11.*Sin fin, en Difícil.*Ronda 14/, 70000), await cel.dice()); await cel.foto('cara'); await cel.toca('volver'); await cel.p.waitForSelector('.mn-amigos'); return [pc];
  },
  async sinSenal(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); await b.llama('vg_marcas_poner', { p_dia: dia(), p_puntos: 5000, p_piso: 3, p_records: {} }); const x = await aparato(n, nav, a, true); await x.diario(); await x.ve(/Beto_99/);
    n.caida = true; await x.juega(300); ok('sin señal el ticket usa lo último que supo', await x.ve(/Entraste en primer lugar/, 20000), await x.dice()); await x.toca('guarida'); await x.guarida(); await x.toca('diario'); ok('y la tabla lo dice', await x.ve(/Sin señal\. Así iba hace un rato\./), await x.dice()); await x.foto('sin-senal'); ok('la base todavía no lo sabe', (await b.llama('vg_marcas_ver', { p_dia: dia() })).gente.find(q => q.u === 'Ana_R').puntos === undefined);
    // Cierra el juego sin señal: lo que faltaba se manda cuando vuelve.
    n.caida = false; await x.p.reload(); await x.guarida(); let q; for (let i = 0; i < 40 && !q; i++) { await espera(500); q = (await b.llama('vg_marcas_ver', { p_dia: dia() })).gente.find(z => z.u === 'Ana_R').puntos; } ok('al volver la señal se manda solo', q > 9000, q); ok('una sola vez', n.pedidos.filter(z => z[0] === 'Ana_R' && z[1] === 'vg_marcas_poner').length <= 2, n.pedidos.filter(z => z[1] === 'vg_marcas_poner')); x.mal.length = 0; return [x];
  },
  async sinBase(n, nav) {
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); n.sinMarcas = true; const x = await aparato(n, nav, a, false); await x.diario(); ok('con la base sin marcas abre como siempre', await x.ve(/Racha/), await x.dice()); await x.toca('pestana-tabla'); ok('la tabla enseña solo lo tuyo', await x.ve(/Hoy no has jugado.*Tú/) && !/Beto_99|Sin señal/.test(await x.dice()), await x.dice()); await x.foto('sin-base');
    await espera(9000); const van = n.pedidos.filter(q => q[1].startsWith('vg_marcas')).length; ok('y no insiste', van === 1, van); await x.toca('volver'); await x.guarida(); await x.toca('amigos'); ok('tus amigos siguen ahí', await x.ve(/Beto_99/), await x.dice()); ok('sin abrir marcas que no hay', await x.id('cara-Beto_99').count() === 0); ok('sin errores del juego', x.mal.every(q => /404/.test(q)), x.mal); return [];
  },
  async sinCuenta(n, nav) {
    const l = [await aparato(n, nav, null, false), await aparato(n, nav, null, true)]; for (const x of l) { await x.diario(); await x.toca('pestana-tabla'); ok('sin cuenta ofrece crearla', await x.ve(/Con una cuenta agregas a tus amigos/), await x.dice()); await x.foto('invitado'); await x.toca('pestana-reglas'); ok('las reglas siguen ahí', await x.ve(/Racha/)); }
    ok('y no se pregunta nada', !n.pedidos.some(q => q[1].startsWith('vg_marcas')), n.pedidos); await l[0].toca('pestana-tabla'); await l[0].toca('crear'); ok('Crear cuenta abre la cuenta', await l[0].p.waitForSelector('.vg-account-tabs', { timeout: 12000 }).then(() => true, () => false)); return l;
  },
  async medianoche(n, nav) {
    // Empieza a las 11:59 y termina ya en el día siguiente: los puntos son del día en que empezó.
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); for (const d of [dia(), dia(1)]) await b.llama('vg_marcas_poner', { p_dia: d, p_puntos: 5000, p_piso: 3, p_records: {} }); const x = await aparato(n, nav, a, false, { hora: new Date(`${dia()}T23:59:30Z`) });
    await x.diario(); await x.ve(/Beto_99/); await x.toca('empezar'); await x.jugando(); await x.p.clock.fastForward(60000); await x.motor(e => { e.stats.enemiesDefeated = 300; e.player.shield = 0; e.player.hp = 0; }); ok('el ticket dice de qué día son', await x.ve(/quedan en el desafío de ayer/, 20000), await x.dice()); await x.foto('medianoche');
    let r; for (let i = 0; i < 30 && !r?.puntos; i++) { await espera(500); r = (await b.llama('vg_marcas_ver', { p_dia: dia() })).gente.find(q => q.u === 'Ana_R'); } ok('se mandan a su día', r.puntos > 9000, r); ok('y no al nuevo', (await b.llama('vg_marcas_ver', { p_dia: dia(1) })).gente.find(q => q.u === 'Ana_R').puntos === undefined);
    await x.toca('guarida'); await x.guarida(); await x.toca('diario'); ok('la tabla ya es la del día nuevo', await x.ve(/Hoy no has jugado.*Beto_99 va en primer lugar/), await x.dice()); ok('y quien ganó ayer trae el pan', await x.ve(/Tú Pan de ayer/), await x.dice()); return [x];
  },
  async otraPersona(n, nav) {
    // En el mismo aparato entra otra cuenta: no se le cuelgan los puntos de quien estaba.
    const a = await n.cuenta('Ana_R'), b = await n.cuenta('Beto_99'); await n.amigos(a, b); const x = await aparato(n, nav, a, false); await x.diario(); await x.juega(300); await x.p.waitForSelector('.mn-recibo', { timeout: 20000 }); await espera(3000);
    await x.p.evaluate(([id, u, c]) => { localStorage.setItem('vg_account_session_v2', JSON.stringify({ userId: id, email: c, username: u, accessToken: `t-1-${id}`, refreshToken: `r-1-${id}`, expiresAt: Date.now() + 36e5 })); }, [b.id, b.usuario, b.correo]); await x.p.reload(); await espera(2500);
    const g = (await a.llama('vg_marcas_ver', { p_dia: dia() })).gente; ok('los de Ana son de Ana', g.find(q => q.u === 'Ana_R').puntos > 9000, g); await espera(4000); ok('Beto no hereda nada', (await a.llama('vg_marcas_ver', { p_dia: dia() })).gente.find(q => q.u === 'Beto_99').puntos === undefined, g); return [];
  },
};
(async () => {
  const pide = process.argv.slice(2).filter(q => S[q]), lista = pide.length ? pide : Object.keys(S);
  for (const q of lista) {
    const n = await nube(), nav = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }), antes = fallas.length;
    try { const l = await S[q](n, nav); for (const x of l) ok(`${x.cel ? 'celular' : 'PC'} sin errores`, !x.mal.length, x.mal); } catch (e) { fallas.push(`se detuvo: ${e.message.split('\n')[0]} ${(e.stack.match(/prueba\.cjs:\d+:\d+/g) ?? []).join(' ')}`); }
    await nav.close(); await n.db.parar(); console.log(`${q}: ${fallas.length === antes ? 'bien' : 'MAL'}`);
  }
  for (const f of fallas) console.log('  ✗ ' + f); console.log(`${bien} comprobaciones bien, ${fallas.length} mal`); process.exit(fallas.length ? 1 : 0);
})();
