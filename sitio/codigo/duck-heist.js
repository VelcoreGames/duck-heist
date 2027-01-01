/* ===== El edificio: el avance de la página mueve al pollito. Solo se anima el piso donde va ===== */
document.querySelectorAll('.piso').forEach((el, i) => {
  const der = i % 2 === 0, E = { a:null, meta:0, aqui:false, ch:[], caidos:{} }, P = ARTE.dePiso[i], gente = [P[0], P[2], P[1], P[3]];
  el.classList.toggle('aqui', QUIETO);
  const mira = e => {   // ¿va por aquí? y qué tanto lleva del piso
    if (QUIETO) { E.meta = E.a = i === 5 ? 1 : .08; E.aqui = true; return false; }
    const r = el.getBoundingClientRect(), linea = innerHeight * .58, aqui = (r.top <= linea && r.bottom > linea) || (i === 5 && r.bottom <= linea);
    E.meta = Math.max(0, Math.min(1, (linea - r.top) / r.height)); if (E.a === null) E.a = E.meta;
    if (aqui !== E.aqui) { E.aqui = aqui; el.classList.toggle('aqui', aqui); e.sucia = true; }
    return (aqui && r.bottom > linea) || Math.abs(E.meta - E.a) > .002 || E.ch.length > 0;   // ya cruzado el último piso, se queda quieto
  };
  escena(el.querySelector('canvas'), (e, dt) => {
    const c = e.c, w = e.w, cel = w < 700, s = pixel(e, 128), y = e.h - 12 * s, ancho = Math.min(w, 1400), x0 = (w - ancho) / 2;
    mira(e); e.sucia = false;
    E.a += Math.max(-dt * 1.5, Math.min(dt * 1.5, E.meta - E.a));
    const X = f => x0 + ancho * (cel ? (der ? .1 + f * .8 : .9 - f * .8) : der ? .05 + f * .87 : .95 - f * .87), px = X(E.a), loTiene = i === 5 && E.a > .93;
    if (!decorado(e, i, s, cel ? 88 : 128, cel ? 120 : 64, i === 5 && !loTiene && 'pan', l => brillo(l, X(.96), y - 28 * s, 50 * s, '255,224,138', .7))) return;
    if (i < 5) celda(c, ARTE.props.stairs, X(1), y + 2 * s, s); else for (const f of cel ? [1.2] : [.72, 1.04]) celda(c, ARTE.props.gold_bars, X(f), y, s);
    (cel ? [.4] : [.26, .4, .54, .68]).forEach((f, k) => {
      const x = X(f + (QUIETO ? 0 : Math.sin(e.t * .9 + k * 2.1 + i) * .02)), cayo = E.a > f - .045;
      if (cayo && !E.caidos[k] && dt) chispas(E.ch, x, y - 14 * s, 14, GOLPE, .9);
      E.caidos[k] = cayo; if (cayo) celda(c, ARTE.items.crumb, x, y + 2 * s, s * .6); else guardia(c, gente[k], x, y, s, e.t + k, der);
    });
    if (lista(jefes)) {   // el jefe, junto a la escalera; vencido, queda tumbado
      const B = ARTE.boss, k = s * (cel ? i === 5 ? 64 : 72 : i === 5 ? 102 : 94) / B.alto, bx = X(cel ? (i === 5 ? .66 : .72) : i === 5 ? .82 : .85), vencido = E.a > (cel ? .76 : i === 5 ? .84 : .86), cd = Math.floor(e.t * 2.6) % 2;
      c.save(); c.translate(bx, y + s); if (der) c.scale(-1, 1); const q = vencido ? 2 : cd;
      const n = Math.round(B.w * k * e.d), alto = Math.round(B.h * k * e.d); if (E.lado !== n) { E.lado = n; E.jefe = [0, 1, 2].map(v => { const g = lienzo(B.w * 3, B.h * 3, l => { l.imageSmoothingEnabled = false; l.drawImage(jefes, v * B.w, i * B.h, B.w, B.h, 0, 0, B.w * 3, B.h * 3); }); return lienzo(n, alto, l => { l.imageSmoothingQuality = 'high'; l.drawImage(g, 0, 0, n, alto); }); }); }   // ya a su tamaño, para no achicarlo en cada cuadro
      c.imageSmoothingEnabled = false; c.drawImage(E.jefe[q], -B.cx * k, -(B.pies - (q > 1 ? 14 : 0)) * k, B.w * k, B.h * k); c.restore();
    }
    if (i === 5 && !loTiene) { const gx = X(.96), gy = y - 20 * s; celda(c, ARTE.props.pedestal, gx, y + s, s); celda(c, ARTE.items.pan, gx, gy + (Math.sin(e.t * 3) * 2 + 4) * s, s * 1.5); }
    if (E.aqui || (i === 0 && E.meta === 0)) {
      const v = E.meta - E.a, camina = Math.abs(v) > .004; if (camina) E.dir = v > 0 ? 1 : -1;
      pollito(c, px, y + 3 * s, s, { dx:(E.dir || 1) * (der ? 1 : -1), dy:0, camina, t:e.t, arma:arma.id, pan:loTiene });
    }
    pintaChispas(c, E.ch, dt, s);
    if (!E.aqui) { c.fillStyle = 'rgba(14,7,20,.42)'; c.fillRect(0, 0, w, e.h); }   // los pisos por donde no va, a oscuras
  }, { umbral:.1, viva: e => mira(e) });
});

/* ===== La fuga: cinco pisos, del 5 al 1, y la calle ===== */
const van = img('camioneta-v5.webp'), patrulla = img('patrulla-v5.webp');
const F = { x:QUIETO ? 640 : 40, van:0, ch:[], base:[], salas:[], dolor:0, trozos:5, dice:null }, SALA = 330, FIN = SALA * 5, ALTO = 210;
const FALTAN = [['Faltan cinco pisos','Five floors to go'], ['Faltan cuatro pisos','Four floors to go'], ['Faltan tres pisos','Three floors to go'], ['Faltan dos pisos','Two floors to go'], ['Ya casi: falta uno','Almost: one to go'], ['¡A la camioneta!','To the van!']];
const luz = lienzo(180, 180, c => brillo(c, 90, 90, 90, '255,60,70', 1));
/** El paso en que va una luz que late, de 0 a 5. */
const late = t => { const v = Math.floor(t * 12) % 10; return v < 6 ? v : 10 - v; };
/** Cada sala de la ruta se pinta una vez; con sus luces, una vez por paso. */
const salaSola = k => F.base[k] ??= lienzo(SALA, ALTO, c => {
  const p = 4 - k, m = ARTE.muebles[p]; c.imageSmoothingEnabled = false; c.drawImage(pisos[p], -80, 0);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ff9a94'; c.fillRect(0, 0, SALA, ALTO); c.globalCompositeOperation = 'source-over';
  [44, 76, 150, 236, 268].forEach((x, j) => celda(c, m[(j < 2 ? 0 : j < 3 ? 2 : 4) % m.length], x, 62, 1));
});
const salaDeFuga = (k, v) => F.salas[k * 6 + v] ??= lienzo(SALA, ALTO, c => {
  c.drawImage(salaSola(k), 0, 0); [90, 240].forEach((x, j) => { c.globalAlpha = .1 + .088 * (j ? 5 - v : v); c.drawImage(luz, x - 90, -70); }); c.globalAlpha = 1;
  c.fillStyle = '#1c060b'; c.fillRect(SALA - 12, 0, 12, 76); c.fillRect(SALA - 12, 150, 12, ALTO);
});
const calle = lienzo(760, ALTO, c => {
  const q = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  q('#1d1026', 0, 0, 760, ALTO); for (let k = 0; k < 9; k++) { const y = 26 - k % 3 * 9, x = 6 + k * 92; q('#3a2a4c', x, y, 70, 100); for (let j = 0; j < 6; j++) if ((k * 7 + j * 5) % 3) q('#ffd45e', x + 10 + j % 3 * 20, y + 14 + (j / 3 | 0) * 18, 8, 9); }
  q('#2f2140', 0, 84, 760, ALTO); q('#463458', 0, 84, 760, 5); for (let k = 0; k < 18; k++) q('#ffe27a', 20 + k * 44, 146, 22, 3);
});
escena($('c-salida'), (e, dt) => {
  if (!lista(atlas) || !pisos.every(lista)) return;
  const c = e.c, s = pixel(e, 150), w = e.w / s, h = e.h / s, y = Math.round(h * .76), adentro = F.x < FIN + 150;
  if (adentro) F.x += dt * 92; else if ((F.van += dt) > 4.2) Object.assign(F, { x:40, van:0, trozos:5 });
  if (F.trozos === 5 && F.x > SALA * 2.62) { F.trozos = 4; if (dt) { F.dolor = .5; chispas(F.ch, F.x - 8, y - 18, 12, ['#ffe27a','#ffc23a','#fff'], .7); } }
  F.dolor -= dt;
  const fino = s * e.d, cam = Math.round(Math.min(F.x - w * .36, FIN + 330 - w) * fino) / fino; c.save(); c.scale(s, s); c.translate(-cam, 0);
  if (cam < 0) { c.fillStyle = '#1c060b'; c.fillRect(cam, 0, -cam, h); }
  for (let k = 0; k < 5; k++) { const x0 = k * SALA; if (x0 > cam + w || x0 + SALA < cam) continue; c.drawImage(salaDeFuga(k, late(e.t)), x0, 0); }
  if (cam + w > FIN) c.drawImage(calle, FIN, 0);
  for (let k = 0; k < 30; k++) if (!F.salas[k]) { salaDeFuga(k / 6 | 0, k % 6); break; }   // las que faltan, una por cuadro, para no trabarse al entrar
  const cosas = [];
  for (let k = 0; k < 5; k++) ARTE.dePiso[4 - k].slice(0, 3).forEach((tipo, j) => {   // cada quien se asusta al verlo pasar y lo corretea un rato
    const casa = k * SALA + 120 + j * 74, va = F.x > casa - 4; if (va && F.x > (k + 1) * SALA + 200) return;
    const x = va ? Math.min(F.x - 44 - j * 24, (k + 1) * SALA + 150) : casa, yy = va ? y + (j - 1) * 11 : y + (j % 2 ? 20 : -26);
    if (x < FIN - 10 && x > cam - 30 && x < cam + w + 30) cosas.push([yy, () => { guardia(c, tipo, x, yy, 1, e.t * 1.6 + j, !va); if (!va && F.x > casa - 120) globo(c, x, yy - altoG(tipo) - 2, 1, '!'); }]);
  });
  if (lista(van)) cosas.push([y + 6, () => c.drawImage(van, FIN + 170 + Math.pow(Math.max(0, F.van - .5), 2) * 60, y - 44)]);
  if (lista(patrulla) && F.van > 1.2) cosas.push([y + 7, () => c.drawImage(patrulla, FIN + 20 + Math.min(70, (F.van - 1.2) * 90), y - 14)]);
  if (adentro) cosas.push([y, () => pollito(c, F.x, y + Math.sin(F.x / 38) * 9, 1, { dx:1, dy:0, camina:true, herido:F.dolor > 0, t:e.t * 1.2, pan:true })]);
  cosas.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); pintaChispas(c, F.ch, dt, .6); c.restore();
  marcaFuga();
});
function marcaFuga(){
  const av = Math.min(1, F.x / FIN), quedan = Math.round(90 - av * 71), n = Math.min(5, F.x / SALA | 0), dice = [quedan, n, F.trozos, lang()].join(); if (dice === F.dice) return;
  F.dice = dice; $('f-reloj').textContent = quedan; $('f-barra').style.transform = `scaleX(${quedan / 90})`; $('f-falta').textContent = di(...FALTAN[n]);
  document.querySelectorAll('.rebanadas i').forEach((x, i) => x.classList.toggle('no', i >= F.trozos));
}

/* ===== El tren del pan: el pollito corre por los techos hasta la máquina, toma la Masa Madre, regresa a la cola y suelta el vagón.
   Si tocas un tramo, va para allá y se queda un rato. Sus dibujos se bajan hasta que te acercas ===== */
const TR = ARTE.tren, botonesT = [...$('tramos').children], centroT = i => TR.ponen[i] + TR.largo[i] / 2, techoT = x => TR.techo.findLast(q => q[0] <= Math.max(0, x))[1];
const V = { x:centroT(0), meta:centroT(1), tramo:0, quieto:2.4, masa:false, suelta:0, sep:0, off:0, dir:1, de:0, mezcla:1, cayo:{}, ch:[], listo:false, dice:null }, dibT = {};
const RIEL = 190, humo = [], cielosT = [], bola = (c, x, y, r, col) => { c.fillStyle = col; for (let j = -r; j <= r; j++) { const m = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); if (m) c.fillRect(x - m, y + j, m * 2, 1); } };
const pideTren = () => { dibT.tren = img('tren-v5.webp'); dibT.via = img('via-v5.webp'); dibT.fondo = [1, 2, 3, 4].map(n => img(`paisaje-${n}-v5.webp`)); };
function ponTramo(k, espera = 2.4){
  if (k !== V.tramo) { V.de = V.tramo; V.mezcla = 0; } Object.assign(V, { tramo:k, meta:centroT(k + 1), quieto:espera, masa:false, suelta:0, sep:0 }); if (QUIETO) Object.assign(V, { x:V.meta, mezcla:1 });
  botonesT.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); marcaTren(); repintar();
}
function marcaTren(){ const n = V.tramo + 1, dice = V.suelta ? di('¡Vagón suelto!', 'Car cut loose!') : V.masa ? di('Con la Masa Madre, ¡a la cola!', 'Mother Dough in hand: back to the tail!') : di(`Tramo ${n}: ${TR.tramos[V.tramo]}`, `Section ${n}: ${tr(TR.tramos[V.tramo])}`); if (dice !== V.dice) $('t-dice').textContent = V.dice = dice; }
botonesT.forEach((b, i) => b.addEventListener('click', () => ponTramo(i, 14)));
/** Una tira que se repite a lo ancho y se recorre. */
function corre(c, im, sy, alto, ancho, y, w, off){ for (let x = -((Math.round(off) % ancho + ancho) % ancho); x < w; x += ancho) c.drawImage(im, 0, sy, ancho, alto, x, y, ancho, alto); }
function paisajeT(c, k, w, riel, off){
  const im = dibT.fondo[k], { w:an, h:al } = TR.paisaje, y = riel - al;
  // El cielo y la luna no se mueven: se arman una vez, al tamaño de la pantalla, y se copian de un jalón.
  const z = c.getTransform().a, W = Math.ceil(w * z), H = riel * z, mide = `${W}|${H}`; if (cielosT.mide !== mide) { cielosT.length = 0; cielosT.mide = mide; }
  if (!cielosT[k]) { const l = cielosT[k] = document.createElement('canvas'), g = Object.assign(l, { width:W, height:H }).getContext('2d', { alpha:false }); g.imageSmoothingEnabled = false; g.scale(z, z); const mx = Math.round(w * .84), my = Math.round(riel * (k === 2 ? .3 : .22)); corre(g, im, 0, al, an, y, w, 0); bola(g, mx, my, 11, k === 3 ? '#ffe9b0' : '#fff3d8'); if (k !== 3) bola(g, mx + 6, my - 3, 9, TR.cielo[k]); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cielosT[k], 0, 0); c.restore();
  TR.paisaje.desde[k].forEach((q, i) => corre(c, im, al * (i + 1) + q, al - q, an, y + q, w, off * [.12, .4][i]));
}
function avanzaTren(dt){
  const d = V.meta - V.x, va = Math.min(Math.abs(d), dt * (V.masa ? 175 : 112)); V.x += Math.sign(d) * va; V.anda = Math.abs(d) > .5; if (V.anda) V.dir = Math.sign(d); V.mezcla = Math.min(1, V.mezcla + dt * 1.6);
  const freno = V.suelta ? Math.max(0, 1 - V.suelta / 2.6) : 1; V.off += RIEL * freno * dt; V.sep += RIEL * (1 - freno) * dt; if (V.suelta) V.suelta += dt;
  if (!V.anda && !V.suelta && (V.quieto -= dt) <= 0) {
    if (V.masa) { V.suelta = dt; chispas(V.ch, 6 + TR.largo[0], -10, 22, ['#ffe08a','#ff9a3d','#fff'], .8); }
    else if (V.tramo < 3) ponTramo(V.tramo + 1); else { Object.assign(V, { masa:true, meta:centroT(0), quieto:.5 }); chispas(V.ch, V.x + 26, -TR.alto - 2, 18, ['#fffaf0','#ffe9b8','#ffb7c5'], .7); }
  }
  if (V.suelta > 6.5) { V.x = centroT(0); V.cayo = {}; ponTramo(0); }
}
escena($('c-tren'), (e, dt) => {
  if (!dibT.tren) pideTren(); marcaTren(); if (!lista(atlas) || ![dibT.tren, dibT.via, ...dibT.fondo].every(lista)) return;
  if (!V.listo) { V.listo = true; if (QUIETO) V.x = V.meta; } avanzaTren(dt);
  const c = e.c, s = pixel(e, 150), w = e.w / s, h = e.h / s, riel = Math.round(h * .83), H = TR.hoja, X = Math.round(w / 2 - V.x), cuadroT = Math.floor(V.off / 16) % H.cuadros, sep = Math.round(V.sep), corte = H.izq + TR.largo[0];
  c.save(); c.scale(s, s); paisajeT(c, V.mezcla < 1 ? V.de : V.tramo, w, riel, V.off); if (V.mezcla < 1) { c.globalAlpha = V.mezcla; paisajeT(c, V.tramo, w, riel, V.off); c.globalAlpha = 1; }
  const q = TR.via; corre(c, dibT.via, q.h, q.poste, q.cada, riel - q.poste, w, V.off * .8); corre(c, dibT.via, 0, q.h, q.w, riel, w, V.off);
  // El humo de la chimenea, de la máquina hacia la cola.
  const boca = X + sep + TR.ponen[4] + 125; if (boca > -160 && boca < w + 260) for (let i = 12; i > 0; i--) { const v = ((e.t * 30 + i * 9) % 108) / 108, r = Math.round(3 + v * 11), k = v < .35 ? 0 : v < .7 ? 1 : 2, l = humo[r * 3 + k] ??= lienzo(r * 2 + 2, r * 2 + 2, g => bola(g, r + 1, r + 1, r, ['#fff3d8','#d9c4d4','#a58fb4'][k])); c.drawImage(l, Math.round(boca - v * 238 - i % 3 * 3 - r), Math.round(riel - TR.alto - 13 - Math.sqrt(v * 108) * 3.4 - r)); }
  const pinta = (sx, an, x) => { if (x < w && x + an > 0) c.drawImage(dibT.tren, sx, cuadroT * H.h, an, H.h, x, riel - H.pies, an, H.h); }; pinta(corte, H.w - corte, X + sep + TR.largo[0]); pinta(0, corte, X - H.izq);
  // La gente de cada tramo cuida el techo: el que se topa con el pollito sale volando hacia la cola.
  TR.gente.forEach((par, k) => par.forEach((tipo, j) => {
    const id = k * 2 + j, gx = centroT(k + 1) + (k === 3 ? [-70, -48] : [-32, 36])[j], x = X + sep + gx, cerca = V.x - gx, cayo = V.cayo[id];
    if (cayo === undefined) { if (Math.abs(cerca) < 13 && dt) { V.cayo[id] = 0; chispas(V.ch, gx, -techoT(gx) - 14, 12, GOLPE, .8); } } else { V.cayo[id] += dt; if (cayo > 1.2 && Math.abs(cerca) > w * .5 + 40) delete V.cayo[id]; }
    if (x < -40 || x > w + 160 || cayo > 1.1) return; const y = riel - techoT(gx) + 1;
    if (cayo !== undefined) { c.save(); c.translate(x - cayo * 210, y - 14 - Math.sin(cayo * 2.6) * 46 + cayo * cayo * 60); c.rotate(-cayo * 9); figura(c, tipo, 0, 0, 26, 1); c.restore(); return; }
    guardia(c, tipo, x, y, 1, e.t + id, cerca < 0); if (Math.abs(cerca) < 60 && V.anda) globo(c, x, y - altoG(tipo) - 2, 1, '!');
  }));
  if (V.tramo === 3 && !V.masa) { const mx = X + sep + centroT(4) + 26, my = riel - techoT(centroT(4) + 26) + 1; brillo(c, mx, my - 14, 34, '255,233,184', .5 + .15 * Math.sin(e.t * 4)); celda(c, ARTE.items.masa, mx, my, 1); }
  pollito(c, X + V.x, riel - techoT(V.x) + 1, 1, { dx:V.dir, dy:0, camina:V.anda, t:e.t, arma:V.masa ? null : arma.id, masa:V.masa });
  c.translate(X, riel); pintaChispas(c, V.ch, dt, .6); c.restore();
});

/* ===== La banda: cuatro celdas, y la demostración que saca tools/sitio_sprites.cjs de la pantalla "La banda" del juego ===== */
const BANDA = ARTE.banda, MU = ARTE.muestra, celdas = $('celdas'), jaulas = img('banda-v5.webp');
const B = { q:0, fuera:BANDA.map((_, i) => !i), sale:BANDA.map((_, i) => i ? 0 : 9), t:0, pide:null, lista:null, img:null, pintado:null, dice:null };
BANDA.forEach((q, i) => { const b = document.createElement('button'), n = document.createElement('span'); b.type = 'button'; b.dataset.id = q.id; n.textContent = q.nombre; b.append(n); b.addEventListener('click', () => ponCompa(i)); celdas.append(b); });
/** Dibuja la figura k de quien va en el renglón i, con los pies en (x, y): 0 y 1 en su jaula, 2 a 4 la jaula abriéndose, 5 a 9 de pie y caminando, 10 parpadea. */
function preso(c, i, k, x, y, s){ const [w, h] = MU.celda; if (lista(jaulas)) c.drawImage(jaulas, k * w, i * h, w, h, Math.round(x - w / 2 * s), Math.round(y - (k < 5 ? 60 : 58) * s), w * s, h * s); }
/** Baja la demostración de quien escogiste. Solo se queda una en memoria: abiertas las cuatro pesan mucho para un celular. */
function pideTruco(){
  const { id } = BANDA[B.q]; if (B.pide === id) return; Object.assign(B, { pide:id, lista:null, img:null });
  const i = new Image(); i.onload = () => { if (B.pide !== id) return; Object.assign(B, { img:i, lista:id, t:0 }); repintar(); }; i.src = `/media/pixel/truco-${id}-v5.webp`;
}
function ponCompa(i){
  const q = BANDA[i], visto = B.pide; if (!B.fuera[i]) { B.fuera[i] = true; B.sale[i] = QUIETO ? 9 : 0; }
  if (i !== B.q) B.t = 0; B.q = i; B.pintado = B.dice = null; if (visto) pideTruco();
  $('compa-n').textContent = q.nombre; $('compa-p').textContent = di(`Piso ${q.piso}`, `Floor ${q.piso}`); $('compa-f').textContent = tr(q.frase); $('compa-h').textContent = tr(q.suyo.nombre); $('compa-s').textContent = tr(q.suyo.texto);
  const c = $('compa-c'), v = $('compa-v'), a = $('compa-a'), m = document.createElement('i');
  c.innerHTML = '<i></i>'.repeat(q.corazones); c.setAttribute('aria-label', String(q.corazones)); v.innerHTML = [0, 1, 2, 3].map(k => `<i${k < q.rapidez ? ' class="si"' : ''}></i>`).join(''); v.setAttribute('aria-label', di(`${q.rapidez} de 4`, `${q.rapidez} out of 4`));
  fondoCelda(m, ARTE.weapons[q.armaId].cell); a.replaceChildren(m, tr(q.arma));
  [...celdas.children].forEach((b, k) => { const o = BANDA[k]; b.setAttribute('aria-pressed', String(k === i)); b.setAttribute('aria-label', B.fuera[k] ? o.nombre : di(`Abrir la celda de ${o.nombre}, en el piso ${o.piso}`, `Open ${o.nombre}’s cell, on floor ${o.piso}`)); });
  repintar();
}
escena($('c-celdas'), (e, dt) => {
  if (!B.pide) pideTruco();
  const { c, w, h } = e, s = Math.max(1, Math.min(Math.round(h / 150 * e.d), Math.floor(w / 4 / 54 * e.d))) / e.d, base = 77 * s, n = BANDA.length;
  c.fillStyle = '#1b1430'; c.fillRect(0, 0, w, h); decorado(e, 4, s, 1e6, 1e6);
  BANDA.forEach((q, i) => {
    const x = w * (i + .5) / n, f = B.fuera[i], t = e.t + i * 1.37; if (f && dt) B.sale[i] += dt;
    const v = B.sale[i], k = Math.max(0, Math.min(1, (v - .12) / .5)), cerca = i === B.q;
    if (cerca) brillo(c, x, base + 12 * s, 58 * s, '255,214,120', .42);
    preso(c, i, f ? v < .09 ? 2 : v < .18 ? 3 : 4 : t % 4.3 > 3.9 ? 1 : 0, x, base, s); if (!f) return;
    const y = base - 3 * s + 27 * s * k, salto = k < 1 ? Math.sin(k * Math.PI) * 30 : cerca && v < 2.4 ? Math.abs(Math.sin((v - .62) * 9)) * 7 : 0;
    sombra(c, x, y, 11 * s); preso(c, i, k < 1 ? 5 : t % 3.4 < .13 ? 10 : 5, x, y - Math.round(salto) * s, s);
  });
});
escena($('c-truco'), (e, dt) => {
  if (!B.pide) pideTruco();
  const { c, w, h } = e, q = BANDA[B.q], im = B.img; if (im) B.t = QUIETO ? q.quieta : (B.t + dt) % q.dura;
  const f = Math.floor(B.t * MU.cada + 1e-6), clave = [q.id, !!im, im ? f : 0, lista(jaulas), e.canvas.width, e.canvas.height, lang()].join(); if (clave === B.pintado) return; B.pintado = clave;
  const dice = im ? tr(q.pies.findLast(p => p[0] <= f / MU.cada)[1]) : ''; if (dice !== B.dice) $('truco-p').textContent = B.dice = dice;
  c.fillStyle = '#1b1430'; c.fillRect(0, 0, w, h); if (!im) { const s = pixel(e, 90); brillo(c, w / 2, h * .62, 60 * s, '255,214,120', .4); sombra(c, w / 2, h * .74, 11 * s); preso(c, B.q, 5, w / 2, h * .74, s); return; }
  // Primero a un tamaño entero y luego se ajusta: así todos los puntos del dibujo se ven parejos.
  const k = Math.ceil(e.canvas.width / MU.w), l = e.l ??= document.createElement('canvas'); if (l.width !== MU.w * k) { l.width = MU.w * k; l.height = MU.h * k; }
  const x = l.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, f % MU.cols * MU.w, (f / MU.cols | 0) * MU.h, MU.w, MU.h, 0, 0, l.width, l.height); c.imageSmoothingEnabled = true; c.drawImage(l, 0, 0, w, h);
});

/* ===== Estante de armas y banco de pruebas: cada una hace lo suyo, como en juegos/duck-heist/src/atraco/armas.ts ===== */
const estante = $('estante');
ARMAS.forEach(a => { const b = document.createElement('button'), i = document.createElement('i'); b.type = 'button'; b.dataset.id = a.id; fondoCelda(i, ARTE.weapons[a.id].cell); b.append(i); b.addEventListener('click', () => ponArma(a)); estante.append(b); });
document.querySelectorAll('[data-barra]').forEach(d => { d.innerHTML = '<i></i>'.repeat(5); d.setAttribute('role', 'img'); });
const T = {}, PUESTOS = [[.4,.62,'policia_pato'], [.52,.9,'policia_antidisturbios'], [.6,.52,'policia_porra'], [.72,.76,'ganso_k9']];
const TRES = GU.casa[ARTE.dePiso[2][0]];   // los del almacén, que es donde está el banco de pruebas
const limpiaTiro = () => Object.assign(T, { b:[], ch:[], g:[], suelo:[], aro:[], rayos:[], p:null, golpe:null, rayo:null, cd:.25, cul:0, n:0, ang:0, pulso:0, foto:null });
limpiaTiro();
function ponArma(a){
  if (a !== arma) store.set('vg-arma', a.id);
  arma = a; Object.assign(T, { b:[], suelo:[], rayo:null, golpe:null, cd:.25, n:0, foto:null });
  $('arma-n').textContent = tr(a.nombre); $('arma-d').textContent = tr(a.dice); $('arma-s').textContent = tr(a.hace); $('arma-r').textContent = di(...RUIDO[a.ruido]); $('arma-r').dataset.r = a.ruido;
  $('arma-t').replaceChildren(...a.taller.map(([n, d]) => { const l = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = tr(n); s.textContent = tr(d); l.append(b, s); return l; }));
  document.querySelectorAll('[data-barra]').forEach(d => { const v = a.barras[d.dataset.barra]; [...d.children].forEach((x, i) => x.classList.toggle('si', i < v)); d.setAttribute('aria-label', di(`${v} de 5`, `${v} out of 5`)); });
  [...estante.children].forEach((b, i) => { b.setAttribute('aria-pressed', String(ARMAS[i] === a)); b.setAttribute('aria-label', tr(ARMAS[i].nombre)); b.title = tr(ARMAS[i].nombre); });
  repintar();
}
const DANO = { cuac:1.3, migaja:1, pluma:.7, bumeran:2.4, patito:2.2, baguette:6, huevo_oro:4, tostada:1.7, huevo:3.4, larga:6, plasma:5, alada:.8, palillo:2.4, llama:.5, olla:2.5, palomita:1.2, chispazo:2.6, bread_sword:3.2, quack_katana:2.7, dough_hammer:6.5, rolling_bat:3.6, butter_knives:.8, giant_fork:3.6, mixer_saw:.9 };
function pasoTiro(dt, w, h){
  const P = T.p ??= { x:w * .13, y:h * .72 }, t = arma.tipo, Q = arma.cerca, techoT = Math.max(70, h * .42);
  if (T.de !== w) { T.de = w; const l = document.getElementById('c-tiro').getBoundingClientRect(), f = document.querySelector('.tiro .ficha').getBoundingClientRect(); T.tope = f.top < l.bottom - 9 ? (f.left - l.left) / l.width * w : w; }   // hasta dónde se ve: en la computadora, la ficha tapa la orilla
  const tope = T.tope;
  if (!T.g.length) T.g = PUESTOS.map(([fx, fy, tipo]) => ({ fx, fy, tipo, hp:8, x:w * fx, y:h * fy, vx:0, vy:0, sale:0, t:Math.random() * 4 }));
  const pega = (g, d, ex = 0, ey = 0) => {
    g.hp -= d; g.golpe = .1; g.vx += ex; g.vy += ey; if (g.hp > 0 || g.sale > 0) return;
    g.sale = 1.5; chispas(T.ch, g.x, g.y - 14, 18, GOLPE, .8); if (t === 'huevo_oro') for (let i = 0; i < 4; i++) T.suelo.push({ x:g.x + (i - 1.5) * 9, y:g.y + i % 2 * 5, t:'mig', vida:2 });
  };
  for (const g of T.g) {
    if (g.sale > 0) { g.sale -= dt; if (g.sale <= 0) Object.assign(g, { hp:8, x:w + 20, y:h * g.fy, vx:0, vy:0 }); continue; }
    g.t += dt * (g.mareo > 0 ? 0 : g.lento > 0 ? .4 : 1); g.golpe -= dt; g.lento -= dt; g.cae -= dt; g.mareo -= dt; g.arde -= dt; if (g.arde > 0) pega(g, dt * 1.6);
    if (g.bateado > 0 && (g.bateado -= dt) > 0 && g.x > w - 8 && g.vx > 40) { g.x = w - 8; g.vx *= -.4; g.bateado = 0; pega(g, 4); chispas(T.ch, g.x, g.y - 20, 14, ['#fff','#ffd59a','#ffd45e'], .9); }
    const v = g.mareo > 0 ? 0 : g.lento > 0 ? 14 : g.x > tope ? 95 : 34, dx = w * g.fx - g.x, dy = h * g.fy - g.y, d = Math.hypot(dx, dy); if (d > 2) { g.x += dx / d * v * dt; g.y += dy / d * v * dt; }
    g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= Math.exp(-6 * dt); g.vy *= Math.exp(-6 * dt); g.y = Math.max(techoT, Math.min(h - 4, g.y));
  }
  const vivos = T.g.filter(g => g.sale <= 0), lejos = g => Math.hypot(g.x - P.x, g.y - P.y), meta = vivos.filter(g => g.x < (Q || t === 'llama' ? tope + 12 : w - 6)).sort((a, b) => lejos(a) - lejos(b))[0];
  T.cd -= dt; T.cul = Math.max(0, T.cul - dt * 9); T.rayo = null; T.rayos = T.rayos.filter(r => (r.vida -= dt) > 0);
  // Con un arma de cerca (o con el soplete, que llega poquito), el pollito corre a donde alcance; con las demás, regresa a su lugar.
  { P.casa = w * .13; const llega = Q ? Q.alcance * .9 + 9 : t === 'llama' ? 62 : 0, va = llega && meta, lado = va && P.x > meta.x ? 1 : -1, ox = va ? Math.min(tope - 14, meta.x + lado * llega) : P.casa, oy = va ? meta.y + 2 : h * .72, dx = ox - P.x, dy = oy - P.y, d = Math.hypot(dx, dy), v = Math.min(d, 165 * dt); P.camina = d > 3 && dt > 0; if (d > .5) { P.x = Math.max(14, Math.min(w - 14, P.x + dx / d * v)); P.y += dy / d * v; } }
  if (meta) T.ang += (Math.atan2(meta.y - 12 - (P.y - 9), meta.x - P.x) - T.ang) * Math.min(1, dt * 10);
  const [bx, by] = boca(P.x, P.y, 1, T.ang, arma.id);
  if (t === 'rayo') { if (meta) { T.rayo = [bx, by, meta.x, meta.y - 12]; meta.lento = .5; if ((T.pulso -= dt) <= 0) { T.pulso = .12; pega(meta, .45); chispas(T.ch, meta.x, meta.y - 12, 2, ['#ff9ad0','#fff'], .5); } } }
  else if (Q) {
    if (T.cd <= 0 && meta && lejos(meta) < Q.alcance + 12) { T.cd = arma.espera; T.n++; T.golpe = Object.assign(golpeDe(arma, T.ang, T.n), { dio:new Set() }); }
    const j = T.golpe; if (j) {
      const antes = j.t; j.t += dt * 60; if (j.t > j.q.tarda + 22) T.golpe = null;
      if (antes <= j.q.tarda && j.t > j.q.tarda && Q.modo === 'mazo') { T.aro.push({ x:P.x + Math.cos(j.a) * 20, y:P.y, r:4, fuego:true, mazo:true }); chispas(T.ch, P.x + Math.cos(j.a) * 24, P.y, 18, ['#fff0a3','#ffd59a','#b8703e'], .9); }
      if (j.t >= j.q.tarda && antes < j.q.tarda + j.q.dura) for (const g of vivos) if (!j.dio.has(g) && g.sale <= 0 && alcanza(j, g.x - P.x, g.y - 12 - (P.y - 9), 13)) {
        j.dio.add(g); const junto = arma.id === 'butter_knives' ? (g.seguidos = g.n === T.n - 1 ? Math.min(10, (g.seguidos || 0) + 1) : 0) : 0; g.n = T.n; const E = Q.empuje * 38;
        if (Q.marea) g.mareo = 1.1; if (Q.topa) g.bateado = .8; pega(g, DANO[arma.id] * (1 + junto * .1), Math.cos(j.a) * E, Math.sin(j.a) * E); chispas(T.ch, g.x, g.y - 20, Q.modo === 'tritura' ? 3 : 6, ['#fff', ...FILO[arma.id].slice(1)], .7);
      }
    }
  }
  else if (T.cd <= 0 && meta && !(t === 'bumeran' && T.b.length > 1)) {
    T.cd = arma.espera; T.cul = 1; T.n++;
    const tira = (a, o = 0) => T.b.push({ x:bx - Math.sin(a) * o, y:by + Math.cos(a) * o, a, vx:Math.cos(a) * arma.rapidez * .9, vy:Math.sin(a) * arma.rapidez * .9, t, vida:t === 'migaja' ? .5 : t === 'llama' ? .36 : t === 'bumeran' ? 3 : 2.4, reb:t === 'patito' ? 3 : 0, dio:new Set(), edad:0 });
    if (t === 'tostada') { tira(T.ang, -5); tira(T.ang, 5); }
    else for (let i = 0; i < arma.tiros; i++) tira(T.ang + (Math.random() - .5) * arma.disp * (arma.tiros > 1 ? 1 : 1.6) + (t === 'patito' ? .5 * (T.n % 2 ? 1 : -1) : t === 'alada' ? (Math.random() - .5) * 1.6 : 0));
    if (t === 'cuac' && T.n % 6 === 0) { T.aro.push({ x:bx, y:by, r:4 }); vivos.forEach(g => { if (Math.hypot(g.x - bx, g.y - by) < 150) g.vx += 150; }); }
    chispas(T.ch, bx, by, 3, ['#fff0a3','#ffd45e'], .4);
  }
  for (let i = T.b.length; i--;) {
    const b = T.b[i]; b.edad += dt; b.vida -= dt;
    if (t === 'bumeran' && b.edad >= .42) { if (!b.vuelve) { b.vuelve = true; b.dio.clear(); } const dx = P.x - b.x, dy = P.y - 9 - b.y, d = Math.hypot(dx, dy); b.vx = dx / d * 300; b.vy = dy / d * 300; if (d < 10) b.vida = 0; }
    if (t === 'alada' && meta) { const q = Math.atan2(meta.y - 12 - b.y, meta.x - b.x) - b.a, g = Math.atan2(Math.sin(q), Math.cos(q)); b.a += Math.max(-7 * dt, Math.min(7 * dt, g)); b.vx = Math.cos(b.a) * 190; b.vy = Math.sin(b.a) * 190; }
    b.x += b.vx * dt; b.y += b.vy * dt; let fin = b.vida <= 0;
    const arriba = b.y < 46 || b.y > h - 4, lado = b.x > w - 4 || b.x < 4;
    if (arriba || lado) { if (b.reb-- > 0) { if (arriba) b.vy *= -1; else b.vx *= -1; b.dio.clear(); b.x = Math.max(5, Math.min(w - 5, b.x)); b.y = Math.max(47, Math.min(h - 5, b.y)); } else if (!b.vuelve) fin = true; }
    for (const g of vivos) if (!fin && !b.dio.has(g) && g.sale <= 0 && Math.abs(b.x - g.x) < 13 && b.y > g.y - altoG(g.tipo, TRES) && b.y < g.y + 4) {
      b.dio.add(g); const descuido = t === 'palillo' && g.hp >= 8; pega(g, DANO[b.t] * (descuido ? 3 : 1), t === 'migaja' ? 60 : t === 'llama' ? 3 : 14); if (descuido) { T.n3 = (T.n3 || 0) + 1; chispas(T.ch, b.x, b.y, 12, ['#9df07a','#fff'], .8); } chispas(T.ch, b.x, b.y, 3, ['#fff','#ffd45e','#ff8fb1'], .5);
      if (t === 'baguette') { T.aro.push({ x:b.x, y:b.y, r:6, fuego:true }); vivos.forEach(o => { if (o !== g && Math.hypot(o.x - b.x, o.y - b.y) < 62) pega(o, 5, (o.x - b.x) * 3, (o.y - b.y) * 2); }); chispas(T.ch, b.x, b.y, 26, ['#ffd45e','#ff9a3d','#fff'], 1.2); }
      if (b.t === 'llama') g.arde = 1.4;
      if (b.t === 'olla') { T.aro.push({ x:b.x, y:b.y, r:4, fuego:true, mazo:true }); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + Math.random() * .4; T.b.unshift({ x:b.x, y:b.y, a, vx:Math.cos(a) * 150, vy:Math.sin(a) * 110, t:'palomita', vida:.55, reb:0, dio:new Set([g]), edad:0 }); i++; } }
      if (b.t === 'chispazo') { let de = g; const ya = new Set([g]); for (let k = 0; k < 3; k++) { const o = vivos.filter(q => !ya.has(q) && q.sale <= 0 && Math.hypot(q.x - de.x, q.y - de.y) < 130).sort((m, n) => Math.hypot(m.x - de.x, m.y - de.y) - Math.hypot(n.x - de.x, n.y - de.y))[0]; if (!o) break; T.rayos.push({ de:[de.x, de.y - 20], a:[o.x, o.y - 20], vida:.16 }); ya.add(o); pega(o, 1.8, 10); de = o; } }
      if (t === 'huevo') T.suelo.push({ x:g.x + 8, y:g.y, t:'huevo', vida:4 }); if (t === 'plasma') T.suelo.push({ x:g.x, y:g.y, t:'fuego', vida:3 });
      if (t === 'patito' && b.reb-- > 0) b.vy = (b.vy > 0 ? -1 : 1) * Math.max(120, Math.abs(b.vy)); else if (t !== 'bumeran' && t !== 'larga' && t !== 'llama') fin = true;
    }
    if (fin) T.b.splice(i, 1);
  }
  for (let i = T.suelo.length; i--;) { const q = T.suelo[i]; if ((q.vida -= dt) <= 0) { T.suelo.splice(i, 1); continue; } vivos.forEach(g => { if (Math.hypot(g.x - q.x, (g.y - q.y) * 1.8) > 18) return; if (q.t === 'huevo') { if (!(g.cae > 0)) g.vx += 70; g.cae = .5; } if (q.t === 'fuego') pega(g, dt * 2.4); }); }
  T.aro = T.aro.filter(a => (a.r += dt * 190) < (a.mazo ? 46 : a.fuego ? 62 : 150));
}
escena($('c-tiro'), (e, dt) => {
  const c = e.c, s = pixel(e, 158), w = e.w / s, h = e.h / s, W = w > 420 ? w * .74 : w; if (!decorado(e, 2, s)) return;
  if (dt) pasoTiro(dt, W, h); else if (!T.p || (QUIETO && !T.foto)) { limpiaTiro(); for (let i = 0; i < 26; i++) pasoTiro(1 / 60, W, h); T.ch = []; T.foto = true; }   // sin movimiento: una foto a medio tiro
  c.save(); c.scale(s, s);
  for (const q of T.suelo) {
    c.globalAlpha = Math.min(1, q.vida); const mancha = (rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(q.x, q.y, rx, ry, 0, 0, 7); c.fill(); };
    if (q.t === 'mig') celda(c, ARTE.items.crumb, q.x, q.y, .5); else if (q.t === 'huevo') { mancha(20, 9, '#fffaf0'); mancha(7, 4, '#ffb52e'); } else { mancha(22, 10, '#8f2036'); mancha(17, 7, '#ff7a3d'); mancha(9, 4, '#ffe27a'); }
  }
  c.globalAlpha = 1;
  const cosas = T.g.filter(g => g.sale <= 0).map(g => [g.y, () => {
    if (g.cae > 0) { c.save(); c.translate(g.x, g.y - 10); c.rotate(1.4); figura(c, g.tipo, 0, 0, 22, 1, true, TRES); c.restore(); } else guardia(c, g.tipo, g.x + (g.golpe > 0 ? 2 : 0), g.y, 1, g.t, T.p.x < g.x, 9, TRES);
    const H = altoG(g.tipo, TRES); if (g.mareo > 0) for (let k = 0; k < 3; k++) { const a = e.t * 6 + k * 2.1; c.fillStyle = '#ffe27a'; c.fillRect(Math.round(g.x + Math.cos(a) * 12 - 1), Math.round(g.y - H - 3 + Math.sin(a) * 4), 3, 3); }
    if (g.arde > 0) for (let k = 0; k < 4; k++) { const q = (e.t * 2.2 + k * .27) % 1; c.fillStyle = k % 2 ? '#ff7a3d' : '#ffd45e'; c.fillRect(Math.round(g.x - 9 + k * 6), Math.round(g.y - 8 - q * (H - 12)), 3, 3); }
    if (g.lento > 0) { c.strokeStyle = '#ff9ad0'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(g.x, g.y, 13, 5, 0, 0, 7); c.stroke(); }
  }]);
  cosas.push([T.p.y, () => pollito(c, T.p.x, T.p.y, 1, { dx:Math.cos(T.ang), dy:Math.sin(T.ang), camina:T.p.camina, t:e.t, arma:arma.id, culatazo:T.cul, mano:arma.cerca && manoDe(arma, T.golpe) })]); cosas.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
  if (T.rayo) { const [a, b, x, y] = T.rayo; c.lineCap = 'round'; for (const [g, col] of [[7, 'rgba(255,107,143,.45)'], [4, '#ff6b8f'], [1.6, '#fff']]) { c.strokeStyle = col; c.lineWidth = g; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y + Math.sin(e.t * 40)); c.stroke(); } }
  T.b.forEach(b => bala(c, b, b.t === 'plasma' ? 1.7 : b.t === 'llama' ? .7 + b.edad * 3 : 1, e.t)); if (T.golpe) estela(c, T.golpe, T.p.x, T.p.y, 1);
  T.rayos.forEach(({ de:[a, b], a:[x, y] }) => { for (const [g, col] of [[4, 'rgba(120,200,255,.5)'], [1.6, '#fff']]) { c.strokeStyle = col; c.lineWidth = g; c.beginPath(); c.moveTo(a, b); for (let k = 1; k < 6; k++) c.lineTo(a + (x - a) * k / 6 + (Math.random() - .5) * 10, b + (y - b) * k / 6 + (Math.random() - .5) * 10); c.lineTo(x, y); c.stroke(); } });
  T.aro.forEach(a => { c.globalAlpha = Math.max(0, 1 - a.r / (a.mazo ? 46 : a.fuego ? 62 : 150)); c.strokeStyle = a.fuego ? '#ffb347' : '#ffe27a'; c.lineWidth = a.fuego ? 9 : 4; c.beginPath(); c.arc(a.x, a.y, a.r, 0, 7); c.stroke(); }); c.globalAlpha = 1;
  pintaChispas(c, T.ch, dt, .8); c.restore();
});

/* ===== Las cinco sirenas ===== */
const UNO = GU.casa[ARTE.dePiso[0][0]], A = { n:3, g:[] }, LUGAR = [[-1,.02], [1,-.04], [-1.75,.16], [1.7,.14], [2.35,-.06], [-2.4,-.03], [3,.12], [-3.05,.15]];
const LLEGAN = [2, 2, 3, 5, 5, 8], QUIENES = n => ['policia_pato','policia_rapido','policia_porra', ...(n >= 4 ? ['policia_antidisturbios','policia_granadero','ganso_k9'] : ['policia_pato','policia_rapido']), 'policia_pato','policia_porra'].slice(0, LLEGAN[n]);
const focos = [1,2,3,4,5].map(i => { const b = document.createElement('button'); b.type = 'button'; b.addEventListener('click', () => ponAlerta(A.n === i ? i - 1 : i)); $('focos').append(b); return b; });
function ponAlerta(n){
  A.n = n; A.g = QUIENES(n).map((tipo, i) => A.g[i]?.tipo === tipo ? A.g[i] : { tipo, entra:QUIETO ? 0 : 1 + i * .12 });
  $('al-n').textContent = tr(ARTE.niveles[n].nombre); $('al-c').textContent = tr(ARTE.niveles[n].cambia);
  focos.forEach((b, i) => { b.setAttribute('aria-pressed', String(i < n)); b.setAttribute('aria-label', di(i ? `${i + 1} sirenas` : '1 sirena', i ? `${i + 1} sirens` : '1 siren')); });
  repintar();
}
escena($('c-alerta'), (e, dt) => {
  const c = e.c, s = pixel(e, 158), w = e.w / s, h = e.h / s, m = w / 2, y0 = Math.round(h * .72), sep = Math.min(46, m / 3.6), cosas = [], v = late(e.t);
  if (!decorado(e, 0, s, 128, 64, A.n && `${A.n}-${v}`, l => {
    l.scale(s, s); if (A.n === 5) { l.fillStyle = 'rgba(200,50,74,.24)'; l.fillRect(0, 0, w, h); }
    for (let x = 70, i = 0; x < w + 60; x += 190, i++) { l.globalAlpha = Math.min(.75, (i % 2 ? 5 - v : v) * .1 * A.n / 3 + .2); l.drawImage(luz, x - 110, -90, 220, 220); }
  })) return;
  c.save(); c.scale(s, s);
  A.g.forEach((g, i) => {
    g.entra = Math.max(0, g.entra - dt * 1.1); const [lx, ly] = LUGAR[i], lado = Math.sign(lx), x = m + lx * sep + lado * (A.n ? 14 : Math.min(56, m * .4)) + lado * Math.min(1, g.entra) * (m - Math.abs(lx) * sep) + (QUIETO ? 0 : Math.sin(e.t * 1.4 + i) * 3), y = Math.max(70, y0 + ly * h);
    cosas.push([y, () => { guardia(c, g.tipo, x, y, 1, e.t * (A.n ? 1.3 : .6) + i, lado > 0, 9, UNO); if (g.entra < .3) globo(c, x, y - altoG(g.tipo, UNO) - 2, 1, A.n ? '!' : '?', A.n ? '#c8324a' : '#17707a'); }]);
  });
  cosas.push([y0, () => pollito(c, m, y0, 1, { dx:Math.sin(e.t * .8) >= 0 ? 1 : -1, dy:0, camina:false, t:e.t, arma:arma.id })]); cosas.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); c.restore();
});

/* ===== Los planos de las salas: se pintan una vez, salvo que cambie el tamaño ===== */
escena($('c-planos'), e => {
  const c = e.c, w = e.w, h = e.h, cel = w / h < 1, cols = cel ? 4 : 8, lado = cel ? 0 : w * .5 / 8.5, cw = (w - lado) / cols, ch = h / (48 / cols), t = Math.min(cw * .87 / 17, ch * .8 / 9);
  c.fillStyle = '#234e9c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < w; x += t * 2) c.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += t * 2) c.fillRect(0, y, w, 1);
  ARTE.planos.forEach((piso, f) => piso.forEach((filas, k) => {
    const x0 = lado + k % cols * cw + (cw - 17 * t) / 2 - (cel ? 0 : t), y0 = (f * (8 / cols) + (k / cols | 0)) * ch + (ch - 9 * t) / 2;
    if (!k && !cel) { c.fillStyle = '#dfe9ff'; c.font = `${lado * .62}px "Jersey 15",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f + 1, lado * .52, y0 + 4.5 * t); }
    c.fillStyle = '#2f62b8'; c.fillRect(x0 - t * .5, y0 - t * .5, 18 * t, 10 * t); c.strokeStyle = '#dfe9ff'; c.lineWidth = Math.max(1, t * .34); c.strokeRect(x0 - t * .5, y0 - t * .5, 18 * t, 10 * t);
    c.fillStyle = '#2f62b8'; c.fillRect(x0 + 8 * t, y0 - t * .8, t, 11 * t); c.fillRect(x0 - t * .8, y0 + 4 * t, 19 * t, t); c.fillStyle = ['#ffd45e','#9be3d4','#ffb27a','#ff9aa8','#c9b6ff','#ffe9a8'][f];
    filas.split('/').forEach((l, j) => [...l].forEach((q, i) => { if (q === 'x') c.fillRect(x0 + i * t + t * .08, y0 + j * t + t * .08, t * .84, t * .84); }));
  }));
}, { viva: () => false });

/* ===== El armario ===== */
const ropero = ARTE.looks.map(l => { const q = document.createElement('li'), i = document.createElement('i'), b = document.createElement('span'); fondoCelda(i, l.cell); q.append(i, b); $('ropero').append(q); return [b, l.nombre]; });

alCambiarIdioma.push(() => { ponArma(arma); ponCompa(B.q); ponAlerta(A.n); marcaFuga(); marcaTren(); ropero.forEach(([b, n]) => { b.textContent = tr(n); }); });

/* ===== Se busca: los diez carteles, con la regla y la recompensa de cada nivel (salen de juegos/duck-heist/src/sebusca/sebusca.ts) ===== */
{
  const NIVELES = [
    [500,'Ya te conocen','They know you','Entras con una sirena prendida.','You walk in with one siren already on.','sirena','siren'],
    [1000,'Precios de susto','Scary prices','Todas las tiendas cobran 25% más.','Every shop charges 25% more.','recibos','receipt'],
    [2500,'Más vigilancia','More eyes on you','En cada pelea hay un guardia más.','There’s one more guard in every fight.','migajas','crumb'],
    [5000,'Gente pesada','Heavy hitters','Salen más guardias de élite.','More elite guards show up.','insignias','badge'],
    [10000,'Sin descanso','No rest','Bajar de piso ya no te cura.','Going down a floor no longer heals you.','vapor','steam'],
    [25000,'Gatillo fácil','Trigger-happy','Los guardias disparan más seguido.','Guards shoot more often.','chispas','spark'],
    [50000,'Un corazón menos','One heart short','Entras con un corazón menos.','You start with one heart less.','corazones','heart'],
    [100000,'Radio abierta','Open radio','Los refuerzos llegan desde la primera sirena.','Backup arrives from the very first siren.','plumas','feather'],
    [250000,'Salida corta','Short way out','Con el Pan Dorado tienes 70 segundos para salir.','With the Golden Bread you have 70 seconds to get out.','relámpagos','lightning'],
    [1000000,'Nadie se escapa','No one gets away','Cada jefe llega con dos guardias de élite.','Every boss brings two elite guards.','dorada','golden'],
  ], fila = $('buscan'); let va = 0;
  const botones = NIVELES.map((_, n) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--n', n); b.addEventListener('click', () => { va = n; pinta(); }); fila.append(b); return b; });
  function pinta(){
    const [panes, n, en, r, ren, e, een] = NIVELES[va], miles = panes.toLocaleString(di('es-MX', 'en-US'));
    $('bu-n').textContent = `${va + 1}. ${di(n, en)}`; $('bu-r').textContent = `${di(r, ren)} ${di(e === 'dorada' ? 'Ganas la estela dorada.' : `Ganas la estela de ${e}.`, `You earn the ${een} trail.`)}`; $('bu-g').textContent = di(`${miles} panes por ti`, `${miles} loaves for you`);
    botones.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === va)); b.setAttribute('aria-label', di(`Nivel ${i + 1}: ${NIVELES[i][1]}`, `Level ${i + 1}: ${NIVELES[i][2]}`)); });
  }
  pinta(); alCambiarIdioma.push(pinta);
}

/* ===== El hilo rojo que une las tres notas ===== */
new ResizeObserver(() => {
  const p = [...document.querySelectorAll('.pasos .hoja')].map(h => [h.offsetLeft + h.offsetWidth / 2, h.offsetTop - 2]);
  $('hilo').setAttribute('d', `M${p[0]}` + p.slice(1).map((a, i) => `Q${(p[i][0] + a[0]) / 2} ${Math.max(p[i][1], a[1]) + 16} ${a}`).join(''));
}).observe($('tablero'));
