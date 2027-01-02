// El juego: une reglas, mundo y pantalla.
import * as R from './reglas.js';
import { Mundo } from './mundo.js';
import { retrato, img, corona } from './cosas.js';
import { marcos, logo } from './marcos.js';
import * as A from './sonido.js';
import { IPHONE, NUMERO, atras, baja, instala, nueva, sinInternet } from './aparato.js';
import { nube } from './nube.js';

const $ = (i) => document.getElementById(i), ui = $('ui');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n) => (n < 10000 ? Math.round(n).toLocaleString('es-MX') : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e5 ? 1 : 0)} mil` : `${(n / 1e6).toFixed(1)} M`);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const MARCO_HAB = { tajo: 'ambar', hielo: 'azul', sangre: 'rojo' }, ICONO = { ojo: 'punteria' }, TINTA_RAREZA = ['#b9ae9c', '#7fbcf2', '#d0a0ff', '#ffb450', '#ff7c68'];

// ── Cada versión con lo suyo: en celular, toques; en computadora, teclas. ──
const TACTIL = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-hover:hover) and (any-pointer:fine)').matches;
document.body.classList.add(TACTIL ? 'tactil' : 'pc');

// ── Guardado ──
const LL = 'trono-vacio:';
const lee = (k) => { try { return JSON.parse(localStorage.getItem(LL + k)); } catch { return null; } };
const pone = (k, v) => { try { v === null ? localStorage.removeItem(LL + k) : localStorage.setItem(LL + k, JSON.stringify(v)); } catch { /* sin espacio o bloqueado: se juega igual */ } };
let perfil = R.leerPerfil(lee('perfil')), viaje = limpiaViaje(lee('viaje'));
const ajustes = { sonido: true, vibra: true, rapido: false, ...(lee('ajustes') ?? {}) };
function limpiaViaje(v) { return v && v.equipo?.arma?.st && R.MUNDOS[v.mundo] && v.paso >= 1 && v.paso <= R.PASOS && Array.isArray(v.dones) && Array.isArray(v.cd) && v.vida > 0 ? { ...v, dones: v.dones.filter((d) => R.DONES[d]) } : null; }
function guarda() { perfil.latido++; pone('perfil', perfil); pone('viaje', viaje); nube.luego(); }
// Lo que la cuenta necesita saber de la partida.
const PARTIDA = {
  lee: () => ({ perfil, viaje }), vacia: () => !perfil.viajes && !perfil.legado && !perfil.oro,
  pon(d) { if (modo !== 'campamento' || !d?.perfil) return false; perfil = R.leerPerfil(d.perfil); viaje = limpiaViaje(d.viaje); pone('perfil', perfil); pone('viaje', viaje); elegido = mundoDe(); $('panel').hidden = true; campamento(); return true; },
  avisa() { if (modo === 'campamento' && $('panel').hidden) dosPartidas(); },
};
const mundoDe = () => (viaje ? viaje.mundo : Math.min(perfil.abierto, R.MUNDOS.length - 1));

// ── Escena ──
let M, bicho = null, pelea = null, modo = 'carga', elegido = 0, freno = 0, pausado = false, enseña = null;
const traeBicho = (e) => (bicho = M.trae(e));
function quitaBicho() { bicho = M.bicho = null; }
function mueveBicho(dt) {
  const b = bicho; if (!b) return; if (!M.bicho) { bicho = null; return; } const avisa = pelea && !pelea.fin && pelea.fase === 'aviso', meta = avisa ? 1 - Math.max(0, pelea.t) / pelea.largo : 0;
  b.k += (meta - b.k) * Math.min(1, dt * (meta > b.k ? 16 : 24)); b.g = Math.max(0, b.g - dt * 3.1); b.tiembla = pelea?.aturdido ?? 0; b.hielo += ((pelea?.hielo > 0 ? 1 : 0) - b.hielo) * Math.min(1, dt * 14); if (b.hielo < 0.02) b.hielo = 0;
}
// de pixeles de la escena a la página
const aPagina = (x, y) => { const q = ui.getBoundingClientRect(); return [x * M.px - q.left, y * M.px - q.top]; };
const centro = () => (bicho ? bicho.punto(bicho.medio) : [M.cx, M.yh + 20]);
const abajo = () => aPagina(M.cx, M.V * 0.8);
function numero(txt, cls = '', dy = 0, px = null) { const [x, y] = px ?? aPagina(centro()[0], centro()[1] - 14), b = document.createElement('b'); b.textContent = txt; b.className = cls; b.style.left = `${x + (Math.random() - 0.5) * 90}px`; b.style.top = `${y + dy + (Math.random() - 0.5) * 34}px`; const c = $('numeros'); c.append(b); if (c.children.length > 16) c.firstChild.remove(); setTimeout(() => b.remove(), 800); }
function letrero(t, sub = '', color = '') { const l = $('letrero'); l.innerHTML = `<span class="${t.length < 9 ? 'corto' : ''}" style="color:${color}">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`; clearTimeout(l.t); l.t = setTimeout(() => (l.innerHTML = ''), 950); }
const vibra = (p) => { if (TACTIL && ajustes.vibra) try { navigator.vibrate?.(p); } catch { /* no vibra */ } };
const rojo = (k) => { M.rojo = k; };

// ── Campamento ──
function muestra(id) { for (const s of ['campamento', 'viaje']) $(s).hidden = s !== id; ajusta(); }
function pintaMundo() { M.pon(elegido, 0.3); M.precarga(); document.documentElement.style.setProperty('--ac', M.a.acento); document.querySelector('meta[name=theme-color]').content = M.a.cielo[0]; A.ambiente(elegido); }
function pintaCampamento() {
  const W = R.MUNDOS[elegido], cerrado = elegido > perfil.abierto, rec = perfil.record[elegido], sigue = viaje && viaje.mundo === elegido;
  ponOro('c-oro', perfil.oro); $('c-fama').hidden = !perfil.legado; $('c-fama').innerHTML = `${img('rey', 20)} Legado ${perfil.legado}`;
  const n = perfil.record.filter((x, i) => x >= R.PASOS && perfil.coronas & (1 << i)).length; $('corona').innerHTML = pico(n, 0.66);
  $('d-nombre').textContent = W.nombre; $('d-lema').textContent = cerrado ? `Vence a ${nombreJefe(elegido - 1)} para llegar aquí` : perfil.coronas & (1 << elegido) ? `Vencido. Aquí reinaba ${nombreJefe(elegido)}` : rec ? `Tu mejor marca: paso ${rec} de ${R.PASOS}` : W.lema;
  $('b-antes').disabled = elegido === 0; $('b-luego').disabled = elegido === R.MUNDOS.length - 1; const b = $('b-partir'); b.disabled = cerrado; b.innerHTML = cerrado ? 'Camino cerrado' : sigue ? `Seguir el camino<small>Vas en el paso ${viaje.paso}</small>` : 'Emprender el camino';
  $('mejoras').innerHTML = Object.entries(R.MEJORAS).map(([id, m]) => { const q = perfil.mejoras[id], c = R.costoMejora(id, q), tope = q >= (m.tope ?? 999); return `<button id="m-${id}" data-m="${id}" class="${!tope && c <= perfil.oro ? 'puedo' : ''}" aria-label="${m.nombre}, nivel ${q}. ${m.texto}. ${tope ? 'Completa' : `Cuesta ${c} de oro`}">${img(ICONO[id] ?? id, 14)}<b>${m.nombre}<i>${m.corto}</i></b><small>Nv${q}</small><em>${tope ? 'Completa' : `${img('moneda', 9)}${fmt(c)}`}</em></button>`; }).join('');
}
const pico = (n, e) => `<img alt="Corona: ${n} de 5 picos" style="width:${Math.round(78 * e) / 8}rem" src="${corona(n, e)}">`;
const nombreJefe = (i) => { const n = R.BICHOS[R.MUNDOS[i].jefe].nombre; return n[0].toLowerCase() + n.slice(1); };
function campamento() {
  modo = 'campamento'; pelea = null; quitaBicho(); M.cortes = []; M.chispas = []; M.arma(null); for (const k of ['mesa', 'rival', 'consejo']) $(k).hidden = true; pintaCampamento(); muestra('campamento'); pintaMundo(); pausado = false; avisos();
}
$('mejoras').addEventListener('click', (ev) => { const id = ev.target.closest('[data-m]')?.dataset.m; if (!id) return; const c = R.costoMejora(id, perfil.mejoras[id]); if (perfil.mejoras[id] >= (R.MEJORAS[id].tope ?? 999) || c > perfil.oro) { A.suena('no'); return; } perfil.oro -= c; perfil.mejoras[id]++; A.suena('mejora'); vibra(15); guarda(); pintaCampamento(); $('m-' + id).animate([{ filter: 'brightness(1.5)' }, { filter: 'brightness(1)' }], { duration: 260, easing: 'steps(4)' }); });
const cambia = (d) => { const n = elegido + d; if (n < 0 || n >= R.MUNDOS.length) return; elegido = n; A.suena('boton'); pintaMundo(); pintaCampamento(); };
$('b-antes').onclick = () => cambia(-1); $('b-luego').onclick = () => cambia(1);
$('b-partir').onclick = () => { if (elegido > perfil.abierto) return; A.prende(); A.ambiente(elegido); A.suena('equipa'); if (viaje && viaje.mundo === elegido) return entra(); if (viaje) { perfil.oro += viaje.oro; } viaje = R.viajeNuevo(perfil, elegido); perfil.viajes++; guarda(); entra(); };

// ── Viaje ──
const azar = () => Math.random();
let fichaViaje = 0; // si te sales a medio camino, lo pendiente se cancela
function entra() { pintaViaje(); pintaHab(); muestra('viaje'); M.arma(viaje.equipo); camina(++fichaViaje); }
const ponOro = (id = 'v-oro', n = viaje.oro) => { $(id).innerHTML = `${img('moneda', 20)}${fmt(n)}`; };
function pintaViaje() {
  const s = R.calcula(viaje, perfil); ponOro(); $('v-lugar').textContent = R.MUNDOS[viaje.mundo].nombre;
  $('ruta').innerHTML = Array.from({ length: R.PASOS }, (_, i) => { const p = i + 1, m = p === R.PASOS ? 'rey' : p === R.PASO_ELITE ? 'elite' : R.PASOS_ALTAR.includes(p) ? 'altar' : ''; return `<i class="${p < viaje.paso ? 'ya' : p === viaje.paso ? 'aqui' : ''} ${m === 'rey' ? 'rey' : ''}">${m ? img(m, m === 'rey' ? 17 : 14, p < viaje.paso ? 1 : 0) : ''}</i>`; }).join('');
  $('equipo').innerHTML = R.RANURAS.map((r) => { const c = viaje.equipo[r]; return `<div id="e-${r}" ${c ? `style="--m:var(--m-r${c.rareza});--f:var(--f-r${c.rareza})"` : ''} title="${esc(c ? c.nombre : R.NOMBRE_RANURA[r])}">${c ? `<img alt="${esc(c.nombre)}" style="width:3.5rem;height:3.5rem" src="${retrato(c, 28)}">` : `<img class="falta" alt="${R.NOMBRE_RANURA[r]}: vacío" style="width:3.5rem;height:3.5rem" src="${retrato({ ranura: r, tipo: r, rareza: 0 }, 28)}">`}</div>`; }).join(''); pintaVida(s);
}
function pintaVida(s = pelea?.s ?? R.calcula(viaje, perfil)) { const k = Math.min(1, Math.max(0, viaje.vida / s.vida)); $('y-vida').style.transform = $('y-cola').style.transform = `scaleX(${k})`; $('y-texto').textContent = `${Math.ceil(viaje.vida).toLocaleString('es-MX')} / ${s.vida.toLocaleString('es-MX')}`; $('y-vida').parentElement.classList.toggle('poca', k < 0.3); }
function pintaHab() { $('habilidades').innerHTML = R.HABILIDADES.map((h, i) => `<button id="h-${h.id}" data-h="${i}" style="--m:var(--m-${MARCO_HAB[h.id]});--f:var(--f-${MARCO_HAB[h.id]})" aria-label="${h.nombre}: ${h.texto}"><u></u>${img(h.id, 20)}<b>${h.nombre}</b><span></span><kbd>${i + 1}</kbd></button>`).join(''); }
function ponHab() { const s = pelea?.s ?? R.calcula(viaje, perfil); R.HABILIDADES.forEach((h, i) => { const b = $('h-' + h.id); if (!b) return; const c = viaje.cd[i], k = c / (h.recarga * s.recarga); b.classList.toggle('lista', c <= 0); b.children[0].style.setProperty('--r', Math.round(Math.min(1, Math.max(0, k)) * 16) / 16); const n = c > 0 ? String(Math.ceil(c)) : ''; if (b.children[3].textContent !== n) b.children[3].textContent = n; }); }

async function camina(f) {
  modo = 'camina'; $('rival').hidden = true; $('mesa').hidden = true; pelea = null; quitaBicho(); pintaViaje(); ponHab(); M.pon(viaje.mundo, viaje.paso / R.PASOS); const e = R.enemigoDe(azar, viaje.mundo, viaje.paso, perfil.legado), b = traeBicho(e), D = e.jefe ? 11 : 8; b.viene = D;
  if (e.jefe) { A.suena('jefe'); letrero('Fin del camino', 'Alguien cuida la salida'); } let pp = 0; await new Promise((ok) => { b.paso = (dt) => { b.viene = Math.max(0, b.viene - M.vel * dt * (e.jefe ? 1 : 1.25)); if ((pp += M.vel * dt) > 1.5) { pp = 0; A.suena('paso'); } if (b.viene <= 0.02) { b.viene = 0; b.paso = null; ok(); } }; });
  if (f !== fichaViaje) return; empieza(e);
}
function empieza(e) {
  modo = 'pelea'; document.activeElement?.blur?.(); pelea = new R.Pelea(viaje, perfil, e, azar); const r = $('rival'); r.hidden = false; r.classList.toggle('jefe', !!e.jefe); $('r-nombre').textContent = e.nombre; $('r-vida').style.transform = $('r-cola').style.transform = 'scaleX(1)';
  if (e.jefe) M.sacude = 0.8; else if (e.elite) letrero('Enemigo mayor', 'Suelta mejor carta'); if (!perfil.visto && !enseña) enseña = { n: 0 };
}
function defiende() { if (modo !== 'pelea' || pausado || !pelea) return; A.prende(); if (pelea.defiende()) { M.manos?.cubre(); if (enseña?.lento) { enseña.lento = false; $('consejo').hidden = true; } } }
function usa(i) { if (modo !== 'pelea' || pausado || !pelea) return; if (!pelea.usa(i)) { A.suena('no'); } }

function eventos(ev) {
  for (const x of ev) {
    const p = centro(), ac = M.a.acento, tipo = viaje.equipo.arma.tipo;
    if (x.tipo === 'blande') { M.manos?.golpea(); A.suena('blande'); M.corta(viaje.equipo.arma.rareza ? R.RAREZAS[viaje.equipo.arma.rareza].color : '#ffe9a8', M.manos?.lado ?? 1, bicho?.e.jefe ? 1.15 : tipo === 'hacha' ? 1.08 : 0.95, p[1], tipo); }
    if (x.tipo === 'pega' && bicho) {
      const fuerte = x.crit || x.contra || x.tajo; if (!x.ven) { bicho.flash = fuerte ? 1 : 0.6; bicho.emp = Math.max(bicho.emp, fuerte ? 1 : 0.45); M.salpica(p[0], p[1], x.hielo ? '#9fe6ff' : x.contra ? '#ffffff' : ac, fuerte ? 20 : 8, fuerte ? 1.5 : 1, { tam: fuerte ? 3 : 2, ancho: 10 }); }
      if (fuerte) { M.sacude = Math.max(M.sacude, x.tajo ? 0.9 : 0.55); freno = x.tajo ? 0.09 : 0.05; }
      if (!x.ven || x.n > 2) numero(fmt(x.n), x.contra ? 'contra' : x.ven ? 'ven' : x.hielo ? 'hielo' : x.espina ? 'espina' : x.crit ? 'crit' : ''); if (!x.ven && !x.tajo && !x.hielo) A.suena(fuerte ? 'critico' : 'pega'); const k = pelea.e.vida / pelea.e.max; $('r-vida').style.transform = $('r-cola').style.transform = `scaleX(${k})`;
    }
    if (x.tipo === 'habilidad') { A.suena(x.id); vibra(25); if (x.id === 'tajo') { M.manos?.golpea(); M.corta('#ff8a2e', 1, 1.5, p[1]); M.corta('#ffcf4a', -1, 1.25, p[1] + 6); } if (x.id === 'hielo') M.salpica(p[0], p[1], '#bff2ff', 34, 1.7, { tam: 3, ancho: 22 }); if (x.id === 'sangre') M.salpica(M.cx, M.V * 0.86, '#ff6f7d', 26, 0.7, { sube: 70, cae: -40, ancho: 60 }); }
    if (x.tipo === 'aviso') { A.suena('aviso'); if (enseña && enseña.n < 4) { enseña.n++; enseña.espera = true; } }
    if (x.tipo === 'ataca') { if (bicho) bicho.g = 1; if (enseña) { enseña.lento = false; $('consejo').hidden = true; } }
    if (x.tipo === 'perfecto') { A.suena('perfecto'); letrero('¡Perfecto!', '', '#ffd866'); freno = 0.11; M.sacude = 0.6; vibra([12, 30, 25]); M.corta('#ffffff', 1, 1.5, M.V * 0.74, 'baculo'); M.salpica(M.cx, M.V * 0.74, '#fff3b0', 26, 1.6, { ancho: 8 }); if (enseña) { enseña.bien = (enseña.bien ?? 0) + 1; if (enseña.bien > 1) terminaClase(); } }
    if (x.tipo === 'recibe') { A.suena(x.bloqueo ? 'bloqueo' : 'recibe'); M.sacude = Math.max(M.sacude, x.bloqueo ? 0.5 : 1); rojo(x.bloqueo ? 0.4 : 0.9); vibra(x.bloqueo ? 20 : 60); numero(`−${fmt(x.n)}`, 'mal', 0, abajo()); if (x.bloqueo) letrero('Bloqueo'); pintaVida(); if (enseña?.n >= 4) terminaClase(); }
    if (x.tipo === 'cura' && x.n) { numero(`+${fmt(x.n)}`, 'bien', 0, abajo()); pintaVida(); }
    if (x.tipo === 'aliento') { letrero('Segundo aliento', 'Te levantas una vez más', '#a5f08a'); A.suena('sangre'); pintaVida(); }
    if (x.tipo === 'remate') letrero('Remate');
    if (x.tipo === 'gana') gana(fichaViaje); if (x.tipo === 'pierde') pierde(fichaViaje);
  }
}
function terminaClase() { enseña = null; perfil.visto = true; $('consejo').hidden = true; guarda(); }

async function gana(f) {
  modo = 'gano'; const e = pelea.e, s = pelea.s, o = Math.round(e.oro * s.oro); bicho.muere = 0; A.suena('muere'); M.salpica(...centro(), M.a.acento, 44, 1.7, { tam: 3, ancho: 24 }); M.sacude = e.jefe ? 1.2 : 0.5; $('rival').hidden = true; viaje.matados++; viaje.oro += o; viaje.vida = Math.min(s.vida, viaje.vida + s.vida * 0.1); ponOro(); A.suena('oro'); pintaVida();
  numero(`+${fmt(o)} oro`, 'gano', 0, aPagina(M.cx, M.V * 0.62)); if (e.jefe) { freno = 0.3; letrero('El rey ha caído'); } perfil.record[viaje.mundo] = Math.max(perfil.record[viaje.mundo], viaje.paso);
  await pausa(e.jefe ? 1700 : 850); if (f !== fichaViaje) return; if (e.jefe) return victoria(); await reparte(R.sacaCarta(azar, { mundo: viaje.mundo, paso: viaje.paso, suerte: perfil.mejoras.suerte, piso: e.elite ? 1 : 0 })); if (f !== fichaViaje) return;
  if (R.PASOS_ALTAR.includes(viaje.paso)) { await altar(); if (f !== fichaViaje) return; } viaje.paso++; guarda(); camina(f);
}

// ── La carta: a la derecha te la pones, a la izquierda la vendes ──
function reparte(c) {
  modo = 'carta'; const ya = viaje.equipo[c.ranura], q = R.RAREZAS[c.rareza], s = R.calcula(viaje, perfil), d = R.poderCon(viaje, perfil, c) - R.poder(s), oro = Math.round(c.precio * s.oro), pct = (k) => (R.AFIJOS[k].pct ? '%' : ''), m = $('mesa');
  const filas = Object.keys(c.st).map((k) => { const x = c.st[k] - (ya?.st[k] ?? 0); return `<li>${R.AFIJOS[k].nombre}<b>${c.st[k]}${pct(k)}</b><span class="${x > 0 ? 'sube' : x < 0 ? 'baja' : ''}">${ya && x ? (x > 0 ? '+' : '−') + Math.abs(x) : ''}</span></li>`; }).join('') + Object.keys(ya?.st ?? {}).filter((k) => !(k in c.st)).map((k) => `<li class="falta">${R.AFIJOS[k].nombre}<b></b><span class="baja">−${ya.st[k]}${pct(k)}</span></li>`).join('');
  const don = (x) => `<div class="don">${img(x, 26)}<div><b>${R.DONES[x].nombre}.</b> ${R.DONES[x].texto}</div></div>`;
  m.innerHTML = `<div class="carta r${c.rareza}" id="carta" style="--c:${TINTA_RAREZA[c.rareza]};--m:var(--m-c${c.rareza});--f:var(--f-c${c.rareza});--mr:var(--m-r${c.rareza});--fr:var(--f-r${c.rareza})"><div class="tipo"><span>${q.nombre}</span><span>${R.NOMBRE_RANURA[c.ranura]}</span></div><div class="foto"><img alt="" src="${retrato(c, 72)}"></div><h3>${esc(c.nombre)}</h3>${c.ranura === 'arma' ? `<p class="nota">${R.ARMAS[c.tipo].nota}</p>` : ''}<ul>${filas}</ul>${c.don ? don(c.don) : ''}${ya?.don && ya.don !== c.don ? `<p class="nota baja">Perderías ${R.DONES[ya.don].nombre}</p>` : ''}<div class="poder">Poder <b class="${d >= 0 ? 'sube' : 'baja'}">${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))}</b></div><div class="sello si">Equipar</div><div class="sello no">Vender</div></div><div class="par"><button id="b-vende">Vender <kbd>←</kbd><small>+${fmt(oro)} de oro</small></button><button id="b-pone">Equipar <kbd>→</kbd><small>${ya ? `Viejo: +${fmt(Math.round(ya.precio * s.oro))}` : 'Ranura vacía'}</small></button></div>`; m.hidden = false; A.suena('carta'); if (c.rareza > 0) setTimeout(() => A.suena('rara', c.rareza), 180); if (c.rareza > 2) { M.sacude = 0.5; vibra([20, 40, 40]); }
  const K = $('carta'), si = K.querySelector('.si'), no = K.querySelector('.no'); if (!perfil.carta1 && !lee('carta1')) { const t = $('consejo'); t.textContent = TACTIL ? 'Desliza la carta: a la derecha te la pones, a la izquierda la vendes' : 'Flecha derecha: te la pones. Flecha izquierda: la vendes'; t.className = 'abajo2'; t.hidden = false; }
  return new Promise((ok) => {
    let x0 = null, dx = 0, id, listo = false; const pinta = () => { K.style.transform = `translateX(${dx}px) rotate(${dx * 0.045}deg)`; si.style.opacity = Math.max(0, Math.min(1, (dx - 20) / 60)); no.style.opacity = Math.max(0, Math.min(1, (-dx - 20) / 60)); };
    const fin = async (pone1) => { if (listo) return; listo = true; tecla = null; const t = $('consejo'); t.hidden = true; t.className = ''; pone('carta1', true); K.style.animation = 'none'; K.classList.add('suelta'); dx = (pone1 ? 1 : -1) * innerWidth; (pone1 ? si : no).style.opacity = 1; K.style.transform = `translateX(${(pone1 ? 1 : -1) * 130}%) rotate(${pone1 ? 22 : -22}deg)`; K.style.opacity = 0;
      if (pone1) { const a = s.vida, v0 = viaje.equipo[c.ranura]; viaje.equipo[c.ranura] = c; viaje.oro += v0 ? Math.round(v0.precio * s.oro) : 0; const n = R.calcula(viaje, perfil).vida; viaje.vida = Math.min(n, Math.max(1, viaje.vida + Math.max(0, n - a))); A.suena('equipa'); vibra(20); if (['arma', 'escudo', 'peto'].includes(c.ranura)) M.arma(viaje.equipo); } else { viaje.oro += oro; A.suena('oro'); }
      pintaViaje(); if (pone1) $('e-' + c.ranura).classList.add('nueva'); await pausa(260); m.hidden = true; ok(); };
    K.onpointerdown = (e) => { if (listo) return; x0 = e.clientX; id = e.pointerId; K.setPointerCapture(id); K.style.animation = 'none'; K.classList.remove('vuelve'); }; K.onpointermove = (e) => { if (x0 === null || listo) return; dx = e.clientX - x0; pinta(); };
    K.onpointerup = K.onpointercancel = () => { if (x0 === null || listo) return; x0 = null; if (Math.abs(dx) > 85) fin(dx > 0); else { dx = 0; K.classList.add('vuelve'); pinta(); } };
    $('b-vende').onclick = () => fin(false); $('b-pone').onclick = () => fin(true); tecla = (k) => { if (k === 'ArrowRight') fin(true); if (k === 'ArrowLeft') fin(false); };
  });
}
function altar() {
  modo = 'altar'; const l = R.tresDones(azar, viaje), m = $('mesa'); A.suena('altar'); m.innerHTML = `<h2>Altar del camino</h2><p class="sub">Elige un don. Dura todo el viaje y te cura un poco.</p><div class="dones">${l.map((d, i) => { const n = viaje.dones.filter((x) => x === d).length; return `<button id="don-${i}" data-d="${d}" style="animation-delay:${i * 0.08}s"><span class="foto">${img(d, 26)}</span><div><b>${R.DONES[d].nombre}${n ? ` ${n + 1}` : ''}</b><span>${R.DONES[d].texto}</span></div><kbd>${i + 1}</kbd></button>`; }).join('')}</div>`; m.hidden = false;
  return new Promise((ok) => { let ya = false; const t = (d) => { if (ya) return; ya = true; tecla = null; viaje.dones.push(d); const s = R.calcula(viaje, perfil); viaje.vida = Math.min(s.vida, viaje.vida + s.vida * 0.25); A.suena('mejora'); vibra(25); M.salpica(M.cx, M.V * 0.6, M.a.acento, 40, 1.5, { tam: 3, ancho: 30 }); pintaViaje(); m.hidden = true; setTimeout(ok, 250); }; m.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => t(b.dataset.d))); tecla = (k) => { const i = '123'.indexOf(k); if (i >= 0 && k) t(l[i]); }; });
}

// ── Finales ──
function panel(h) { const p = $('panel'); p.innerHTML = `<div class="hoja papel">${h}</div>`; p.hidden = false; return p; }
const datos = (l) => `<div class="datos">${l.map(([n, t, c = '']) => `<div><b class="${c}">${n}</b>${t}</div>`).join('')}</div>`;
async function pierde(f) {
  modo = 'cayo'; A.suena('cae'); vibra([80, 60, 120]); M.sacude = 1.3; rojo(1); await pausa(1100); if (f !== fichaViaje) return; const v = viaje; perfil.record[v.mundo] = Math.max(perfil.record[v.mundo], v.paso); perfil.oro += v.oro; viaje = null; guarda();
  const puede = Object.keys(R.MEJORAS).some((k) => perfil.mejoras[k] < (R.MEJORAS[k].tope ?? 999) && R.costoMejora(k, perfil.mejoras[k]) <= perfil.oro), falta = R.PASOS - v.paso;
  panel(`<h2>Caíste en el paso ${v.paso}</h2><p>${falta ? `Te faltaban ${falta} para llegar con ${nombreJefe(v.mundo)}.` : `Estuviste frente a ${nombreJefe(v.mundo)}.`} ${puede ? 'El oro es tuyo: gástalo en la hoguera y vuelve más fuerte.' : 'El oro que juntaste es tuyo.'}</p>${datos([[`+${fmt(v.oro)}`, 'oro', 'do'], [v.matados, v.matados === 1 ? 'enemigo vencido' : 'enemigos vencidos'], [v.perfectos, v.perfectos === 1 ? 'bloqueo perfecto' : 'bloqueos perfectos']])}<button class="grande" id="b-vuelve">Volver a la hoguera</button>`); $('b-vuelve').onclick = () => { $('panel').hidden = true; A.suena('boton'); campamento(); };
}
function victoria() {
  const v = viaje, i = v.mundo, primera = !(perfil.coronas & (1 << i)); perfil.coronas |= 1 << i; perfil.record[i] = R.PASOS; perfil.jefes++; perfil.oro += v.oro; const abre = i < R.MUNDOS.length - 1 && perfil.abierto <= i; if (abre) perfil.abierto = i + 1; viaje = null; guarda(); A.suena('gana'); modo = 'gano';
  const n = [0, 1, 2, 3, 4].filter((k) => perfil.coronas & (1 << k)).length, todo = n === 5;
  panel(`<div class="corona ${primera ? 'nueva' : ''}">${pico(n, 1)}</div><h2 class="gotico">${i === 4 ? 'El trono está vacío' : 'El rey ha caído'}</h2><p>${i === 4 ? 'Ya no queda ningún rey. Puedes sentarte en el trono y empezar de nuevo con su fuerza, o seguir recorriendo los caminos.' : primera ? `Recuperaste un pico de la corona. ${abre ? `Se abrió ${/^(Ciénaga|Fosa)/.test(R.MUNDOS[i + 1].nombre) ? 'la' : 'el'} ${R.MUNDOS[i + 1].nombre}.` : ''}` : 'Otra vez. Ya te conocen por aquí.'}</p>${datos([[`+${fmt(v.oro)}`, 'oro', 'do'], [v.perfectos, v.perfectos === 1 ? 'bloqueo perfecto' : 'bloqueos perfectos']])}${i === 4 && todo ? `<button class="grande" id="b-trono">Sentarse en el trono<small>Empiezas de cero con +50% de ataque y vida para siempre</small></button><button class="texto" id="b-vuelve">Todavía no, volver a la hoguera</button>` : `<button class="grande" id="b-vuelve">${abre ? 'Seguir adelante' : 'Volver a la hoguera'}</button>`}`);
  $('b-vuelve').onclick = () => { $('panel').hidden = true; if (abre) elegido = i + 1; A.suena('boton'); campamento(); };
  if ($('b-trono')) $('b-trono').onclick = () => { const p = R.perfilNuevo(); Object.assign(p, { legado: perfil.legado + 1, viajes: perfil.viajes, jefes: perfil.jefes, latido: perfil.latido, visto: true }); perfil = p; elegido = 0; guarda(); A.suena('gana'); $('panel').hidden = true; campamento(); };
}

// ── Pausa y ajustes ──
function abreAjustes() {
  const en = modo !== 'campamento'; if (['carga', 'cayo'].includes(modo) || !$('panel').hidden) return; pausado = true; const ch = (id, t, v) => `<label for="${id}">${t}<input type="checkbox" id="${id}" ${v ? 'checked' : ''}></label>`, tec = (t, k) => `<div class="linea solo-pc">${t}<span>${k.split(' ').map((x) => `<kbd>${x}</kbd>`).join(' ')}</span></div>`;
  panel(`<h2>${en ? 'Pausa' : 'Ajustes'}</h2><div class="lista">${ch('a-sonido', 'Sonido', ajustes.sonido)}<div class="solo-tactil">${ch('a-vibra', 'Vibración', ajustes.vibra)}</div>${ch('a-rapido', 'Peleas más rápidas', ajustes.rapido)}${tec('Bloquear', 'Espacio')}${tec('Habilidades', '1 2 3')}${tec('Vender o equipar', '← →')}${tec('Pausa', 'Esc')}</div><button class="grande" id="b-sigue">${en ? 'Seguir' : 'Listo'}</button>${en ? `<button class="texto" id="b-deja">Dejar el viaje y cobrar ${fmt(viaje?.oro ?? 0)} de oro</button>` : `<button class="texto" id="b-cuenta" hidden>${nube.quien ? 'Tu cuenta' : 'Entrar con Google y guardar mi avance'}</button>${instala.puede ? '<button class="texto" id="b-instala">Instalar en mi celular</button>' : ''}<button class="texto rojo" id="b-borra">Borrar mi avance</button>`}<div class="version">Versión ${NUMERO}</div>`);
  $('a-sonido').onchange = (e) => { ajustes.sonido = e.target.checked; A.silencio(!ajustes.sonido); A.prende(); pone('ajustes', ajustes); A.suena('boton'); }; $('a-vibra').onchange = (e) => { ajustes.vibra = e.target.checked; pone('ajustes', ajustes); vibra(30); }; $('a-rapido').onchange = (e) => { ajustes.rapido = e.target.checked; pone('ajustes', ajustes); };
  $('b-sigue').onclick = cierraAjustes; if (!en) { const c = $('b-cuenta'); c.hidden = !nube.quien; c.onclick = cuenta; if (!nube.quien) nube.puede().then((si) => { c.hidden = !si; }); if ($('b-instala')) $('b-instala').onclick = instalar; } if (en) $('b-deja').onclick = () => { fichaViaje++; tecla = null; perfil.oro += viaje.oro; perfil.record[viaje.mundo] = Math.max(perfil.record[viaje.mundo], viaje.paso); viaje = null; guarda(); $('panel').hidden = true; campamento(); };
  else { let ya = false; $('b-borra').onclick = (e) => { if (!ya) { ya = true; e.target.textContent = '¿Seguro? Presiona otra vez para borrar todo'; return; } const l = perfil.latido; perfil = R.perfilNuevo(); perfil.latido = l + 1; viaje = null; elegido = 0; pone('carta1', null); guarda(); $('panel').hidden = true; campamento(); }; }
}
function cierraAjustes() { $('panel').hidden = true; pausado = false; A.suena('boton'); ultimo = performance.now(); }
$('b-ajustes').onclick = $('b-pausa').onclick = abreAjustes;

// ── La cuenta, instalar y la versión nueva ──
const cierra = () => { $('panel').hidden = true; pausado = false; A.suena('boton'); };
/** Un panel con botones. Regresa el número del que se tocó, o -1 si se cerró con Atrás. */
const pregunta = (h, l) => new Promise((ok) => { pausado = true; panel(`${h}${l.map((t, i) => `<button class="${i === l.length - 1 && l.length > 1 ? 'texto' : 'grande'}" data-i="${i}">${t}</button>`).join('')}`); const fin = (i) => { respuesta = null; cierra(); ok(i); }; respuesta = fin; $('panel').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => fin(+b.dataset.i))); });
let respuesta = null, ofrecida = false, pedida = false;
const resumen = (p, v) => { const n = [0, 1, 2, 3, 4].filter((k) => p.coronas & (1 << k)).length; return `${p.legado ? `Legado ${p.legado}, ` : ''}${n} de 5 reyes vencidos y ${fmt(p.oro)} de oro${v ? `. Vas en el paso ${v.paso} de ${R.MUNDOS[v.mundo].nombre}` : ''}`; };
async function dosPartidas() {
  const c = nube.choque; if (!c) return; const suya = c.datos?.perfil ? R.leerPerfil(c.datos.perfil) : null;
  const i = suya ? await pregunta(`<h2>Tienes dos partidas</h2><p>¿Con cuál sigues? La otra se pierde.</p><ul class="partidas"><li><b>La de tu cuenta</b>${resumen(suya, limpiaViaje(c.datos.viaje))}</li><li><b>La de este aparato</b>${resumen(perfil, viaje)}</li></ul>`, ['Seguir con la de mi cuenta', 'Seguir con la de este aparato', 'Decidir después'])
    : await pregunta(`<h2>Esta partida es de otra cuenta</h2><p>${resumen(perfil, viaje)}.</p>`, ['Usarla también en mi cuenta', 'Empezar de cero en mi cuenta', 'Decidir después']);
  if (i < 0 || i === 2) return; if (suya) { nube.decide(i === 0); return; } nube.decide(false); if (i === 1) PARTIDA.pon({ perfil: R.perfilNuevo(), viaje: null }); // se sube lo que quede aquí
}
async function cuenta() {
  if (!nube.quien) { nube.entra(); return; } cierra(); await nube.sube(); if (nube.choque) { dosPartidas(); return; }
  if (await pregunta(`<h2>Tu cuenta</h2><p>${nube.quien?.username ? `Hola, ${esc(nube.quien.username)}. ` : ''}${nube.estado === 'bien' ? 'Tu avance está guardado y te sigue a tus otros aparatos.' : esc(nube.estado || 'Todavía no se revisa.')}</p>`, ['Volver', 'Cerrar sesión']) === 1) await nube.sale();
}
async function instalar() {
  const a = IPHONE ? null : await instala.app(), pasos = (l) => `<ol class="pasos">${l.map((t) => `<li>${t}</li>`).join('')}</ol>`;
  if (IPHONE) { await pregunta(`<h2>Ponlo en tu inicio</h2>${pasos(['En Safari, toca el botón Compartir.', 'Elige «Agregar a inicio».', 'Ábrelo desde su icono: se ve a pantalla completa y funciona sin internet.'])}`, ['Listo']); return; }
  const l = [...(a ? [[`Descargar la app<small>Para Android, versión ${esc(a.nombre)}</small>`, () => bajar(a, 'Instalar')]] : []), ...(instala.navegador ? [['Agregar desde el navegador', () => instala.delNavegador()]] : [])];
  if (!l.length) { await pregunta('<h2>Hace falta internet</h2><p>Para instalarlo necesitas conexión. Inténtalo otra vez en un momento.</p>', ['Listo']); return; }
  const i = await pregunta('<h2>Ponlo en tu celular</h2><p>Con su icono, a pantalla completa y sin las barras del navegador.</p>', [...l.map((x) => x[0]), 'Ahora no']); l[i]?.[1]();
}
function bajar(a, boton) { baja(a); pregunta(`<h2>Se está descargando</h2><ol class="pasos"><li>Abre el archivo que bajó.</li><li>Si Android pregunta, permite instalar desde tu navegador.</li><li>Toca ${boton}.</li></ol>`, ['Listo']); }
/** Lo que se ofrece en la hoguera, una cosa a la vez: actualizar la app, decidir entre dos partidas, instalar y guardar en la cuenta. */
async function avisos() {
  const n = $('b-nueva'); n.hidden = !nueva.web; n.textContent = 'Actualizar'; n.title = `Ya salió la versión ${nueva.web}`; const libre = () => modo === 'campamento' && $('panel').hidden && $('carga').hidden; if (!libre()) return;
  if (nueva.app && !pedida) { pedida = true; const a = nueva.app; if (await pregunta(`<h2>Actualiza la app</h2><p>Ya salió la versión ${esc(a.nombre)}. Se instala encima de la que tienes y tu avance se queda como está.</p>`, [`Descargar la ${esc(a.nombre)}`, 'Más tarde']) === 0) bajar(a, 'Actualizar'); return; }
  if (nube.choque) { dosPartidas(); return; }
  if (instala.pedido) { instala.pedido = false; if (instala.puede) { instalar(); return; } }
  if (!ofrecida && perfil.viajes && await nube.toca() && libre()) { ofrecida = true; if (await pregunta('<h2>Guarda tu avance</h2><p>Entra con Google y sigue donde te quedaste, en la computadora o en el celular.</p>', [`<span class="google">${nube.logo}Entrar con Google</span>`, 'Ahora no']) === 0) nube.entra(); else nube.ahoraNo(); }
}
$('b-nueva').onclick = () => { guarda(); nueva.abre(); };
/** Lo que no hace falta para empezar a jugar. */
async function empiezaAparato() { sinInternet(); await Promise.allSettled([nueva.mira(), nube.conecta(PARTIDA)]); avisos(); }
// Atrás de Android hace lo mismo que Esc; en la hoguera, sale.
atras(() => modo === 'campamento' && $('panel').hidden, () => { if (respuesta) respuesta(-1); else if (!$('panel').hidden) { if (pausado) cierraAjustes(); } else if (modo !== 'campamento') abreAjustes(); });

// ── Entradas ──
let tecla = null;
for (const k of ['pointerup', 'click']) addEventListener(k, A.prende, { passive: true });
addEventListener('pointerdown', (e) => { A.prende(); if (M?.a) A.ambiente(M.i); if (modo === 'pelea' && !e.target.closest('button')) { e.preventDefault(); defiende(); } });
$('habilidades').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-h]'); if (b) { e.preventDefault(); usa(+b.dataset.h); } });
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) { if (e.code === 'Space' && modo === 'pelea') e.preventDefault(); return; } A.prende();
  if (e.key === 'Escape') { if (respuesta) respuesta(-1); else if (!$('panel').hidden && pausado) cierraAjustes(); else if (modo !== 'campamento' && $('panel').hidden) abreAjustes(); return; } if (!$('panel').hidden) return;
  if (modo === 'pelea') { if (e.code === 'Space') { e.preventDefault(); defiende(); } const i = '123'.indexOf(e.key); if (i >= 0) usa(i); } else if (modo === 'campamento') { if (e.key === 'ArrowLeft') cambia(-1); if (e.key === 'ArrowRight') cambia(1); } else if (tecla && !pausado) { if (e.key.startsWith('Arrow')) e.preventDefault(); tecla(e.key); }
});
addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('visibilitychange', () => { A.duerme(document.hidden); if (document.hidden) { nube.sube(); if (modo === 'pelea' && !pausado) abreAjustes(); } else nueva.mira().then(avisos); ultimo = performance.now(); });
// la escena ocupa lo que deja libre el panel de abajo
function ajusta() { if (!M) return; M.ajusta(innerWidth, innerHeight, M.V ? M.V * M.px : innerHeight * 0.75); const v = $('viaje').hidden ? ($('campamento').hidden ? null : document.querySelector('.abajo')) : document.querySelector('#viaje footer'); if (v) M.ajusta(innerWidth, innerHeight, v.getBoundingClientRect().top + 4); const s = $('viaje'), h = s.hidden; s.hidden = false; M.preve(document.querySelector('#viaje footer').getBoundingClientRect().top + 4); s.hidden = h; }
addEventListener('resize', ajusta);

// ── Reloj ──
let ultimo = 0, suma = 0, cuadros = 0;
const aro = () => { const p = pelea; return modo === 'pelea' && p && !p.fin && p.fase === 'aviso' ? { k: Math.max(0, p.t) / p.largo, z: Math.min(1, p.s.perfecto / p.largo), ya: p.t <= p.s.perfecto && p.guardia < 0 } : null; };
function cuadro(ahora) {
  requestAnimationFrame(cuadro); if (ahora - ultimo < 12) return; const real = Math.min(0.05, (ahora - ultimo) / 1000 || 0.016); ultimo = ahora; if (pausado) { return; }
  if (!document.hidden) { suma += real; if (++cuadros === 70) { M.ahorra = suma / 70 > 0.024; suma = cuadros = 0; } }
  let dt = real; if (freno > 0) { freno -= real; dt *= 0.06; }
  if (enseña?.espera && pelea?.fase === 'aviso' && pelea.t <= pelea.s.perfecto * 0.8) { enseña.espera = false; enseña.lento = true; const t = $('consejo'); t.textContent = TACTIL ? '¡Toca la pantalla ahora! El aro se está cerrando' : '¡Presiona Espacio ahora! El aro se está cerrando'; t.hidden = false; } if (enseña?.lento) dt *= 0.035;
  if (modo === 'pelea' && pelea) { const v = ajustes.rapido ? 1.5 : 1; eventos(pelea.tick(dt * v)); if (modo === 'pelea') { ponHab(); if (pelea.s.robo) pintaVida(); } }
  if (bicho?.paso) bicho.paso(dt); mueveBicho(dt * (ajustes.rapido && modo === 'pelea' ? 1.5 : 1)); M.tick(dt, { camina: modo === 'camina' ? 5.2 : 0, campamento: modo === 'campamento' }); M.dibuja(aro()); M.adelanta();
}

// ── Arranque ──
const barra = (k, t) => { $('cargabarra').style.width = `${k * 100}%`; if (t) $('cargatexto').textContent = t; return pausa(30); };
async function arranca() {
  await barra(0.3); marcos(); { const l = logo(); for (const h of document.querySelectorAll('.logo')) h.innerHTML = `<img alt="Trono Vacío" src="${l}">`; } for (const [b, k] of [['b-ajustes', 'ajustes'], ['b-pausa', 'pausa'], ['b-antes', 'izq'], ['b-luego', 'der']]) $(b).innerHTML = img(k, 20); M = new Mundo($('lienzo')); ajusta(); A.silencio(!ajustes.sonido); elegido = mundoDe(); await barra(0.6, 'Abriendo el camino…'); M.pon(elegido, 0.3); for (let i = 0; i < 12 && M.pend.length; i++) { M.adelanta(45); await barra(0.6 + i * 0.03); } await Promise.race([document.fonts?.ready, pausa(1500)]); campamento(); M.tick(0.016, { campamento: true }); M.dibuja(); await barra(1); $('carga').hidden = true; requestAnimationFrame((t) => { ultimo = t; cuadro(t); }); empiezaAparato();
}
arranca().catch((e) => { console.error(e); $('carga').hidden = false; $('cargatexto').textContent = 'Este navegador no pudo abrir el juego. Prueba con otro o actualízalo.'; });
// para las pruebas automáticas
if (location.hostname === 'localhost') window.__juego = { get modo() { return modo; }, get pelea() { return pelea; }, get viaje() { return viaje; }, get perfil() { return perfil; }, set perfil(p) { perfil = p; }, M: () => M, R, guarda, campamento, reparte: (o) => reparte(R.sacaCarta(azar, o)), altar, elige: (i) => { elegido = i; campamento(); }, salta: (p) => { M.arma(viaje.equipo); viaje.paso = p; camina(++fichaViaje); } };
