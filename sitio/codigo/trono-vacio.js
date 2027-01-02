/* Trono Vacío: el reto del aro, cinco golpes cada vez más rápidos. Usa $, di, QUIETO y alCambiarIdioma de base.js */
{
  const caja = $('reto'), boton = $('cubre'), x = $('c-reto').getContext('2d'), luces = [...$('golpes').children], CX = 100, CY = 92, CHICO = 13, DESDE = 74, VOCES = {
    espera:['El Rey sin Cabeza levanta su espada.','The Headless King raises his sword.'], atento:['Ahí viene…','Here it comes…'], perfecto:['¡Perfecto! El golpe se le regresa.','Perfect! His own blow comes back at him.'], bien:['Lo detuviste, pero lo sentiste.','You stopped it, but you felt it.'],
    pronto:['Te adelantaste.','Too soon.'], tarde:['Muy tarde. Ese dolió.','Too late. That one hurt.'], gana:['Cayó de rodillas. En el juego no cae tan fácil.','He’s on his knees. In the game he won’t fall so easily.'], regular:['Sigues de pie. Inténtalo otra vez, con más calma.','You’re still standing. Try again, and hold your nerve.'],
  };
  let fase = 'fuera', n = 0, t0 = 0, dura = 1200, notas = [], chispas = [], corre = 0, antes = 0, reloj = 0, frase = 'espera', ya = 0, otra = false;
  const voz = f => { frase = f; $('reto-voz').textContent = di(...VOCES[f]); }, nombre = () => { $('cubre-t').textContent = otra ? di('Otra vez', 'Again') : di('Retarlo', 'Face him'); };
  const mueve = c => { caja.classList.remove('pega', 'recibe'); void caja.offsetWidth; caja.classList.add(c); }, radio = t => DESDE - (DESDE - CHICO) * (t - t0) / dura;
  function aro(r, color, g){ const m = Math.max(24, Math.round(r * 5)), v = new Set(); for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; v.add(`${Math.round(CX + Math.cos(a) * r)},${Math.round(CY + Math.sin(a) * r)}`); } for (const [c, e] of [['#07050b', 1], [color, 0]]) { x.fillStyle = c; for (const k of v) { const [a, b] = k.split(',').map(Number); x.fillRect(a - e, b - e, g + e * 2, g + e * 2); } } }
  function cuadroReto(t){
    const dt = Math.min(.05, (t - (antes || t)) / 1000); antes = t; x.clearRect(0, 0, 200, 250);
    if (fase === 'aro') { const r = radio(t), cerca = r - CHICO < 9; aro(CHICO, cerca ? '#ffc23c' : '#f0e4d2', 1); if (r > 1) aro(r, cerca ? '#ffc23c' : '#e0453a', 2); if (r < CHICO - 7) resuelve('tarde'); }
    chispas = chispas.filter(c => (c.v -= dt) > 0); for (const c of chispas) { c.x += c.a * dt; c.y += c.b * dt; c.b += 190 * dt; x.fillStyle = c.c; x.fillRect(Math.round(c.x), Math.round(c.y), c.s, c.s); }
    corre = fase === 'aro' || chispas.length ? requestAnimationFrame(cuadroReto) : 0; if (!corre) antes = 0;
  }
  const anda = () => { if (!corre) corre = requestAnimationFrame(cuadroReto); };
  const salta = (m, colores) => { if (!QUIETO) for (let i = 0; i < m; i++) { const a = Math.random() * 6.3, f = 30 + Math.random() * 110; chispas.push({ x:CX, y:CY, a:Math.cos(a) * f, b:Math.sin(a) * f - 40, v:.35 + Math.random() * .45, s:1 + (Math.random() * 2 | 0), c:colores[i % colores.length] }); } };
  function empieza(){ n = 0; notas = []; luces.forEach(l => { l.className = ''; }); caja.classList.remove('cae'); caja.classList.add('va'); sigue(); }
  function sigue(){ voz('atento'); fase = 'pausa'; reloj = setTimeout(() => { fase = 'aro'; dura = 1250 - n * 130; t0 = performance.now(); anda(); }, 480 + Math.random() * 420); }
  function resuelve(q){
    if (fase !== 'aro') return; fase = 'pausa'; notas.push(q); luces[n].className = q === 'perfecto' || q === 'bien' ? q : 'mal'; voz(q); mueve(q === 'perfecto' ? 'pega' : 'recibe');
    salta({ perfecto:42, bien:14 }[q] || 20, q === 'perfecto' ? ['#fff', '#ffc23c', '#ff9a3d'] : q === 'bien' ? ['#aeb9c6', '#fff'] : ['#ff5a3c', '#7a1822']); anda(); n++;
    reloj = setTimeout(() => { if (n < 5) { sigue(); return; } const g = notas.filter(v => v === 'perfecto').length >= 3; fase = 'fuera'; otra = true; voz(g ? 'gana' : 'regular'); caja.classList.toggle('cae', g); caja.classList.remove('va'); nombre(); if (g) { salta(70, ['#ffc23c', '#fff3b0', '#ff7a3c']); anda(); } }, 900);
  }
  const toca = () => { if (fase === 'fuera') empieza(); else if (fase === 'aro') { const d = radio(performance.now()) - CHICO; resuelve(d < 9 ? 'perfecto' : d < 20 ? 'bien' : 'pronto'); } };
  // Con el dedo o el ratón cuenta al bajar, no al soltar
  boton.addEventListener('pointerdown', e => { if (e.button) return; ya = 1; toca(); });
  boton.addEventListener('click', () => { if (ya) ya = 0; else toca(); });
  boton.addEventListener('keydown', e => { if (e.repeat || !/^( |enter)$/i.test(e.key)) return; e.preventDefault(); toca(); });
  // Si sale de la pantalla, se detiene y espera
  new IntersectionObserver(en => { if (en[0].isIntersecting || fase === 'fuera') return; clearTimeout(reloj); fase = 'fuera'; caja.classList.remove('va'); voz('espera'); nombre(); }).observe(caja);
  voz('espera'); alCambiarIdioma.push(() => { voz(frase); nombre(); });
}
