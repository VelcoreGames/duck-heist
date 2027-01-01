/* Chiripa: probar suerte. Los signos dan la vuelta y sale uno de los 39 juegos, con su mosaico y el enlace para jugarlo. */
(() => {
  const signos = document.getElementById('signos'), sale = document.getElementById('sale'), toco = document.getElementById('toco'), va = document.getElementById('toco-va'), losas = [...document.querySelectorAll('.ch-piso .losa')];
  let antes = -1;
  document.getElementById('tira').addEventListener('click', () => {
    let n; do n = Math.floor(Math.random() * losas.length); while (n === antes); antes = n;
    const quieta = matchMedia('(prefers-reduced-motion: reduce)').matches, l = losas[n]; signos.classList.toggle('gira'); sale.textContent = '';
    setTimeout(() => {
      if (antes !== n) return;
      const copia = document.createElement('div'), grupo = l.parentElement.className.split(' ')[1]; copia.className = `losa ${grupo}`; copia.append(...[...l.children].map(e => e.cloneNode(true)));
      sale.replaceChildren(copia); toco.replaceChildren(...[...l.querySelector('b').childNodes].map(e => e.cloneNode(true))); va.href = l.href; va.hidden = false;
      signos.classList.remove('gira');
    }, quieta ? 0 : 520);
  });
})();
