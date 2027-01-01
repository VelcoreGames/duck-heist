/* ============================================================
   MÓDULO 00 · IDIOMA: el juego se escribe en español; al construir,
   cada texto lleva su inglés al lado (ver herramientas/idioma.js).
   Quien ya tenía partida sigue en español hasta que elija otro.
   ============================================================ */
const IDIOMA_K = 'forjalma-idioma', IDIOMA = (() => {
  try { const v = localStorage.getItem(IDIOMA_K); if (v === 'en' || v === 'es') return v; if (localStorage.getItem('forjalma.save.v1') || localStorage.getItem('animaforge.save.v1')) return 'es'; } catch (e) { /* modo privado */ }
  return location.hash === '#prueba' || (navigator.languages?.length ? navigator.languages : [navigator.language || 'es']).some(l => /^es\b/i.test(l)) ? 'es' : 'en';
})(), $E = IDIOMA === 'en';
/* la página de alrededor también cambia */
if ($E) {
  document.documentElement.lang = 'en'; document.title = 'Forjalma: Crónicas del Acero Vivo · Velcore Games';
  for (const [q, s] of [['#marca span', 'Crónicas del Acero Vivo'], ['#gira b', 'Gira tu celular'], ['#gira span', 'Forjalma se juega acostado.'], ['#gira button', 'Pantalla completa'], ['#cuenta h2', 'Cuenta de Velcore Games'], ['#cuenta p', 'La misma de todos los juegos. Tu partida se guarda en la nube y te sigue a cualquier aparato.'], ['#cuenta label', 'Usuario'], ['#cuenta label + label', 'Contraseña'], ['#cuenta [data-x]', 'Cancelar'], ['#cuenta [type=submit]', 'Entrar'], ['#cuenta form > span', '¿No tienes cuenta? '], ['#cuenta a', 'Créala en Duck Heist']]) { const e = document.querySelector(q); if (e) e.firstChild.data = s; }
  const a = document.querySelector('#cuenta a'); if (a?.nextSibling) a.nextSibling.data = ' y vuelve aquí.'; for (const [q, s] of [['#mute', 'Silenciar audio'], ['#game', 'Pantalla del juego Forjalma'], ['#dpad', 'Cruceta'], ['#bb', 'Botón B: mantener para correr'], ['#ba', 'Botón A: hablar y usar'], ['#menu', 'Menú'], ['#gira', 'Gira tu celular']]) document.querySelector(q)?.setAttribute('aria-label', s);
}
const cambiaIdioma = v => { try { localStorage.setItem(IDIOMA_K, v); } catch (e) { return; } location.reload(); };
