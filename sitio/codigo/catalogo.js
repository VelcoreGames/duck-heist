/* ===== El catálogo: buscador y filtros. Lo que escoges queda en la dirección, para volver o compartirlo ===== */
{
  const forma = $('busca'), q = $('q'), limpia = $('limpia'), juegos = [...$('lista').children], fichas = [...forma.querySelectorAll('.ficha-f')];
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const J = juegos.map(el => ({ el, busca:llano(el.dataset.busca), tipo:[el.dataset.tipo], con:el.dataset.con.split(' '), extra:el.dataset.extra.split(' ') }));
  /** Lo escogido. De `tipo` puede haber varios (sale el que sea de alguno); de `extra` también (tiene que cumplir todos); de `con`, uno. */
  const E = { tipo:new Set(), con:new Set(), extra:new Set() };
  const cumple = (j, e, palabras) => palabras.every(p => j.busca.includes(p)) && (!e.tipo.size || e.tipo.has(j.tipo[0])) && [...e.con, ...e.extra].every(x => j.con.includes(x) || j.extra.includes(x));
  const con = (g, v) => { const e = { ...E, [g]:new Set(g === 'extra' ? E.extra : []) }; e[g].add(v); return e; };

  /** Los que siguen se van a su nuevo lugar y los que entran crecen ahí. */
  let listo = false;
  function acomoda(cambia){
    if (QUIETO || !listo) { cambia(); listo = true; return; }
    const antes = new Map(juegos.filter(e => !e.hidden).map(e => [e, e.getBoundingClientRect()])); cambia();
    for (const e of juegos) {
      if (e.hidden) continue; const a = antes.get(e), b = e.getBoundingClientRect(); if (a && Math.hypot(a.x - b.x, a.y - b.y) < 2) continue;
      e.animate(a ? [{ translate:`${a.x - b.x}px ${a.y - b.y}px` }, { translate:'0 0' }] : [{ scale:.8, opacity:0 }, { scale:1, opacity:1 }], { duration:420, easing:'cubic-bezier(.2,.8,.2,1)' });
    }
  }

  function pinta(){
    const palabras = llano(q.value).split(/\s+/).filter(Boolean), salen = J.filter(j => cumple(j, E, palabras)), algo = palabras.length || E.tipo.size || E.con.size || E.extra.size;
    acomoda(() => J.forEach(j => { j.el.hidden = !salen.includes(j); }));
    fichas.forEach(f => { const { g, v } = f.dataset, n = J.filter(j => cumple(j, con(g, v), palabras)).length, si = E[g].has(v); f.querySelector('.n').textContent = n; f.setAttribute('aria-pressed', String(si)); f.disabled = !n && !si; });
    const n = salen.length, total = J.length, juego = n === 1 ? di('juego', 'game') : di('juegos', 'games');
    $('cuantos').textContent = algo ? di(`${n} ${juego} de ${total}`, `${n} ${juego} out of ${total}`) : `${n} ${juego}`;
    limpia.hidden = !algo; $('nada').hidden = !!n; q.placeholder = deDos(q.dataset.ph);
  }
  function guarda(){
    const p = new URLSearchParams(); if (q.value.trim()) p.set('q', q.value.trim());
    for (const g in E) if (E[g].size) p.set(g, [...E[g]].join(' ')); history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
  }
  function lee(){
    const p = new URLSearchParams(location.search); q.value = p.get('q') || '';
    for (const g in E) E[g] = new Set((p.get(g) || '').split(' ').filter(v => fichas.some(f => f.dataset.g === g && f.dataset.v === v)));
  }
  fichas.forEach(f => f.addEventListener('click', () => { const { g, v } = f.dataset, si = E[g].has(v); if (g === 'con') E.con.clear(); E[g][si ? 'delete' : 'add'](v); pinta(); guarda(); }));
  q.addEventListener('input', () => { pinta(); guarda(); });
  forma.addEventListener('submit', e => { e.preventDefault(); q.blur(); });
  limpia.addEventListener('click', () => { q.value = ''; for (const g in E) E[g].clear(); pinta(); guarda(); q.focus(); });
  addEventListener('popstate', () => { lee(); pinta(); });
  forma.hidden = false; lee(); alCambiarIdioma.push(pinta);
}

/* ===== La partida de cada juego sobre su cartel: con ratón o teclado, el que señalas; con el dedo, los que se ven, una vez cada uno ===== */
if (!QUIETO) {
  const l = [...document.querySelectorAll('#lista [data-partida]')], catalogo = document.querySelector('.catalogo'); let va = null;
  const quita = () => { if (!va) return; const v = va.querySelector('.partida'); v.classList.remove('va'); setTimeout(() => { if (!v.classList.contains('va')) v.pause(); }, 560); va = null; };
  function pon(c, x = 50, y = 50){
    if (va === c) return; quita(); va = c; let v = c.querySelector('.partida');
    if (!v) { v = Object.assign(document.createElement('video'), { className:'partida', muted:true, loop:true, playsInline:true, poster:`${c.dataset.partida}.webp`, src:`${c.dataset.partida}.mp4` }); v.tabIndex = -1; c.querySelector('.arte').append(v); }
    v.style.setProperty('--px', `${x}%`); v.style.setProperty('--py', `${y}%`); v.getBoundingClientRect();
    v.play().then(() => va === c && v.classList.add('va')).catch(() => { if (va === c) va = null; });
  }
  if (matchMedia('(hover: hover)').matches) for (const c of l) {
    c.addEventListener('pointerenter', e => { const r = c.querySelector('.arte').getBoundingClientRect(); catalogo.style.setProperty('--foco', `${(r.left + r.width / 2) / innerWidth * 100}%`); pon(c, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
    c.addEventListener('pointerleave', quita);
  } else if (!navigator.connection?.saveData) {
    const seVen = new Set(), vistos = new Set(); let turno = 0;
    const sigue = () => { clearTimeout(turno); quita(); const c = l.find(x => seVen.has(x) && !vistos.has(x) && !x.hidden); if (!c) return; turno = setTimeout(() => { vistos.add(c); pon(c); turno = setTimeout(sigue, 4500); }, 700); };
    const ojo = new IntersectionObserver(es => { es.forEach(e => seVen[e.isIntersecting ? 'add' : 'delete'](e.target)); if (!va || !seVen.has(va)) sigue(); }, { threshold:.75 });
    l.forEach(c => ojo.observe(c));
  }
  for (const c of l) { c.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) pon(c); }); c.addEventListener('focusout', quita); }
}
