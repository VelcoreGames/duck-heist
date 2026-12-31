/* ===== Escenas: un solo ciclo que solo trabaja con lo que está en pantalla ===== */
const escenas = [];
let ultimo = 0, corriendo = false;
function escena(canvas, dibuja, o = {}){
  const e = { canvas, c: canvas.getContext('2d'), dibuja, w: 0, h: 0, d: 1, visible: false, asoma: false, sucia: true, t: 0, ...o };
  const medir = () => {
    const d = o.escala ? 1 / o.escala() : Math.min(devicePixelRatio || 1, 2); e.w = canvas.clientWidth; e.h = canvas.clientHeight; e.d = d;
    if (canvas.width !== Math.round(e.w * d) || canvas.height !== Math.round(e.h * d)) { canvas.width = Math.round(e.w * d); canvas.height = Math.round(e.h * d); }
    e.sucia = true; if (o.alMedir) o.alMedir(e); arranca();
  };
  new ResizeObserver(medir).observe(canvas);
  new IntersectionObserver(en => { const v = en[en.length - 1]; e.visible = v.isIntersecting; e.asoma = v.intersectionRatio >= (o.umbral || .3); e.sucia = true; arranca(); }, { rootMargin:'60px', threshold:[0, .1, .3] }).observe(canvas);
  escenas.push(e); return e;
}
function cuadro(ts){
  const dt = Math.min(.05, (ts - ultimo) / 1000 || 0); ultimo = ts;
  let sigue = false;
  for (const e of escenas) {
    if (!e.visible || !e.w) continue;
    const viva = e.asoma && (e.viva ? e.viva(e) : !QUIETO);   // se mueve hasta que asoma un buen pedazo; antes, enseña su primer cuadro
    if (viva || e.sucia) {
      e.c.setTransform(e.d, 0, 0, e.d, 0, 0); e.c.imageSmoothingEnabled = false; e.sucia = false;
      if (viva) e.t += dt;
      e.dibuja(e, viva ? dt : 0);
    }
    sigue = sigue || viva;
  }
  if (sigue && !document.hidden) requestAnimationFrame(cuadro); else corriendo = false;
}
function arranca(){ if (!corriendo && !document.hidden) { corriendo = true; requestAnimationFrame(ts => { ultimo = ts; cuadro(ts); }); } }
function repintar(){ escenas.forEach(e => { e.sucia = true; }); arranca(); }
document.addEventListener('visibilitychange', arranca);
addEventListener('scroll', arranca, { passive:true });
document.fonts.ready.then(repintar);
