/* ===== Los pisos y los jefes: solo se bajan en la página de Duck Heist ===== */
const jefes = img('jefes-v7.webp'), pisos = [1,2,3,4,5,6].map(n => img(`piso-${n}-v7.webp`));

/* ===== Mini atraco: cada 10 migajas prende una sirena y entra otro guardia; con las cinco sale el Pan Dorado ===== */
const G = { listo:false, pol:[], mig:[], balas:[], ch:[], teclas:new Set(), n:0, pan:null, fin:0, quieto:0, entrada:false, pausa:false };
const chico = () => atraco.w < 700, S = () => chico() ? 2 : 3, techo = () => 66 * S(), MIGAJAS = () => chico() ? 6 : 12;
const al = (a, b) => a + Math.random() * (b - a);
const TIPOS = ARTE.dePiso[0], PASO = { policia_rapido:112, security_pigeon:100, policia_porra:78 };
const sirenas = () => Math.min(5, G.n / 10 | 0), tope = () => (chico() ? 1 : 3) + sirenas();
function nuevoPol(lado){ const w = atraco.w, izq = lado ?? Math.random() < .5; return { x:izq ? -30 : w + 30, y:al(techo() + 20, atraco.h - 14), tipo:TIPOS[Math.random() * TIPOS.length | 0], dx:izq ? 1 : -1, cambia:0, t:Math.random() * 4, ve:0 }; }
function nuevaMig(x, y, k){ return { x:x ?? al(40, atraco.w - 40), y:y ?? al(techo() + 14, atraco.h - 14), k:k || (Math.random() < .14 ? 'oro' : 'mig'), t:Math.random() * 6, nace:0 }; }
function reinicia(){
  const w = atraco.w, h = atraco.h, y = techo() + (h - techo()) * .6;
  Object.assign(G, { listo:true, pol:[], mig:[], balas:[], ch:[], n:0, pan:null, fin:0, falta:0, p:{ x:w * .3, y, ox:w * .3, oy:y, dx:1, dy:0, inv:1.5, mareo:0, cd:0, cul:0, mira:0, camina:false } });
  for (let i = 0; i < MIGAJAS(); i++) G.mig.push(nuevaMig());
  for (let i = 0; i < tope(); i++) { const p = nuevoPol(); p.x = al(w * .6, w * .95); G.pol.push(p); }
  $('logrado').classList.remove('ver-l'); marca();
}
function dispara(ax, ay){
  const p = G.p; if (p.cd > 0 || p.mareo > 0) return;
  const a = Math.atan2(ay - (p.y - 9 * S()), ax - p.x); p.cd = Math.max(arma.espera, .06); p.cul = 1; p.dx = Math.cos(a); p.dy = Math.sin(a); p.mira = .35;
  if (arma.cerca) { p.n = (p.n || 0) + 1; p.golpe = golpeDe(arma, a, p.n); return; }
  const [bx, by] = boca(p.x, p.y, S(), a, arma.id);
  for (let i = 0; i < arma.tiros; i++) { const b = a + (Math.random() - .5) * arma.disp * (arma.tiros > 1 ? 1 : 2); G.balas.push({ x:bx, y:by, a:b, vx:Math.cos(b) * arma.rapidez * 1.4, vy:Math.sin(b) * arma.rapidez * 1.4, vida:{ migaja:.34, llama:.3 }[arma.tipo] || 1.6, t:arma.tipo }); }
  chispas(G.ch, bx, by, 3, ['#fff0a3','#ffd45e'], .5);
}
const nMig = $('n-mig'), placaMig = $('placa-mig'), luces = [...document.querySelectorAll('.sir i')], pista = $('pista'); let quitaPista;
/** Enseña una de las indicaciones de arriba y la quita sola. */
function avisa(cual, seg){ pista.querySelectorAll('[data-pista]').forEach(x => { x.hidden = x.dataset.pista !== cual; }); pista.classList.remove('ya'); clearTimeout(quitaPista); if (seg) quitaPista = setTimeout(() => pista.classList.add('ya'), seg * 1000); }
function marca(){ nMig.textContent = G.n; luces.forEach((x, i) => x.classList.toggle('si', i < sirenas())); }
function suma(n){
  const antes = sirenas(); G.n = Math.max(0, G.n + n); marca();
  if (n > 0) { placaMig.classList.remove('salta'); void placaMig.offsetWidth; placaMig.classList.add('salta'); }
  if (sirenas() > antes) { G.falta = Math.min(G.falta, .3); if (G.entrada && sirenas() < 5) avisa('sirena', 4); }
  if (G.n >= 50 && !G.pan) { G.pan = { x:al(atraco.w * .25, atraco.w * .75), y:al(techo() + 30, atraco.h - 20), nace:0 }; if (Math.abs(G.pan.x - G.p.x) < 90) G.pan.x = G.p.x < atraco.w / 2 ? atraco.w * .8 : atraco.w * .2; if (G.entrada) avisa('pan'); }
}
function cae(q){ q.fuera = true; chispas(G.ch, q.x, q.y - 14 * S(), 16, GOLPE); for (let i = 0; i < 3; i++) G.mig.push(nuevaMig(Math.max(24, Math.min(atraco.w - 24, q.x + al(-26, 26))), Math.max(techo(), Math.min(atraco.h - 8, q.y + al(-12, 12))), 'mig')); }
function mueveAtraco(e, dt){
  const p = G.p, s = S(), w = e.w, h = e.h, t0 = techo();
  if (G.fin) {   // ya tiene el pan: brinca, y si nadie jugaba vuelve a empezar solo
    G.fin += dt; if ((G.lluvia = (G.lluvia || 0) - dt) <= 0) { G.lluvia = .3; chispas(G.ch, p.x + al(-60, 60), p.y - al(40, 90), 5, ['#ffe27a','#ffc23a','#fff'], .5); }
    if (!G.entrada && G.fin > 5) reinicia(); return;
  }
  G.quieto += dt; p.cd -= dt; p.inv -= dt; p.mareo -= dt; p.mira -= dt; p.cul = Math.max(0, p.cul - dt * 9);
  if (G.teclas.size) { const k = q => G.teclas.has(q) ? 1 : 0; G.quieto = 0; p.ox = p.x + (k('ArrowRight') - k('ArrowLeft')) * 60; p.oy = p.y + (k('ArrowDown') - k('ArrowUp')) * 60; }
  // Si nadie juega, el pollito roba por su cuenta. Si alguien ya jugaba y lo soltó, solo se cuida: ni suma ni pierde.
  const solo = !G.entrada || (G.quieto > 5 && !G.pres), guarda = solo && G.entrada;
  const llega = arma.cerca ? (arma.cerca.alcance + 8) * s * 1.1 : 210, cerca = G.pol.map(q => [Math.hypot(q.x - p.x, (q.y - p.y) * 1.3), q]).sort((a, b) => a[0] - b[0])[0];
  if (solo) {
    let m = null, mejor = 1e9;
    for (const k of G.pan && !guarda ? [G.pan] : G.mig) { let d = Math.hypot(k.x - p.x, k.y - p.y); for (const q of G.pol) if (Math.hypot(q.x - k.x, q.y - k.y) < 80) d += 260; if (d < mejor) { mejor = d; m = k; } }
    if (m) { p.ox = m.x; p.oy = m.y; }
    if (arma.cerca && cerca && cerca[0] < 230 && p.cd < .25) { const junto = cerca[0] < llega * .75; p.ox = junto ? p.x : cerca[1].x; p.oy = junto ? p.y : cerca[1].y; }
    else if (cerca && cerca[0] < 95) { p.ox = p.x + (p.x - cerca[1].x) * 2; p.oy = p.y + (p.y - cerca[1].y) * 2 + (h / 2 + 30 - p.y); }
  }
  if ((solo || G.dedo) && cerca && cerca[0] < llega) dispara(cerca[1].x, cerca[1].y - 13 * s);
  else if (G.pres && !G.dedo) dispara(G.mx, G.my);
  if (p.mareo <= 0) {
    const dx = p.ox - p.x, dy = p.oy - p.y, d = Math.hypot(dx, dy), v = solo ? 150 : 245;
    p.camina = d > 7;
    if (p.camina) { p.x += dx / d * Math.min(d, v * dt); p.y += dy / d * Math.min(d, v * dt); if (p.mira <= 0) { p.dx = dx; p.dy = dy; } }
  } else p.camina = false;
  p.x = Math.max(18, Math.min(w - 18, p.x)); p.y = Math.max(t0, Math.min(h - 8, p.y));

  for (const q of G.pol) {
    q.t += dt; q.cambia -= dt;
    const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, ve = d < 230 && p.inv <= 0;
    q.ve = ve ? Math.min(1, q.ve + dt * 2.4) : Math.max(0, q.ve - dt);
    let vx, vy, v;
    if (ve && q.ve > .4) { vx = dx / d; vy = dy / d; v = PASO[q.tipo] || 88; q.dx = vx; }
    else { if (q.cambia <= 0) { q.cambia = al(1, 3); const a = Math.random() * 7; q.rx = Math.cos(a); q.ry = Math.sin(a) * .6; if (q.x < 60) q.rx = 1; if (q.x > w - 60) q.rx = -1; } vx = q.rx; vy = q.ry; v = 42; q.dx = vx; }
    q.x += vx * v * dt; q.y = Math.max(t0, Math.min(h - 6, q.y + vy * v * dt));
    if (d < 11 * s && p.inv <= 0) {
      p.inv = 2.4; p.mareo = 1; const pierde = guarda ? 0 : Math.min(10, Math.ceil(G.n / 3)); if (pierde) suma(-pierde);
      chispas(G.ch, p.x, p.y - 20, 14, ['#ffd45e','#ff6b7f','#fff']);
    }
  }
  if (p.golpe) {   // el golpe de un arma de cerca: a todos los que alcance, de un jalón
    const j = p.golpe, antes = j.t; j.t += dt * 60; if (j.t > j.q.tarda + 22) p.golpe = null;
    if (j.t >= j.q.tarda && antes < j.q.tarda + j.q.dura) for (const q of G.pol) if (!q.fuera && alcanza(j, q.x - p.x, q.y - 13 * s - (p.y - 9 * s), 13, s * 1.1)) cae(q);
  }
  for (let i = G.balas.length; i--;) {
    const b = G.balas[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.vida -= dt; let fin = b.vida <= 0 || b.x < -20 || b.x > w + 20 || b.y < 40 * s || b.y > h;
    if (!fin) for (const q of G.pol) if (!q.fuera && Math.abs(b.x - q.x) < 13 * s && b.y > q.y - altoG(q.tipo) * s && b.y < q.y + 4) {
      cae(q); if (b.t === 'chispazo') G.pol.filter(o => !o.fuera && Math.hypot(o.x - b.x, o.y - b.y) < 220).slice(0, 3).forEach(cae);
      if (b.t === 'baguette' || b.t === 'olla') { chispas(G.ch, b.x, b.y, 34, ['#ffd45e','#ff9a3d','#ff6b7f','#fff'], 1.7); G.pol.forEach(o => { if (!o.fuera && Math.hypot(o.x - b.x, o.y - b.y) < 130) cae(o); }); }
      fin = b.t !== 'larga' && b.t !== 'llama'; break;
    }
    if (fin) G.balas.splice(i, 1);
  }
  const antes = G.pol.length; G.pol = G.pol.filter(q => !q.fuera);
  if (antes !== G.pol.length) G.falta = 1.6;
  G.falta -= dt; if (G.pol.length < tope() && G.falta <= 0) { G.pol.push(nuevoPol()); G.falta = 1.6; }
  for (let i = G.mig.length; i--;) { const m = G.mig[i]; m.nace += dt; if (m.nace > .25 && p.mareo <= 0 && Math.hypot(m.x - p.x, m.y - p.y) < 24) { G.mig.splice(i, 1); chispas(G.ch, m.x, m.y - 10, 6, ['#ffd45e','#c98a1f'], .6); if (!guarda) suma(m.k === 'oro' ? 5 : 1); } }
  while (G.mig.length < MIGAJAS()) G.mig.push(nuevaMig());
  if (G.pan) { G.pan.nace += dt; if (!guarda && p.mareo <= 0 && G.pan.nace > .4 && Math.hypot(G.pan.x - p.x, G.pan.y - p.y) < 30) { G.fin = .001; G.balas.length = 0; p.inv = 0; p.camina = false; chispas(G.ch, p.x, p.y - 30, 40, ['#ffe27a','#ffc23a','#fff'], 1.4); if (G.entrada) { pista.classList.add('ya'); $('logrado').classList.add('ver-l'); } } }
}
const atraco = escena($('c-atraco'), (e, dt) => {
  if (!G.listo) reinicia();
  const c = e.c, s = S(), p = G.p;
  if (dt) mueveAtraco(e, dt);
  if (!decorado(e, 0, s)) return;
  const cosas = [], q = G.p;
  G.mig.forEach(m => cosas.push([m.y - 6, () => { const y = m.y + Math.sin(e.t * 3 + m.t) * 2; sombra(c, m.x, m.y - 2, 4 * s); celda(c, m.k === 'oro' ? ARTE.items.golden_crumb : ARTE.items.crumb, m.x, y + 3 * s * .55, s * .55); }]));
  G.pol.forEach(g => cosas.push([g.y, () => { guardia(c, g.tipo, g.x, g.y, s, g.t, g.dx < 0, g.ve > .4 ? 12 : 7); const H = (altoG(g.tipo) + 2) * s; if (g.ve > .15 && !G.fin) globo(c, g.x, g.y - H, s, '!'); else if (G.fin) globo(c, g.x, g.y - H, s, '?', '#17707a'); }]));
  if (G.pan && !G.fin) { const { x, y, nace } = G.pan, k = Math.min(1, nace * 3), sube = Math.sin(e.t * 3) * 3; cosas.push([y, () => { brillo(c, x, y - 14, 46 * s * k, '255,226,122', .75); sombra(c, x, y, 12 * s); celda(c, ARTE.items.pan, x, y + sube, s * 1.4 * k); }]); }
  cosas.push([q.y, () => {
    if (p.inv > 0 && p.mareo <= 0 && (e.t * 12 | 0) % 2 && dt) c.globalAlpha = .45;
    if (G.fin) { const y = p.y - Math.abs(Math.sin(e.t * 6)) * 5 * s; pollito(c, p.x, y, s, { dx:0, dy:1, t:e.t }); brillo(c, p.x, y - 36 * s, 40 * s, '255,226,122', .6); celda(c, ARTE.items.pan, p.x, y - 25 * s, s * 1.2); }
    else pollito(c, p.x, p.y, s, { dx:p.dx, dy:p.dy, camina:p.camina, t:e.t, arma:arma.id, culatazo:p.cul, mareado:p.mareo > 0, mano:arma.cerca && manoDe(arma, p.golpe) });
    c.globalAlpha = 1;
  }]);
  cosas.sort((a, b) => a[0] - b[0]).forEach(x => x[1]());
  G.balas.forEach(b => bala(c, b, s, e.t)); if (p.golpe) estela(c, p.golpe, p.x, p.y, s * 1.1);
  pintaChispas(c, G.ch, dt, s * .6);
  if (G.raton && G.entrada && !G.fin) { const x = G.mx, y = G.my, k = G.pres ? 9 : 12; for (const [col, lw] of [['#3a1d1a', 7], [G.pres ? '#ffc23a' : '#fffaf0', 3]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, k, 0, 7); for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { c.moveTo(x + a * (k - 2), y + b * (k - 2)); c.lineTo(x + a * (k + 6), y + b * (k + 6)); } c.stroke(); } }
}, { umbral:.1, viva: () => !G.pausa && (!QUIETO || G.entrada), alMedir: e => { if (!G.listo || !e.w) return; const x = v => Math.max(20, Math.min(v, e.w - 20)), y = v => Math.max(techo(), Math.min(v, e.h - 8)); for (const q of [G.p, G.pan]) if (q) { q.x = x(q.x); q.y = y(q.y); } G.p.ox = G.p.x; G.p.oy = G.p.y; G.mig = G.mig.filter(m => m.x < e.w - 10 && m.y < e.h - 6 && m.y > techo()); } });
{
  const cv = atraco.canvas;
  /** La primera vez que alguien toca, el atraco empieza de cero para esa persona. */
  const entra = () => { G.quieto = 0; if (!G.entrada && atraco.w) { G.entrada = true; reinicia(); avisa(TOUCH_ONLY ? 'dedo' : 'raton', 5); } arranca(); };
  const pon = ev => { entra(); const r = cv.getBoundingClientRect(); G.mx = ev.clientX - r.left; G.my = ev.clientY - r.top; if (G.p) { G.p.ox = G.mx; G.p.oy = Math.max(techo(), G.my); } };
  cv.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' || G.pres) { G.dedo = ev.pointerType !== 'mouse'; G.raton = !G.dedo; cv.style.cursor = G.raton && !G.fin ? 'none' : ''; pon(ev); } });
  cv.addEventListener('pointerdown', ev => { G.dedo = ev.pointerType !== 'mouse'; G.raton = !G.dedo; G.pres = true; pon(ev); });
  for (const n of ['pointerup','pointercancel','pointerleave']) cv.addEventListener(n, ev => { G.pres = false; if (n === 'pointerleave' && ev.pointerType === 'mouse') G.raton = false; });
  cv.addEventListener('keydown', ev => { if (!ev.key.startsWith('Arrow')) return; ev.preventDefault(); entra(); G.dedo = true; G.raton = false; G.teclas.add(ev.key); });
  cv.addEventListener('keyup', ev => { G.teclas.delete(ev.key); if (ev.key.startsWith('Arrow') && !G.teclas.size) { G.p.ox = G.p.x; G.p.oy = G.p.y; } });
  cv.addEventListener('blur', () => G.teclas.clear());
  avisa(TOUCH_ONLY ? 'dedo' : 'raton');
  $('pausa').addEventListener('click', () => { G.pausa = !G.pausa; $('pausa').classList.toggle('pausa', G.pausa); labels(); arranca(); });
  $('otra').addEventListener('click', () => { reinicia(); cv.focus({ preventScroll:true }); repintar(); });
  const n = ARTE.items.crumb, ico = $('ico-mig');
  ico.style.setProperty('--cx', (n % COL * C + 8) + 'px'); ico.style.setProperty('--cy', ((n / COL | 0) * C + 8) + 'px');
}
