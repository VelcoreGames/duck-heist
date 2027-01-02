/* ===== Videos: se descargan y corren solo cuando se ven ===== */
document.querySelectorAll('.peli').forEach(caja => {
  const video = caja.querySelector('video'), vb = caja.querySelector('.ver'); let quiere = !QUIETO && !navigator.connection?.saveData;
  const corre = si => { if (si) { const f = video.querySelector('source'); if (!f.src) { f.src = f.dataset.src; video.load(); } video.play().catch(() => {}); } else video.pause(); };
  ['play','pause'].forEach(n => video.addEventListener(n, () => { vb.classList.toggle('pausa', video.paused); labels(); }));
  vb.addEventListener('click', () => { quiere = video.paused; corre(quiere); });
  new IntersectionObserver(en => { if (quiere) corre(en[0].isIntersecting); }, { threshold:.25 }).observe(video);
});

/* ===== Fotos: al tocar una se ve grande, y se pasa a las demás con las flechas o deslizando ===== */
const botonesFoto = [...document.querySelectorAll('.galeria button')];
if (botonesFoto.length) {
  const v = document.createElement('dialog'), nueva = (t, c) => { const x = document.createElement(t); x.className = c; return x; }; let i = 0, x0 = null;
  v.className = 'visor'; if (document.querySelector('.galeria.en-pixel')) v.classList.add('en-pixel');
  const im = nueva('img', ''), pie = nueva('p', ''), boton = (c, es, en, d) => { const b = nueva('button', c); b.type = 'button'; b.dataset.di = `${es}|${en}`; b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; v.append(b); return b; };
  v.append(im, pie);
  const pon = n => { i = (n + botonesFoto.length) % botonesFoto.length; const b = botonesFoto[i]; im.src = b.dataset.foto; im.alt = pie.textContent = deDos(b.dataset.dice); new Image().src = botonesFoto[(i + 1) % botonesFoto.length].dataset.foto; };
  boton('antes', 'Foto anterior', 'Previous picture', 'M15 5l-7 7 7 7').addEventListener('click', () => pon(i - 1));
  boton('sigue', 'Foto siguiente', 'Next picture', 'M9 5l7 7-7 7').addEventListener('click', () => pon(i + 1));
  boton('cierra', 'Cerrar', 'Close', 'M6 6l12 12M18 6L6 18').addEventListener('click', () => v.close());
  v.addEventListener('keydown', e => { const d = { ArrowLeft:-1, ArrowRight:1 }[e.key]; if (d) { e.preventDefault(); pon(i + d); } });
  v.addEventListener('click', e => { if (e.target === v) v.close(); });
  im.draggable = false;
  im.addEventListener('pointerdown', e => { x0 = e.clientX; });
  im.addEventListener('pointerup', e => { const d = e.clientX - (x0 ?? e.clientX); x0 = null; if (Math.abs(d) > 40) pon(i + (d < 0 ? 1 : -1)); });
  v.addEventListener('close', () => (botonesFoto[i].offsetParent ? botonesFoto[i] : botonesFoto.findLast(b => b.offsetParent)).focus({ preventScroll:true }));
  document.body.append(v);
  botonesFoto.forEach((b, k) => b.addEventListener('click', () => { pon(k); v.showModal(); }));
}

/* ===== Teclas que se encienden al presionarlas ===== */
if (document.querySelector('kbd[data-k]')) {
  const tecla = (k, on) => { const busca = q => document.querySelector(`kbd[data-k="${CSS.escape(q)}"]`), el = busca(k) || (/^[1-5]$/.test(k) && busca('1–5')); if (el) el.classList.toggle('baja', on); };
  addEventListener('keydown', e => tecla(e.key.toLowerCase(), true));
  addEventListener('keyup', e => tecla(e.key.toLowerCase(), false));
  addEventListener('blur', () => document.querySelectorAll('kbd.baja').forEach(k => k.classList.remove('baja')));
  addEventListener('pointerdown', e => tecla(e.button === 2 ? 'derecho' : 'raton', true));
  ['pointerup','pointercancel'].forEach(n => addEventListener(n, () => { tecla('raton', false); tecla('derecho', false); }));
  let rueda; addEventListener('wheel', () => { tecla('rueda', true); clearTimeout(rueda); rueda = setTimeout(() => tecla('rueda', false), 140); }, { passive:true });
}

/* ===== En el celular, "Jugar" se queda abajo cuando el botón de la portada ya no se ve ===== */
if ($('fijo')) {
  const ve = new Set(), o = new IntersectionObserver(en => { en.forEach(e => e.isIntersecting || (e.boundingClientRect.top > 0 && !e.target.matches('.pie-sitio')) ? ve.add(e.target) : ve.delete(e.target)); $('fijo').classList.toggle('sale', !ve.size); });
  document.querySelectorAll('.principal,.pie-sitio').forEach(x => o.observe(x));
}

/* ===== La partida de cada juego sobre su cartel, en el catálogo y en "Otros juegos": con ratón o teclado, el que señalas; con el dedo, los que se ven, una vez cada uno ===== */
if (!QUIETO) {
  const l = [...document.querySelectorAll('.cartel[data-partida]')], catalogo = document.querySelector('.catalogo'); let va = null;
  const quita = () => { if (!va) return; const v = va.querySelector('.partida'); v.classList.remove('va'); setTimeout(() => { if (!v.classList.contains('va')) v.pause(); }, 560); va = null; };
  function pon(c, x = 50, y = 50){
    if (va === c) return; quita(); va = c; let v = c.querySelector('.partida');
    if (!v) { v = Object.assign(document.createElement('video'), { className:'partida', muted:true, loop:true, playsInline:true, poster:`${c.dataset.partida}.webp`, src:`${c.dataset.partida}.mp4` }); v.tabIndex = -1; c.querySelector('.arte').append(v); }
    v.style.setProperty('--px', `${x}%`); v.style.setProperty('--py', `${y}%`); v.getBoundingClientRect();
    v.play().then(() => va === c && v.classList.add('va')).catch(() => { if (va === c) va = null; });
  }
  if (matchMedia('(hover: hover)').matches) for (const c of l) {
    c.addEventListener('pointerenter', e => { const r = c.querySelector('.arte').getBoundingClientRect(); catalogo?.style.setProperty('--foco', `${(r.left + r.width / 2) / innerWidth * 100}%`); pon(c, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
    c.addEventListener('pointerleave', quita);
  } else if (!navigator.connection?.saveData) {
    const seVen = new Set(), vistos = new Set(); let turno = 0;
    const sigue = () => { clearTimeout(turno); quita(); const c = l.find(x => seVen.has(x) && !vistos.has(x) && !x.hidden); if (!c) return; turno = setTimeout(() => { vistos.add(c); pon(c); turno = setTimeout(sigue, 4500); }, 700); };
    const ojo = new IntersectionObserver(es => { es.forEach(e => seVen[e.isIntersecting ? 'add' : 'delete'](e.target)); if (!va || !seVen.has(va)) sigue(); }, { threshold:.75 });
    l.forEach(c => ojo.observe(c));
  }
  for (const c of l) { c.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) pon(c); }); c.addEventListener('focusout', quita); }
}

/* ===== Vitrina: de una lista de fichas se ve una en grande y las demás quedan de botones abajo. Sin código se ve la lista completa =====
   `mini(li)` da lo que va en el botón; mientras nadie toca, va pasando sola cada `cada` milisegundos. */
function vitrina(caja, { mini, cada = 0, alCambiar } = {}){
  const fichas = [...caja.querySelectorAll(':scope > ul > li')], botones = document.createElement('div'); let va = 0, tocado = QUIETO, seVe = false;
  botones.className = 'vit-botones'; botones.setAttribute('role', 'group'); botones.dataset.di = caja.dataset.de;
  const nombre = li => li.querySelector('h3').textContent;
  const pon = (n, anima = true) => {
    va = (n + fichas.length) % fichas.length; fichas.forEach((f, i) => { f.classList.toggle('va', i === va); f.toggleAttribute('inert', i !== va); });
    [...botones.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === va)));
    if (anima) { caja.classList.remove('cambia'); void caja.offsetWidth; caja.classList.add('cambia'); } alCambiar?.(va, fichas[va]);
  };
  fichas.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = mini(f, i); b.addEventListener('click', () => { tocado = true; pon(i); }); botones.append(b); });
  botones.addEventListener('keydown', e => { const d = { ArrowLeft:-1, ArrowRight:1 }[e.key]; if (!d) return; e.preventDefault(); tocado = true; pon(va + d); botones.children[va].focus(); });
  const nombra = () => [...botones.children].forEach((b, i) => b.setAttribute('aria-label', nombre(fichas[i]))); nombra(); alCambiarIdioma.push(nombra);
  caja.append(botones); caja.classList.add('lista'); pon(0, false);
  // Con el dedo también se pasa deslizando sobre la ficha
  let x0 = null; const ul = caja.querySelector('ul');
  ul.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive:true });
  ul.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) { tocado = true; pon(va + (d < 0 ? 1 : -1)); } });
  if (cada && !QUIETO) { new IntersectionObserver(en => { seVe = en[0].isIntersecting; }, { threshold:.5 }).observe(ul); setInterval(() => { if (!tocado && seVe && !document.hidden) pon(va + 1); }, cada); }
  return pon;
}

/* ===== Repisa que se desliza de lado: las flechas salen solo si no cabe todo ===== */
document.querySelectorAll('.pasa').forEach(caja => {
  const ul = caja.querySelector('ul'), n = document.createElement('div'); n.className = 'pasa-n';
  const flecha = (d, es, en, t) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.di = `${es}|${en}`; b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${t}"/></svg>`; b.addEventListener('click', () => { const a = ul.children[1].offsetLeft - ul.children[0].offsetLeft, caben = Math.max(1, Math.floor(ul.clientWidth / a)); ul.scrollBy({ left:d * a * caben, behavior:QUIETO ? 'auto' : 'smooth' }); }); n.append(b); return b; };
  const menos = flecha(-1, 'Anteriores', 'Previous', 'M15 5l-7 7 7 7'), mas = flecha(1, 'Siguientes', 'Next', 'M9 5l7 7-7 7'), cuenta = document.createElement('i'); cuenta.setAttribute('aria-hidden', 'true'); n.insertBefore(cuenta, mas);
  const mira = () => { ul.style.scrollPaddingInline = getComputedStyle(ul).paddingLeft; const sobra = ul.scrollWidth - ul.clientWidth; n.hidden = sobra < 8; menos.disabled = ul.scrollLeft < 8; mas.disabled = ul.scrollLeft > sobra - 8; cuenta.style.setProperty('--va', sobra > 8 ? ul.scrollLeft / sobra : 0); cuenta.style.setProperty('--ve', Math.min(1, ul.clientWidth / ul.scrollWidth)); };
  ul.addEventListener('scroll', mira, { passive:true }); new ResizeObserver(mira).observe(ul); caja.append(n); mira();
});
