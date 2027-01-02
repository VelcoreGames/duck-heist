/* ===== Forjalma: la fragua. Las armas y sus nombres salen del juego (juegos/forjalma/herramientas/portada.js) ===== */
/* FORJA:inicio */ const FORJA = {"v":"v4","lado":88,"icono":48,"niveles":[1,10,22],"elementos":[{"id":"forja","es":"Forja","en":"Forge","r":["#ffffff","#dfe6ee","#aeb9c6","#7f8b9b","#566070"]},{"id":"fuego","es":"Fuego","en":"Fire","r":["#fff6b0","#ffc23c","#f5792a","#cf3b22","#8e1f1f"]},{"id":"agua","es":"Agua","en":"Water","r":["#e6fbff","#8fd8ff","#4a9cf0","#2a63cf","#1d3c94"]},{"id":"natura","es":"Natura","en":"Nature","r":["#f0ffc0","#a8e45c","#58ba48","#2f8a44","#1c5a38"]},{"id":"rayo","es":"Rayo","en":"Bolt","r":["#ffffe0","#ffec5c","#f2c21e","#b98416","#6d3f7e"]},{"id":"hielo","es":"Hielo","en":"Ice","r":["#ffffff","#d2f6ff","#8fdcf0","#58aed6","#3a74ac"]},{"id":"tierra","es":"Tierra","en":"Earth","r":["#ffe9b8","#dcb26c","#b0803e","#7d5630","#543a28"]},{"id":"viento","es":"Viento","en":"Wind","r":["#ffffff","#d6ffe9","#98ecc6","#5abf9e","#37807a"]},{"id":"luz","es":"Luz","en":"Light","r":["#ffffff","#fffbe2","#ffedb4","#f0b8a0","#b87c88"]},{"id":"sombra","es":"Sombra","en":"Shadow","r":["#f0d0ff","#b48ae0","#7d54b8","#4f3384","#2c1d52"]}],"familias":[{"id":"espada","es":"Espada","en":"sword","st":["Espada Corta","Espada Larga","Filo Soberano"]},{"id":"katana","es":"Katana","en":"katana","st":["Katana Rústica","Uchigatana","Masamune"]},{"id":"dagas","es":"Dagas","en":"daggers","st":["Dagas Gemelas","Colmillos","Garras del Ocaso"]},{"id":"guadana","es":"Guadaña","en":"scythe","st":["Hoz Salvaje","Segadora","Parca de Ánima"]},{"id":"hacha","es":"Hacha","en":"axe","st":["Hacha de Hierro","Hacha de Guerra","Labrys Titánica"]},{"id":"mazo","es":"Mazo","en":"hammer","st":["Mazo Tosco","Martillo Bélico","Quebrantamundos"]},{"id":"mandoble","es":"Mandoble","en":"greatsword","st":["Mandoble Mellado","Claymore","Matadragones"]},{"id":"guanteletes","es":"Guanteletes","en":"gauntlets","st":["Guantes Herrados","Cestus de Acero","Puños de Coloso"]},{"id":"lanza","es":"Lanza","en":"spear","st":["Lanza Ligera","Alabarda","Pica Celestial"]},{"id":"escudo","es":"Escudo","en":"shield","st":["Broquel","Escudo Torre","Égida"]},{"id":"arco","es":"Arco","en":"bow","st":["Arco Corto","Ballesta","Arco Celestial"]},{"id":"baston","es":"Bastón","en":"staff","st":["Vara Nudosa","Báculo Rúnico","Cetro Arcano"]}]}; /* FORJA:fin */
{
  const arte = n => `/media/forj-${n}-${FORJA.v}.webp`, dibujo = src => { const i = new Image(); i.onload = () => { i.listo = true; if (hojas[Y.e] === i) $('f-familias').style.setProperty('--hoja', `url("${i.src}")`); repintar(); }; i.src = src; return i; };
  const hojas = [], Y = { e:1, f:0, et:0, sale:null, brillo:0, tocada:false, cambio:0 }, L = FORJA.lado, chispas = [], hojaDe = e => hojas[e] ??= dibujo(arte(FORJA.elementos[e].id));
  const boton = (caja, dice, haz) => { const b = document.createElement('button'); b.type = 'button'; b.addEventListener('click', () => { Y.tocada = true; haz(); }); $(caja).append(b); return [b, dice]; };
  const bE = FORJA.elementos.map((x, i) => { const q = boton('f-elementos', x, () => forja({ e:i })); q[0].style.setProperty('--f', x.r[1]); return q; });
  const bF = FORJA.familias.map((x, i) => { const q = boton('f-familias', x, () => forja({ f:i })), d = document.createElement('i'); d.style.backgroundPosition = `${-i * FORJA.icono}px ${-L * 6}px`; q[0].append(d); return q; });
  const bT = FORJA.niveles.map((n, i) => boton('f-etapas', n, () => forja({ et:i })));
  let yunque, cerca = false;
  function letreros(){
    const en = lang() === 'en', F = FORJA.familias[Y.f], E = FORJA.elementos[Y.e];
    $('forj-n').textContent = F.st[Y.et]; $('forj-q').textContent = en ? `${E.en} ${F.en}` : `${F.es} de ${E.es}`;
    bE.forEach(([b, x], i) => { b.textContent = en ? x.en : x.es; b.setAttribute('aria-pressed', String(i === Y.e)); });
    bF.forEach(([b, x], i) => { b.title = en ? x.en[0].toUpperCase() + x.en.slice(1) : x.es; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(i === Y.f)); });
    bT.forEach(([b, n], i) => { b.textContent = `${en ? 'Level' : 'Nivel'} ${n}`; b.setAttribute('aria-pressed', String(i === Y.et)); });
  }
  function forja(q){
    Object.assign(Y, q); Y.cambio = 0; $('forj-ficha').setAttribute('aria-live', Y.tocada ? 'polite' : 'off'); letreros();
    if (cerca) { const h = hojaDe(Y.e); if (h.listo) $('f-familias').style.setProperty('--hoja', `url("${h.src}")`); }
    repintar();
  }
  $('yunque').addEventListener('click', () => { Y.tocada = true; forja({ et:(Y.et + 1) % 3 }); });

  const lienzo = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; };
  const blanca = lienzo(L, L), bx = blanca.getContext('2d');
  const chispa = (x, y, r, fuerza) => { const a = Math.random() * 6.283, v = (20 + Math.random() * 60) * fuerza; chispas.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 14, t:0, d:.4 + Math.random() * .5, r }); };
  const F = escena($('c-fragua'), (e, dt) => {
    const c = e.c, k = e.k, W = Math.ceil(e.w / k), H = Math.ceil(e.h / k), X = Math.round(e.x), gy = e.gy, my = gy - 48;
    const h = cerca && hojaDe(Y.e); if (h?.listo) { const q = [Y.e, Y.f, Y.et].join(); if (Y.sale?.q !== q) { if (Y.sale && !QUIETO) { Y.brillo = 1; for (let i = 0; i < 30; i++) chispa(X, my, FORJA.elementos[Y.e].r, 1.5); } Y.sale = { q, h, e:Y.e, f:Y.f, et:Y.et }; } }
    if (!Y.tocada && dt && (Y.cambio += dt) > 2.6) forja(Y.et < 2 ? { et:Y.et + 1 } : { et:0, f:(Y.f + 5) % 12, e:[1,5,4,9][([1,5,4,9].indexOf(Y.e) + 1) % 4] });
    c.clearRect(0, 0, e.w, e.h); c.save(); c.scale(k, k);
    const r = FORJA.elementos[Y.sale?.e ?? Y.e].r;
    c.globalAlpha = .05; for (let i = 0; i < 9; i++) { const a = i * .698 + e.t / 2.6; c.fillStyle = r[i & 1 ? 2 : 1]; for (const q of [70, 130, 300]) { c.beginPath(); c.moveTo(X, my); c.lineTo(X + Math.cos(a) * q, my + Math.sin(a) * q); c.lineTo(X + Math.cos(a + .32) * q, my + Math.sin(a + .32) * q); c.fill(); } } c.globalAlpha = 1;
    if (yunque?.listo) { c.filter = 'saturate(.45) brightness(.8)'; c.drawImage(yunque, X - 32, gy - 22); c.filter = 'none'; }
    if (Y.sale) {
      const s = Y.sale, sx = s.f * L, sy = (s.et * 2 + (e.t % 2.6 < .13 && e.t > 1 ? 1 : 0)) * L, x = X - L / 2, y = Math.round(my - L / 2 + Math.sin(e.t / .52) * 3);
      c.drawImage(s.h, sx, sy, L, L, x, y, L, L);
      if (Y.brillo > 0) { bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, L, L); bx.drawImage(s.h, sx, sy, L, L, 0, 0, L, L); bx.globalCompositeOperation = 'source-in'; bx.fillStyle = '#fff'; bx.fillRect(0, 0, L, L); c.globalAlpha = Math.min(1, Y.brillo * 1.6); c.drawImage(blanca, x, y); c.globalAlpha = 1; Y.brillo -= dt * 3.4; }
    }
    if (dt) { if (Math.random() < dt * 14) chispas.push({ x:Math.random() * W, y:Math.min(H, gy + 40), vx:6 - Math.random() * 12, vy:-24 - Math.random() * 34, t:0, d:3.4, r:FORJA.elementos[1].r }); if (Math.random() < dt * 9) chispa(X + (Math.random() - .5) * 50, my + (Math.random() - .5) * 50, r, .2); }
    for (let i = chispas.length; i--;) { const p = chispas[i]; if ((p.t += dt) > p.d) { chispas.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; c.fillStyle = p.r[Math.min(3, p.t / p.d * 4 | 0)]; const n = p.t < p.d * .5 ? 2 : 1; c.fillRect(p.x | 0, p.y | 0, n, n); }
    c.restore();
  }, { umbral:.1, escala:() => $('c-fragua').clientWidth < 621 ? 3 : 4, k:4, gy:120, x:200, alMedir(e){ const a = e.canvas.getBoundingClientRect(), b = $('yunque').getBoundingClientRect(); e.k = 1 / e.d; e.x = (b.left - a.left + b.width / 2) / e.k; e.gy = Math.round((b.bottom - a.top) / e.k) - 14;
    /* El cráter (520, 330 del dibujo) queda detrás del yunque, y el dibujo llega a los dos lados */
    const x = e.x * e.k, y = (e.gy + 12) * e.k, s = Math.max(1.5, x / 520, (e.w - x) / 280), v = document.querySelector('.volcan').style; v.setProperty('--ve', s); v.setProperty('--vx', `${Math.round(x - 520 * s)}px`); v.setProperty('--vy', `${Math.round(y - 330 * s)}px`); } });
  new IntersectionObserver((en, o) => { if (en.some(e => e.isIntersecting)) { o.disconnect(); cerca = true; yunque = dibujo(arte('yunque')); forja({}); } }, { rootMargin:'500px' }).observe($('fragua'));
  $('fragua').querySelector('.forj-panel').addEventListener('focusin', () => { Y.tocada = true; });
  alCambiarIdioma.push(letreros);
}

/* ===== Quién le gana a quién: la tabla del juego (FUERTE, en juegos/forjalma/src) ===== */
{
  const FUERTE = { forja:[], fuego:['hielo','natura'], agua:['fuego','tierra'], natura:['agua','tierra','rayo'], rayo:['agua','viento'], hielo:['viento','natura'], tierra:['fuego','rayo','hielo'], viento:['tierra','natura'], luz:['sombra'], sombra:['luz'] };
  const ORDEN = ['fuego','natura','tierra','hielo','rayo','luz','forja','sombra','agua','viento'], E = Object.fromEntries(FORJA.elementos.map(e => [e.id, e])), rueda = $('rueda'), nombre = id => di(E[id].es, E[id].en); let cual = 'fuego';
  const sitio = Object.fromEntries(ORDEN.map((id, i) => { const a = i / 10 * 6.2832 - 1.5708; return [id, [200 + Math.cos(a) * 164, 200 + Math.sin(a) * 172]]; }));
  const botones = ORDEN.map(id => { const b = document.createElement('button'); b.type = 'button'; b.style.cssText = `--f:${E[id].r[1]};--x:${sitio[id][0] / 4}%;--y:${sitio[id][1] / 4}%`; b.addEventListener('click', () => { cual = id; pinta(); }); rueda.append(b); return [id, b]; });
  /** Una flecha del borde de un botón al borde del otro. */
  const flecha = (a, b, si) => { const [x, y] = sitio[a], [u, v] = sitio[b], d = Math.hypot(u - x, v - y), p = (u - x) / d, q = (v - y) / d, sale = Math.min(41 / Math.abs(p), 23 / Math.abs(q)), n = si ? 9 : 7, X = u - p * sale, Y = v - q * sale; return `<line class="${si ? 'si' : ''}" x1="${x + p * sale}" y1="${y + q * sale}" x2="${X - p * n}" y2="${Y - q * n}"/><path d="M${X} ${Y}L${X - p * n * 1.9 - q * n} ${Y - q * n * 1.9 + p * n}L${X - p * n * 1.9 + q * n} ${Y - q * n * 1.9 - p * n}z"/>`; };
  const fichas = l => l.length ? l.map(id => `<i style="--f:${E[id].r[1]}">${nombre(id)}</i>`).join('') : di('A ninguno', 'None');
  function pinta(){
    const si = FUERTE[cual], no = ORDEN.filter(id => FUERTE[id].includes(cual));
    $('flechas').innerHTML = si.map(id => flecha(cual, id, true)).join('') + no.map(id => flecha(id, cual, false)).join('');
    botones.forEach(([id, b]) => { b.textContent = nombre(id); b.setAttribute('aria-pressed', String(id === cual)); b.classList.toggle('lejos', id !== cual && !si.includes(id) && !no.includes(id)); });
    $('gana-n').textContent = nombre(cual); $('gana-si').innerHTML = fichas(si); $('gana-no').innerHTML = no.length ? fichas(no) : di('Ninguno', 'None');
    $('gana-tip').textContent = cual === 'forja' ? di('El acero puro no tiene ventajas ni puntos débiles.', 'Pure steel has no advantages and no weak spots.') : cual === 'luz' || cual === 'sombra' ? di('Luz y Sombra se pegan más fuerte entre sí.', 'Light and Shadow hit each other harder.') : di('Contra quien le gana, su golpe entra a la mitad.', 'Against what beats it, its own hit lands at half strength.');
  }
  pinta(); alCambiarIdioma.push(pinta);
}

/* ===== Las zonas ===== */
{
  const botones = [...$('zonas').querySelectorAll('button')]; let cual = botones[0];
  const dice = () => { $('zona-dice').textContent = deDos(cual.dataset.dice); $('zona-foto').alt = cual.textContent; };
  botones.forEach(b => b.addEventListener('click', () => { cual = b; botones.forEach(x => x.setAttribute('aria-pressed', String(x === b))); dice(); $('zona-foto').src = `/media/forjalma/mapa-${b.dataset.zona}-v12.webp`; }));
  alCambiarIdioma.push(dice);
}

/* ===== Las doce leyendas: una sobre su altar y las demás a la mano ===== */
vitrina($('vit-leyendas'), { mini:(li, i) => `<i style="--n:${i}"></i>`, cada:3600 });

/* ===== El duelo: se turnan para pegar. Todo depende de tocar cuando el aro grande se junta con el chico ===== */
{
  const caja = $('duelo'), boton = $('pega'), x = $('c-aro').getContext('2d'), CX = 165, CY = 72, CHICO = 17, DESDE = 92, VOCES = {
    espera:['Vhorr te espera. ¿Te animas?','Vhorr is waiting. Up for it?'], pegas:['Te toca: pega justo a tiempo.','Your turn: strike right on time.'], cubres:['¡Te ataca! Cúbrete justo a tiempo.','He attacks! Guard right on time.'],
    justo:['¡Justo! Le diste con todo.','Perfect! You hit him hard.'], bien:['Bien. Casi perfecto.','Good. Almost perfect.'], fuera:['Le pegas, pero sin fuerza.','You hit, but without much force.'],
    cubre:['¡Bien cubierto! Casi no te hizo nada.','Great guard! He barely scratched you.'], medio:['Te cubriste a medias.','You half blocked it.'], duele:['Ese sí te dolió.','That one hurt.'],
    gana:['¡Cayó! En el juego trae diez armas, y esta era solo una.','He’s down! In the game he carries ten weapons, and this was only one.'], pierde:['Te tumbó. Aquí no se pierde nada: otra vez.','He knocked you down. Nothing’s lost here: try again.'],
  };
  let el = 100, tu = 100, fase = 'fuera', turno = 0, t0 = 0, dura = 1300, letras = [], chispas = [], corre = 0, frase = 'espera', antes = 0, reloj = 0;
  const voz = f => { frase = f; $('duelo-voz').textContent = di(...VOCES[f]); };
  const vida = () => { [['v-el', el], ['v-tu', tu]].forEach(([id, v]) => { $(id).style.transform = `scaleX(${v / 100})`; $(id).classList.toggle('poca', v < 35); }); };
  const mueve = c => { caja.classList.remove('golpe', 'recibe'); void caja.offsetWidth; caja.classList.add(c); };
  const radio = t => DESDE - (DESDE - CHICO) * Math.min(1.25, (t - t0) / dura);
  function aro(r, color){
    const n = Math.max(20, Math.round(r * 1.5)), puntos = Array.from({ length:n }, (_, i) => [Math.round(CX + Math.cos(i / n * Math.PI * 2) * r), Math.round(CY + Math.sin(i / n * Math.PI * 2) * r), i % 4 === 3]);
    x.fillStyle = '#1c0a14'; for (const [a, b] of puntos) x.fillRect(a - 2, b - 2, 7, 7); // orilla oscura, para que se distinga de la armadura
    x.fillStyle = color; for (const [a, b, hueco] of puntos) if (!hueco) x.fillRect(a, b, 3, 3);
  }
  function cuadroDuelo(t){ // con nombre propio: «cuadro» es la de escena.js y mueve toda la página
    const dt = Math.min(.05, (t - (antes || t)) / 1000); antes = t; x.clearRect(0, 0, 340, 254);
    if (fase === 'aro') {
      const r = radio(t), cerca = Math.abs(r - CHICO), color = turno % 2 ? '#ff8a70' : '#ffe8b0';
      if (r > 2) aro(r, cerca < 5 ? '#ffc23c' : color); aro(CHICO, cerca < 5 ? '#ffc23c' : '#fff');
      if (r < CHICO - 14) resuelve(99);
    }
    chispas = chispas.filter(c => (c.v -= dt) > 0); chispas.forEach(c => { c.x += c.a * dt; c.y += c.b * dt; c.b += 190 * dt; x.fillStyle = c.c; x.fillRect(Math.round(c.x), Math.round(c.y), c.s, c.s); });
    letras = letras.filter(l => (l.v -= dt) > 0); x.textAlign = 'center'; letras.forEach(l => { l.y -= 26 * dt; x.font = `${l.s}px ${getComputedStyle(caja).getPropertyValue('--letra')}`; x.fillStyle = '#1c0a14'; for (const [a, b] of [[1,1],[-1,1],[1,-1],[-1,-1]]) x.fillText(l.t, l.x + a, l.y + b); x.fillStyle = l.c; x.fillText(l.t, l.x, l.y); });
    corre = fase === 'aro' || chispas.length || letras.length ? requestAnimationFrame(cuadroDuelo) : 0; if (!corre) antes = 0;
  }
  const anda = () => { if (!corre) corre = requestAnimationFrame(cuadroDuelo); };
  function salta(n, X, Y, colores){ if (QUIETO) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, f = 40 + Math.random() * 130; chispas.push({ x:X, y:Y, a:Math.cos(a) * f, b:Math.sin(a) * f - 40, v:.35 + Math.random() * .45, s:1 + (Math.random() * 3 | 0), c:colores[i % colores.length] }); } }
  function empieza(){ el = tu = 100; turno = 0; caja.classList.remove('cae'); caja.classList.add('va'); vida(); sigue(); }
  function sigue(){ const ataca = !(turno % 2); voz(ataca ? 'pegas' : 'cubres'); fase = 'pausa'; reloj = setTimeout(() => { fase = 'aro'; dura = Math.max(760, 1350 - turno * 70); t0 = performance.now(); anda(); }, 620); }
  function acaba(gana){ fase = 'fuera'; voz(gana ? 'gana' : 'pierde'); caja.classList.toggle('cae', gana); caja.classList.remove('va'); $('pega-t').textContent = di('Otra vez', 'Again'); boton.dataset.otra = 1; if (gana) salta(70, CX, CY + 30, ['#ffc23c','#fff3b0','#ff7a3c','#fff']); anda(); }
  /** `lejos`: a cuántos pixeles estaba el aro grande del chico al tocar. */
  function resuelve(lejos){
    if (fase !== 'aro') return; fase = 'pausa'; const n = lejos < 5 ? 2 : lejos < 14 ? 1 : 0;
    if (!(turno % 2)) { const d = [9, 19, 32][n]; el = Math.max(0, el - d); voz(['fuera','bien','justo'][n]); mueve('golpe'); letras.push({ t:n === 2 ? `¡${d}!` : `${d}`, x:CX, y:CY - 12, v:.9, s:n === 2 ? 44 : 30, c:['#fff','#ffe8b0','#ffc23c'][n] }); salta([6, 16, 38][n], CX, CY, ['#fff','#ffc23c','#8fd8ff']); }
    else { const d = [30, 15, 3][n]; tu = Math.max(0, tu - d); voz(['duele','medio','cubre'][n]); if (n < 2) mueve('recibe'); letras.push({ t:`-${d}`, x:CX, y:190, v:.9, s:n ? 28 : 40, c:n === 2 ? '#8fd8ff' : '#ff8a70' }); salta([26, 12, 20][n], CX, 200, n === 2 ? ['#8fd8ff','#fff'] : ['#ff5a3c','#ffc23c']); }
    vida(); anda(); turno++; reloj = setTimeout(() => (el <= 0 ? acaba(true) : tu <= 0 ? acaba(false) : sigue()), 1000);
  }
  const toca = () => { if (fase === 'fuera') empieza(); else if (fase === 'aro') resuelve(Math.abs(radio(performance.now()) - CHICO)); };
  // Con el dedo o el ratón cuenta al bajar, no al soltar: así el golpe cae cuando uno lo siente
  boton.addEventListener('pointerdown', e => { if (e.button) return; boton.dataset.ya = 1; toca(); });
  boton.addEventListener('click', () => { if (boton.dataset.ya) delete boton.dataset.ya; else toca(); });
  boton.addEventListener('keydown', e => { if (e.repeat || !/^(z| |enter)$/i.test(e.key)) return; e.preventDefault(); toca(); });
  // Si sale de la pantalla a media pelea, espera a que vuelvas
  new IntersectionObserver(en => { if (en[0].isIntersecting || fase === 'fuera') return; clearTimeout(reloj); fase = 'fuera'; caja.classList.remove('va'); voz('espera'); $('pega-t').textContent = di('Pelear', 'Fight'); }).observe(caja);
  vida(); voz('espera'); alCambiarIdioma.push(() => { voz(frase); $('pega-t').textContent = boton.dataset.otra ? di('Otra vez', 'Again') : di('Pelear', 'Fight'); });
}
