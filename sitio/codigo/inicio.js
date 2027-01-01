/* ===== El escenario: un juego a la vez llena la pantalla con su partida. Cambia solo hasta que alguien escoge ===== */
{
  const zona = document.querySelector('.escenario'), fichas = [...document.querySelectorAll('.ficha')], escenas = fichas.map(f => $(f.getAttribute('aria-controls'))), para = $('para'), DURA = 9000;
  let va = 0, solo = !QUIETO, quieto = false, visto = true, desde = 0, llevo = 0, capa = 1;
  const ahorra = navigator.connection?.saveData;
  /** Solo corre el video de la escena que se ve. */
  const videos = () => escenas.forEach((e, n) => e.querySelectorAll('video').forEach(v => { const si = n === va && visto && !document.hidden && !QUIETO && !ahorra && !para.classList.contains('pausa'); if (si) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }));
  function pasa(n, de) {
    n = (n + fichas.length) % fichas.length; if (n === va) return; const antes = escenas[va], e = escenas[n], r = zona.getBoundingClientRect(), f = fichas[n].getBoundingClientRect();
    e.style.setProperty('--x', `${f.left + f.width / 2 - r.left}px`); e.style.setProperty('--y', `${f.top + f.height / 2 - r.top}px`); e.style.zIndex = ++capa;
    escenas.forEach(x => x.classList.toggle('iba', x === antes)); antes.classList.remove('va'); e.classList.add('va'); va = n; llevo = 0;
    fichas.forEach((x, k) => { x.setAttribute('aria-selected', String(k === n)); x.tabIndex = k === n ? 0 : -1; }); pinta(); videos();
    if (de === 'tecla') fichas[n].focus({ preventScroll: true });
    const fila = $('fichas'); if (fila.scrollWidth > fila.clientWidth) fila.scrollTo({ left: fichas[n].offsetLeft - fila.clientWidth / 2 + f.width / 2, behavior: QUIETO ? 'auto' : 'smooth' });
  }
  const pinta = () => { zona.classList.toggle('clara', escenas[va].classList.contains('clara')); zona.classList.toggle('sola', solo); };
  const escoge = (n, de) => { solo = false; pinta(); pasa(n, de); };
  fichas.forEach((f, n) => {
    f.addEventListener('click', () => escoge(n)); new Image().src = escenas[n].querySelector('video')?.poster || '';
    f.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); escoge(va + d, 'tecla'); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); escoge(e.key === 'Home' ? 0 : fichas.length - 1, 'tecla'); } });
  });
  // Con el dedo se pasa de lado.
  let x0 = null, y0 = 0; const suelo = $('escenas');
  suelo.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  suelo.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) escoge(va + (dx < 0 ? 1 : -1)); }, { passive: true });
  // Se detiene mientras lo señalas o tienes algo enfocado, y con el botón de pausa.
  const cerca = suelo.querySelectorAll('.dice'); cerca.forEach(c => { c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') quieto = true; }); c.addEventListener('pointerleave', () => { quieto = false; }); });
  zona.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) quieto = true; }); zona.addEventListener('focusout', () => { quieto = false; });
  if (!QUIETO) {
    para.hidden = false; para.dataset.pausa = '';
    para.addEventListener('click', () => { const p = para.classList.toggle('pausa'); if (p) solo = false; else { solo = true; llevo = 0; } pinta(); labels(); videos(); });
    const late = t => { const dt = Math.min(200, t - desde); desde = t; if (solo && !quieto && visto && !document.hidden) { llevo += dt; fichas[va].style.setProperty('--va', Math.min(1, llevo / DURA)); if (llevo >= DURA) pasa(va + 1); } requestAnimationFrame(late); };
    requestAnimationFrame(t => { desde = t; late(t); });
  }
  new IntersectionObserver(en => { visto = en.at(-1).isIntersecting; videos(); }, { threshold: .15 }).observe(zona); document.addEventListener('visibilitychange', videos);
  // Si ya jugaste algo, empieza por ahí.
  document.querySelectorAll('.jugar-ya').forEach(a => a.addEventListener('click', () => store.set('velcore-ultimo', a.dataset.juego)));
  const ultimo = escenas.findIndex(e => e.id === `e-${store.get('velcore-ultimo')}`); if (ultimo > 0) { zona.classList.add('ya'); pasa(ultimo); }
  pinta(); videos();
}

/* ===== La pared: cómo vas a jugar. Los que no quedan se apagan ===== */
{
  const con = $('con'), l = [...document.querySelectorAll('#juegos .cartel')]; con.hidden = false;
  con.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.con; con.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    l.forEach((c, n) => { const si = !k || c.dataset.va.split(' ').includes(k); c.classList.toggle('apagado', !si); c.inert = !si; c.style.order = si ? 0 : 1; if (si && k && !QUIETO) c.animate([{ rotate: '-9deg' }, { rotate: '7deg' }, { rotate: '-4deg' }, {}], { duration: 900, delay: n * 60, easing: 'ease-in-out' }); });
    $('juegos').scrollTo({ left: 0, behavior: QUIETO ? 'auto' : 'smooth' });
  });
}

/* ===== Lo que llega al bajar ===== */
if (!QUIETO) {
  const o = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); e.target.classList.add('llego'); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.pared .carteles,.reciente ul,.estudio h2,.temas').forEach(x => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add('falta'); [...x.children].forEach((h, n) => h.style.setProperty('--k', n)); o.observe(x); } });
}

/* ===== El aviso de privacidad. #aviso es la dirección que se da fuera de la página: siempre lo abre ===== */
{
  const aviso = $('aviso'), abre = () => { if (!aviso.open) aviso.showModal(); };
  document.querySelectorAll('[data-close-aviso]').forEach(b => b.addEventListener('click', () => aviso.close()));
  aviso.addEventListener('click', e => { if (e.target === aviso) aviso.close(); });
  aviso.addEventListener('close', () => { if (location.hash === '#aviso') history.replaceState(null, '', location.pathname + location.search); });
  const mira = () => { if (location.hash === '#aviso') abre(); };
  mira(); addEventListener('hashchange', mira);
}
