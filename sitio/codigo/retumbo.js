/* ===== RETUMBO: escuchar ===== */
const oye = $('oye'), voz = $('oir-voz'); let tVoz, tCalla;
function escucha(){
  clearTimeout(tVoz); clearTimeout(tCalla);
  oye.classList.remove('suena','calla'); voz.classList.remove('ya'); void oye.offsetWidth;
  oye.classList.add('suena');
  tVoz = setTimeout(() => voz.classList.add('ya'), QUIETO ? 0 : 1100);
  tCalla = setTimeout(() => { oye.classList.add('calla'); voz.classList.remove('ya'); }, 9000);
}
$('oir').addEventListener('click', escucha);
if (!QUIETO) new IntersectionObserver((en, o) => { if (en.some(e => e.isIntersecting)) { o.disconnect(); escucha(); } }, { threshold:1 }).observe($('oir'));

/* ===== La canción del coatí: las cinco notas de la ocarina del juego. Empieza con dos y cada vuelta agrega una ===== */
{
  const TONOS = [293.66, 349.23, 392, 440, 523.25], CANCION = [2, 4, 3, 1], PASO = 550, caja = $('cancion'), botones = [...$('notas').children], lugares = [...$('partitura').children];
  let audio, largo = 2, van = 0, canta = false, estado = 'espera', reloj = [];
  function suena(n, cuando = 0){
    audio ??= new (window.AudioContext || webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + cuando, o = audio.createOscillator(), o2 = audio.createOscillator(), g = audio.createGain(), g2 = audio.createGain(), v = audio.createOscillator(), vg = audio.createGain();
    o.frequency.value = TONOS[n]; o2.frequency.value = TONOS[n] * 2; g2.gain.value = .12; v.frequency.value = 5.2; vg.gain.value = TONOS[n] * .006; v.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .05); g.gain.setTargetAtTime(.15, t + .06, .12); g.gain.setTargetAtTime(0, t + .4, .07);
    o.connect(g); o2.connect(g2).connect(g); g.connect(audio.destination); for (const x of [o, o2, v]) { x.start(t); x.stop(t + .9); }
  }
  const VOCES = {
    espera:['Toca «Que cante» y pon atención.','Press “Let it sing” and pay attention.'], canta:['Está cantando…','It’s singing…'], repite:['Ahora tú.','Your turn.'],
    mas:['¡Eso! Ahora con una nota más.','That’s it! Now with one more note.'], mal:['Esa no era. Escúchala otra vez.','Not that one. Listen again.'], amigo:['¡Se va contigo! Ya sabes la canción del coatí.','It’s coming with you! You know the coati’s song now.'],
  };
  const voz2 = () => { $('canta-voz').textContent = di(...VOCES[estado]); }, pon = e => { estado = e; voz2(); caja.classList.toggle('canta', e === 'canta'); caja.classList.toggle('amigo', e === 'amigo'); };
  const luego = (f, ms) => reloj.push(setTimeout(f, ms)), brinca = (x, ms = 300) => { x.classList.remove('suena'); void x.offsetWidth; x.classList.add('suena'); setTimeout(() => x.classList.remove('suena'), ms); };
  function marca(i, n){ const l = lugares[i]; l.style.setProperty('--n', botones[n].style.getPropertyValue('--n')); l.innerHTML = botones[n].innerHTML; l.classList.add('ya'); brinca(l, 400); }
  function limpia(){ lugares.forEach((l, i) => { l.className = ''; l.innerHTML = ''; l.hidden = i >= largo; }); }
  function que_cante(){
    reloj.forEach(clearTimeout); reloj = []; if (estado === 'amigo') largo = 2; canta = true; van = 0; limpia(); pon('canta');
    CANCION.slice(0, largo).forEach((n, i) => luego(() => { suena(n); marca(i, n); brinca(botones[n], 380); }, 250 + i * PASO));
    luego(() => { canta = false; limpia(); pon('repite'); }, 500 + largo * PASO);
  }
  $('canta').addEventListener('click', que_cante);
  botones.forEach((b, n) => b.addEventListener('click', () => {
    suena(n); brinca(b); if (canta || estado === 'espera' || estado === 'amigo' || estado === 'mas') return;
    if (n !== CANCION[van]) { pon('mal'); van = 0; canta = true; luego(que_cante, 1300); return; }
    marca(van++, n); if (van < largo) return;
    if (largo === CANCION.length) { pon('amigo'); [0, 1, 2].forEach(i => suena([2, 3, 4][i], .5 + i * .14)); return; }
    largo++; canta = true; pon('mas'); luego(que_cante, 1400);
  }));
  limpia(); alCambiarIdioma.push(voz2);
}

/* ===== El día: cinco fotos del mismo lugar; entre una y otra se funden ===== */
{
  const fotos = [...$('dia-cielo').children], barraSol = $('hora'); let visto = 1, tocado = false;
  const HORAS = [
    [['Amanece','Dawn'],['La luz entra de lado y todavía se ven estrellas.','Light comes in sideways and there are still stars out.']], [['Mediodía','Noon'],['Es buen momento para juntar ramas, fibra y piedra.','A good time to gather branches, fiber and stone.']],
    [['Tarde','Afternoon'],['Ve pensando en la leña.','Start thinking about firewood.']], [['Atardece','Dusk'],['Te queda poco para prender un fuego.','Not long left to light a fire.']], [['Noche','Night'],['Escucha antes de dar un paso: algo gruñe en la selva.','Listen before you take a step: something is growling in the jungle.']],
  ];
  const pinta = () => {
    const v = +barraSol.value, i = Math.round(v); fotos.forEach((f, k) => { f.style.opacity = k <= v ? 1 : Math.max(0, 1 - (k - v)); });
    const [n, c] = HORAS[i]; $('hora-n').textContent = di(...n); $('hora-c').textContent = di(...c); barraSol.setAttribute('aria-valuetext', di(...n)); visto = i;
  };
  barraSol.addEventListener('input', () => { tocado = true; pinta(); });
  // La primera vez que se ve, el sol se mueve solo hasta la noche y regresa a la tarde
  if (!QUIETO) new IntersectionObserver((en, o) => { if (!en[0].isIntersecting) return; o.disconnect(); let t0 = 0; const anda = t => { t0 ||= t; if (tocado) return; const p = Math.min(1, (t - t0) / 7000), x = p < .72 ? 1 + 3 * (p / .72) : 4 - 1.2 * ((p - .72) / .28); barraSol.value = x; pinta(); if (p < 1) requestAnimationFrame(anda); }; requestAnimationFrame(anda); }, { threshold:.45 }).observe($('dia'));
  alCambiarIdioma.push(pinta);
}

/* ===== Los animales: uno en grande, y cada cambio lo encuentra el pulso ===== */
vitrina($('fauna'), { mini:li => `<img src="${li.querySelector('img').getAttribute('src')}" width="800" height="600" loading="lazy" alt="">`, cada:4200 });
