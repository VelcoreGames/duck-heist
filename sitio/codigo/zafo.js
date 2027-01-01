/* ===== Zafo: sacar una carta ===== */
const CARTAS = [
  [1,'El Antojo','Se me antojó algo y tú lo consigues hoy. Yo digo qué, tú dices a qué hora.'],
  [30,'La Rocola','La próxima hora suena lo que yo diga. Se vale cantar.'],
  [119,'Puros Emojis','Durante una hora me escribes solo con emojis.'],
  [146,'El Volado','Una moneda decide: si ganas, se cancela; si pierdes, la cumples.'],
  [58,'La Receta','Cocinamos algo que nunca hayamos hecho. El desastre es de todos.'],
  [211,'La Mentirita','¿Cuál fue la última mentira que dijiste?'],
  [21,'La Sesión','Me tomas fotos hasta que me guste una. Sin suspirar.'],
  [107,'El Personaje','Hablas como el personaje que yo escoja durante diez minutos.'],
  [46,'La Palabra Prohibida','Escojo una palabra. Cada vez que la digas hoy, me aplaudes.'],
  [71,'El Cajón','Arreglamos ese cajón que nadie quiere abrir.'],
  [290,'El Último Mensaje','Lee en voz alta el último mensaje que mandaste.'],
  [4,'Los Trastes','Lavas todo lo del fregadero. También la olla del fondo.'],
  [224,'La Foto Prohibida','¿Qué foto tuya borrarías del mundo?'],
  [139,'El Nel','Cancela la carta que te acaban de lanzar. Así nomás.'],
];
const mesa = $('mesa'), mazo = $('mazo'); let turno = 0;
const foto = k => `/media/mdu-carta-completa-${CARTAS[k % CARTAS.length][0]}.webp?v=2`; // v: súbela cuando cambien los dibujos
function saca(anima){
  const c = CARTAS[turno % CARTAS.length], el = document.createElement('div'), im = new Image(520, 780), dorso = document.createElement('span');
  im.src = foto(turno); im.alt = `${c[1]}: ${c[2]}`; new Image().src = foto(++turno);
  dorso.className = 'dorso'; el.className = 'naipe salida'; el.style.setProperty('--giro', (turno % 2 ? 1 : -1) * (2 + Math.random() * 5) + 'deg');
  el.append(im, dorso); mesa.insertBefore(el, $('carta-voz'));
  const pila = [...mesa.querySelectorAll('.salida')]; pila.slice(0, -4).forEach(x => x.remove()); pila.slice(0, -1).forEach(x => x.querySelector('img').setAttribute('aria-hidden', 'true'));
  if (!anima) return;
  $('carta-voz').textContent = im.alt;
  if (QUIETO) return;
  const d = mazo.offsetLeft - el.offsetLeft;
  el.animate([
    { transform:`perspective(1100px) translate(${d}px,0) rotateY(180deg)` },
    { transform:`perspective(1100px) translate(${d * .5}px,-54px) rotateY(100deg) scale(1.08)`, offset:.45 },
    { transform:'perspective(1100px) translate(0,0) rotateY(0deg)' }
  ], { duration:620, easing:'cubic-bezier(.3,.7,.3,1)' });
}
new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { o.disconnect(); saca(false); } }, { rootMargin:'500px' }).observe(mesa);
mazo.addEventListener('click', () => saca(true)); $('sacar').addEventListener('click', () => saca(true));

/* ===== La misma partida en tres celulares: corren juntos y Ana, la de en medio, marca el paso ===== */
{
  const fila = $('jz'), b = $('jz-ver'), v = [fila.querySelector('.jz-ana video'), ...fila.querySelectorAll('.jz-beto video,.jz-lupe video')]; let quiere = !QUIETO && !navigator.connection?.saveData, ve = false;
  const corre = si => { if (si) { v.forEach(x => { const f = x.querySelector('source'); if (!f.src) { f.src = f.dataset.src; x.load(); } x.play().catch(() => {}); }); } else v.forEach(x => x.pause()); };
  ['play','pause'].forEach(n => v[0].addEventListener(n, () => { b.classList.toggle('pausa', v[0].paused); labels(); }));
  v[0].addEventListener('timeupdate', () => v.slice(1).forEach(x => { if (x.readyState > 1 && Math.abs(x.currentTime - v[0].currentTime) > .25) x.currentTime = v[0].currentTime; }));
  b.addEventListener('click', () => { quiere = v[0].paused; corre(quiere); });
  new IntersectionObserver(en => { ve = en[0].isIntersecting; if (quiere || !ve) corre(ve); }, { threshold:.2 }).observe(fila);
}

/* ===== Los 44 juegos: al tocar uno sale su captura y cómo va ===== */
{
  const botones = [...document.querySelectorAll('.modos button')]; let cual = botones[0], tocado = false;
  const foto = b => `/media/zafo/modo-${b.dataset.id}-v3.webp`;
  const dice = () => {
    const d = cual.dataset, [a, b] = d.gente.split('-');
    $('modo-n').textContent = cual.textContent; $('modo-c').textContent = deDos(d.como); $('modo-g').textContent = a === b ? di('Para dos', 'For two') : di(`De ${a} a ${b} personas`, `${a} to ${b} players`);
    $('modo-foto').alt = di(`${cual.textContent} en el celular`, `${cual.textContent} on a phone`);
    botones.forEach(x => x.setAttribute('aria-pressed', String(x === cual)));
  };
  const pon = b => {
    cual = b; dice(); const im = $('modo-foto'), lista = new Image(); lista.src = foto(b);
    lista.decode().catch(() => {}).then(() => { if (cual !== b) return; im.src = lista.src; if (!QUIETO) im.animate([{ opacity:0, transform:'translateY(14px)' }, { opacity:1, transform:'none' }], { duration:320, easing:'cubic-bezier(.22,1,.36,1)' }); });
  };
  botones.forEach(b => b.addEventListener('click', () => { tocado = true; pon(b); }));
  // Con cuántos son se apagan los que no se pueden
  $('cuantas').addEventListener('change', e => {
    tocado = true; const n = +e.target.value;
    botones.forEach(b => { const [a, z] = b.dataset.gente.split('-').map(Number); b.disabled = n === 2 ? a > 2 : n === 3 ? z < 3 : false; });
    if (cual.disabled) pon(botones.find(b => !b.disabled));
  });
  // Mientras nadie toca, va enseñando uno de cada tipo
  if (!QUIETO) { let i = 0; const ve = new IntersectionObserver(en => { ve.si = en[0].isIntersecting; }, { threshold:.4 }); ve.observe($('modo-ve')); setInterval(() => { if (!tocado && ve.si && !document.hidden) pon(botones[i = (i + 5) % botones.length]); }, 3200); }
  alCambiarIdioma.push(dice);
}
