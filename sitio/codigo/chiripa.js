/* Chiripa: los pares de la portada, el reto de hoy, escoger por ganas o a la suerte, y el piso que se voltea al llegar. Usa $, QUIETO y labels de base.js. */
(() => {
  /* retos: los pone herramientas/pagina.mjs */
  const BOLSAS = [["cuatro","memoria","tubos","sopa","reversi","quince","senku","nono","adivina","mahjong","hanoi","brisca","timbiriche","trece"],["sudoku","damas","nono","solitario","tubos","mancala","mahjong","cinco","sopa","escoba","memoria","cuatro","senku","brisca","reversi","blanca","picos"],["sudoku","solitario","mahjong","hanoi","damas","tubos","blanca","nono","memoria","molino","sopa","quince","trece","sudoku","spider","ajedrez","cinco","picos","mancala"]];
  /* retos: fin */
  const dos = (es, en = es) => (es === en ? es : `<span lang="es">${es}</span><span lang="en">${en}</span>`), espera = ms => new Promise(si => setTimeout(si, ms));
  const losas = [...document.querySelectorAll('.ch-piso .losa')], losa = id => losas.find(l => l.dataset.id === id), dibujo = id => losa(id).querySelector('svg').outerHTML, nombre = id => losa(id).querySelector('b').innerHTML, grupo = id => losa(id).parentElement.classList[1];
  const es = id => { const b = losa(id).querySelector('b'); return (b.querySelector(`[lang=${document.documentElement.dataset.lang === 'en' ? 'en' : 'es'}]`) ?? b).textContent; };
  // El mismo azar del juego (src/tipos.ts): con la misma semilla salen los mismos tres.
  const semilla = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const revuelve = (l, r = Math.random) => { const s = [...l]; for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; };
  const clave = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const retos = dia => { const d = Math.round(Date.parse(`${dia}T00:00:00Z`) / 864e5), van = new Set(); return BOLSAS.map((b, n) => { const l = revuelve(b, semilla(77 + n * 13 + Math.floor(d / b.length))); let k = d % l.length; while (van.has(l[k])) k = (k + 1) % l.length; van.add(l[k]); return l[k]; }); };
  globalThis.retosChiripa = retos;

  /* ===== Papelitos: los signos de la marca ===== */
  const fiesta = de => {
    if (QUIETO) return; const r = de.getBoundingClientRect(), caja = document.createElement('div'); caja.className = 'papelitos'; caja.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 34; i++) { const p = document.createElement('i'), a = Math.random() * 6.28, f = 90 + Math.random() * 260; p.textContent = '¡!'[i % 2]; p.style.color = ['#b43c26', '#12302b', '#fff', '#f2b632', '#1d7c64'][i % 5]; p.style.fontSize = `${20 + Math.random() * 30}px`; caja.append(p);
      p.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * f}px,${Math.sin(a) * f - 90}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * f * 1.25}px,${Math.sin(a) * f + 320}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.1,.8,.4,1)', fill: 'forwards' }); }
    caja.style.left = `${r.left + r.width / 2}px`; caja.style.top = `${r.top + r.height / 2}px`; document.body.append(caja); setTimeout(() => caja.remove(), 2100);
  };

  /* ===== Los pares de la portada ===== */
  const tapas = [...document.querySelectorAll('.tapa')], dice = $('pares-t'), cuenta = $('pares-n'), otra = $('pares-otra'), sigue = $('pares-va'), SEIS = ['ajedrez', 'poker', 'solitario', 'sudoku', 'mahjong', 'burro', 'dudo', 'minas', 'repite', 'domino', 'piedad', 'secreta', 'spider', 'veintiuna'];
  let abiertas = [], intentos = 0, hechos = 0, libre = false, mano = 0, ids = [];
  const pone = (t, n) => { t.dataset.ve = n ?? ''; t.setAttribute('aria-label', `${es(t.dataset.id)}`); }, tapa = t => { delete t.dataset.ve; t.setAttribute('aria-label', document.documentElement.dataset.lang === 'en' ? `Tile ${+t.dataset.n + 1}, face down` : `Mosaico ${+t.dataset.n + 1}, tapado`); };
  async function reparte() {
    const m = ++mano; libre = false; abiertas = []; intentos = hechos = 0; otra.hidden = sigue.hidden = true; cuenta.innerHTML = dos('0 intentos', '0 tries');
    tapas.forEach(t => { tapa(t); delete t.dataset.par; }); if (m > 1) await espera(QUIETO ? 0 : 380); if (m !== mano) return;
    ids = revuelve([...revuelve(SEIS).slice(0, 6)].flatMap(x => [x, x]));
    tapas.forEach((t, n) => { t.dataset.id = ids[n]; const f = t.querySelector('.frente'); f.className = `frente ${grupo(ids[n])}`; f.innerHTML = dibujo(ids[n]); t.disabled = false; });
    dice.innerHTML = dos('Empieza aquí: encuentra los seis pares', 'Start here: find the six pairs');
    // Se asoman un momento, en ola.
    if (!QUIETO) { await espera(350); for (const t of tapas) { if (m !== mano) return; t.dataset.ve = ''; await espera(55); } await espera(900); for (const t of tapas) { if (m !== mano) return; delete t.dataset.ve; await espera(40); } }
    if (m === mano) libre = true;
  }
  tapas.forEach(t => t.addEventListener('click', async () => {
    if (!libre || t.dataset.ve !== undefined || abiertas.length > 1) return; const m = mano; pone(t); abiertas.push(t); if (abiertas.length < 2) return;
    const [a, b] = abiertas; intentos++; cuenta.innerHTML = intentos === 1 ? dos('1 intento', '1 try') : dos(`${intentos} intentos`, `${intentos} tries`);
    if (a.dataset.id === b.dataset.id) {
      hechos++; abiertas = []; await espera(300); if (m !== mano) return; a.dataset.par = b.dataset.par = '';
      if (hechos < 6) { dice.innerHTML = intentos === hechos ? dos('¡Qué chiripa!', 'What a fluke!') : dos(`Van ${hechos} de 6`, `${hechos} of 6`); return; }
      dice.innerHTML = intentos < 9 ? dos('¡Qué chiripa! Los seis', 'What a fluke! All six') : intentos < 14 ? dos('¡Los seis! Buen ojo', 'All six! Good eye') : dos('¡Los seis!', 'All six!'); otra.hidden = sigue.hidden = false; fiesta($('pares-piso'));
    } else { await espera(780); if (m !== mano) return; tapa(a); tapa(b); abiertas = []; }
  }));
  otra.addEventListener('click', () => { void reparte(); tapas[0].focus({ preventScroll: true }); });
  void reparte();

  /* ===== El reto de hoy: los mismos tres que salen en el juego. Si ya jugaste aquí, se ve lo que llevas ===== */
  const tres = $('tres'), falta = $('falta'), racha = $('racha'); let dia = '';
  const mios = () => { try { return JSON.parse(localStorage.ch_retos ?? '{}') ?? {}; } catch { return {}; } }, hizo = l => Array.isArray(l) && l.some(x => x > 0);
  const tiempo = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function pintaHoy() {
    dia = clave(); const r = mios(), hoy = Array.isArray(r[dia]) ? r[dia] : [], NIV = [['Fácil', 'Easy'], ['Normal', 'Normal'], ['Difícil', 'Hard']];
    tres.innerHTML = retos(dia).map((id, n) => `<li style="--n:${n}"><a class="${grupo(id)}" href="/chiripa/?reto"${hoy[n] > 0 ? ' data-ya' : ''}>${dibujo(id)}<span><small>${dos(...NIV[n])}</small><b>${nombre(id)}</b>${hoy[n] > 0 ? `<em>${dos(`Cumplido en ${tiempo(hoy[n])}`, `Done in ${tiempo(hoy[n])}`)}</em>` : ''}</span></a></li>`).join('');
    const d = new Date(`${dia}T12:00:00`), antes = k => { const x = new Date(d); x.setDate(x.getDate() - k); return clave(x); }; let k = hizo(r[dia]) ? 0 : 1, n = 0; for (; hizo(r[antes(k)]); k++) n++;
    racha.hidden = n < 1; if (n) racha.innerHTML = n === 1 ? dos('Llevas 1 día.', 'You’re on day 1.') : dos(`Llevas ${n} días seguidos.`, `You’re on a ${n}-day streak.`);
  }
  const late = () => { const a = new Date(); if (clave(a) !== dia) pintaHoy(); const s = Math.max(0, Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1) - a) / 1000)); falta.textContent = [s / 3600, (s % 3600) / 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':'); };
  late(); setInterval(() => { if (!document.hidden) late(); }, 1000); addEventListener('pageshow', e => { if (e.persisted) pintaHoy(); });

  /* ===== Escoger según las ganas ===== */
  const GANAS = { rato: 'gato cuatro memoria siete veintiuna tubos quince adivina repite dosmil minas timbiriche picos burro', calma: 'rummy solitario spider blanca trece mahjong sopa sudoku nono tubos domino chinas', seso: 'ajedrez damas reversi molino mancala cinco backgammon sudoku nono hanoi senku blanca secreta', malicia: 'rummy poker dudo mentirosa piedad burro presidente ultima naval', siempre: 'gato timbiriche domino damas conquian brisca escoba siete burro ajedrez solitario' };
  const piso = $('piso'), ganas = $('ganas'), azar = $('azar'), toco = $('toco'), tira = $('tira'); ganas.hidden = azar.hidden = false;
  const limpia = () => { losas.forEach(l => { delete l.dataset.luz; delete l.dataset.toco; }); toco.replaceChildren(); };
  ganas.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const g = b.dataset.g, l = g ? GANAS[g].split(' ') : null; vuelta++; tira.disabled = false; limpia();
    ganas.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); piso.toggleAttribute('data-filtro', !!l); piso.querySelectorAll('.espera').forEach(x => x.classList.add('vio')); let n = 0;
    losas.forEach(x => { x.hidden = !!l && !l.includes(x.dataset.id); if (!x.hidden && !QUIETO) x.animate([{ transform: 'rotateY(-90deg) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: Math.min(n++, 24) * 22, easing: 'cubic-bezier(.2,.9,.3,1.25)', fill: 'backwards' }); });
  });

  /* ===== A la suerte: una luz corre por el piso y se va frenando ===== */
  let vuelta = 0, antes = null;
  tira.addEventListener('click', async () => {
    const v = ++vuelta, l = losas.filter(x => !x.hidden); limpia(); tira.disabled = true; let n; do n = l[Math.floor(Math.random() * l.length)]; while (n === antes && l.length > 1); antes = n;
    // En el celular cada grupo es una tira: la luz corre solo donde se ve, y al final se acerca a la que salió.
    const visto = l.filter(x => { const r = x.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight && r.left >= 0 && r.right <= innerWidth; }), corre = visto.length > 3 ? visto : l.slice(0, 12);
    if (!QUIETO) for (let i = 0, ms = 45, p = null; i < 20; i++, ms *= 1.13) { let x; do x = corre[Math.floor(Math.random() * corre.length)]; while (x === p); if (p) delete p.dataset.luz; x.dataset.luz = ''; p = x; await espera(ms); if (v !== vuelta) return; if (i === 19) delete p.dataset.luz; }
    n.dataset.toco = ''; n.parentElement.scrollTo({ left: n.offsetLeft - 60, behavior: QUIETO ? 'auto' : 'smooth' });
    toco.innerHTML = `${dos('Te tocó', 'You got')} <b>${nombre(n.dataset.id)}</b> <a href="${n.href}">${dos('Jugar', 'Play')}</a>`; tira.disabled = false; fiesta(tira);
  });

  /* ===== El piso se voltea conforme se llega a él ===== */
  if (!QUIETO) {
    const o = new IntersectionObserver(en => en.forEach(e => { if (!e.isIntersecting) return; o.unobserve(e.target); e.target.classList.add('vio'); }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.ch-piso,.ch-cuatro,.ch-dato,.ch-caras,.ch-celes,.ch-baja').forEach(x => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add('espera'); [...x.children].forEach((h, n) => h.style.setProperty('--k', Math.min(n, 14))); o.observe(x); } });
  }
})();
