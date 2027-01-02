/* ===== Migajas: la hora. El mismo campamento a cuatro horas, una imagen encima de otra ===== */
{
  const h = $('hora-r'), dice = $('hora-di'), HORAS = ['campo-dia-v2.webp', 'campo-tarde-v2.webp', 'campo-anochece-v2.webp', 'campo-noche-v2.webp'], DESDE = [0, 0, 42, 62], HASTA = [0, 42, 62, 92], ANCHO = 1600, ALTO = 840, PAN = [1096, 512];
  const DICE = [[30, 'De día: junta trigo, tala y construye.|Daytime: gather wheat, chop and build.'], [56, 'Atardece. Prende la fogata.|The sun is setting. Light the fire.'], [101, 'De noche salen los jabalíes. Quédate junto a la lumbre.|At night the boars come out. Stay by the fire.']];
  let solo = !QUIETO, v = solo ? 0 : 50;   // anochece solo una vez, hasta que alguien mueve la hora
  const fotos = HORAS.map(n => { const i = new Image(); i.onload = () => { e.sucia = true; arranca(); }; i.src = '/media/migajas/' + n; return i; });
  const dicen = () => { const t = deDos(DICE.find(([a]) => v < a)[1]); if (dice.textContent !== t) dice.textContent = t; h.setAttribute('aria-valuetext', t); h.classList.toggle('de-noche', v > 55); };
  const e = escena($('c-campo'), (e, dt) => {
    if (dt) { v = Math.max(0, Math.min(100, (e.t - 1.2) * 11)); h.value = v; dicen(); if (v >= 100) solo = false; }
    // En números enteros, y con el panadero siempre a la vista: a la derecha del texto en la PC y al centro en el celular.
    const { c, w, h: alto } = e, k = Math.max(1, Math.ceil(w / ANCHO * 2) / 2, Math.ceil(alto / ALTO * 2) / 2), lugar = (d, q, l) => Math.round(Math.min(0, Math.max(d - l * k, d * q[0] - q[1] * k))), x = lugar(w, [w > 900 ? .7 : .56, PAN[0]], ANCHO), y = lugar(alto, [w > 900 ? .52 : .6, PAN[1]], ALTO);
    c.imageSmoothingEnabled = k * e.d % 1 !== 0; fotos.forEach((f, n) => { const a = n ? Math.max(0, Math.min(1, (v - DESDE[n]) / (HASTA[n] - DESDE[n]))) : 1; if (!a || !f.naturalWidth) return; c.globalAlpha = a; c.drawImage(f, x, y, ANCHO * k, ALTO * k); }); c.globalAlpha = 1;
  }, { viva: () => solo, umbral: .1 });
  const deja = () => { solo = false; }; h.addEventListener('pointerdown', deja); h.addEventListener('keydown', deja);
  h.addEventListener('input', () => { deja(); v = +h.value; dicen(); e.sucia = true; arranca(); }); h.value = v; alCambiarIdioma.push(dicen);
}

/* ===== La casa: por fuera y por dentro ===== */
$('entra').addEventListener('click', e => { const b = e.currentTarget, si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(si)); $('por-dentro').classList.toggle('abierta', si); });

/* ===== La gente del pueblo: lo que te dicen y lo que les gusta ===== */
{
  const COSA = { pan_platano: [1, 'Pan de plátano|Banana bread'], pan_bayas: [2, 'Pan de bayas|Berry bread'], empanada: [3, 'Empanada|Empanada'], cobre: [12, 'Cobre|Copper'], hierro: [13, 'Hierro|Iron'], flor: [16, 'Flor|Flower'], vino: [17, 'Vino|Wine'], perla: [19, 'Perla|Pearl'] };
  const l = [...document.querySelectorAll('.gente [role=tab]')], pon = (id, t) => { $(id).textContent = t; }; let va = 0;
  const dice = () => { const d = l[va].dataset; pon('g-nombre', d.nombre); pon('g-oficio', deDos(d.oficio)); pon('g-edad', d.edad); pon('g-lugar', d.pueblo); pon('g-dice', deDos(d.dice)); $('g-cara').style.setProperty('--n', va); $('g-panel').setAttribute('aria-labelledby', l[va].id);
    $('g-ama').replaceChildren(...d.ama.split(' ').map(c => { const s = document.createElement('span'), i = document.createElement('i'); i.className = 'cosa'; i.style.setProperty('--n', COSA[c][0]); s.append(i, deDos(COSA[c][1])); return s; })); };
  const ve = (n, foco) => { va = (n + l.length) % l.length; l.forEach((b, k) => { b.setAttribute('aria-selected', String(k === va)); b.tabIndex = k === va ? 0 : -1; }); if (foco) l[va].focus(); dice(); };
  l.forEach((b, n) => { b.addEventListener('click', () => ve(n)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); ve(va + d, true); } }); }); alCambiarIdioma.push(dice);
}
