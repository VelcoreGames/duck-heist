/* ===== El aviso de privacidad. #aviso es la dirección que se da fuera de la página: siempre lo abre ===== */
{
  const aviso = $('aviso'), abre = () => { if (!aviso.open) aviso.showModal(); };
  document.querySelectorAll('[data-open-aviso]').forEach(b => b.addEventListener('click', abre));
  document.querySelectorAll('[data-close-aviso]').forEach(b => b.addEventListener('click', () => aviso.close()));
  aviso.addEventListener('click', e => { if (e.target === aviso) aviso.close(); });
  aviso.addEventListener('close', () => { if (location.hash === '#aviso') history.replaceState(null, '', location.pathname + location.search); });
  const mira = () => { if (location.hash === '#aviso') abre(); };
  mira(); addEventListener('hashchange', mira);
}
