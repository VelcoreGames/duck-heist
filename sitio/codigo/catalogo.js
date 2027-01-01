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
