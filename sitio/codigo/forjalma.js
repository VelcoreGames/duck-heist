/* ===== Forjalma: la fragua. Las armas y sus nombres salen del juego (juegos/forjalma/herramientas/portada.js) ===== */
/* FORJA:inicio */ const FORJA = {"v":"v2","lado":88,"icono":48,"niveles":[1,10,22],"elementos":[{"id":"forja","es":"Forja","en":"Forge","r":["#ffffff","#dfe6ee","#aeb9c6","#7f8b9b","#566070"]},{"id":"fuego","es":"Fuego","en":"Fire","r":["#fff6b0","#ffc23c","#f5792a","#cf3b22","#8e1f1f"]},{"id":"agua","es":"Agua","en":"Water","r":["#e6fbff","#8fd8ff","#4a9cf0","#2a63cf","#1d3c94"]},{"id":"natura","es":"Natura","en":"Nature","r":["#f0ffc0","#a8e45c","#58ba48","#2f8a44","#1c5a38"]},{"id":"rayo","es":"Rayo","en":"Bolt","r":["#ffffe0","#ffec5c","#f2c21e","#b98416","#6d3f7e"]},{"id":"hielo","es":"Hielo","en":"Ice","r":["#ffffff","#d2f6ff","#8fdcf0","#58aed6","#3a74ac"]},{"id":"tierra","es":"Tierra","en":"Earth","r":["#ffe9b8","#dcb26c","#b0803e","#7d5630","#543a28"]},{"id":"viento","es":"Viento","en":"Wind","r":["#ffffff","#d6ffe9","#98ecc6","#5abf9e","#37807a"]},{"id":"luz","es":"Luz","en":"Light","r":["#ffffff","#fffbe2","#ffedb4","#f0b8a0","#b87c88"]},{"id":"sombra","es":"Sombra","en":"Shadow","r":["#f0d0ff","#b48ae0","#7d54b8","#4f3384","#2c1d52"]}],"familias":[{"id":"espada","es":"Espada","en":"sword","st":["Espada Corta","Espada Larga","Filo Soberano"]},{"id":"katana","es":"Katana","en":"katana","st":["Katana Rústica","Uchigatana","Masamune"]},{"id":"dagas","es":"Dagas","en":"daggers","st":["Dagas Gemelas","Colmillos","Garras del Ocaso"]},{"id":"guadana","es":"Guadaña","en":"scythe","st":["Hoz Salvaje","Segadora","Parca de Ánima"]},{"id":"hacha","es":"Hacha","en":"axe","st":["Hacha de Hierro","Hacha de Guerra","Labrys Titánica"]},{"id":"mazo","es":"Mazo","en":"hammer","st":["Mazo Tosco","Martillo Bélico","Quebrantamundos"]},{"id":"mandoble","es":"Mandoble","en":"greatsword","st":["Mandoble Mellado","Claymore","Matadragones"]},{"id":"guanteletes","es":"Guanteletes","en":"gauntlets","st":["Guantes Herrados","Cestus de Acero","Puños de Coloso"]},{"id":"lanza","es":"Lanza","en":"spear","st":["Lanza Ligera","Alabarda","Pica Celestial"]},{"id":"escudo","es":"Escudo","en":"shield","st":["Broquel","Escudo Torre","Égida"]},{"id":"arco","es":"Arco","en":"bow","st":["Arco Corto","Ballesta","Arco Celestial"]},{"id":"baston","es":"Bastón","en":"staff","st":["Vara Nudosa","Báculo Rúnico","Cetro Arcano"]}]}; /* FORJA:fin */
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

  /* El cielo del título del juego: se pinta una vez por tamaño. El lienzo mide lo que mide el dibujo (escala) y el navegador lo agranda */
  const TRAMA = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5], CIELO = ['#1c1030','#3c1840','#6c2448','#a83c40','#e06838','#f8a850','#ffdc88'];
  const lienzo = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; };
  function cielo(W, H, gy){
    const q = lienzo(W, H), c = q.getContext('2d'), hz = Math.round(gy * .86), t = lienzo(4, hz), a = t.getContext('2d'), p = (x, y, w, h, s) => { c.fillStyle = s; c.fillRect(x, y, w, h); };
    for (let y = 0; y < hz; y++) { const v = y / hz * (CIELO.length - 1), i = Math.floor(v), f = v - i; for (let x = 0; x < 4; x++) { a.fillStyle = CIELO[Math.min(CIELO.length - 1, i + ((f - .5) * 1.7 + .5 > (TRAMA[x + (y & 3) * 4] + .5) / 16 ? 1 : 0))]; a.fillRect(x, y, 1, 1); } }
    c.fillStyle = c.createPattern(t, 'repeat-x'); c.fillRect(0, 0, W, hz);
    let s = 7; const R = () => { s = s + 0x6D2B79F5 | 0; let v = Math.imul(s ^ s >>> 15, 1 | s); v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v; return ((v ^ v >>> 14) >>> 0) / 4294967296; };
    for (let i = 0; i < W * .2; i++) p(R() * W | 0, R() * hz * .5 | 0, 1, 1, R() > .7 ? '#fff' : '#e0a8c0');
    for (const [base, alto, col, luz, k] of [[16,20,'#5c2448','#a84858',1],[6,13,'#3c1838','#703048',4]]) for (let x = 0; x < W; x++) { const h = Math.round(base + (Math.sin(x / 23 + k) * .5 + Math.sin(x / 9 + k * 2) * .22 + Math.abs(Math.sin(x / 41 + k * 3)) * .9) * alto); p(x, hz - h, 1, h + 40, col); p(x, hz - h, 1, 2, luz); }
    for (let x = 0; x < W; x++) { const y = gy - 9 + Math.round(Math.sin(x / 31) * 3); p(x, y, 1, H - y, '#281428'); p(x, y, 1, 1, '#c85c48'); p(x, y + 1, 1, 2, '#602840'); }
    for (let i = 0; i < W * .8; i++) p(R() * W | 0, gy + R() * (H - gy) | 0, 2, 1, '#3c1c34');
    return q;
  }
  const blanca = lienzo(L, L), bx = blanca.getContext('2d');
  const chispa = (x, y, r, fuerza) => { const a = Math.random() * 6.283, v = (20 + Math.random() * 60) * fuerza; chispas.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 14, t:0, d:.4 + Math.random() * .5, r }); };
  const F = escena($('c-fragua'), (e, dt) => {
    const c = e.c, k = e.k, W = Math.ceil(e.w / k), H = Math.ceil(e.h / k), X = Math.round(e.x), gy = e.gy, my = gy - 48;
    if (!e.fondo || e.fondo.width !== W || e.fondo.height !== H || e.fondoGy !== gy) { e.fondo = cielo(W, H, gy); e.fondoGy = gy; }
    const h = cerca && hojaDe(Y.e); if (h?.listo) { const q = [Y.e, Y.f, Y.et].join(); if (Y.sale?.q !== q) { if (Y.sale && !QUIETO) { Y.brillo = 1; for (let i = 0; i < 30; i++) chispa(X, my, FORJA.elementos[Y.e].r, 1.5); } Y.sale = { q, h, e:Y.e, f:Y.f, et:Y.et }; } }
    if (!Y.tocada && dt && (Y.cambio += dt) > 2.6) forja(Y.et < 2 ? { et:Y.et + 1 } : { et:0, f:(Y.f + 5) % 12, e:[1,5,4,9][([1,5,4,9].indexOf(Y.e) + 1) % 4] });
    c.save(); c.scale(k, k); c.drawImage(e.fondo, 0, 0);
    const r = FORJA.elementos[Y.sale?.e ?? Y.e].r;
    c.globalAlpha = .1; for (let i = 0; i < 9; i++) { const a = i * .698 + e.t / 2.6; c.fillStyle = r[i & 1 ? 2 : 1]; for (const q of [70, 130, 300]) { c.beginPath(); c.moveTo(X, my); c.lineTo(X + Math.cos(a) * q, my + Math.sin(a) * q); c.lineTo(X + Math.cos(a + .32) * q, my + Math.sin(a + .32) * q); c.fill(); } } c.globalAlpha = 1;
    if (yunque?.listo) c.drawImage(yunque, X - 32, gy - 22);
    if (Y.sale) {
      const s = Y.sale, sx = s.f * L, sy = (s.et * 2 + (e.t % 2.6 < .13 && e.t > 1 ? 1 : 0)) * L, x = X - L / 2, y = Math.round(my - L / 2 + Math.sin(e.t / .52) * 3);
      c.drawImage(s.h, sx, sy, L, L, x, y, L, L);
      if (Y.brillo > 0) { bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, L, L); bx.drawImage(s.h, sx, sy, L, L, 0, 0, L, L); bx.globalCompositeOperation = 'source-in'; bx.fillStyle = '#fff'; bx.fillRect(0, 0, L, L); c.globalAlpha = Math.min(1, Y.brillo * 1.6); c.drawImage(blanca, x, y); c.globalAlpha = 1; Y.brillo -= dt * 3.4; }
    }
    if (dt) { if (Math.random() < dt * 14) chispas.push({ x:Math.random() * W, y:Math.min(H, gy + 40), vx:6 - Math.random() * 12, vy:-24 - Math.random() * 34, t:0, d:3.4, r:FORJA.elementos[1].r }); if (Math.random() < dt * 9) chispa(X + (Math.random() - .5) * 50, my + (Math.random() - .5) * 50, r, .2); }
    for (let i = chispas.length; i--;) { const p = chispas[i]; if ((p.t += dt) > p.d) { chispas.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; c.fillStyle = p.r[Math.min(3, p.t / p.d * 4 | 0)]; const n = p.t < p.d * .5 ? 2 : 1; c.fillRect(p.x | 0, p.y | 0, n, n); }
    c.restore();
  }, { umbral:.1, escala:() => $('c-fragua').clientWidth < 621 ? 3 : 4, k:4, gy:120, x:200, alMedir(e){ const a = e.canvas.getBoundingClientRect(), b = $('yunque').getBoundingClientRect(); e.k = 1 / e.d; e.x = (b.left - a.left + b.width / 2) / e.k; e.gy = Math.round((b.bottom - a.top) / e.k) - 14; } });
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

/* ===== Las seis zonas ===== */
{
  const botones = [...$('zonas').querySelectorAll('button')]; let cual = botones[0];
  const dice = () => { $('zona-dice').textContent = deDos(cual.dataset.dice); $('zona-foto').alt = cual.textContent; };
  botones.forEach(b => b.addEventListener('click', () => { cual = b; botones.forEach(x => x.setAttribute('aria-pressed', String(x === b))); dice(); $('zona-foto').src = `/media/forjalma/mapa-${b.dataset.zona}-v2.webp`; }));
  alCambiarIdioma.push(dice);
}
