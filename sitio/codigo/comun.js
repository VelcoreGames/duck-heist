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
  v.addEventListener('close', () => botonesFoto[i].focus({ preventScroll:true }));
  document.body.append(v);
  botonesFoto.forEach((b, k) => b.addEventListener('click', () => { pon(k); v.showModal(); }));
}

/* ===== Teclas que se encienden al presionarlas ===== */
if (document.querySelector('kbd[data-k]')) {
  const tecla = (k, on) => { const el = document.querySelector(`kbd[data-k="${CSS.escape(/^[1-5]$/.test(k) ? '1–5' : k)}"]`); if (el) el.classList.toggle('baja', on); };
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
