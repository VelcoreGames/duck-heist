/* ===== La cuenta en la página: el botón de la barra y la invitación después de un rato ===== */
const TARDA_INVITA = 40; // segundos mirando la página, aunque se cambie de una a otra
if (!document.querySelector('.entrar')) addEventListener('load', async () => {
  const s = VelcoreCuenta.sesion(); if (!s && !await VelcoreCuenta.google()) return;
  document.querySelectorAll('[data-cuenta]').forEach(a => { a.hidden = false; a.href = s ? '/entrar/' : VelcoreCuenta.enlace(undefined, false); if (s) a.querySelector('.di').textContent = s.username || s.email; });
  if (s) return;
  // Nunca encima de otra ventana, ni mientras alguien escribe o está tocando la página.
  let van = 0, toque = 0; try { van = +sessionStorage.getItem('vg_rato') || 0; } catch (e) { }
  ['keydown', 'pointerdown'].forEach(n => addEventListener(n, () => { toque = Date.now(); }, { passive: true, capture: true }));
  const reloj = setInterval(() => {
    if (document.hidden) return; van++; try { sessionStorage.setItem('vg_rato', van); } catch (e) { }
    if (van < TARDA_INVITA || Date.now() - toque < 4000 || !menu.hidden || document.querySelector('dialog[open]') || document.fullscreenElement || document.activeElement?.matches('input,textarea')) return;
    clearInterval(reloj); VelcoreCuenta.invita('sitio', { suelta: true, en: lang() === 'en' });
  }, 1000);
});
