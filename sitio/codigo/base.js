/* ===== Lo que usan todas las páginas: idioma, modo claro u oscuro, barra y menú ===== */
const WA_NUMBER = '5213347216023';
// Un celular, o un aparato que solo se maneja con los dedos. Los que traen lápiz dicen que también tienen puntero fino: por eso se ve antes su nombre. Ahí los botones de jugar con data-cel abren la versión de celular.
const TOUCH_ONLY = (() => { try { return /Android|iPhone|iPad/.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; } catch (e) { return false; } })();
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = id => document.getElementById(id);
const root = document.documentElement;
const store = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch(e){} }
};
const lang = () => root.dataset.lang === 'en' ? 'en' : 'es';
const di = (es, en) => lang() === 'en' ? en : es;
/** De un "español|english" se queda con el idioma de la página. */
const deDos = t => t.split('|')[lang() === 'en' ? 1 : 0];

if (TOUCH_ONLY) document.querySelectorAll('[data-cel]').forEach(a => { a.href = a.dataset.cel; });
const modeBtn = $('mode-btn'), menuBtn = $('menu-btn'), barra = $('barra'), menu = $('menu');
/** Lo que hay que volver a escribir cuando cambia el idioma. */
const alCambiarIdioma = [];
function labels(){
  modeBtn.setAttribute('aria-label', root.dataset.mode === 'light' ? di('Cambiar a modo oscuro', 'Switch to dark mode') : di('Cambiar a modo claro', 'Switch to light mode'));
  menuBtn.setAttribute('aria-label', menu.hidden ? di('Abrir menú', 'Open menu') : di('Cerrar menú', 'Close menu'));
  document.querySelectorAll('[data-di]').forEach(x => x.setAttribute('aria-label', deDos(x.dataset.di)));
  document.querySelectorAll('[data-alt]').forEach(x => { x.alt = deDos(x.dataset.alt); });
  document.querySelectorAll('[data-pausa]').forEach(b => b.setAttribute('aria-label', b.classList.contains('pausa') ? di('Reanudar', 'Resume') : di('Pausar', 'Pause')));
}
function setLang(l){
  root.dataset.lang = l; root.lang = l;
  document.querySelectorAll('[data-setlang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setlang === l)));
  document.querySelectorAll('[data-wa]').forEach(a => { a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(deDos(a.dataset.wa))}`; });
  document.title = deDos(document.querySelector('title').dataset.di || document.title);
  store.set('velcore-lang', l);
  labels(); alCambiarIdioma.forEach(f => f());
}
function setMode(m){
  root.dataset.mode = m; store.set('velcore-mode', m);
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
  labels(); repintar();
}
document.querySelectorAll('[data-setlang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.setlang)));
modeBtn.addEventListener('click', () => setMode(root.dataset.mode === 'light' ? 'dark' : 'light'));
// Corre hasta que todos los archivos de la página ya pusieron lo suyo.
document.addEventListener('DOMContentLoaded', () => { setLang(lang()); setMode(root.dataset.mode === 'light' ? 'light' : 'dark'); });

/* ===== Barra y menú ===== */
const onScroll = () => barra.classList.toggle('baja', scrollY > 8);
onScroll(); addEventListener('scroll', onScroll, { passive:true });
function toggleMenu(open){
  menu.hidden = !open;
  barra.classList.toggle('abierto', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  labels();
}
menuBtn.addEventListener('click', () => toggleMenu(menu.hidden));
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); menuBtn.focus(); } });
// Se cierra solo cuando la barra ya enseña los enlaces: el ancho depende de cuántos lleva.
addEventListener('resize', () => { if (!menu.hidden && getComputedStyle($('menu-btn')).display === 'none') toggleMenu(false); });
{ // La parte de la página en la que vas se marca en la barra
  const links = [...document.querySelectorAll('.nav a[href^="#"]')];
  const ve = new IntersectionObserver(es => es.forEach(en => { const a = links.find(x => x.hash === '#' + en.target.id); if (a) a.classList.toggle('activo', en.isIntersecting); }), { rootMargin:'-45% 0px -54% 0px' });
  links.forEach(a => { const s = document.querySelector(a.hash); if (s) ve.observe(s); });
}
