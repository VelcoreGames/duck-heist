// Toca cada botón de cada menú como lo hace una persona (ratón y teclado en PC, dedos en el celular)
// y comprueba dos cosas de cada uno: que SIRVE (cambió lo que tenía que cambiar en el juego) y que
// SE VE que sirve (cambió la pantalla y dice lo que debe). Al final avisa si quedó un botón sin probar.
//   npm run dev -- --port 5199          (en otra terminal; también sirve la versión ya construida)
//   NODE_PATH=$(npm root -g) node tools/menus_sirve.cjs http://127.0.0.1:5199 [pc|cel] [parte] [parte]…
// Partes: inicio plan tren sucursal guardado diario mejoras armario banda sebusca coleccion carrera sonido pantalla
//         controles como pausa mapa cambio recompensa perdido ganado finsinfin findiario cuenta nube
const { chromium } = require('playwright');
const { inflateSync } = require('zlib');
const { nubeFalsa } = require('./nube_falsa.cjs');
const [, , URL_ = 'http://127.0.0.1:5199', ...pide] = process.argv;
const EN = pide.filter(x => x === 'pc' || x === 'cel'), SOLO = pide.filter(x => !EN.includes(x)), CAPTURAS = process.env.CAPTURAS || require('os').tmpdir();
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

/** Lo que corre dentro de la página: encontrar el motor, leer lo que se ve y oír lo que suena. */
const DENTRO = () => {
  // El motor vive en las propiedades de las pantallas; se busca desde el elemento de los menús.
  const motor = () => {
    if (window.__j) return window.__j;
    for (const el of document.querySelectorAll('.mn')) {
      let f = el[Object.keys(el).find(k => k.startsWith('__reactFiber'))];
      for (; f; f = f.return) if (f.memoizedProps?.e?.player && f.memoizedProps?.a?.irA) return window.__j = { e: f.memoizedProps.e, a: f.memoizedProps.a };
    }
    return null;
  };
  window.__motor = motor;
  window.__capa = () => [...document.querySelectorAll('[data-capa]')].pop() ?? null;
  window.__boton = id => (window.__capa() ?? document).querySelector(`[data-id="${CSS.escape(id)}"]`);
  window.__ids = () => { const c = window.__capa(); return c ? [...c.querySelectorAll('button,input')].filter(b => b.getClientRects().length).map(b => b.dataset.id ?? `sin nombre: ${b.textContent}`) : []; };
  window.__dice = () => ((window.__capa()?.textContent ?? '') + ' ' + (document.querySelector('.mn-aviso')?.textContent ?? '')).replace(/\u00a0/g, ' ');
  // Un oído en la salida: todo lo que suena pasa por aquí antes de llegar a la bocina.
  const conecta = AudioNode.prototype.connect; let oido = null;
  AudioNode.prototype.connect = function (a, ...r) { if (a === this.context.destination && !(this instanceof AnalyserNode)) { oido ??= this.context.createAnalyser(); oido.fftSize = 2048; conecta.call(this, oido); } return conecta.call(this, a, ...r); };
  window.__oye = async ms => { if (!oido) return 0; const b = new Float32Array(2048), t = performance.now(); let m = 0; while (performance.now() - t < ms) { oido.getFloatTimeDomainData(b); for (const v of b) m = Math.max(m, Math.abs(v)); await new Promise(r => setTimeout(r, 25)); } return m; };
};

/** Abre una foto de la pantalla (PNG de 8 bits, como las que da el navegador). */
function abre(b) {
  let i = 8, w = 0, h = 0, n = 0; const partes = [];
  while (i < b.length) { const l = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + l); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); n = d[9] === 6 ? 4 : 3; } else if (t === 'IDAT') partes.push(d); i += 12 + l; }
  const s = inflateSync(Buffer.concat(partes)), fila = w * n, o = new Uint8Array(fila * h);
  for (let y = 0, p = 0; y < h; y++) {
    const f = s[p++], k = y * fila;
    for (let x = 0; x < fila; x++) {
      const a = x >= n ? o[k + x - n] : 0, c = y ? o[k + x - fila] : 0, e = x >= n && y ? o[k + x - fila - n] : 0; let g = 0;
      if (f === 1) g = a; else if (f === 2) g = c; else if (f === 3) g = (a + c) >> 1; else if (f === 4) { const q = a + c - e, A = Math.abs(q - a), B = Math.abs(q - c), C = Math.abs(q - e); g = A <= B && A <= C ? a : B <= C ? c : e; }
      o[k + x] = s[p++] + g;
    }
  }
  return { width: w, height: h, n, data: o };
}

/** Cuánto cambió la pantalla, sin contar lo que se mueve solo (dos fotos de antes dicen qué es eso). */
function cambio(a1, a2, b) {
  const [x, y, z] = [a1, a2, b].map(abre); let n = 0; const T = 8, w = x.width, h = x.height;
  for (let j = 0; j + T <= h; j += T) for (let i = 0; i + T <= w; i += T) {
    let solo = false, distinto = 0;
    for (let q = 0; q < T && !solo; q += 2) for (let p = 0; p < T; p += 2) {
      const k = ((j + q) * w + i + p) * x.n, d = (u, v) => Math.abs(u.data[k] - v.data[k]) + Math.abs(u.data[k + 1] - v.data[k + 1]) + Math.abs(u.data[k + 2] - v.data[k + 2]);
      if (d(x, y) > 24) { solo = true; break; } if (d(y, z) > 36) distinto++;
    }
    if (!solo && distinto > 1) n++;
  }
  return n; // cuadros de 8×8 que cambiaron
}

class Prueba {
  constructor(p, movil, cdp) { Object.assign(this, { p, movil, cdp, mal: [], bien: 0, tocados: new Map(), vistos: new Map() }); }
  falla(t) { this.mal.push(t); }
  async deja(f, x) { return this.p.evaluate(([f, x]) => { const { e, a } = window.__motor(); return (0, eval)(`(${f})`)(e, a, x); }, [f.toString(), x]); }
  /** Pone el juego en una situación y la dibuja. */
  async pon(f, x) { await this.p.evaluate(([f, x]) => { const { e, a } = window.__motor(); (0, eval)(`(${f})`)(e, a, x); e.onStateChange?.(e.state); }, [f.toString(), x]); await this.p.waitForTimeout(this.calma ?? 90); }
  dice() { return this.p.evaluate(() => window.__dice()); }
  async espera(f, x, que, ms = 6000) { try { await this.p.waitForFunction(([f, x]) => { const m = window.__motor?.(); return m && (0, eval)(`(${f})`)(m.e, m.a, x); }, [f.toString(), x], { timeout: ms, polling: 40 }); return true; } catch { this.falla(`${que}: no pasó`); return false; } }
  /** Anota qué botones hay en la pantalla que se ve, para saber si alguno quedó sin probar. */
  async anota(pantalla) { this.donde = pantalla; const s = this.vistos.get(pantalla) ?? new Set(); for (const i of await this.p.evaluate(() => window.__ids())) s.add(i); this.vistos.set(pantalla, s); if (!this.tocados.has(pantalla)) this.tocados.set(pantalla, new Set()); }
  da(id) { this.tocados.get(this.donde)?.add(id); }

  async centro(id) {
    const r = await this.p.evaluate(id => {
      const b = window.__boton(id); if (!b) return null;
      if (b.closest('[data-desliza]')) b.scrollIntoView({ block: 'center', inline: 'center' });
      const q = (b.tagName === 'INPUT' ? b.closest('label') ?? b : b).getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, t = document.elementFromPoint(x, y);
      return { x, y, w: q.width, h: q.height, suyo: !!t && (b.contains(t) || !!b.closest('label')?.contains(t)), tapa: t && !b.contains(t) ? `${t.tagName}.${t.className}` : '' };
    }, id);
    if (!r) throw new Error(`no existe el botón ${id} en ${this.donde}`);
    if (!r.suyo) this.falla(`${this.donde} › ${id}: lo tapa ${r.tapa}`);
    if (this.movil && (r.w < 43.5 || r.h < 43.5)) this.falla(`${this.donde} › ${id}: mide ${Math.round(r.w)}×${Math.round(r.h)}, difícil de tocar`);
    return r;
  }
  /** Lo aprieta de verdad y se fija en que se hunda mientras está apretado. */
  async aprieta(id) {
    const { x, y } = await this.centro(id), hundido = () => this.p.evaluate(id => { const b = window.__boton(id); return !b || b.tagName === 'INPUT' || getComputedStyle(b).transform !== 'none'; }, id);
    let h = true;
    if (this.movil) {
      await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let n = 0; n < 8 && !(h = await hundido()); n++) await this.p.waitForTimeout(25);
      await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else { await this.p.mouse.move(x, y, { steps: 2 }); await this.p.mouse.down(); h = await hundido(); await this.p.mouse.up(); }
    if (!h) this.falla(`${this.donde} › ${id}: no se hunde al apretarlo`);
  }
  /**
   * Un botón: `pasa` mira el juego (recibe motor, acciones y lo que regresó `antes`), `dice` es lo que
   * la pantalla tiene que decir después. Sin `quieta`, también tienen que cambiar los dibujos.
   */
  async usa(id, { pasa, antes, dice, que = '', quieta = false, x } = {}) {
    const cual = `${this.donde} › ${id}${que ? ` (${que})` : ''}`; this.da(id);
    const previo = await this.deja(antes ?? (() => null), x);
    if (await this.p.evaluate(id => !!window.__boton(id)?.closest('[data-desliza]'), id)) { await this.centro(id); await this.p.waitForTimeout(60); }
    let f1, f2; if (!quieta) { await this.p.waitForFunction(() => document.getAnimations().every(n => n.playState !== 'running' || n.effect?.getTiming().iterations === Infinity), null, { timeout: 1500 }).catch(() => {}); f1 = await this.p.screenshot(); await this.p.waitForTimeout(110); f2 = await this.p.screenshot(); }
    const m0 = this.mal.length; await this.aprieta(id);
    if (pasa) try { await this.p.waitForFunction(([f, previo, x]) => { const { e, a } = window.__motor(); return (0, eval)(`(${f})`)(e, a, previo, x); }, [pasa.toString(), previo, x], { timeout: 2500, polling: 40 }); } catch { this.falla(`${cual}: no hizo lo suyo`); }
    if (dice) try { await this.p.waitForFunction(([s, f]) => new RegExp(s, f).test(window.__dice()), [dice.source, dice.flags], { timeout: 1500, polling: 40 }); } catch { this.falla(`${cual}: no lo dice (${dice}): ${(await this.dice()).slice(0, 110)}`); }
    if (!quieta) { await this.p.waitForTimeout(120); const n = cambio(f1, f2, await this.p.screenshot()); if (n < 6) this.falla(`${cual}: no se nota en la pantalla (${n})`); }
    if (this.mal.length === m0) this.bien++;
  }
  /** Volver, con el botón de la pantalla. */
  async vuelve(a, que = '') { await this.usa('volver', { pasa: (e, _, __, a) => e.state === a, x: a, que }); }
  /** Un grupo de botones iguales: los tres primeros con todo y los demás sin fotos. */
  async cada(prefijo, op, tope = 14) {
    const ids = (await this.p.evaluate(() => window.__ids())).filter(i => i.startsWith(prefijo)); if (!ids.length) { this.falla(`${this.donde}: no hay ningún ${prefijo}`); return; }
    // El que ya está escogido va al último: tocarlo no cambia nada todavía.
    const ya = await this.p.evaluate(p => [...window.__capa().querySelectorAll('[aria-pressed=true],[aria-selected=true],[aria-checked=true]')].map(b => b.dataset.id).find(i => i?.startsWith(p)), prefijo);
    const l = [...ids.filter(i => i !== ya), ...(ya ? [ya] : [])]; if (l.length === 1) op = { ...op, quieta: true };
    for (const [n, id] of l.slice(0, tope).entries()) await this.usa(id, { ...op, x: id, quieta: op.quieta || n > 2 });
    for (const id of l.slice(tope)) this.da(id);
  }
}

// ---- situaciones
const S = { MENU: 'MENU' };
const enAtraco = (e, a, op = {}) => {
  // Un atraco de verdad se empieza desde el plan; aquí solo se le ponen cosas en las alas.
  Object.assign(e.player, { bankKeys: 2, crumbs: 60 }); e.player.items = ['hot_sauce', 'double_yolk', 'butter', 'reinforced_shell']; e.player.activeItem = 'emergency_quack'; if (op.vida) e.player.hp = op.vida;
};
async function empieza(t, { modo = 'atraco', dif = 'dificultad-easy' } = {}) {
  await t.pon((e, a) => { e.heistCheckpointFloor = 0; e.endlessCheckpointRound = 0; a.aGuarida(); });
  await t.pon((e, a, modo) => a.abrir(modo), modo);
  if (modo === 'diario') await t.pon((e, a) => a.entrar()); else await t.pon((e, a) => { a.elegirDificultad(0); a.entrar(); });
  await t.espera(e => e.state === 'PLAYING' || /INTRO/.test(e.state), null, `empezar ${modo}`);
  await t.p.waitForTimeout(500); await (t.movil ? t.p.touchscreen.tap(420, 120) : t.p.keyboard.press('Enter'));
  await t.espera(e => e.state === 'PLAYING', null, 'llegar a la sala', 9000);
  await t.pon(enAtraco);
}
const pausa = t => t.pon((e, a) => { e.confirmKind = null; e.swap = null; e.activeSwap = null; a.irA('PAUSED'); });

const PARTES = {
  async inicio(t) {
    const va = { banda: ['CREW', /La banda/], armario: ['WARDROBE', /Armario/], mejoras: ['UPGRADES', /Mejoras/], coleccion: ['COLLECTION', /Colección/], carrera: ['CAREER', /Carrera/], ajustes: ['SETTINGS', /Ajustes/] };
    const casa = () => t.pon((e, a) => { e.banda = { liberados: ['radio', 'tupper'], escogido: 'pollito', marcas: [] }; e.heistCheckpointFloor = 0; e.endlessCheckpointRound = 0; a.aGuarida(); });
    await casa(); await t.anota('inicio');
    await t.usa('inicio', { pasa: e => e.state === 'MENU', quieta: true, que: 'ya estás ahí' });
    // La charola de la rosca solo sale del 2 al 10 de enero.
    if (t.vistos.get('inicio').has('rosca')) { await t.usa('rosca', { pasa: () => !!document.querySelector('.mn-charola-dice'), dice: /rebanada/i }); await t.usa('rosca', { pasa: () => !document.querySelector('.mn-charola-dice') }); }
    for (const [id, [s, dice]] of Object.entries({ ...va, atraco: ['DIFFICULTY', /Plan/], sinfin: ['DIFFICULTY', /Atraco sin fin/], diario: ['DAILY_BRIEF', /Desafío diario/], como: ['HOW_TO_PLAY', /Cómo jugar/], equipo: ['CREW', /La banda/], amigos: ['FRIENDS', /Con amigos/], cuenta: ['SETTINGS', /Crear cuenta/] })) {
      t.donde = 'inicio'; await t.usa(id, { pasa: (e, a, _, s) => e.state === s, dice, x: s }); t.donde = 'inicio'; t.da('volver'); await t.vuelve('MENU', `desde ${id}`);
    }
    // La barra lleva a cualquier sección desde cualquier otra, y Inicio siempre regresa.
    const orden = Object.keys(va); for (const [i, de] of orden.entries()) {
      await t.pon((e, a, x) => a.abrir(x), de); t.vistos.set(`barra en ${de}`, new Set(['inicio', ...orden])); t.tocados.set(`barra en ${de}`, new Set()); t.donde = `barra en ${de}`;
      for (const id of [...orden.slice(i + 1), ...orden.slice(0, i)]) { await t.usa(id, { pasa: (e, a, _, s) => e.state === s, x: va[id][0], quieta: true }); await t.pon((e, a, x) => a.abrir(x), de); }
      await t.usa(de, { pasa: (e, a, _, s) => e.state === s, x: va[de][0], quieta: true, que: 'ya estás ahí' }); await t.usa('inicio', { pasa: e => e.state === 'MENU', quieta: i > 1 });
    }
  },
  async plan(t) {
    const abre = (modo, loco = false) => t.pon((e, a, [modo, loco]) => { e.madUnlocked = loco; e.heistCheckpointFloor = 0; e.endlessCheckpointRound = 0; e.seedInput = ''; e.difficultyIndex = 1; e.difficulty = 'normal'; a.aGuarida(); a.abrir(modo); }, [modo, loco]);
    for (const modo of ['atraco', 'sinfin']) {
      await abre(modo); await t.anota(`plan ${modo}`);
      if (modo === 'atraco') { // Quien no ha ganado ve el aviso; quien ya ganó, no.
        const lugar = (l, dice) => t.usa('lugar-' + l, { pasa: (e, a, _, l) => e.lugar === l && window.__boton('lugar-' + l).getAttribute('aria-pressed') === 'true', dice, x: l });
        await lugar('tren', /Más difícil que el banco\. Te conviene conocerlo primero.*Subir al tren/); await lugar('sucursal', /Atraco corto: tres pisos y su propio jefe.*Entrar a la sucursal/); await lugar('banco', /Entrar al banco/);
      }
      const elige = (n, op = {}) => t.usa('dificultad-' + ['easy', 'normal', 'hard', 'mad'][n], { pasa: (e, a, _, n) => e.difficultyIndex === n && document.querySelector('[role=radio][aria-checked=true]').dataset.id === 'dificultad-' + ['easy', 'normal', 'hard', 'mad'][n], x: n, ...op });
      await elige(0); await elige(2); await elige(1);
      await t.usa('dificultad-mad', { pasa: e => e.difficultyIndex === 1, dice: /Termina un atraco en cualquier dificultad para abrirlo/, que: 'cerrada' });
      await abre(modo, true); await elige(3, { que: 'abierta' });
      await t.usa('quien', { pasa: e => e.state === 'CREW', dice: /La banda/ }); await t.pon((e, a) => a.volver());
      if (modo === 'atraco') {
        const { x, y } = await t.centro('codigo'); t.da('codigo'); await (t.movil ? t.p.touchscreen.tap(x, y) : t.p.mouse.click(x, y)); await t.p.keyboard.type('pan wasd-7');
        if (await t.p.inputValue('[data-id=codigo]') !== 'PANWASD-7' || await t.deja(e => e.seedInput) !== 'PANWASD-7') t.falla(`plan › codigo: quedó "${await t.p.inputValue('[data-id=codigo]')}"`); else t.bien++;
        await t.p.keyboard.press('Enter');
      }
      t.donde = `plan ${modo}`; await t.vuelve('MENU'); await abre(modo); await elige(0);
      if (modo === 'atraco') await t.pon((e, a) => a.codigo('PANWASD-7'));
      await t.usa('entrar', { pasa: (e, a, _, m) => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.gameMode === (m === 'atraco' ? 'heist' : 'endless') && e.difficulty === 'easy' && (m !== 'atraco' || e.run.seed === 'PANWASD-7'), x: modo });
      await t.espera(e => e.state === 'PLAYING', null, 'entrar a la sala', 9000);
    }
  },
  async tren(t) {
    // El tren completo por los menús: escogerlo, subir, ver su mapa, guardar, recargar la página, seguir y empezar otro.
    await t.pon((e, a) => { e.heistCheckpointFloor = 0; e.lugar = 'banco'; e.seedInput = ''; e.difficultyIndex = 1; e.difficulty = 'normal'; a.aGuarida(); a.abrir('atraco'); }); await t.anota('plan del tren'); for (const i of t.vistos.get('plan del tren')) t.da(i);
    await t.usa('lugar-tren', { pasa: e => e.lugar === 'tren', dice: /Subir al tren/ });
    await t.usa('entrar', { pasa: e => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.lugar === 'tren' }); /* la presentación del atraco dura 2.5 s y el tramo se arma después */ await t.espera(e => e.state === 'PLAYING' && e.map.floorIndex === 10 && e.run.lugar === 'tren', null, 'subir al tren', 12000);
    const semilla = await t.deja(e => e.run.seed); await t.pon((e, a) => { for (const r of e.map.rooms.values()) r.revealed = true; a.irA('PAUSED'); a.mapa(); }); await t.anota('mapa del tren'); if (!/Tramo 1/.test(await t.dice())) t.falla('el mapa del tren no dice en qué tramo vas'); else t.bien++;
    await t.cada('sala-', { pasa: (e, a, _, id) => e.mapView.selected === id.slice(5) && window.__boton(id).getAttribute('aria-pressed') === 'true' }, 13); for (const i of t.vistos.get('mapa del tren')) if (!i.startsWith('sala-')) t.da(i); await t.vuelve('PAUSED');
    await t.pon((e, a) => a.confirmar('quit')); await t.usa('aceptar', { pasa: e => e.state === 'MENU' && e.heistCheckpointFloor === 11, dice: /Seguir el atraco.*Vas en el tramo 1 de 4/ });
    await t.p.reload(); await t.p.waitForSelector('.mn-guarida'); await t.espera(() => true, null, 'volver a abrir'); if (!/Vas en el tramo 1 de 4/.test(await t.dice())) t.falla('al volver a abrir el juego ya no sale el tren guardado'); else t.bien++;
    await t.pon((e, a) => a.abrir('atraco')); t.donde = 'tren guardado';
    await t.usa('seguir', { pasa: (e, a, _, s) => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.map.floorIndex === 10 && e.run.seed === s, x: semilla }); await t.espera(e => e.state === 'PLAYING', null, 'seguir el tren', 12000);
    await t.pon((e, a) => { a.irA('PAUSED'); a.confirmar('quit'); a.aceptarConfirmacion(); a.abrir('atraco'); }); await t.usa('otro', { pasa: e => e.state === 'CONFIRM', dice: /¿Empezar otro atraco\?.*tramo 1/ });
    await t.usa('aceptar', { pasa: e => e.state === 'DIFFICULTY' && e.heistCheckpointFloor === 0, dice: /Plan/ });
  },
  async sucursal(t) {
    // La sucursal por los menús: escogerla, entrar, guardar, recargar la página y seguirla donde iba.
    await t.pon((e, a) => { e.heistCheckpointFloor = 0; e.lugar = 'banco'; e.seedInput = ''; e.difficultyIndex = 1; e.difficulty = 'normal'; a.aGuarida(); a.abrir('atraco'); });
    await t.usa('lugar-sucursal', { pasa: e => e.lugar === 'sucursal', dice: /Entrar a la sucursal/ });
    await t.usa('entrar', { pasa: e => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.lugar === 'sucursal' }); await t.espera(e => e.state === 'PLAYING' && e.map.floorIndex === 20 && e.run.lugar === 'sucursal', null, 'entrar a la sucursal', 12000);
    const semilla = await t.deja(e => e.run.seed); await t.pon((e, a) => { a.irA('PAUSED'); a.confirmar('quit'); }); await t.usa('aceptar', { pasa: e => e.state === 'MENU' && e.heistCheckpointFloor === 21, dice: /Seguir el atraco.*Sucursal, piso 1 de 3/ });
    await t.p.reload(); await t.p.waitForSelector('.mn-guarida'); await t.espera(() => true, null, 'volver a abrir'); if (!/Sucursal, piso 1 de 3/.test(await t.dice())) t.falla('al volver a abrir el juego ya no sale la sucursal guardada'); else t.bien++;
    await t.pon((e, a) => a.abrir('atraco')); t.donde = 'sucursal guardada';
    await t.usa('seguir', { pasa: (e, a, _, s) => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.map.floorIndex === 20 && e.run.seed === s, x: semilla }); await t.espera(e => e.state === 'PLAYING', null, 'seguir la sucursal', 12000);
    await t.pon((e, a) => { a.irA('PAUSED'); a.confirmar('quit'); a.aceptarConfirmacion(); a.abrir('atraco'); }); await t.usa('otro', { pasa: e => e.state === 'CONFIRM', dice: /¿Empezar otro atraco\?.*piso 1 de la sucursal/ });
    await t.usa('aceptar', { pasa: e => e.state === 'DIFFICULTY' && e.heistCheckpointFloor === 0, dice: /Plan/ });
  },
  async guardado(t) {
    // Se guarda uno de verdad: empezar, pausar, salir. Luego se sigue y luego se borra.
    await empieza(t); const semilla = await t.deja(e => e.run.seed); await pausa(t); await t.anota('pausa');
    await t.usa('salir', { pasa: e => e.state === 'CONFIRM', dice: /¿Salir a la guarida\?.*Guardar y salir/ }); await t.anota('ventana salir');
    await t.usa('cancelar', { pasa: e => e.state === 'PAUSED' }); await t.pon((e, a) => a.confirmar('quit'));
    await t.usa('aceptar', { pasa: e => e.state === 'MENU' && e.heistCheckpointFloor === 1 && !!localStorage.getItem('duckheist_heist_checkpoint'), dice: /Seguir el atraco.*Vas en el piso 1 de 6/ });
    t.vistos.delete('pausa'); await t.p.reload(); await t.p.waitForSelector('.mn-guarida'); await t.espera(() => true, null, 'volver a abrir'); t.donde = 'inicio';
    if (!/Vas en el piso 1 de 6/.test(await t.dice())) t.falla('al volver a abrir el juego ya no sale el atraco guardado'); else t.bien++;
    await t.pon((e, a) => a.abrir('atraco')); await t.anota('atraco guardado'); await t.vuelve('MENU'); await t.pon((e, a) => a.abrir('atraco'));
    await t.usa('seguir', { pasa: (e, a, _, s) => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.run.seed === s && e.player.items.includes('hot_sauce'), x: semilla, que: 'trae lo mismo' });
    await t.espera(e => e.state === 'PLAYING', null, 'seguir el atraco', 9000); await t.pon((e, a) => { a.irA('PAUSED'); a.confirmar('quit'); a.aceptarConfirmacion(); a.abrir('atraco'); });
    t.donde = 'atraco guardado'; await t.usa('otro', { pasa: e => e.state === 'CONFIRM', dice: /¿Empezar otro atraco\?.*piso 1/ }); await t.anota('ventana empezar otro');
    await t.usa('cancelar', { pasa: e => e.state === 'ENDLESS_RESUME' && e.heistCheckpointFloor === 1 }); await t.pon((e, a) => a.empezarOtro());
    await t.usa('aceptar', { pasa: e => e.state === 'DIFFICULTY' && e.heistCheckpointFloor === 0 && !localStorage.getItem('duckheist_heist_checkpoint'), dice: /Plan/ });
    // Un guardado que ya no se puede leer: lo dice y deja empezar uno nuevo.
    await t.pon((e, a) => { a.aGuarida(); e.endlessCheckpointRound = 10; e.endlessCheckpointDifficulty = 'normal'; a.abrir('sinfin'); }); await t.anota('sin fin guardado');
    await t.usa('otro', { pasa: e => e.state === 'CONFIRM', dice: /¿Empezar otro sin fin\?.*ronda 10/ }); await t.pon((e, a) => a.cancelar());
    await t.usa('seguir', { pasa: e => e.state === 'DIFFICULTY', dice: /ya no se pudo abrir\. Empieza uno nuevo/, que: 'guardado roto' });
  },
  async diario(t) {
    await t.pon((e, a) => a.abrir('diario')); await t.anota('diario'); await t.vuelve('MENU'); await t.pon((e, a) => a.abrir('diario'));
    await t.cada('pestana-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-selected') === 'true' }); await t.pon((e, a) => { a.aGuarida(); a.abrir('diario'); });
    await t.usa('empezar', { pasa: e => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.gameMode === 'daily' });
  },
  async mejoras(t) {
    await t.pon((e, a) => { e.totalGoldenCrumbs = 1000; e.metaLevels = {}; a.aGuarida(); a.abrir('mejoras'); }); await t.anota('mejoras');
    await t.cada('mejora-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-pressed') === 'true' });
    for (const id of ['mejora-hp', 'mejora-damage', 'mejora-crumbs', 'mejora-dash']) {
      await t.pon((e, a, id) => { document.querySelector(`[data-id="${id}"]`).click(); }, id);
      await t.usa('hornear', { antes: e => ({ n: e.totalGoldenCrumbs, l: { ...e.metaLevels } }), pasa: (e, a, x, id) => { const k = id.slice(7), g = JSON.parse(localStorage.getItem('duckheist_save') ?? '{}'); return e.metaLevels[k] === (x.l[k] ?? 0) + 1 && e.totalGoldenCrumbs < x.n && g.totalGoldenCrumbs === e.totalGoldenCrumbs; }, dice: /subió a nivel 1/, x: id, que: id });
    }
    await t.pon((e, a) => { e.metaLevels = { hp: 3 }; a.verMejora(0); }); await t.usa('hornear', { pasa: e => e.metaLevels.hp === 3, dice: /Esta mejora ya está al máximo/, que: 'al máximo' });
    await t.pon((e, a) => { e.metaLevels = {}; e.totalGoldenCrumbs = 5; a.verMejora(1); }); await t.usa('hornear', { pasa: e => !e.metaLevels.damage && e.totalGoldenCrumbs === 5, dice: /Te faltan 20 monedas\. Las ganas en cada atraco/, que: 'sin monedas' });
    await t.vuelve('MENU');
  },
  async armario(t) {
    await t.pon((e, a) => { e.totalGoldenCrumbs = 5000; e.unlockedSkins = ['robber']; e.equippedSkin = 'robber'; a.aGuarida(); a.abrir('armario'); }); await t.anota('armario');
    await t.cada('aspecto-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-pressed') === 'true' });
    const otro = await t.deja((e, a) => { const id = window.__ids().filter(i => i.startsWith('aspecto-')).map(i => i.slice(8)).find(i => !e.unlockedSkins.includes(i)); document.querySelector(`[data-id="aspecto-${id}"]`).click(); return id; }); await t.p.waitForTimeout(80);
    await t.usa('usar', { antes: e => e.totalGoldenCrumbs, pasa: (e, a, n, id) => e.unlockedSkins.includes(id) && e.totalGoldenCrumbs < n && JSON.parse(localStorage.getItem('duckheist_save')).unlockedSkins.includes(id), dice: /ya es tuyo/, x: otro, que: 'comprar' });
    if (await t.deja((e, a, id) => e.equippedSkin !== id, otro)) await t.usa('usar', { pasa: (e, a, _, id) => e.equippedSkin === id, dice: /Te pusiste/, x: otro, que: 'ponértelo' });
    await t.usa('usar', { pasa: (e, a, _, id) => e.equippedSkin === id, dice: /Ya lo traes puesto/, x: otro, que: 'ya puesto' });
    await t.deja((e, a) => { e.totalGoldenCrumbs = 1; const id = window.__ids().filter(i => i.startsWith('aspecto-')).map(i => i.slice(8)).find(i => !e.unlockedSkins.includes(i)); document.querySelector(`[data-id="aspecto-${id}"]`).click(); }); await t.p.waitForTimeout(80);
    await t.usa('usar', { pasa: e => e.totalGoldenCrumbs === 1, dice: /Te faltan .* monedas\. Las ganas en cada atraco/, que: 'sin monedas' }); await t.vuelve('MENU');
  },
  async sebusca(t) {
    const gano = (ganados, va = 0, estela = null) => t.pon((e, a, [n, va, estela]) => { e.madUnlocked = true; e.seBusca = { ganados: ['robber', 'radio', 'tupper', 'baker', 'king'].slice(0, n), va, estela }; localStorage.setItem('duckheist_sebusca', JSON.stringify(e.seBusca)); e.heistCheckpointFloor = 0; e.difficultyIndex = 1; e.difficulty = 'normal'; a.aGuarida(); a.abrir('atraco'); }, [ganados, va, estela]);
    const cajon = (f, que) => t.p.evaluate(f => (0, eval)(`(${f})`)(JSON.parse(localStorage.getItem('duckheist_sebusca'))), f.toString()).then(b => { if (b) t.bien++; else t.falla(`se busca: no quedó guardado ${que}`); });
    await gano(3); await t.anota('plan de quien ganó'); for (const i of t.vistos.get(t.donde)) if (i !== 'se-busca') t.da(i); // lo demás ya lo toca la parte del plan
    await t.usa('se-busca', { pasa: (e, a) => e.state === 'WANTED' && a.vista.nivel === 4, dice: /3 de 10.*Gente pesada/s }); await t.anota('se busca');
    await t.cada('nivel-', { pasa: (e, a, _, id) => a.vista.nivel === +id.slice(6) && window.__boton(id).getAttribute('aria-pressed') === 'true' });
    // Cerrado: ni se entra ni se usa su premio, y dice por qué.
    await t.pon((e, a) => a.verNivel(7)); await t.usa('ir', { pasa: e => e.state === 'WANTED' && e.seBusca.va === 0, dice: /Gana el nivel 6 para abrir este/, que: 'cerrado' }); await t.usa('estela', { pasa: e => e.seBusca.estela === null, dice: /Gana el nivel 7 para usar esta estela/, que: 'cerrada' });
    await t.pon((e, a) => a.verNivel(2)); await t.usa('estela', { pasa: e => e.seBusca.estela === 'recibos', dice: /Listo: estela de recibos al esquivar.*|Quitar/s, que: 'usar' }); await cajon(g => g.estela === 'recibos', 'la estela');
    await t.usa('estela', { pasa: e => e.seBusca.estela === null, dice: /Vuelves al esquive de siempre/, que: 'quitar' }); await t.usa('estela', { pasa: e => e.seBusca.estela === 'recibos', que: 'otra vez' });
    await t.usa('ir', { pasa: e => e.state === 'DIFFICULTY' && e.seBusca.va === 2, dice: /Nivel 2: precios de susto/, que: 'repetir uno ganado' });
    await t.usa('se-busca', { pasa: (e, a) => e.state === 'WANTED' && a.vista.nivel === 2, que: 'cambiar' }); await t.vuelve('DIFFICULTY', 'sin cambiar nada'); await t.usa('dificultad-hard', { pasa: e => e.seBusca.va === 0 && e.difficultyIndex === 2 && document.querySelectorAll('[role=radio][aria-checked=true]').length === 1, que: 'deja Se busca' }); await cajon(g => g.va === 0 && g.ganados.length === 3, 'que lo dejaste');
    await t.pon((e, a) => { a.abrirSeBusca(); a.verNivel(4); }); await t.usa('ir', { pasa: e => e.state === 'DIFFICULTY' && e.seBusca.va === 4, dice: /Nivel 4: gente pesada/ }); await cajon(g => g.va === 4, 'el nivel');
    if (!t.movil) { // Con teclado: Enter en Se busca abre en tu nivel, flechas hasta el 3, Enter pasa a la acción, Enter lo escoge y la selección queda en Entrar.
      const en = () => t.p.evaluate(() => document.activeElement?.dataset?.id), tecla = async k => { await t.p.keyboard.press(k); await t.p.waitForTimeout(90); }; await t.p.evaluate(() => window.__boton('se-busca').focus()); await tecla('Enter'); await tecla('ArrowLeft'); await tecla('ArrowRight'); await tecla('ArrowLeft');
      const uno = await en(); await tecla('Enter'); const dos = await en(); await tecla('Enter'); const tres = await en(), va = await t.deja(e => `${e.state} ${e.seBusca.va}`);
      if (uno !== 'nivel-3' || dos !== 'ir' || tres !== 'entrar' || va !== 'DIFFICULTY 3') t.falla(`se busca con teclado: ${uno}, ${dos}, ${tres}, ${va}`); else t.bien++; await t.pon((e, a) => a.irPorNivel(4));
    }
    await t.usa('entrar', { pasa: e => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.nivel === 4 && e.difficulty === 'normal' }); await t.espera(e => e.state === 'PLAYING', null, 'entrar con nivel', 12000);
    // Al volver a abrir el juego todo sigue: el nivel, la estela y el atraco a medias.
    await t.pon((e, a) => a.irA('PAUSED')); await t.pon((e, a) => a.loQueLlevo()); await t.pon((e, a) => a.verLlevo?.('atraco')); await t.p.evaluate(() => window.__boton('pestana-atraco')?.click()); await t.p.waitForTimeout(120); if (!/Se busca, nivel 4/.test(await t.dice())) t.falla('se busca: lo que llevas no dice el nivel'); else t.bien++;
    await t.pon((e, a) => { e.run.nivelGanado = 0; a.irA('GAME_OVER'); }); t.donde = 'ticket con nivel'; t.tocados.set(t.donde, new Set()); await t.p.waitForTimeout(1500); await t.usa('otro', { pasa: e => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.nivel === 4, que: 'repetir el nivel' }); await t.espera(e => e.state === 'PLAYING', null, 'repetir', 12000);
    await t.p.evaluate(() => { window.__j = null; }); await t.p.reload(); await t.p.waitForSelector('.mn-guarida', { timeout: 40000 }); if (await t.deja(e => e.seBusca.va === 4 && e.seBusca.estela === 'recibos' && e.seBusca.ganados.length === 3)) t.bien++; else t.falla('se busca: al volver a abrir se perdió algo');
  },
  async banda(t) {
    await t.pon((e, a) => { e.banda = { liberados: ['radio', 'ganzua'], escogido: 'pollito', marcas: ['pollito'] }; a.aGuarida(); a.abrir('banda'); }); await t.anota('banda');
    await t.cada('compa-', { pasa: (e, a, _, id) => a.vista.banda === id.slice(6) && window.__boton(id).getAttribute('aria-pressed') === 'true' });
    await t.pon((e, a) => a.verCompa('radio')); await t.usa('escoger', { pasa: e => e.banda.escogido === 'radio' && JSON.parse(localStorage.getItem('duckheist_banda')).escogido === 'radio', dice: /Listo: entra Radio/ });
    await t.usa('escoger', { pasa: e => e.banda.escogido === 'radio', dice: /Radio ya va a entrar/, que: 'ya escogido' });
    await t.pon((e, a) => a.verCompa('tupper')); await t.usa('escoger', { pasa: e => e.banda.escogido === 'radio', dice: /Doña Tupper sigue en una celda del piso 4/, que: 'sigue en su celda' });
    await t.vuelve('MENU'); if (!/Entra ?Radio/.test(await t.dice())) t.falla('banda: el inicio no dice que entra Radio');
    // Desde el plan, escoger regresa al plan.
    await t.pon((e, a) => { a.abrir('atraco'); a.bandaDesdePlan(); a.verCompa('ganzua'); }); await t.usa('escoger', { pasa: e => e.state === 'DIFFICULTY' && e.banda.escogido === 'ganzua', dice: /Entra ?Ganzúa/, que: 'desde el plan' });
  },
  async coleccion(t) {
    await t.pon((e, a) => { a.aGuarida(); a.abrir('coleccion'); }); await t.anota('coleccion');
    await t.cada('pestana-', { pasa: (e, a, _, id) => e.collectionTab === id.slice(8) && window.__boton(id).getAttribute('aria-selected') === 'true' });
    await t.cada('pieza-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-pressed') === 'true' }, 8);
    for (const n of [1, 2, 3]) await t.usa('ver', { antes: () => window.__boton('ver').textContent, pasa: (e, a, x) => window.__boton('ver').textContent !== x, que: `vuelta ${n}` });
    await t.pon((e, a) => { e.collectionFilter = 'all'; document.querySelector('[data-id=pestana-weapons]').click(); });
    const lista = () => t.p.evaluate(() => window.__ids().filter(i => i.startsWith('pieza-')).join()), distintas = new Set([await lista()]);
    for (const n of [1, 2, 3]) { await t.usa('orden', { antes: () => window.__boton('orden').textContent, pasa: (e, a, x) => window.__boton('orden').textContent !== x, que: `vuelta ${n}` }); distintas.add(await lista()); }
    if (distintas.size < 2) t.falla('coleccion › orden: la lista no cambia de orden'); await t.vuelve('MENU');
  },
  async carrera(t) {
    await t.pon((e, a) => {
      e.runHistory = Array.from({ length: 9 }, (_, i) => ({ id: `${Date.now() - i * 4e7}-X`, mode: ['heist', 'endless', 'daily'][i % 3], difficulty: ['normal', 'mad', 'hard'][i % 3], outcome: ['death', 'victory', 'abandoned'][i % 3], floor: 1 + i % 6, round: i % 3 === 1 ? 12 : 0, time: 60 * (900 + i * 70), enemies: 40 + i, bosses: i, damage: 900 + i * 31, damageTaken: 3, items: i, weapons: 2, golden: 20 + i, seed: `PAN-${i}`, weaponIds: [], itemIds: [], activeItemId: null, synergyIds: [], dailyScore: 14200 }));
      e.career.weapons = { duck_pistol: { runs: 4, kills: 30 }, breadcrumb_shotgun: { runs: 2, kills: 12 } }; e.career.items = { hot_sauce: { runs: 3 }, butter: { runs: 1 } }; a.aGuarida(); a.abrir('carrera');
    }); await t.anota('carrera');
    await t.cada('pestana-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-selected') === 'true' });
    for (const [hoja, prefijo] of [['atracos', 'atraco-'], ['records', 'record-'], ['arsenal', 'arsenal-'], ['encargos', 'encargo-'], ['logros', 'logro-']]) {
      await t.pon((e, a, h) => document.querySelector(`[data-id=pestana-${h}]`).click(), hoja); await t.anota('carrera');
      await t.cada(prefijo, { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-pressed') === 'true' }, 16);
    }
    await t.vuelve('MENU');
  },
  async sonido(t) {
    await t.pon((e, a) => { a.aGuarida(); a.abrir('ajustes'); }); await t.anota('ajustes sonido'); if (!t.movil) await t.p.mouse.click(700, 5); else await t.p.touchscreen.tap(500, 380);
    const guardado = k => JSON.parse(localStorage.getItem('duckheist_settings') ?? localStorage.getItem('duckheist_save') ?? '{}');
    for (const k of ['master', 'music', 'sfx']) {
      await t.pon((e, a, k) => { e.settings.muted = false; e.settings[k] = .5; }, k);
      await t.usa(k + '-mas', { pasa: (e, a, _, k) => Math.abs(e.settings[k] - .6) < .01, dice: /60%/, x: k }); await t.usa(k + '-menos', { pasa: (e, a, _, k) => Math.abs(e.settings[k] - .5) < .01, dice: /50%/, x: k });
      await t.arrastra(k, .9, (e, a, k) => e.settings[k] >= .8, k);
    }
    const suena = async (que, si) => { await t.pon((e, a) => { e.settings.music = 0; }); await t.p.waitForTimeout(500); const antes = await t.p.evaluate(() => window.__oye(150)); const oido = t.p.evaluate(() => window.__oye(700)); await t.aprieta('probar'); const n = await oido; if (si ? n < .01 : n > .01 && n > antes) t.falla(`ajustes › probar (${que}): se oye ${n.toFixed(3)}`); else t.bien++; };
    await t.pon((e, a) => { Object.assign(e.settings, { muted: false, master: .8, sfx: .8 }); }); t.da('probar'); await suena('con sonido', true);
    await t.usa('muted', { antes: e => e.settings.muted, pasa: (e, a, x) => e.settings.muted !== x, dice: /Está callado/, que: 'callar' });
    await t.usa('probar', { pasa: e => e.settings.muted, dice: /Sube el volumen general y los efectos para oírlo/, que: 'callado' }); if (await t.p.evaluate(() => window.__oye(300)) > .01) t.falla('ajustes: callado y todavía suena'); else t.bien++;
    await t.usa('muted', { pasa: e => !e.settings.muted, dice: /Así suena/, que: 'prender' }); await t.pon((e, a) => { e.settings.muted = true; });
    await t.usa('master-menos', { pasa: e => !e.settings.muted, que: 'mover un volumen lo prende' });
    await t.pon((e, a) => { Object.assign(e.settings, { master: 0, music: .5, muted: false }); }); await t.usa('master-menos', { pasa: e => e.settings.master === 0, quieta: true, que: 'ya está en cero' });
    await t.pon((e, a) => { Object.assign(e.settings, { master: 1 }); }); await t.usa('master-mas', { pasa: e => e.settings.master === 1, quieta: true, que: 'ya está al tope' });
    await t.usa('master-menos', { pasa: e => Math.abs(e.settings.master - .9) < .01 }); await t.quedaGuardado('master', .9);
    await t.pon((e, a) => { a.aGuarida(); a.abrir('ajustes'); }); await t.cada('pestana-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-selected') === 'true' }); await t.vuelve('MENU');
  },
  async pantalla(t) {
    const abre = v => t.pon((e, a, v) => { a.aGuarida(); a.abrir('ajustes'); a.verAjustes(v); }, v), foro = () => t.p.evaluate(() => getComputedStyle(window.__capa().querySelector('.mn-escenario canvas')).filter);
    await abre('pantalla'); await t.anota('ajustes pantalla'); await t.cada('pestana-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-selected') === 'true' }); await abre('pantalla');
    const f0 = await foro(); await t.usa('brightness-mas', { antes: e => e.settings.brightness, pasa: (e, a, x) => Math.abs(e.settings.brightness - x - .1) < .01, dice: /Brillo al 110%/ }); if (await foro() === f0) t.falla('ajustes › brillo: la muestra no cambia de brillo'); else t.bien++;
    await t.usa('brightness-menos', { pasa: e => Math.abs(e.settings.brightness - 1) < .01, dice: /Brillo al 100%/ }); await t.arrastra('brightness', .05, e => e.settings.brightness < .75);
    await t.pon(e => { e.settings.shake = 1; }); await t.usa('shake-menos', { pasa: e => e.settings.shake === .5, dice: /tiembla 1 de 4/ }); await t.usa('shake-menos', { pasa: e => e.settings.shake === 0, dice: /ya no tiembla/ }); await t.usa('shake-mas', { pasa: e => e.settings.shake === .5, dice: /tiembla 1 de 4/ }); await t.arrastra('shake', .97, e => e.settings.shake === 2);
    await t.usa('damageNumbers', { antes: e => e.settings.damageNumbers, pasa: (e, a, x) => e.settings.damageNumbers !== x, dice: /golpes ya no dicen|Cada golpe dice/ }); await t.usa('damageNumbers', { antes: e => e.settings.damageNumbers, pasa: (e, a, x) => e.settings.damageNumbers !== x, dice: /golpes ya no dicen|Cada golpe dice/, que: 'de regreso' });
    if ((await t.p.evaluate(() => window.__ids())).includes('fullscreen')) {
      const lleno = si => t.usa('fullscreen', { pasa: (e, a, _, si) => !!document.fullscreenElement === si && e.settings.fullscreen === si && window.__boton('fullscreen').getAttribute('aria-checked') === String(si), x: si, que: si ? 'poner' : 'quitar', quieta: true });
      await lleno(true); await lleno(false); if (!t.movil) for (const si of [true, false]) { await t.p.keyboard.press('f'); await t.espera((e, a, si) => !!document.fullscreenElement === si, si, `tecla F, pantalla completa ${si ? 'sí' : 'no'}`); }
    }
    await abre('comodidad'); await t.anota('ajustes comodidad'); for (const i of t.vistos.get(t.donde)) if (i.startsWith('pestana-')) t.da(i);
    for (const si of [true, false]) await t.usa('reduceMotion', { pasa: (e, a, _, si) => e.settings.reduceMotion === si && (document.querySelector('.mn:not(.pt)').dataset.quieto !== undefined) === si, x: si, dice: si ? /Los adornos se quedan quietos/ : /Todo se mueve como siempre/, que: String(si) });
    for (const si of [true, false]) await t.usa('highContrast', { pasa: (e, a, _, si) => e.settings.highContrast === si && (document.querySelector('.mn:not(.pt)').dataset.contraste !== undefined) === si, x: si, dice: si ? /Fondos más oscuros/ : /Los colores de siempre/, que: String(si) });
    await t.usa('accessPreset', { pasa: e => e.settings.reduceMotion && e.settings.highContrast && e.settings.shake === 0 && e.settings.brightness > 1, dice: /Listo: menos movimiento/ }); await t.quedaGuardado('highContrast', true);
    if (t.movil) { await abre('pantalla'); await t.anota('ajustes pantalla'); t.da('instalar'); const { x, y } = await t.centro('instalar'); await t.p.touchscreen.tap(x, y); try { await t.p.waitForSelector('.mv-app', { timeout: 8000 }); t.bien++; } catch { t.falla('ajustes › instalar: no abre la pantalla para instalar'); } }
  },
  async controles(t) {
    if (t.movil) return;
    await t.pon((e, a) => { a.aGuarida(); a.abrir('ajustes'); a.verAjustes('controles'); }); await t.anota('ajustes controles'); await t.cada('pestana-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-selected') === 'true' });
    await t.pon((e, a) => a.verAjustes('controles')); const teclas = (await t.p.evaluate(() => window.__ids())).filter(i => i.startsWith('tecla-')), libres = 'yuiopghjklzxcvbn90'.split('');
    for (const [n, id] of teclas.entries()) {
      await t.usa(id, { pasa: e => e.controlCapture, dice: /Presiona la tecla nueva/, quieta: n > 2 }); const k = libres[n]; await t.p.keyboard.press(k);
      await t.espera((e, a, [id, k]) => !e.controlCapture && e.bindings[id] === k && window.__boton('tecla-' + id).textContent.endsWith(k.toUpperCase()) && JSON.stringify(localStorage).includes(id), [id.slice(6), k], `${id} con la tecla ${k}`, 2500);
    }
    await t.usa(teclas[0], { pasa: e => e.controlCapture, que: 'y me arrepiento' }); await t.usa(teclas[0], { pasa: e => !e.controlCapture, que: 'tocarla otra vez cancela' }); await t.usa(teclas[0], { pasa: e => e.controlCapture, quieta: true }); await t.p.keyboard.press('Escape'); await t.espera(e => !e.controlCapture && e.state === 'CONTROLS', null, 'Esc cancela');
    await t.usa(teclas[0], { pasa: e => e.controlCapture, quieta: true }); await t.p.keyboard.press('f'); if (!/La F siempre es pantalla completa/.test(await t.dice())) t.falla('controles: no dice por qué no acepta la F'); await t.p.keyboard.press(libres[1]);
    if (!/usaba .*Ahora usa/.test(await t.dice())) t.falla('controles: no dice que dos acciones cambiaron de tecla'); else t.bien++;
    await t.p.keyboard.press('m'); if (!/No la usas en la partida|Mapa/.test(await t.dice())) t.falla('controles: la tecla de prueba no dice qué hace');
    await t.usa('de-siempre', { pasa: e => e.controlResetConfirm, dice: /¿Volver a los controles de siempre\?/ }); await t.anota('ventana controles'); await t.usa('cancelar', { pasa: e => !e.controlResetConfirm && e.bindings.moveDown !== 's' });
    await t.pon((e, a) => a.pedirControlesDeSiempre()); await t.usa('aceptar', { pasa: e => !e.controlResetConfirm && e.bindings.moveUp === 'w' && e.bindings.moveDown === 's', dice: /volvieron a los de siempre/ }); await t.vuelve('MENU');
  },
  async como(t) {
    await t.pon((e, a) => { a.aGuarida(); a.abrir('como'); }); await t.anota('como'); const suyo = { pasa: (e, a, _, id) => (window.__boton(id).getAttribute('aria-pressed') ?? window.__boton(id).getAttribute('aria-selected')) === 'true' };
    await t.cada('paso-', suyo); await t.usa('pestana-controles', { ...suyo, x: 'pestana-controles' }); await t.anota('como'); await t.cada('control-', suyo);
    if (!t.movil) { const f = async () => t.p.evaluate(() => window.__capa().querySelector('.mn-escenario').innerHTML); const antes = await f(); await t.p.keyboard.down('m'); await t.p.waitForTimeout(80); if (await f() === antes) t.falla('como: la tecla presionada no se prende en el dibujo'); else t.bien++; await t.p.keyboard.up('m'); }
    await t.usa('pestana-receta', { ...suyo, x: 'pestana-receta' }); await t.vuelve('MENU');
  },
  async pausa(t) {
    await empieza(t); await pausa(t); await t.anota('pausa');
    await t.usa('seguir', { pasa: e => e.state === 'PLAYING' }); await pausa(t);
    for (const [id, s, dice] of [['mapa', 'MAP', /Piso 1/], ['ajustes', 'SETTINGS', /Ajustes/], ['como', 'HOW_TO_PLAY', /Cómo jugar/], ...(t.movil ? [['llevo', 'RUN_INFO', /Lo que llevo/]] : [])]) {
      t.donde = 'pausa'; await t.usa(id, { pasa: (e, a, _, s) => e.state === s, dice, x: s }); await t.anota(`${id} desde la pausa`); if (id === 'llevo') {
        await t.cada('cosa-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-pressed') === 'true' }); for (const p of ['pestana-atraco', 'pestana-equipo']) await t.usa(p, { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-selected') === 'true', x: p, dice: p === 'pestana-atraco' ? /Salas limpias/ : undefined });
      } else for (const i of t.vistos.get(t.donde)) t.da(i); // sus botones se prueban en su propia parte
      await t.vuelve('PAUSED');
    }
    t.donde = 'pausa'; if (!t.movil) await t.cada('objeto-', { pasa: (e, a, _, id) => window.__boton(id).getAttribute('aria-pressed') === 'true' });
    await t.usa('reiniciar', { pasa: e => e.state === 'CONFIRM', dice: /¿Empezar de nuevo\?.*Pierdes las armas/ }); await t.anota('ventana empezar de nuevo'); await t.usa('cancelar', { pasa: e => e.state === 'PAUSED' && e.player.items.length === 4 }); await t.pon((e, a) => a.confirmar('restart'));
    await t.usa('aceptar', { pasa: e => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.player.items.length === 0 }); t.donde = 'pausa'; t.da('salir'); // se prueba completo en "guardado"
    // En el desafío diario y en el sin fin no hay nada que guardar: se abandona.
    for (const modo of ['diario', 'sinfin']) { await empieza(t, { modo }); await pausa(t); await t.anota(`pausa ${modo}`); for (const i of t.vistos.get(t.donde)) t.da(i); await t.usa('salir', { pasa: e => e.state === 'CONFIRM', dice: /¿Abandonar el atraco\?/ }); await t.usa('aceptar', { pasa: e => e.state === 'MENU', dice: /Planear el atraco/ }); }
  },
  async mapa(t) {
    await empieza(t); await t.pon((e, a) => { for (const r of e.map.rooms.values()) r.revealed = true; e.player.items.push('stolen_gps'); a.irA('PAUSED'); a.mapa(); }); await t.anota('mapa');
    await t.cada('sala-', { pasa: (e, a, _, id) => e.mapView.selected === id.slice(5) && window.__boton(id).getAttribute('aria-pressed') === 'true' }, 8);
    for (const id of ['gps-shop', 'gps-boss', 'gps-stairs']) { // si todavía no lo encuentras, te lo dice
      const hay = await t.deja((e, a, id) => { a.irAlAcceso(id.slice(4)); const si = !!e.mapView.gpsTarget; e.mapView.gpsTarget = null; e.mapView.selected = e.currentKey; a.avisar(''); return si; }, id); await t.p.waitForTimeout(120);
      await t.usa(id, hay ? { pasa: (e, a, _, id) => e.mapView.gpsTarget === id.slice(4) && window.__boton(id).getAttribute('aria-pressed') === 'true', x: id } : { pasa: e => !e.mapView.gpsTarget, dice: /Todavía no encuentras/ });
    }
    await t.vuelve('PAUSED');
  },
  async cambio(t) {
    await empieza(t); const arma = () => t.pon((e, a) => { e.confirmKind = null; a.irA('PLAYING'); e.player.weapons = [e.player.weapons[0], { ...e.player.weapons[0], id: 'breadcrumb_shotgun' }]; e.contents.get(e.currentKey).items = [{ x: e.player.x, y: e.player.y, itemId: 'baguette_sniper', isWeapon: true }]; e.swap = { itemId: 'baguette_sniper', slot: 0, from: 'floor', srcIndex: 0, worldX: e.player.x, worldY: e.player.y, roomKey: e.currentKey }; e.swapSel = 0; });
    t.calma = 420; // estas pantallas esperan un cuarto de segundo antes de aceptar botones
    await arma(); await t.anota('cambio de arma'); await t.vuelve('PLAYING', 'no cambiar'); if (await t.deja(e => !!e.swap || e.player.weapons.some(w => w?.id === 'baguette_sniper'))) t.falla('cambio › volver: cambió el arma');
    for (const i of [0, 1]) { await arma(); await t.usa('dejar-' + i, { pasa: (e, a, _, i) => !e.swap && e.player.weapons[i]?.id === 'baguette_sniper', x: i }); }
    const objeto = () => t.pon((e, a) => { a.irA('PLAYING'); e.player.activeItem = 'emergency_quack'; e.contents.get(e.currentKey).items = [{ x: e.player.x, y: e.player.y, itemId: 'bread_grenade', isWeapon: false, isActive: true }]; e.activeSwap = { itemId: 'bread_grenade', from: 'floor', srcIndex: 0, worldX: e.player.x, worldY: e.player.y, roomKey: e.currentKey }; });
    await objeto(); await t.anota('cambio de objeto'); await t.usa('mio', { pasa: e => !e.activeSwap && e.player.activeItem === 'emergency_quack' }); await objeto(); await t.usa('cambiar', { pasa: e => !e.activeSwap && e.player.activeItem === 'bread_grenade' });
  },
  async recompensa(t) {
    await empieza(t, { modo: 'sinfin' }); t.calma = 420;
    const cajas = () => t.pon((e, a) => { Object.assign(e.endless, { round: 7, alert: 1, awaitingReward: true, marketOpen: false, rewardIndex: 0, rewardOptions: [{ kind: 'item', itemId: 'monocle', label: 'MONÓCULO', description: 'Ves mejor.' }, { kind: 'weapon', itemId: 'baguette_sniper', label: 'BAGUETTE', description: 'Atraviesa.' }, { kind: 'crumbs', amount: 27, label: 'PREMIO', description: 'Migas.' }] }); e.player.weapons[1] = null; e.player.crumbs = 60; a.irA('ENDLESS_REWARD'); });
    await cajas(); await t.anota('recompensa');
    await t.usa('caja-0', { pasa: e => e.state !== 'ENDLESS_REWARD' && e.player.items.includes('monocle') }); await cajas(); await t.usa('caja-1', { pasa: e => e.player.weapons.some(w => w?.id === 'baguette_sniper') }); await cajas(); await t.usa('caja-2', { antes: e => e.player.crumbs, pasa: (e, a, x) => e.state !== 'ENDLESS_REWARD' && e.player.crumbs > x });
    await cajas(); await t.usa('todo', { antes: e => e.player.crumbs, pasa: (e, a, x) => e.state !== 'ENDLESS_REWARD' && e.player.crumbs === x + 14, que: 'por migajas' });
    const mercado = (migajas, vida) => t.pon((e, a, [m, v]) => { Object.assign(e.endless, { round: 10, marketOpen: true, awaitingReward: false, marketIndex: 0 }); e.player.crumbs = m; e.player.hp = v ? e.player.maxHp : 1; e.player.shield = 0; a.irA('ENDLESS_REWARD'); }, [migajas, vida]);
    await mercado(500, false); await t.anota('mercado'); await t.usa('caja-0', { antes: e => ({ hp: e.player.hp, c: e.player.crumbs }), pasa: (e, a, x) => e.player.hp > x.hp && e.player.crumbs < x.c, que: 'curarse' });
    await mercado(500, false); await t.usa('caja-1', { pasa: e => e.player.shield >= 1, que: 'blindaje' }); await mercado(500, false); await t.usa('caja-2', { antes: e => e.player.crumbs, pasa: (e, a, x) => e.player.crumbs < x, que: 'contacto' });
    await mercado(500, true); await t.usa('caja-0', { pasa: e => e.player.crumbs === 500, dice: /Ya tienes la vida completa/, que: 'vida completa' }); await mercado(0, false); await t.usa('caja-1', { pasa: e => e.player.shield === 0, dice: /Te faltan/, que: 'sin migajas' });
    await mercado(300, false); await t.usa('todo', { pasa: e => !e.endless.marketOpen && e.player.crumbs >= 300, que: 'guardar mis migajas' });
  },
  /** Las pantallas de cuenta, con una nube de mentiras. */
  /** Entrar con Google: se sale a /entrar/ y se regresa al juego con la sesión. La página de Google es de mentira. */
  async google(t) {
    const p = t.p, n = t.nube, toca = s => (t.movil ? p.locator(s).first().tap() : p.locator(s).first().click()), es = (si, que) => { if (si) t.bien++; else t.falla('google: ' + que); }, foto = x => p.screenshot({ path: `${CAPTURAS}/google-${t.movil ? 'cel' : 'pc'}-${x}.png` });
    await p.waitForTimeout(500); es(!await p.locator('.vg-google').count(), 'apagado en Supabase y el botón sale'); n.google = true; await p.reload(); await p.waitForSelector('.vg-google'); await foto('entrada');
    // La entrada con Google es la más alta: completa y sin bajar en cada ventana, entrando y creando cuenta.
    { const antes = p.viewportSize(); for (const [width, height] of t.movil ? [[667, 375], [844, 390]] : [[1024, 768], [1280, 720], [1366, 650], [1440, 900], [1536, 730], [1920, 950], [1920, 1080]]) { await p.setViewportSize({ width, height }); for (const x of ['Crear cuenta', 'Entrar']) { await toca(`.vg-account-tabs button:has-text("${x}")`); await p.waitForTimeout(120); const sale = await p.evaluate(() => { const c = document.querySelector('.vg-account-card'), e = getComputedStyle(c).display === 'contents' ? document.querySelector('.vg-account-page') : c; return e.scrollHeight - e.clientHeight; }); es(sale <= 1, `${x} se sale ${sale} en ${width}×${height}`); } } await p.setViewportSize(antes); await p.waitForTimeout(200); }
    es(await p.evaluate(() => [...document.querySelectorAll('.vg-google,.vg-acceso-invitado .vg-account-secondary')].every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth; })), 'los botones se cortan o son chicos');
    await p.getByText('Ahora no, jugar como invitado').first().click(); await p.waitForSelector('.mn-guarida'); await p.reload(); await p.waitForSelector('.mn-guarida', { timeout: 20000 }); t.bien++;
    await p.evaluate(() => localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now() - 4 * 864e5))); await p.reload(); await p.waitForSelector('.vg-google', { timeout: 20000 }); t.bien++; // a los días se vuelve a ofrecer
    await toca('.vg-google'); await p.waitForURL(/authorize/); await p.getByRole('link', { name: 'Cancelar' }).click(); await p.waitForSelector('.entrar[data-estado=pide]'); await p.click('#e-no'); await p.waitForSelector('.mn-guarida', { timeout: 20000 }); t.bien++; // ya era invitado y ya contestó: sigue jugando
    await p.evaluate(() => localStorage.removeItem('vg_guest_duck-heist')); await p.reload(); await p.waitForSelector('.vg-google', { timeout: 20000 });
    await toca('.vg-google'); await p.waitForURL(/authorize/); await p.getByRole('link', { name: 'pato@ejemplo.com' }).click(); await p.waitForSelector('.mn-guarida', { timeout: 20000 }); { const de = u => new URL(u).pathname.replace(/\/$/, ''); es(de(p.url()) === de(t.ruta), `no regresa a la misma dirección sino a ${p.url()}`); }; es(/Bolillo_7/.test(await t.dice()), 'el inicio no dice con qué usuario entraste'); await foto('dentro');
  },
  async cuenta(t) {
    const p = t.p, n = t.nube, toca = async s => { const l = p.locator(s).first(); await l.scrollIntoViewIfNeeded(); const r = await l.boundingBox(); if (!r) throw new Error(`no se ve ${s}`); if (t.movil && r.height < 43.5) t.falla(`cuenta › ${s}: mide ${Math.round(r.height)} de alto`); await (t.movil ? p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2) : p.mouse.click(r.x + r.width / 2, r.y + r.height / 2)); };
    const ve = async (texto, que) => { try { await p.waitForFunction(x => new RegExp(x).test(document.querySelector('.vg-account-page')?.innerText ?? ''), texto, { timeout: 5000 }); t.bien++; } catch { t.falla(`cuenta, ${que}: no dice "${texto}" sino "${(await p.evaluate(() => document.querySelector('.vg-account-page')?.innerText ?? 'nada')).replace(/\s+/g, ' ').slice(0, 140)}"`); } };
    const jugando = async que => { try { await p.waitForSelector('.mn-guarida', { timeout: 9000 }); t.bien++; } catch { t.falla(`cuenta, ${que}: no entra al juego`); } }, principal = '.vg-account-primary', tab = i => `.vg-account-tabs button:nth-child(${i})`;
    const limpia = async () => { await p.evaluate(() => localStorage.clear()); await p.goto(t.ruta); await p.waitForSelector('.vg-account-tabs', { timeout: 20000 }); };
    await limpia(); await toca(tab(2)); await ve('Crea tu cuenta', 'pestaña Crear cuenta'); await toca(tab(3)); await ve('Recupera tu cuenta', 'pestaña Recuperar'); await p.fill('input[name=email]', 'pato@ejemplo.com'); await toca(principal); await ve('Te enviamos un correo', 'recuperar'); if (!n.pedidos.includes('recover')) t.falla('cuenta: recuperar no pide el correo');
    await toca(tab(1)); await ve('Entra a la guarida', 'pestaña Entrar'); await p.fill('input[name=username]', 'Bolillo_7'); await p.fill('input[name=password]', 'otraCosa2026'); await toca('.vg-password-toggle'); if (await p.getAttribute('input[name=password]', 'type') !== 'text') t.falla('cuenta › Ver: no enseña la contraseña'); await ve('Ocultar', 'botón Ver'); await toca('.vg-password-toggle'); if (await p.getAttribute('input[name=password]', 'type') !== 'password') t.falla('cuenta › Ocultar: la sigue enseñando');
    await toca(principal); await ve('incorrect|no coincid|no son correct', 'contraseña equivocada'); await p.fill('input[name=password]', 'panDorado2026'); await toca(principal); await jugando('entrar'); if (!/Bolillo_7/.test(await t.dice())) t.falla('cuenta: el inicio no dice con qué usuario entraste'); if (!/Sesión iniciada/.test(await t.dice())) t.falla('cuenta: el inicio no dice que la sesión está iniciada'); else t.bien++;
    // Guardar ahora y cerrar sesión, desde Ajustes.
    await p.evaluate(() => { window.__j = null; }); await t.pon((e, a) => { e.totalGoldenCrumbs = 77; a.abrir('ajustes'); a.verAjustes('cuenta'); }); await t.anota('ajustes cuenta'); for (const i of t.vistos.get(t.donde)) if (!['sincronizar', 'salir'].includes(i)) t.da(i);
    await t.usa('sincronizar', { antes: () => 0, dice: /guardada en la nube/, quieta: true }); if (!n.usuarios[0].guardado) t.falla('ajustes › guardar ahora: no llegó nada a la nube'); else t.bien++;
    t.da('salir'); await t.aprieta('salir'); try { await p.waitForSelector('.vg-account-tabs', { timeout: 8000 }); t.bien++; } catch { t.falla('ajustes › cerrar sesión: no regresa a la entrada'); } await ve('Sesión cerrada', 'cerrar sesión');
    // Crear cuenta: correo, confirmarlo, usuario ocupado, sugerencia y a jugar.
    await limpia(); await toca(tab(2)); await p.fill('input[name=email]', 'nuevo@ejemplo.com'); await p.fill('input[name=password]', 'panDorado2026'); await toca(principal); await ve('Revisa tu correo', 'crear cuenta'); await toca(principal); await ve('Todavía no aparece', 'sin confirmar');
    if (!await p.locator('.vg-account-secondary').isDisabled()) t.falla('cuenta: deja mandar otro correo sin esperar'); await toca('.vg-account-link'); await ve('Entra a la guarida', 'usar otro correo'); await toca(tab(2)); n.usuarios.pop(); await p.fill('input[name=email]', 'nuevo@ejemplo.com'); await p.fill('input[name=password]', 'panDorado2026'); await toca(principal); await ve('Revisa tu correo', 'crear cuenta otra vez');
    n.usuarios[1].confirmado = true; await toca(principal); await ve('Elige tu usuario', 'correo confirmado'); await p.fill('input[name=username]', 'x'); await toca(principal); await ve('de 3 a 20', 'usuario muy corto'); await p.fill('input[name=username]', 'PatoLadron'); await toca(principal); await ve('Ese nombre ya existe', 'usuario ocupado');
    await toca('.vg-username-suggestions button:nth-of-type(2)'); if (await p.inputValue('input[name=username]') !== 'PatoLadron_7') t.falla('cuenta: la sugerencia no se escribe sola'); await ve('Ese nombre está libre', 'sugerencia'); await toca(principal); await jugando('cuenta nueva');
    // Dos partidas distintas: con cuál sigues.
    for (const [i, cual, monedas] of [[1, 'la de la nube', 900], [2, 'la de este equipo', 120]]) {
      await limpia(); Object.assign(n.usuarios[0], { guardado: { schemaVersion: 1, gameVersion: '0.8.0', savedAt: '2026-12-20T18:00:00Z', deviceId: 'x', storage: { duckheist_save: JSON.stringify({ totalGoldenCrumbs: 900 }) } }, revision: 4, cuando: '2026-12-20T18:00:00Z' }); await p.evaluate(() => localStorage.setItem('duckheist_save', JSON.stringify({ totalGoldenCrumbs: 120 })));
      await p.fill('input[name=username]', 'Bolillo_7'); await p.fill('input[name=password]', 'panDorado2026'); await toca(principal); await ve('¿Con cuál\\s+partida sigues', 'dos partidas'); await toca(`.vg-conflict-grid button:nth-child(${i})`); await jugando(cual);
      const tiene = await p.evaluate(() => { window.__j = null; return window.__motor().e.totalGoldenCrumbs; }); if (tiene !== monedas) t.falla(`cuenta, ${cual}: quedaron ${tiene} monedas y eran ${monedas}`); else t.bien++;
    }
    // Contraseña nueva desde el enlace del correo.
    await p.evaluate(() => localStorage.clear()); await p.goto('about:blank'); await p.goto(t.ruta + '#access_token=t-u1&refresh_token=r-u1&type=recovery&expires_in=3600'); await ve('Contraseña nueva', 'enlace para cambiar la contraseña'); await p.fill('input[name=password]', 'corta'); await p.fill('input[name=password]', 'bolilloNuevo26'); await toca(principal); await jugando('contraseña nueva'); if (n.usuarios[0].clave !== 'bolilloNuevo26') t.falla('cuenta: la contraseña no cambió');
    // Invitado, y de invitado a cuenta.
    await limpia(); await toca('.vg-guest-button'); await jugando('invitado'); if (!/Entrar\s*Sin sesión/.test(await p.locator('.mn-quien').innerText())) t.falla('invitado: el inicio no dice que no hay sesión'); else t.bien++; for (const [id, dice] of [['crear', 'Crea tu cuenta'], ['entrar', 'Entra a la guarida']]) { await p.evaluate(() => { window.__j = null; }); await t.pon((e, a) => { a.abrir('ajustes'); a.verAjustes('cuenta'); }); await t.anota('ajustes invitado'); for (const i of t.vistos.get(t.donde)) if (!['crear', 'entrar'].includes(i)) t.da(i); t.da(id); await t.aprieta(id); await ve(dice, `invitado › ${id}`); await toca('.vg-guest-button'); await jugando('invitado otra vez'); }
  },
};
// Los cuatro finales, cada uno por su lado.
for (const [parte, modo, juego, gano] of [['perdido', 'atraco', 'heist', false], ['ganado', 'atraco', 'heist', true], ['finsinfin', 'sinfin', 'endless', false], ['findiario', 'diario', 'daily', false]]) PARTES[parte] = async t => {
  const fin = () => t.pon((e, a, [modo, gano]) => { if (modo === 'daily') e.dailyResult = { score: 7420, medal: 'SILVER', reward: 12, newBest: true, outcome: 'death' }; a.irA(gano ? 'VICTORY' : 'GAME_OVER'); }, [juego, gano]), n = `ticket ${parte}`; t.calma = 1500;
  await empieza(t, { modo }); await fin(); await t.anota(n); await t.usa('otro', { pasa: (e, a, _, m) => (e.state === 'PLAYING' || /INTRO/.test(e.state)) && e.gameMode === m && e.player.items.length === 0, x: juego });
  await t.espera(e => e.state === 'PLAYING', null, 'otro atraco', 9000); await fin(); t.donde = n; await t.usa('guarida', { pasa: e => e.state === 'MENU', dice: /Planear el atraco|Seguir el atraco/ });
};
PARTES.nube = async t => { // Sin conexión: se juega con lo de este equipo y se guarda solo cuando vuelve.
  const p = t.p, n = t.nube; await p.evaluate(() => localStorage.clear()); await p.goto(t.ruta); await p.waitForSelector('.vg-account-tabs'); await p.fill('input[name=username]', 'Bolillo_7'); await p.fill('input[name=password]', 'panDorado2026'); await p.press('input[name=password]', 'Enter'); await p.waitForSelector('.mn-guarida'); await p.waitForTimeout(400); await p.evaluate(() => { window.__j = null; });
  n.caida = true; await t.pon((e, a) => { e.totalGoldenCrumbs = 321; a.abrir('mejoras'); }); await t.deja((e, a) => a.hornear(0)); await t.pon((e, a) => { a.abrir('ajustes'); a.verAjustes('cuenta'); }); await t.anota('cuenta sin conexión'); for (const i of t.vistos.get(t.donde)) t.da(i);
  await t.usa('sincronizar', { dice: /Sin conexión/, quieta: true, que: 'sin conexión' }); await p.waitForTimeout(200); await t.usa('salir', { dice: /Espera un momento y vuelve a intentar/, que: 'sin conexión' }); n.caida = false; await t.usa('sincronizar', { dice: /guardada en la nube/, quieta: true, que: 'cuando vuelve' });
  const g = n.usuarios[0].guardado; if (!g || JSON.parse(g.storage.duckheist_save).totalGoldenCrumbs !== 301) t.falla('nube: lo que jugaste sin conexión no llegó'); else t.bien++;
};

Prueba.prototype.arrastra = async function (clave, hasta, pasa, x) {
  const r = await this.p.evaluate(k => { const q = window.__capa().querySelector(`[data-nivel="${k}"]`).getBoundingClientRect(); return { x: q.left, y: q.top + q.height / 2, w: q.width }; }, clave), de = r.x + r.w * .5, a = r.x + r.w * hasta;
  if (this.movil) { const ev = (type, x) => this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: r.y }] }); await ev('touchStart', de); for (let i = 1; i <= 6; i++) await ev('touchMove', de + (a - de) * i / 6); await ev('touchEnd'); }
  else { await this.p.mouse.move(de, r.y); await this.p.mouse.down(); await this.p.mouse.move(a, r.y, { steps: 6 }); await this.p.mouse.up(); }
  if (await this.espera(pasa, x, `${this.donde} › arrastrar ${clave}`, 1500)) this.bien++;
};
/** Vuelve a abrir el juego y el ajuste sigue igual. */
Prueba.prototype.quedaGuardado = async function (clave, valor) {
  await this.p.reload(); await this.p.waitForSelector('.mn-guarida'); const v = await this.deja((e, a, k) => e.settings[k], clave); if (typeof valor === 'number' ? Math.abs(v - valor) > .01 : v !== valor) this.falla(`ajustes › ${clave}: al volver a abrir quedó en ${v} y no en ${valor}`); else this.bien++;
};

async function corre(navegador, nombre, movil) {
  const c = await navegador.newContext({ viewport: movil ? { width: 844, height: 390 } : { width: 1280, height: 720 }, hasTouch: movil, isMobile: movil, ...(movil ? { userAgent: ANDROID } : {}) }), p = await c.newPage(), ruta = URL_ + (movil ? '/duck-heist-movil' : '/duck-heist'), conCuenta = ['cuenta', 'nube', 'google'].includes(nombre);
  const t = new Prueba(p, movil, await c.newCDPSession(p)); t.ruta = ruta; t.nube = await nubeFalsa(c, { usuarios: [{ correo: 'pato@ejemplo.com', clave: 'panDorado2026', usuario: 'Bolillo_7' }] });
  p.on('pageerror', e => /ViewTransition opt-in|Transition was/.test(e.message) || t.falla('error: ' + e.message.slice(0, 200))); await p.addInitScript(DENTRO); if (!conCuenta) await p.addInitScript(() => localStorage.setItem('vg_guest_duck-heist', '1'));
  try { await p.goto(ruta); await p.waitForSelector(conCuenta ? '.vg-account-tabs' : '.mn-guarida', { timeout: 40000 }); await p.evaluate(() => document.fonts.ready); await PARTES[nombre](t); }
  catch (e) { t.falla(`se detuvo: ${e.message.split('\n')[0]}`); await p.screenshot({ path: `${CAPTURAS}/sirve-${movil ? 'cel' : 'pc'}-${nombre}.png` }).catch(() => {}); }
  for (const [d, ids] of t.vistos) { const faltan = [...ids].filter(i => !t.tocados.get(d)?.has(i) && !/^volver$/.test(i)); if (d.startsWith('barra')) continue; const barra = ['inicio', 'banda', 'armario', 'mejoras', 'coleccion', 'carrera', 'ajustes'], x = faltan.filter(i => d === 'inicio' || d.startsWith('pausa') || !barra.includes(i)); if (x.length && !t.mal.some(m => m.startsWith('se detuvo'))) t.falla(`${d}: nadie probó ${x.join(', ')}`); }
  await c.close(); return t;
}

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), t0 = Date.now(), cola = [];
  for (const m of EN.length ? EN : ['pc', 'cel']) for (const n of SOLO.length ? SOLO : Object.keys(PARTES)) if (!(m === 'cel' && n === 'controles')) cola.push([n, m === 'cel']);
  let bien = 0, mal = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { for (let x; (x = cola.shift());) { const s = Date.now(), t = await corre(b, ...x); bien += t.bien; mal += t.mal.length; console.log(`${t.mal.length ? '✗' : '✓'} ${x[1] ? 'celular' : 'PC'} ${x[0]}: ${t.bien} bien${t.mal.length ? `, ${t.mal.length} mal` : ''} (${((Date.now() - s) / 1000).toFixed(0)} s)`); for (const m of t.mal) console.log('    ', m); } }));
  console.log(`${bien} comprobaciones bien, ${mal} mal, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await b.close(); process.exit(mal ? 1 : 0);
})();
