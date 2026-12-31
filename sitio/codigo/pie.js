/* ===== La persecución del pie no termina ===== */
if ($('c-fuga')) escena($('c-fuga'), e => {
  const c = e.c, s = 2, y = e.h - 4, largo = e.w + 420, x = QUIETO ? e.w * .6 : (e.t * 150 + e.w * .4) % largo - 60;
  c.clearRect(0, 0, e.w, e.h);
  [['policia_pato',120],['ganso_k9',185],['policia_porra',250]].forEach(([tipo, d], k) => guardia(c, tipo, x - d, y, s, e.t + k * .3, false, 12));
  pollito(c, x, y, s, { dx:1, dy:0, camina:true, t:e.t, pan:true });
});
